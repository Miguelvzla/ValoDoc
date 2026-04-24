using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/documentos/{documentId:guid}/roles")]
public class DocumentRolesController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AuditWriter _audit;
    private readonly AppAccessService _access;
    public DocumentRolesController(ValoDocDbContext db, AuditWriter audit, AppAccessService access)
    {
        _db = db;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentRoleDto>>> List(Guid documentId, CancellationToken ct)
    {
        if (!await _db.Documents.AnyAsync(d => d.Id == documentId, ct)) return NotFound();

        var items = await _db.DocumentRoles
            .AsNoTracking()
            .Include(dr => dr.Role)
            .Where(dr => dr.DocumentId == documentId)
            .OrderBy(dr => dr.Role.Nombre)
            .Select(dr => new DocumentRoleDto(dr.RoleId, dr.Role.Nombre, dr.Obligatorio))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPut]
    public async Task<IActionResult> Set(Guid documentId, [FromBody] SetDocumentRolesRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageDocumentFunctionAssignmentsAsync(ct))
            return _access.Forbidden("Solo Procesos, Capital Humano o Admin sistema pueden vincular documentación obligatoria a funciones.");

        if (!await _db.Documents.AnyAsync(d => d.Id == documentId, ct)) return NotFound();

        var validRoleIds = await _db.Roles
            .Where(r => request.Assignments.Select(a => a.RoleId).Contains(r.Id))
            .Select(r => r.Id)
            .ToListAsync(ct);

        var existing = await _db.DocumentRoles
            .Where(dr => dr.DocumentId == documentId)
            .ToListAsync(ct);

        _db.DocumentRoles.RemoveRange(existing);

        foreach (var a in request.Assignments.Where(x => validRoleIds.Contains(x.RoleId)).DistinctBy(x => x.RoleId))
        {
            _db.DocumentRoles.Add(new DocumentRole
            {
                DocumentId = documentId,
                RoleId = a.RoleId,
                Obligatorio = a.Obligatorio,
            });
        }

        await _audit.AddAsync(
            "capacitacion",
            "Funciones vinculadas al documento",
            documentId,
            $"{request.Assignments.Count} funciones",
            "DocumentRole",
            documentId.ToString(),
            ct);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
