using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/documentos")]
public class DocumentsController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;

    public DocumentsController(ValoDocDbContext db, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentListItemDto>>> GetAll(
        [FromQuery] string? query,
        [FromQuery] DocumentStatus? estado,
        [FromQuery] DocumentType? tipo,
        [FromQuery] Guid? areaId,
        [FromQuery] Guid? productoId,
        [FromQuery] string? criticidad,
        [FromQuery] string? vencimiento,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default)
    {
        var q = _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Owner)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Producto)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();
            if (SeedData.HasFullTextSearch)
            {
                q = q.Where(d =>
                    EF.Functions.Contains(d.Titulo, term) ||
                    (d.Observaciones != null && EF.Functions.Contains(d.Observaciones, term)) ||
                    (d.Tags != null && EF.Functions.Like(d.Tags, $"%{term}%")) ||
                    (d.SistemaAplicacion != null && EF.Functions.Like(d.SistemaAplicacion, $"%{term}%")) ||
                    (d.Producto != null && EF.Functions.Like(d.Producto.Nombre, $"%{term}%")) ||
                    d.Versiones.Any(v => v.TextoExtraido != null && EF.Functions.Like(v.TextoExtraido, $"%{term}%")) ||
                    EF.Functions.Like(d.Codigo, $"%{term}%"));
            }
            else
            {
                q = q.Where(d =>
                    EF.Functions.Like(d.Titulo, $"%{term}%") ||
                    EF.Functions.Like(d.Codigo, $"%{term}%") ||
                    (d.Observaciones != null && EF.Functions.Like(d.Observaciones, $"%{term}%")) ||
                    (d.Tags != null && EF.Functions.Like(d.Tags, $"%{term}%")) ||
                    (d.SistemaAplicacion != null && EF.Functions.Like(d.SistemaAplicacion, $"%{term}%")) ||
                    d.Versiones.Any(v => v.TextoExtraido != null && EF.Functions.Like(v.TextoExtraido, $"%{term}%")) ||
                    (d.Producto != null && EF.Functions.Like(d.Producto.Nombre, $"%{term}%")));
            }
        }
        if (estado.HasValue) q = q.Where(d => d.Estado == estado.Value);
        if (tipo.HasValue) q = q.Where(d => d.Tipo == tipo.Value);
        if (areaId.HasValue) q = q.Where(d => d.AreaId == areaId.Value);
        if (productoId.HasValue) q = q.Where(d => d.ProductoId == productoId.Value);
        if (!string.IsNullOrWhiteSpace(criticidad))
        {
            var level = criticidad.Trim();
            q = q.Where(d => d.Criticidad == level);
        }
        if (string.Equals(vencimiento, "30", StringComparison.OrdinalIgnoreCase))
        {
            var now = DateTimeOffset.UtcNow;
            var in30Days = now.AddDays(30);
            q = q.Where(d =>
                d.Estado == DocumentStatus.Approved &&
                (
                    (d.FechaVencimiento != null && d.FechaVencimiento <= in30Days) ||
                    (d.FechaVencimiento == null && d.ProximaRevision != null && d.ProximaRevision <= in30Days)
                ));
        }

        q = q.OrderByDescending(d => d.UltimaModificacion);

        var skip = Math.Max(0, (page - 1) * pageSize);
        var items = await q
            .Skip(skip)
            .Take(Math.Clamp(pageSize, 1, 200))
            .Select(d => new DocumentListItemDto(
                d.Id,
                d.Codigo,
                d.Titulo,
                d.Tipo,
                d.Estado,
                d.Area.Nombre,
                d.Owner.Nombre,
                d.Macroproceso != null ? d.Macroproceso.Nombre : string.Empty,
                d.Proceso != null ? d.Proceso.Nombre : null,
                d.Producto != null ? d.Producto.Nombre : null,
                d.VersionActual,
                d.Confidencial,
                d.Criticidad,
                d.Tags,
                d.FechaVigencia,
                d.FechaVencimiento,
                d.UltimaModificacion))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DocumentDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var doc = await ToDetailDto(id, ct);
        return doc is null ? NotFound() : Ok(doc);
    }

    [HttpGet("{id:guid}/related")]
    public async Task<ActionResult<IReadOnlyList<DocumentListItemDto>>> Related(Guid id, CancellationToken ct)
    {
        var doc = await _db.Documents
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == id, ct);
        if (doc is null) return NotFound();

        var tags = SplitTags(doc.Tags);

        var candidates = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Owner)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Producto)
            .Where(d => d.Id != id && d.Estado != DocumentStatus.Obsolete)
            .ToListAsync(ct);

        var related = candidates
            .Select(d => new { Document = d, Score = ScoreRelated(doc, d, tags) })
            .Where(x => x.Score > 0)
            .OrderByDescending(x => x.Score)
            .ThenByDescending(x => x.Document.UltimaModificacion)
            .Take(8)
            .Select(x => new DocumentListItemDto(
                x.Document.Id,
                x.Document.Codigo,
                x.Document.Titulo,
                x.Document.Tipo,
                x.Document.Estado,
                x.Document.Area.Nombre,
                x.Document.Owner.Nombre,
                x.Document.Macroproceso != null ? x.Document.Macroproceso.Nombre : string.Empty,
                x.Document.Proceso != null ? x.Document.Proceso.Nombre : null,
                x.Document.Producto != null ? x.Document.Producto.Nombre : null,
                x.Document.VersionActual,
                x.Document.Confidencial,
                x.Document.Criticidad,
                x.Document.Tags,
                x.Document.FechaVigencia,
                x.Document.FechaVencimiento,
                x.Document.UltimaModificacion))
            .ToList();

        return Ok(related);
    }

    [HttpPost]
    public async Task<ActionResult<DocumentDetailDto>> Create(
        [FromBody] CreateDocumentRequest request,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden crear documentación.");

        var normalizedCode = request.Codigo.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(normalizedCode))
            return BadRequest(new { error = "Codigo requerido" });
        if (string.IsNullOrWhiteSpace(request.Titulo))
            return BadRequest(new { error = "Titulo requerido" });

        if (await _db.Documents.AnyAsync(d => d.Codigo == normalizedCode, ct))
            return Conflict(new { error = $"Ya existe un documento con codigo {normalizedCode}" });

        var validationError = await ValidateRequest(
            request.AreaId,
            request.OwnerId,
            request.MacroprocesoId,
            request.ProcesoId,
            request.SubprocesoId,
            request.ProductoId,
            ct);
        if (validationError is not null) return BadRequest(new { error = validationError });

        var now = DateTimeOffset.UtcNow;
        var doc = new Document
        {
            Id = Guid.NewGuid(),
            Codigo = normalizedCode,
            Titulo = request.Titulo.Trim(),
            Tipo = request.Tipo,
            Estado = DocumentStatus.Draft,
            AreaId = request.AreaId,
            OwnerId = request.OwnerId,
            MacroprocesoId = request.MacroprocesoId,
            ProcesoId = request.ProcesoId,
            SubprocesoId = request.SubprocesoId,
            ProductoId = request.ProductoId,
            Confidencial = request.Confidencial,
            Criticidad = NormalizeOptional(request.Criticidad),
            Tags = NormalizeOptional(request.Tags),
            UrlFuente = NormalizeOptional(request.UrlFuente),
            SistemaAplicacion = NormalizeOptional(request.SistemaAplicacion),
            FechaVigencia = request.FechaVigencia,
            ProximaRevision = request.ProximaRevision,
            FechaVencimiento = request.FechaVencimiento,
            Observaciones = NormalizeOptional(request.Observaciones),
            VersionActual = "1.0",
            FechaCreacion = now,
            UltimaModificacion = now,
        };

        _db.Documents.Add(doc);
        await _audit.AddAsync(
            "documento",
            "Documento creado",
            doc.Id,
            doc.Codigo,
            "Document",
            doc.Id.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetById), new { id = doc.Id }, await ToDetailDto(doc.Id, ct));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<DocumentDetailDto>> Update(
        Guid id,
        [FromBody] UpdateDocumentRequest request,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden modificar documentación.");

        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id, ct);
        if (doc is null) return NotFound();

        var normalizedCode = request.Codigo.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(normalizedCode))
            return BadRequest(new { error = "Codigo requerido" });
        if (string.IsNullOrWhiteSpace(request.Titulo))
            return BadRequest(new { error = "Titulo requerido" });

        if (await _db.Documents.AnyAsync(d => d.Id != id && d.Codigo == normalizedCode, ct))
            return Conflict(new { error = $"Ya existe un documento con codigo {normalizedCode}" });

        var validationError = await ValidateRequest(
            request.AreaId,
            request.OwnerId,
            request.MacroprocesoId,
            request.ProcesoId,
            request.SubprocesoId,
            request.ProductoId,
            ct);
        if (validationError is not null) return BadRequest(new { error = validationError });

        doc.Codigo = normalizedCode;
        doc.Titulo = request.Titulo.Trim();
        doc.Tipo = request.Tipo;
        doc.AreaId = request.AreaId;
        doc.OwnerId = request.OwnerId;
        doc.MacroprocesoId = request.MacroprocesoId;
        doc.ProcesoId = request.ProcesoId;
        doc.SubprocesoId = request.SubprocesoId;
        doc.ProductoId = request.ProductoId;
        doc.Confidencial = request.Confidencial;
        doc.Criticidad = NormalizeOptional(request.Criticidad);
        doc.Tags = NormalizeOptional(request.Tags);
        doc.UrlFuente = NormalizeOptional(request.UrlFuente);
        doc.SistemaAplicacion = NormalizeOptional(request.SistemaAplicacion);
        doc.FechaVigencia = request.FechaVigencia;
        doc.ProximaRevision = request.ProximaRevision;
        doc.FechaVencimiento = request.FechaVencimiento;
        doc.Observaciones = NormalizeOptional(request.Observaciones);
        doc.UltimaModificacion = DateTimeOffset.UtcNow;
        doc.ModificadoPor = HttpContext.User?.Identity?.Name ?? "system";

        await _audit.AddAsync(
            "documento",
            "Metadata actualizada",
            doc.Id,
            doc.Codigo,
            "Document",
            doc.Id.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);
        return Ok(await ToDetailDto(doc.Id, ct));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden dar de baja documentación.");

        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id, ct);
        if (doc is null) return NotFound();

        doc.Estado = DocumentStatus.Obsolete;
        doc.UltimaModificacion = DateTimeOffset.UtcNow;
        doc.ModificadoPor = HttpContext.User?.Identity?.Name ?? "system";

        await _audit.AddAsync(
            "documento",
            "Documento dado de baja",
            doc.Id,
            doc.Codigo,
            "Document",
            doc.Id.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task<DocumentDetailDto?> ToDetailDto(Guid id, CancellationToken ct) =>
        await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Owner)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Subproceso)
            .Include(d => d.Producto)
            .Where(d => d.Id == id)
            .Select(d => new DocumentDetailDto(
                d.Id,
                d.Codigo,
                d.Titulo,
                d.Tipo,
                d.Estado,
                d.AreaId,
                d.Area.Nombre,
                d.OwnerId,
                d.Owner.Nombre,
                d.MacroprocesoId,
                d.Macroproceso != null ? d.Macroproceso.Nombre : null,
                d.ProcesoId,
                d.Proceso != null ? d.Proceso.Nombre : null,
                d.SubprocesoId,
                d.Subproceso != null ? d.Subproceso.Nombre : null,
                d.ProductoId,
                d.Producto != null ? d.Producto.Nombre : null,
                d.VersionActual,
                d.Confidencial,
                d.Criticidad,
                d.Tags,
                d.UrlFuente,
                d.SistemaAplicacion,
                d.FechaAprobacion,
                d.FechaVigencia,
                d.ProximaRevision,
                d.FechaVencimiento,
                d.Observaciones,
                d.FechaCreacion,
                d.UltimaModificacion))
            .FirstOrDefaultAsync(ct);

    private async Task<string?> ValidateRequest(
        Guid areaId,
        Guid ownerId,
        Guid? macroprocesoId,
        Guid? procesoId,
        Guid? subprocesoId,
        Guid? productoId,
        CancellationToken ct)
    {
        if (!await _db.Areas.AnyAsync(a => a.Id == areaId, ct))
            return "Area invalida";
        if (!await _db.Users.AnyAsync(u => u.Id == ownerId, ct))
            return "Owner invalido";
        if (macroprocesoId.HasValue && !await _db.Macroprocesos.AnyAsync(m => m.Id == macroprocesoId.Value, ct))
            return "Macroproceso invalido";
        if (procesoId.HasValue && !await _db.Procesos.AnyAsync(p => p.Id == procesoId.Value, ct))
            return "Proceso invalido";
        if (subprocesoId.HasValue && !await _db.Subprocesos.AnyAsync(s => s.Id == subprocesoId.Value, ct))
            return "Subproceso invalido";
        if (productoId.HasValue && !await _db.Productos.AnyAsync(p => p.Id == productoId.Value, ct))
            return "Producto invalido";

        return null;
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static IReadOnlyList<string> SplitTags(string? tags) =>
        string.IsNullOrWhiteSpace(tags)
            ? []
            : tags.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
                .Where(t => t.Length >= 3)
                .Select(t => t.ToLowerInvariant())
                .Distinct()
                .ToList();

    private static int ScoreRelated(Document source, Document candidate, IReadOnlyList<string> sourceTags)
    {
        var score = 0;
        if (source.SubprocesoId.HasValue && candidate.SubprocesoId == source.SubprocesoId) score += 8;
        if (source.ProcesoId.HasValue && candidate.ProcesoId == source.ProcesoId) score += 5;
        if (source.MacroprocesoId.HasValue && candidate.MacroprocesoId == source.MacroprocesoId) score += 3;
        if (source.ProductoId.HasValue && candidate.ProductoId == source.ProductoId) score += 4;

        var candidateTags = candidate.Tags?.ToLowerInvariant() ?? string.Empty;
        score += sourceTags.Count(t => candidateTags.Contains(t));
        return score;
    }
}
