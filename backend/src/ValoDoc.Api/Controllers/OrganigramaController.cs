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

        var documentCounts = await _db.DocumentRoles
            .AsNoTracking()
            .GroupBy(dr => dr.RoleId)
            .Select(g => new { RoleId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoleId, x => x.Count, ct);

        var roleProcessRows = await _db.DocumentRoles
            .AsNoTracking()
            .Where(dr =>
                dr.Document.MacroprocesoId != null ||
                dr.Document.ProcesoId != null ||
                dr.Document.SubprocesoId != null)
            .Select(dr => new
            {
                dr.RoleId,
                dr.DocumentId,
                dr.Document.MacroprocesoId,
                Macroproceso = dr.Document.Macroproceso != null ? dr.Document.Macroproceso.Nombre : null,
                dr.Document.ProcesoId,
                Proceso = dr.Document.Proceso != null ? dr.Document.Proceso.Nombre : null,
                dr.Document.SubprocesoId,
                Subproceso = dr.Document.Subproceso != null ? dr.Document.Subproceso.Nombre : null,
            })
            .ToListAsync(ct);

        var processesByRole = roleProcessRows
            .GroupBy(x => x.RoleId)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<OrgProcessLinkDto>)g
                    .GroupBy(x => new
                    {
                        x.MacroprocesoId,
                        x.Macroproceso,
                        x.ProcesoId,
                        x.Proceso,
                        x.SubprocesoId,
                        x.Subproceso,
                    })
                    .Select(pg => new OrgProcessLinkDto(
                        pg.Key.MacroprocesoId,
                        pg.Key.Macroproceso,
                        pg.Key.ProcesoId,
                        pg.Key.Proceso,
                        pg.Key.SubprocesoId,
                        pg.Key.Subproceso,
                        pg.Select(x => x.DocumentId).Distinct().Count()))
                    .OrderBy(x => x.Macroproceso ?? string.Empty)
                    .ThenBy(x => x.Proceso ?? string.Empty)
                    .ThenBy(x => x.Subproceso ?? string.Empty)
                    .ToList());

        var userCounts = await _db.UserRoles
            .AsNoTracking()
            .GroupBy(ur => ur.RoleId)
            .Select(g => new { RoleId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoleId, x => x.Count, ct);

        OrgUnitDto BuildRoleUnit(ValoDoc.Domain.Entities.Role r) =>
            new(r.Id, r.Nombre, "role",
                userCounts.TryGetValue(r.Id, out var users) ? users : 0,
                Array.Empty<OrgUnitDto>(),
                r.Descripcion,
                documentCounts.TryGetValue(r.Id, out var docs) ? docs : 0,
                processesByRole.TryGetValue(r.Id, out var processLinks)
                    ? processLinks
                    : Array.Empty<OrgProcessLinkDto>());

        IReadOnlyList<OrgProcessLinkDto> AggregateProcesses(IEnumerable<OrgUnitDto> roleUnits) =>
            roleUnits
                .SelectMany(r => r.Procesos ?? Array.Empty<OrgProcessLinkDto>())
                .GroupBy(x => new
                {
                    x.MacroprocesoId,
                    x.Macroproceso,
                    x.ProcesoId,
                    x.Proceso,
                    x.SubprocesoId,
                    x.Subproceso,
                })
                .Select(g => new OrgProcessLinkDto(
                    g.Key.MacroprocesoId,
                    g.Key.Macroproceso,
                    g.Key.ProcesoId,
                    g.Key.Proceso,
                    g.Key.SubprocesoId,
                    g.Key.Subproceso,
                    g.Sum(x => x.DocumentCount)))
                .OrderBy(x => x.Macroproceso ?? string.Empty)
                .ThenBy(x => x.Proceso ?? string.Empty)
                .ThenBy(x => x.Subproceso ?? string.Empty)
                .ToList();

        var rolesWithoutArea = roles
            .Where(r => r.AreaId is null)
            .Select(BuildRoleUnit)
            .ToList();

        var areaUnits = areas.Select(a =>
        {
            var areaRoles = roles
                .Where(r => r.AreaId == a.Id)
                .Select(BuildRoleUnit)
                .ToList();
            return new OrgUnitDto(
                a.Id,
                a.Nombre,
                "area",
                areaRoles.Count,
                areaRoles,
                DocumentCount: areaRoles.Sum(r => r.DocumentCount),
                Procesos: AggregateProcesses(areaRoles));
        }).ToList();

        var result = new List<OrgUnitDto>();
        result.AddRange(areaUnits);
        if (rolesWithoutArea.Count > 0)
        {
            result.Add(new OrgUnitDto(Guid.Empty, "Roles transversales", "group",
                rolesWithoutArea.Count,
                rolesWithoutArea,
                DocumentCount: rolesWithoutArea.Sum(r => r.DocumentCount),
                Procesos: AggregateProcesses(rolesWithoutArea)));
        }

        return Ok(result);
    }
}
