using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/roles")]
public class RolesController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public RolesController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RoleDto>>> List(CancellationToken ct)
    {
        var roles = await _db.Roles
            .AsNoTracking()
            .Include(r => r.Area)
            .OrderBy(r => r.Nombre)
            .Select(r => new RoleDto(
                r.Id, r.Nombre, r.Descripcion,
                r.Objetivo, r.Responsabilidades, r.Tareas, r.Controles, r.Competencias,
                r.ReportaA, r.VigenteDesde, r.VigenteHasta, r.AreaId,
                r.Area != null ? r.Area.Nombre : null,
                r.UserRoles.Count(),
                r.DocumentRoles.Count()))
            .ToListAsync(ct);
        return Ok(roles);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<RoleDto>> Get(Guid id, CancellationToken ct)
    {
        var role = await _db.Roles
            .AsNoTracking()
            .Include(r => r.Area)
            .Where(r => r.Id == id)
            .Select(r => new RoleDto(
                r.Id, r.Nombre, r.Descripcion,
                r.Objetivo, r.Responsabilidades, r.Tareas, r.Controles, r.Competencias,
                r.ReportaA, r.VigenteDesde, r.VigenteHasta, r.AreaId,
                r.Area != null ? r.Area.Nombre : null,
                r.UserRoles.Count(),
                r.DocumentRoles.Count()))
            .FirstOrDefaultAsync(ct);
        return role is null ? NotFound() : Ok(role);
    }

    [HttpPost]
    public async Task<ActionResult<RoleDto>> Create([FromBody] CreateRoleRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar perfiles y funciones.");

        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });

        var nombre = request.Nombre.Trim();
        if (await _db.Roles.AnyAsync(r => r.Nombre == nombre, ct))
            return Conflict(new { error = $"Ya existe un rol con el nombre {nombre}" });

        if (request.AreaId.HasValue && !await _db.Areas.AnyAsync(a => a.Id == request.AreaId.Value, ct))
            return BadRequest(new { error = "Área inválida" });

        var role = new Role
        {
            Id = Guid.NewGuid(),
            Nombre = nombre,
            Descripcion = request.Descripcion?.Trim(),
            Objetivo = request.Objetivo?.Trim(),
            Responsabilidades = request.Responsabilidades?.Trim(),
            Tareas = request.Tareas?.Trim(),
            Controles = request.Controles?.Trim(),
            Competencias = request.Competencias?.Trim(),
            ReportaA = request.ReportaA?.Trim(),
            VigenteDesde = request.VigenteDesde,
            VigenteHasta = request.VigenteHasta,
            AreaId = request.AreaId,
        };
        _db.Roles.Add(role);
        await _db.SaveChangesAsync(ct);

        await _db.Entry(role).Reference(r => r.Area).LoadAsync(ct);

        return CreatedAtAction(nameof(Get), new { id = role.Id },
            new RoleDto(role.Id, role.Nombre, role.Descripcion,
                role.Objetivo, role.Responsabilidades, role.Tareas, role.Controles,
                role.Competencias, role.ReportaA, role.VigenteDesde, role.VigenteHasta, role.AreaId,
                role.Area?.Nombre, 0, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateRoleRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar perfiles y funciones.");

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (role is null) return NotFound();

        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });

        var nombre = request.Nombre.Trim();
        if (nombre != role.Nombre && await _db.Roles.AnyAsync(r => r.Nombre == nombre, ct))
            return Conflict(new { error = $"Ya existe un rol con el nombre {nombre}" });

        if (request.AreaId.HasValue && !await _db.Areas.AnyAsync(a => a.Id == request.AreaId.Value, ct))
            return BadRequest(new { error = "Área inválida" });

        role.Nombre = nombre;
        role.Descripcion = request.Descripcion?.Trim();
        role.Objetivo = request.Objetivo?.Trim();
        role.Responsabilidades = request.Responsabilidades?.Trim();
        role.Tareas = request.Tareas?.Trim();
        role.Controles = request.Controles?.Trim();
        role.Competencias = request.Competencias?.Trim();
        role.ReportaA = request.ReportaA?.Trim();
        role.VigenteDesde = request.VigenteDesde;
        role.VigenteHasta = request.VigenteHasta;
        role.AreaId = request.AreaId;

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar perfiles y funciones.");

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (role is null) return NotFound();

        _db.Roles.Remove(role);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
