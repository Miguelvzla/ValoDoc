using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;
using ValoDoc.Infrastructure.Storage;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/documentos/{documentId:guid}/versions")]
public class DocumentVersionsController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly IFileStorage _storage;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;

    public DocumentVersionsController(ValoDocDbContext db, IFileStorage storage, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _storage = storage;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentVersionDto>>> List(Guid documentId, CancellationToken ct)
    {
        if (!await _db.Documents.AnyAsync(d => d.Id == documentId, ct))
            return NotFound();

        var versions = await _db.DocumentVersions
            .AsNoTracking()
            .Where(v => v.DocumentId == documentId)
            .OrderByDescending(v => v.FechaCreacion)
            .Select(v => new DocumentVersionDto(
                v.Id, v.DocumentId, v.Version, v.Comentario,
                v.Estado, v.UrlArchivo, v.CreadoPor, v.FechaCreacion,
                v.OcrEngine, v.OcrConfidence,
                v.TextoExtraido != null ? v.TextoExtraido.Length : null,
                v.OcrProcesadoEn))
            .ToListAsync(ct);

        return Ok(versions);
    }

    [HttpPost]
    [RequestSizeLimit(52_428_800)] // 50 MB
    [RequestFormLimits(MultipartBodyLengthLimit = 52_428_800)]
    public async Task<ActionResult<DocumentVersionDto>> Upload(
        Guid documentId,
        [FromForm] IFormFile file,
        [FromForm] string version,
        [FromForm] string? comentario,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden cargar versiones documentales.");

        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == documentId, ct);
        if (doc is null) return NotFound();

        if (file is null || file.Length == 0) return BadRequest(new { error = "Archivo vacío" });
        if (string.IsNullOrWhiteSpace(version)) return BadRequest(new { error = "Versión requerida" });

        if (await _db.DocumentVersions.AnyAsync(v => v.DocumentId == documentId && v.Version == version, ct))
            return Conflict(new { error = $"Ya existe la versión {version} para este documento" });

        string storageKey;
        await using (var stream = file.OpenReadStream())
        {
            storageKey = await _storage.SaveAsync(stream, file.FileName, $"documents/{documentId}", ct);
        }

        var versionEntity = new DocumentVersion
        {
            Id = Guid.NewGuid(),
            DocumentId = documentId,
            Version = version.Trim(),
            Comentario = comentario,
            Estado = DocumentStatus.Draft,
            UrlArchivo = storageKey,
            CreadoPor = HttpContext.User?.Identity?.Name ?? "system",
            FechaCreacion = DateTimeOffset.UtcNow,
        };

        _db.DocumentVersions.Add(versionEntity);

        // Si no hay versiones previas, esta pasa a ser la vigente
        var hasPrior = await _db.DocumentVersions.AnyAsync(v => v.DocumentId == documentId, ct);
        if (!hasPrior)
        {
            doc.VersionActual = versionEntity.Version;
            doc.UrlArchivo = storageKey;
        }
        doc.UltimaModificacion = DateTimeOffset.UtcNow;

        await _audit.AddAsync(
            "version",
            "Versión cargada",
            documentId,
            $"{versionEntity.Version}: {file.FileName}",
            "DocumentVersion",
            versionEntity.Id.ToString(),
            ct);

        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(List), new { documentId },
            new DocumentVersionDto(
                versionEntity.Id, documentId, versionEntity.Version, versionEntity.Comentario,
                versionEntity.Estado, versionEntity.UrlArchivo, versionEntity.CreadoPor, versionEntity.FechaCreacion,
                versionEntity.OcrEngine, versionEntity.OcrConfidence,
                versionEntity.TextoExtraido != null ? versionEntity.TextoExtraido.Length : null,
                versionEntity.OcrProcesadoEn));
    }

    [HttpGet("{versionId:guid}/file")]
    public async Task<IActionResult> Download(
        Guid documentId,
        Guid versionId,
        [FromQuery] bool inline = false,
        CancellationToken ct = default)
    {
        var version = await _db.DocumentVersions
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == versionId && v.DocumentId == documentId, ct);

        if (version is null || string.IsNullOrEmpty(version.UrlArchivo)) return NotFound();

        try
        {
            var info = await _storage.GetInfoAsync(version.UrlArchivo, ct);
            var stream = await _storage.OpenReadAsync(version.UrlArchivo, ct);
            // inline=true → el browser muestra el archivo dentro del tab/iframe
            // en vez de descargarlo (Content-Disposition: inline)
            if (inline)
            {
                Response.Headers.ContentDisposition =
                    $"inline; filename=\"{info.OriginalFileName}\"";
                return File(stream, info.ContentType);
            }
            return File(stream, info.ContentType, info.OriginalFileName);
        }
        catch (FileNotFoundException)
        {
            return NotFound();
        }
    }
}
