using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Infrastructure.Data;
using ValoDoc.Infrastructure.Ocr;
using ValoDoc.Infrastructure.Storage;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/ai/ocr")]
public class OcrController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly IFileStorage _storage;
    private readonly IOcrService _ocr;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;

    public OcrController(ValoDocDbContext db, IFileStorage storage, IOcrService ocr, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _storage = storage;
        _ocr = ocr;
        _audit = audit;
        _access = access;
    }

    /// <summary>
    /// Extrae texto de la versión almacenada usando el servicio OCR configurado.
    /// </summary>
    [HttpPost("{documentId:guid}/versions/{versionId:guid}")]
    public async Task<ActionResult<OcrResponseDto>> ExtractFromVersion(
        Guid documentId,
        Guid versionId,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden procesar OCR sobre versiones.");

        var version = await _db.DocumentVersions
            .Include(v => v.Document)
            .FirstOrDefaultAsync(v => v.Id == versionId && v.DocumentId == documentId, ct);

        if (version is null || string.IsNullOrEmpty(version.UrlArchivo)) return NotFound();

        StoredFileInfo info;
        try
        {
            info = await _storage.GetInfoAsync(version.UrlArchivo, ct);
        }
        catch (FileNotFoundException)
        {
            return NotFound(new { error = "Archivo físico no encontrado en storage" });
        }

        await using var stream = await _storage.OpenReadAsync(version.UrlArchivo, ct);
        var result = await _ocr.ExtractTextAsync(stream, info.OriginalFileName, info.ContentType, ct);

        version.TextoExtraido = result.Text;
        version.OcrEngine = result.Engine;
        version.OcrConfidence = result.Confidence;
        version.OcrProcesadoEn = DateTimeOffset.UtcNow;
        version.Document.UltimaModificacion = DateTimeOffset.UtcNow;

        await _audit.AddAsync(
            "version",
            "OCR procesado",
            documentId,
            $"{result.Engine}: {result.CharCount} caracteres",
            "DocumentVersion",
            version.Id.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);

        return Ok(new OcrResponseDto(
            result.Text,
            result.Engine,
            result.Confidence,
            result.CharCount,
            (long)result.Elapsed.TotalMilliseconds,
            version.Document.Codigo,
            version.Version));
    }
}
