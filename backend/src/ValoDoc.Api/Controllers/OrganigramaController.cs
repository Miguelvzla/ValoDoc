using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/organigrama")]
public class OrganigramaController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    public OrganigramaController(ValoDocDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrgUnitDto>>> Tree(CancellationToken ct)
    {
        var areas = await _db.Areas
            .AsNoTracking()
            .OrderBy(a => a.Nombre)
            .ToListAsync(ct);

        var roles = await _db.Roles
            .AsNoTracking()
            .OrderBy(r => r.Nombre)
            .ToListAsync(ct);

        var userCounts = await _db.UserRoles
            .AsNoTracking()
            .GroupBy(ur => ur.RoleId)
            .Select(g => new { RoleId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoleId, x => x.Count, ct);

        var rolesWithoutArea = roles
            .Where(r => r.AreaId is null)
            .Select(r => new OrgUnitDto(r.Id, r.Nombre, "role",
                userCounts.TryGetValue(r.Id, out var c) ? c : 0,
                new List<OrgUnitDto>()))
            .ToList();

        var areaUnits = areas.Select(a =>
        {
            var areaRoles = roles
                .Where(r => r.AreaId == a.Id)
                .Select(r => new OrgUnitDto(r.Id, r.Nombre, "role",
                    userCounts.TryGetValue(r.Id, out var c) ? c : 0,
                    new List<OrgUnitDto>()))
                .ToList();
            return new OrgUnitDto(a.Id, a.Nombre, "area", areaRoles.Count, areaRoles);
        }).ToList();

        var result = new List<OrgUnitDto>();
        result.AddRange(areaUnits);
        if (rolesWithoutArea.Count > 0)
        {
            result.Add(new OrgUnitDto(Guid.Empty, "Roles transversales", "group",
                rolesWithoutArea.Count, rolesWithoutArea));
        }

        return Ok(result);
    }
}
