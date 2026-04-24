using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/documentos/{documentId:guid}/approvals")]
public class DocumentApprovalsController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;
    public DocumentApprovalsController(ValoDocDbContext db, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentApprovalDto>>> List(Guid documentId, CancellationToken ct)
    {
        if (!await _db.Documents.AnyAsync(d => d.Id == documentId, ct)) return NotFound();

        var items = await _db.DocumentApprovals
            .AsNoTracking()
            .Include(a => a.Area)
            .Include(a => a.Usuario)
            .Where(a => a.DocumentId == documentId)
            .OrderBy(a => a.Orden)
            .Select(a => new DocumentApprovalDto(
                a.Id, a.DocumentId, a.AreaId, a.Area.Nombre,
                a.UsuarioId, a.Usuario != null ? a.Usuario.Nombre : null,
                a.Estado, a.Orden, a.Comentario, a.Fecha))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("{approvalId:guid}/decision")]
    public async Task<ActionResult<DocumentApprovalDto>> Decide(
        Guid documentId,
        Guid approvalId,
        [FromBody] RegisterApprovalRequest request,
        CancellationToken ct)
    {
        var approval = await _db.DocumentApprovals
            .Include(a => a.Document)
                .ThenInclude(d => d.Owner)
            .Include(a => a.Area)
            .Include(a => a.Usuario)
            .FirstOrDefaultAsync(a => a.Id == approvalId && a.DocumentId == documentId, ct);

        if (approval is null) return NotFound();
        if (approval.Estado != ApprovalStatus.Pendiente)
            return Conflict(new { error = "La aprobación ya fue registrada previamente" });

        if (!await _access.CanDecideApprovalAsync(approval.AreaId, approval.UsuarioId, ct))
            return _access.Forbidden("Solo el usuario asignado, el área aprobadora o Admin sistema pueden registrar esta decisión.");

        if (request.Decision == ApprovalStatus.Rechazado && string.IsNullOrWhiteSpace(request.Comentario))
            return BadRequest(new { error = "El rechazo requiere un comentario" });

        var earliestPendingOrder = await _db.DocumentApprovals
            .Where(a => a.DocumentId == documentId && a.Estado == ApprovalStatus.Pendiente)
            .MinAsync(a => (int?)a.Orden, ct);
        if (earliestPendingOrder.HasValue && approval.Orden > earliestPendingOrder.Value)
            return Conflict(new { error = "Hay aprobaciones previas pendientes en el flujo secuencial" });

        approval.Estado = request.Decision;
        approval.Comentario = request.Comentario;
        approval.Fecha = DateTimeOffset.UtcNow;

        var allApprovals = await _db.DocumentApprovals
            .Where(a => a.DocumentId == documentId)
            .ToListAsync(ct);
        var anyRejected = allApprovals.Any(a => a.Id == approvalId ? request.Decision == ApprovalStatus.Rechazado : a.Estado == ApprovalStatus.Rechazado);
        var allApproved = allApprovals.All(a => a.Id == approvalId ? request.Decision == ApprovalStatus.Aprobado : a.Estado == ApprovalStatus.Aprobado);

        // Notificaciones al owner
        var ownerNotifType = request.Decision == ApprovalStatus.Aprobado
            ? NotificationType.ApprovalGranted
            : NotificationType.ApprovalRejected;
        var ownerMsg = request.Decision == ApprovalStatus.Aprobado
            ? $"{approval.Area.Nombre} aprobó \"{approval.Document.Titulo}\""
            : $"{approval.Area.Nombre} rechazó \"{approval.Document.Titulo}\"";

        _db.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = approval.Document.OwnerId,
            DocumentId = approval.DocumentId,
            Type = ownerNotifType,
            Mensaje = ownerMsg,
        });

        if (anyRejected)
        {
            approval.Document.Estado = DocumentStatus.Draft;
        }
        else if (allApproved)
        {
            approval.Document.Estado = DocumentStatus.Approved;
            approval.Document.FechaAprobacion = DateTimeOffset.UtcNow;
            if (approval.Document.FechaVigencia is null)
                approval.Document.FechaVigencia = DateTimeOffset.UtcNow;
            if (approval.Document.ProximaRevision is null)
                approval.Document.ProximaRevision = DateTimeOffset.UtcNow.AddYears(1);

            _db.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = approval.Document.OwnerId,
                DocumentId = approval.DocumentId,
                Type = NotificationType.DocumentPublished,
                Mensaje = $"\"{approval.Document.Titulo}\" fue publicado como versión vigente",
            });
        }

        approval.Document.UltimaModificacion = DateTimeOffset.UtcNow;
        await _audit.AddAsync(
            "workflow",
            request.Decision == ApprovalStatus.Aprobado ? "Aprobación registrada" : "Rechazo registrado",
            documentId,
            approval.Area.Nombre,
            "DocumentApproval",
            approval.Id.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);

        return Ok(new DocumentApprovalDto(
            approval.Id, approval.DocumentId, approval.AreaId, approval.Area.Nombre,
            approval.UsuarioId, approval.Usuario?.Nombre,
            approval.Estado, approval.Orden, approval.Comentario, approval.Fecha));
    }

    [HttpPost("/api/documentos/{documentId:guid}/submit")]
    public async Task<IActionResult> Submit(
        Guid documentId,
        [FromBody] SubmitForReviewRequest request,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden enviar documentación a revisión.");

        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == documentId, ct);
        if (doc is null) return NotFound();

        if (doc.Estado != DocumentStatus.Draft && doc.Estado != DocumentStatus.Pending)
            return Conflict(new { error = $"El documento está en estado {doc.Estado} y no puede enviarse a revisión" });

        if (request.AreaIds.Count == 0)
            return BadRequest(new { error = "Debe indicar al menos un área aprobadora" });

        var existing = await _db.DocumentApprovals
            .Where(a => a.DocumentId == documentId)
            .ToListAsync(ct);
        _db.DocumentApprovals.RemoveRange(existing);

        int orden = 0;
        var createdForAreas = new List<Guid>();
        foreach (var areaId in request.AreaIds)
        {
            if (!await _db.Areas.AnyAsync(a => a.Id == areaId, ct)) continue;
            _db.DocumentApprovals.Add(new DocumentApproval
            {
                Id = Guid.NewGuid(),
                DocumentId = documentId,
                AreaId = areaId,
                Estado = ApprovalStatus.Pendiente,
                Orden = request.Secuencial ? orden++ : 0,
            });
            createdForAreas.Add(areaId);
        }

        // Notificar a todos los usuarios de las áreas aprobadoras
        var usersToNotify = await _db.Users
            .Where(u => u.AreaId.HasValue && createdForAreas.Contains(u.AreaId.Value))
            .Select(u => u.Id)
            .ToListAsync(ct);

        foreach (var userId in usersToNotify)
        {
            _db.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                DocumentId = documentId,
                Type = NotificationType.ApprovalRequested,
                Mensaje = $"Revisión pendiente: \"{doc.Titulo}\"",
            });
        }

        doc.Estado = DocumentStatus.Review;
        doc.UltimaModificacion = DateTimeOffset.UtcNow;

        await _audit.AddAsync(
            "workflow",
            "Documento enviado a revisión",
            documentId,
            $"{createdForAreas.Count} áreas aprobadoras",
            "Document",
            doc.Id.ToString(),
            ct);

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
