using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/roles")]
public class RolesController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    public RolesController(ValoDocDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RoleDto>>> List(CancellationToken ct)
    {
        var roles = await _db.Roles
            .AsNoTracking()
            .Include(r => r.Area)
            .OrderBy(r => r.Nombre)
            .Select(r => new RoleDto(
                r.Id, r.Nombre, r.Descripcion, r.AreaId,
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
                r.Id, r.Nombre, r.Descripcion, r.AreaId,
                r.Area != null ? r.Area.Nombre : null,
                r.UserRoles.Count(),
                r.DocumentRoles.Count()))
            .FirstOrDefaultAsync(ct);
        return role is null ? NotFound() : Ok(role);
    }

    [HttpPost]
    public async Task<ActionResult<RoleDto>> Create([FromBody] CreateRoleRequest request, CancellationToken ct)
    {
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
            AreaId = request.AreaId,
        };
        _db.Roles.Add(role);
        await _db.SaveChangesAsync(ct);

        await _db.Entry(role).Reference(r => r.Area).LoadAsync(ct);

        return CreatedAtAction(nameof(Get), new { id = role.Id },
            new RoleDto(role.Id, role.Nombre, role.Descripcion, role.AreaId,
                role.Area?.Nombre, 0, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateRoleRequest request, CancellationToken ct)
    {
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
        role.AreaId = request.AreaId;

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (role is null) return NotFound();

        _db.Roles.Remove(role);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
