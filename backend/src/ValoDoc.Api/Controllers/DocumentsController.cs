using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/documentos")]
public class DocumentsController : ControllerBase
{
    private readonly ValoDocDbContext _db;

    public DocumentsController(ValoDocDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentListItemDto>>> GetAll(
        [FromQuery] string? query,
        [FromQuery] DocumentStatus? estado,
        [FromQuery] DocumentType? tipo,
        [FromQuery] Guid? areaId,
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
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();
            if (SeedData.HasFullTextSearch)
            {
                // FTS: busca por término con stemming en Titulo + Observaciones,
                // además de LIKE en Código (FTS no indexa códigos cortos bien)
                q = q.Where(d =>
                    EF.Functions.Contains(d.Titulo, term) ||
                    (d.Observaciones != null && EF.Functions.Contains(d.Observaciones, term)) ||
                    EF.Functions.Like(d.Codigo, $"%{term}%"));
            }
            else
            {
                q = q.Where(d =>
                    EF.Functions.Like(d.Titulo, $"%{term}%") ||
                    EF.Functions.Like(d.Codigo, $"%{term}%"));
            }
        }
        if (estado.HasValue) q = q.Where(d => d.Estado == estado.Value);
        if (tipo.HasValue) q = q.Where(d => d.Tipo == tipo.Value);
        if (areaId.HasValue) q = q.Where(d => d.AreaId == areaId.Value);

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
                d.VersionActual,
                d.Confidencial,
                d.FechaVigencia,
                d.UltimaModificacion))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DocumentDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var doc = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Owner)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Subproceso)
            .Where(d => d.Id == id)
            .Select(d => new DocumentDetailDto(
                d.Id,
                d.Codigo,
                d.Titulo,
                d.Tipo,
                d.Estado,
                d.Area.Nombre,
                d.Owner.Nombre,
                d.Macroproceso != null ? d.Macroproceso.Nombre : null,
                d.Proceso != null ? d.Proceso.Nombre : null,
                d.Subproceso != null ? d.Subproceso.Nombre : null,
                d.VersionActual,
                d.Confidencial,
                d.FechaAprobacion,
                d.FechaVigencia,
                d.ProximaRevision,
                d.Observaciones,
                d.FechaCreacion,
                d.UltimaModificacion))
            .FirstOrDefaultAsync(ct);

        return doc is null ? NotFound() : Ok(doc);
    }

    [HttpPost]
    public async Task<ActionResult<DocumentDetailDto>> Create(
        [FromBody] CreateDocumentRequest request,
        CancellationToken ct)
    {
        if (await _db.Documents.AnyAsync(d => d.Codigo == request.Codigo, ct))
            return Conflict(new { error = $"Ya existe un documento con código {request.Codigo}" });

        if (!await _db.Areas.AnyAsync(a => a.Id == request.AreaId, ct))
            return BadRequest(new { error = "Área inválida" });
        if (!await _db.Users.AnyAsync(u => u.Id == request.OwnerId, ct))
            return BadRequest(new { error = "Owner inválido" });

        var doc = new Document
        {
            Id = Guid.NewGuid(),
            Codigo = request.Codigo.Trim().ToUpperInvariant(),
            Titulo = request.Titulo.Trim(),
            Tipo = request.Tipo,
            Estado = DocumentStatus.Draft,
            AreaId = request.AreaId,
            OwnerId = request.OwnerId,
            MacroprocesoId = request.MacroprocesoId,
            ProcesoId = request.ProcesoId,
            SubprocesoId = request.SubprocesoId,
            Confidencial = request.Confidencial,
            FechaVigencia = request.FechaVigencia,
            ProximaRevision = request.ProximaRevision,
            Observaciones = request.Observaciones,
            VersionActual = "1.0",
            FechaCreacion = DateTimeOffset.UtcNow,
            UltimaModificacion = DateTimeOffset.UtcNow,
        };

        _db.Documents.Add(doc);
        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetById), new { id = doc.Id }, await ToDetailDto(doc.Id, ct));
    }

    private async Task<DocumentDetailDto?> ToDetailDto(Guid id, CancellationToken ct) =>
        await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Owner)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Subproceso)
            .Where(d => d.Id == id)
            .Select(d => new DocumentDetailDto(
                d.Id, d.Codigo, d.Titulo, d.Tipo, d.Estado,
                d.Area.Nombre, d.Owner.Nombre,
                d.Macroproceso != null ? d.Macroproceso.Nombre : null,
                d.Proceso != null ? d.Proceso.Nombre : null,
                d.Subproceso != null ? d.Subproceso.Nombre : null,
                d.VersionActual, d.Confidencial,
                d.FechaAprobacion, d.FechaVigencia, d.ProximaRevision,
                d.Observaciones, d.FechaCreacion, d.UltimaModificacion))
            .FirstOrDefaultAsync(ct);
}
