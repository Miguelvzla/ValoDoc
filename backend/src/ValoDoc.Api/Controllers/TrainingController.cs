using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/training")]
public class TrainingController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly CurrentUserResolver _currentUser;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;

    public TrainingController(ValoDocDbContext db, CurrentUserResolver currentUser, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _currentUser = currentUser;
        _audit = audit;
        _access = access;
    }

    [HttpGet("me")]
    public async Task<ActionResult<MyTrainingDto>> MyTraining(CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var myRoleIds = await _db.UserRoles
            .Where(ur => ur.UserId == user.Id)
            .Select(ur => ur.RoleId)
            .ToListAsync(ct);

        var myRoleNames = await _db.Roles
            .Where(r => myRoleIds.Contains(r.Id))
            .OrderBy(r => r.Nombre)
            .Select(r => r.Nombre)
            .ToListAsync(ct);

        // Documentos vigentes asignados a mis roles (obligatorios)
        var assignments = await _db.DocumentRoles
            .AsNoTracking()
            .Include(dr => dr.Document).ThenInclude(d => d.Area)
            .Include(dr => dr.Role)
            .Where(dr =>
                myRoleIds.Contains(dr.RoleId) &&
                dr.Obligatorio &&
                dr.Document.Estado == Domain.Enums.DocumentStatus.Approved)
            .ToListAsync(ct);

        var docIds = assignments.Select(a => a.DocumentId).Distinct().ToList();

        var progresos = await _db.TrainingProgress
            .AsNoTracking()
            .Where(p => p.UserId == user.Id && docIds.Contains(p.DocumentId))
            .ToDictionaryAsync(p => p.DocumentId, p => p, ct);

        var items = assignments
            .GroupBy(a => a.DocumentId)
            .Select(g =>
            {
                var first = g.First();
                var doc = first.Document;
                progresos.TryGetValue(doc.Id, out var progreso);
                var leido = progreso != null;
                var desactualizado = leido && progreso!.VersionLeida != doc.VersionActual;
                var rolesQueLoAsignaron = g.Select(x => x.Role.Nombre).OrderBy(n => n).ToList();

                return new TrainingItemDto(
                    doc.Id, doc.Codigo, doc.Titulo, doc.Tipo, doc.Area.Nombre,
                    doc.VersionActual,
                    leido, progreso?.VersionLeida, progreso?.VisualizadoEn,
                    desactualizado,
                    rolesQueLoAsignaron);
            })
            .OrderBy(i => i.Leido ? 1 : 0)
            .ThenBy(i => i.Codigo)
            .ToList();

        var total = items.Count;
        var leidos = items.Count(i => i.Leido && !i.Desactualizado);
        var desac = items.Count(i => i.Desactualizado);
        var pendientes = total - leidos - desac;
        var cump = total > 0 ? Math.Round(leidos * 100.0 / total, 1) : 0;

        return Ok(new MyTrainingDto(
            new TrainingSummaryDto(total, leidos, pendientes, desac, cump),
            myRoleNames,
            items));
    }

    [HttpPost("{documentId:guid}/mark-read")]
    public async Task<IActionResult> MarkRead(Guid documentId, CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var doc = await _db.Documents.AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == documentId, ct);
        if (doc is null) return NotFound();

        var existing = await _db.TrainingProgress
            .FirstOrDefaultAsync(p => p.UserId == user.Id && p.DocumentId == documentId, ct);

        if (existing is null)
        {
            _db.TrainingProgress.Add(new TrainingProgress
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                DocumentId = documentId,
                VersionLeida = doc.VersionActual,
                VisualizadoEn = DateTimeOffset.UtcNow,
            });
        }
        else
        {
            existing.VersionLeida = doc.VersionActual;
            existing.VisualizadoEn = DateTimeOffset.UtcNow;
        }

        await _audit.AddAsync(
            "capacitacion",
            "Lectura obligatoria confirmada",
            documentId,
            $"v{doc.VersionActual}",
            "TrainingProgress",
            documentId.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<TrainingDashboardDto>> Dashboard(CancellationToken ct)
    {
        if (!await _access.CanViewTrainingDashboardAsync(ct))
            return _access.Forbidden("Solo Capital Humano, Auditoría o Admin sistema pueden ver el tablero global de capacitación.");

        var users = await _db.Users
            .AsNoTracking()
            .Include(u => u.Area)
            .ToListAsync(ct);

        var userRoles = await _db.UserRoles
            .AsNoTracking()
            .Include(ur => ur.Role)
            .ToListAsync(ct);

        var assignments = await _db.DocumentRoles
            .AsNoTracking()
            .Include(dr => dr.Document)
            .Where(dr =>
                dr.Obligatorio &&
                dr.Document.Estado == Domain.Enums.DocumentStatus.Approved)
            .Select(dr => new { dr.DocumentId, dr.RoleId, dr.Document.VersionActual })
            .ToListAsync(ct);

        var progresos = await _db.TrainingProgress
            .AsNoTracking()
            .ToListAsync(ct);
        var progresosByUser = progresos.ToLookup(p => p.UserId);

        // Por usuario
        var porUsuario = users.Select(u =>
        {
            var myRoles = userRoles.Where(ur => ur.UserId == u.Id).Select(ur => ur.RoleId).Distinct().ToList();
            var myAssignments = assignments
                .Where(a => myRoles.Contains(a.RoleId))
                .GroupBy(a => a.DocumentId)
                .Select(g => new { DocId = g.Key, Version = g.First().VersionActual })
                .ToList();
            var myProgresos = progresosByUser[u.Id].ToDictionary(p => p.DocumentId);
            var leidos = myAssignments.Count(a =>
                myProgresos.TryGetValue(a.DocId, out var p) && p.VersionLeida == a.Version);
            var total = myAssignments.Count;
            var cump = total > 0 ? Math.Round(leidos * 100.0 / total, 1) : 0;
            var roleNames = userRoles.Where(ur => ur.UserId == u.Id).Select(ur => ur.Role.Nombre).OrderBy(n => n).ToList();

            return new TrainingDashboardUserDto(
                u.Id, u.Nombre, u.Email, u.Area?.Nombre, roleNames, total, leidos, cump);
        })
        .OrderBy(u => u.Cumplimiento)
        .ThenBy(u => u.Nombre)
        .ToList();

        // Por área
        var porArea = porUsuario
            .Where(u => u.Area != null)
            .GroupBy(u => u.Area!)
            .Select(g => new TrainingDashboardRowDto(
                g.Key,
                g.Count(),
                g.Sum(x => x.Asignados),
                g.Sum(x => x.Leidos),
                g.Sum(x => x.Asignados) == 0 ? 0 :
                    Math.Round(g.Sum(x => x.Leidos) * 100.0 / g.Sum(x => x.Asignados), 1)))
            .OrderBy(r => r.Cumplimiento)
            .ToList();

        var totalAsign = porUsuario.Sum(u => u.Asignados);
        var totalLeidos = porUsuario.Sum(u => u.Leidos);
        var cumpGlobal = totalAsign > 0 ? Math.Round(totalLeidos * 100.0 / totalAsign, 1) : 0;

        return Ok(new TrainingDashboardDto(
            users.Count, totalAsign, totalLeidos, cumpGlobal,
            porArea, porUsuario));
    }
}
