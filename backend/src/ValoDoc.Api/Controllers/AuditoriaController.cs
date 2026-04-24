using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/auditoria")]
public class AuditoriaController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public AuditoriaController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AuditEventDto>>> List(
        [FromQuery] Guid? documentId,
        [FromQuery] string? category,
        [FromQuery] int limit = 200,
        CancellationToken ct = default)
    {
        if (!await _access.CanViewAuditAsync(ct))
            return _access.Forbidden("Solo Auditoría, Procesos o Admin sistema pueden consultar logs de auditoría.");

        limit = Math.Clamp(limit, 1, 500);

        var persistedQuery = _db.AuditEvents
            .AsNoTracking()
            .Include(e => e.Document)
            .AsQueryable();

        if (documentId.HasValue)
            persistedQuery = persistedQuery.Where(e => e.DocumentId == documentId.Value);
        if (!string.IsNullOrWhiteSpace(category))
            persistedQuery = persistedQuery.Where(e => e.Category == category);

        var persisted = await persistedQuery
            .OrderByDescending(e => e.Fecha)
            .Take(limit)
            .Select(e => new AuditEventDto(
                e.Id,
                e.DocumentId,
                e.Document != null ? e.Document.Codigo : null,
                e.Document != null ? e.Document.Titulo : null,
                e.Actor,
                e.Category,
                e.Action,
                e.Detail,
                e.EntityType,
                "registro",
                e.Fecha))
            .ToListAsync(ct);

        var docsWithPersistedAudit = persisted
            .Where(e => e.DocumentId.HasValue)
            .Select(e => e.DocumentId!.Value)
            .ToHashSet();

        var derived = await BuildLegacyEventsAsync(documentId, category, docsWithPersistedAudit, ct);

        return Ok(persisted
            .Concat(derived)
            .OrderByDescending(e => e.Fecha)
            .Take(limit)
            .ToList());
    }

    private async Task<IReadOnlyList<AuditEventDto>> BuildLegacyEventsAsync(
        Guid? documentId,
        string? category,
        HashSet<Guid> excludedDocumentIds,
        CancellationToken ct)
    {
        var events = new List<AuditEventDto>();

        var docsQuery = _db.Documents
            .AsNoTracking()
            .Include(d => d.Owner)
            .Where(d => !excludedDocumentIds.Contains(d.Id));
        if (documentId.HasValue) docsQuery = docsQuery.Where(d => d.Id == documentId.Value);

        var docs = await docsQuery.ToListAsync(ct);
        if (category is null or "" or "documento")
        {
            events.AddRange(docs.Select(d => new AuditEventDto(
                StableId("doc-created", d.Id, d.FechaCreacion),
                d.Id,
                d.Codigo,
                d.Titulo,
                d.Owner.Nombre,
                "documento",
                "Documento creado",
                $"Estado inicial: {DisplayStatus(d.Estado)}",
                "Document",
                "derivado",
                d.FechaCreacion)));

            events.AddRange(docs
                .Where(d => d.UltimaModificacion > d.FechaCreacion.AddMinutes(1))
                .Select(d => new AuditEventDto(
                    StableId("doc-updated", d.Id, d.UltimaModificacion),
                    d.Id,
                    d.Codigo,
                    d.Titulo,
                    d.ModificadoPor ?? d.Owner.Nombre,
                    "documento",
                    d.Estado == DocumentStatus.Obsolete ? "Documento dado de baja" : "Metadata actualizada",
                    $"Estado actual: {DisplayStatus(d.Estado)}",
                    "Document",
                    "derivado",
                    d.UltimaModificacion)));
        }

        var docIds = docs.Select(d => d.Id).ToHashSet();

        if (category is null or "" or "version")
        {
            var versions = await _db.DocumentVersions
                .AsNoTracking()
                .Include(v => v.Document)
                .Where(v => docIds.Contains(v.DocumentId))
                .OrderByDescending(v => v.FechaCreacion)
                .ToListAsync(ct);

            events.AddRange(versions.Select(v => new AuditEventDto(
                StableId("version", v.Id, v.FechaCreacion),
                v.DocumentId,
                v.Document.Codigo,
                v.Document.Titulo,
                v.CreadoPor ?? "system",
                "version",
                "Versión cargada",
                v.Comentario ?? $"v{v.Version}",
                "DocumentVersion",
                "derivado",
                v.FechaCreacion)));

            events.AddRange(versions
                .Where(v => v.OcrProcesadoEn.HasValue)
                .Select(v => new AuditEventDto(
                    StableId("ocr", v.Id, v.OcrProcesadoEn!.Value),
                    v.DocumentId,
                    v.Document.Codigo,
                    v.Document.Titulo,
                    v.CreadoPor ?? "system",
                    "version",
                    "OCR procesado",
                    $"{v.OcrEngine ?? "ocr"} · {v.TextoExtraido?.Length ?? 0} caracteres",
                    "DocumentVersion",
                    "derivado",
                    v.OcrProcesadoEn!.Value)));
        }

        if (category is null or "" or "workflow")
        {
            var approvals = await _db.DocumentApprovals
                .AsNoTracking()
                .Include(a => a.Document)
                .Include(a => a.Area)
                .Include(a => a.Usuario)
                .Where(a => docIds.Contains(a.DocumentId) && a.Fecha != null)
                .OrderByDescending(a => a.Fecha)
                .ToListAsync(ct);

            events.AddRange(approvals.Select(a => new AuditEventDto(
                StableId("approval", a.Id, a.Fecha!.Value),
                a.DocumentId,
                a.Document.Codigo,
                a.Document.Titulo,
                a.Usuario?.Nombre ?? a.Area.Nombre,
                "workflow",
                a.Estado == ApprovalStatus.Aprobado ? "Aprobación registrada" : "Rechazo registrado",
                string.IsNullOrWhiteSpace(a.Comentario) ? a.Area.Nombre : $"{a.Area.Nombre}: {a.Comentario}",
                "DocumentApproval",
                "derivado",
                a.Fecha!.Value)));
        }

        if (category is null or "" or "capacitacion")
        {
            var training = await _db.TrainingProgress
                .AsNoTracking()
                .Include(t => t.Document)
                .Include(t => t.User)
                .Where(t => docIds.Contains(t.DocumentId))
                .OrderByDescending(t => t.VisualizadoEn)
                .ToListAsync(ct);

            events.AddRange(training.Select(t => new AuditEventDto(
                StableId("training", t.Id, t.VisualizadoEn),
                t.DocumentId,
                t.Document.Codigo,
                t.Document.Titulo,
                t.User.Nombre,
                "capacitacion",
                "Lectura obligatoria confirmada",
                $"Versión leída: v{t.VersionLeida}",
                "TrainingProgress",
                "derivado",
                t.VisualizadoEn)));
        }

        return events;
    }

    private static Guid StableId(string prefix, Guid id, DateTimeOffset date)
    {
        var bytes = System.Text.Encoding.UTF8.GetBytes($"{prefix}:{id:N}:{date.UtcTicks}");
        Span<byte> hash = stackalloc byte[16];
        System.Security.Cryptography.MD5.HashData(bytes, hash);
        return new Guid(hash);
    }

    private static string DisplayStatus(DocumentStatus status) => status switch
    {
        DocumentStatus.Approved => "aprobado",
        DocumentStatus.Review => "en revisión",
        DocumentStatus.Pending => "pendiente",
        DocumentStatus.Obsolete => "obsoleto",
        _ => "borrador",
    };
}
