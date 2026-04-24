using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/areas")]
public class AreasController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public AreasController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AreaDetailDto>>> List(CancellationToken ct)
    {
        var areas = await _db.Areas
            .AsNoTracking()
            .OrderBy(a => a.Nombre)
            .Select(a => new AreaDetailDto(
                a.Id,
                a.Nombre,
                _db.Users.Count(u => u.AreaId == a.Id),
                _db.Documents.Count(d => d.AreaId == a.Id),
                _db.Roles.Count(r => r.AreaId == a.Id)))
            .ToListAsync(ct);
        return Ok(areas);
    }

    [HttpPost]
    public async Task<ActionResult<AreaDetailDto>> Create([FromBody] CreateAreaRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar la estructura organizacional.");

        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        var nombre = request.Nombre.Trim();
        if (await _db.Areas.AnyAsync(a => a.Nombre == nombre, ct))
            return Conflict(new { error = $"Ya existe un área con el nombre {nombre}" });

        var area = new Area { Id = Guid.NewGuid(), Nombre = nombre };
        _db.Areas.Add(area);
        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(List), new AreaDetailDto(area.Id, area.Nombre, 0, 0, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CreateAreaRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar la estructura organizacional.");

        var area = await _db.Areas.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (area is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });

        var nombre = request.Nombre.Trim();
        if (nombre != area.Nombre && await _db.Areas.AnyAsync(a => a.Nombre == nombre, ct))
            return Conflict(new { error = $"Ya existe un área con el nombre {nombre}" });

        area.Nombre = nombre;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar la estructura organizacional.");

        var area = await _db.Areas.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (area is null) return NotFound();

        var userCount = await _db.Users.CountAsync(u => u.AreaId == id, ct);
        var docCount = await _db.Documents.CountAsync(d => d.AreaId == id, ct);
        if (userCount > 0 || docCount > 0)
        {
            return Conflict(new
            {
                error = $"No se puede eliminar: tiene {userCount} usuarios y {docCount} documentos asociados. Reasigná primero."
            });
        }

        _db.Areas.Remove(area);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
