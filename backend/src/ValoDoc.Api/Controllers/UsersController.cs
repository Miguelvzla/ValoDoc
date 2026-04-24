using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public UsersController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserWithRolesDto>>> List(CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar usuarios y funciones.");

        var users = await _db.Users
            .AsNoTracking()
            .Include(u => u.Area)
            .OrderBy(u => u.Nombre)
            .ToListAsync(ct);

        var userRoles = await _db.UserRoles
            .AsNoTracking()
            .Include(ur => ur.Role)
            .ToListAsync(ct);

        var rolesByUser = userRoles
            .GroupBy(ur => ur.UserId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(ur => new RoleRef(ur.RoleId, ur.Role.Nombre))
                      .OrderBy(r => r.Nombre)
                      .ToList());

        var result = users
            .Select(u => new UserWithRolesDto(
                u.Id, u.Nombre, u.Email,
                u.Area?.Nombre, u.AreaId,
                rolesByUser.TryGetValue(u.Id, out var rs)
                    ? (IReadOnlyList<RoleRef>)rs
                    : []))
            .ToList();

        return Ok(result);
    }

    [HttpPut("{id:guid}/roles")]
    public async Task<IActionResult> SetRoles(Guid id, [FromBody] SetUserRolesRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden administrar usuarios y funciones.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        var validRoleIds = await _db.Roles
            .Where(r => request.RoleIds.Contains(r.Id))
            .Select(r => r.Id)
            .ToListAsync(ct);

        var existing = await _db.UserRoles
            .Where(ur => ur.UserId == id)
            .ToListAsync(ct);

        _db.UserRoles.RemoveRange(existing);

        foreach (var rid in validRoleIds.Distinct())
        {
            _db.UserRoles.Add(new UserRole { UserId = id, RoleId = rid });
        }

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
