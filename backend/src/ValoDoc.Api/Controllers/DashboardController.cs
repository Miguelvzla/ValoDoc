using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    public DashboardController(ValoDocDbContext db) => _db = db;

    [HttpGet("stats")]
    public async Task<ActionResult<DashboardStatsDto>> Stats(CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var in30Days = now.AddDays(30);

        var totals = await _db.Documents
            .GroupBy(d => d.Estado)
            .Select(g => new { Estado = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        int Get(DocumentStatus s) => totals.FirstOrDefault(t => t.Estado == s)?.Count ?? 0;
        var vigentes = Get(DocumentStatus.Approved);
        var revision = Get(DocumentStatus.Review);
        var pendientes = Get(DocumentStatus.Draft) + Get(DocumentStatus.Pending);
        var obsoletos = Get(DocumentStatus.Obsolete);
        var total = vigentes + revision + pendientes + obsoletos;

        var porVencer = await _db.Documents
            .CountAsync(d =>
                d.Estado == DocumentStatus.Approved &&
                d.ProximaRevision != null &&
                d.ProximaRevision > now &&
                d.ProximaRevision <= in30Days, ct);

        var vencidos = await _db.Documents
            .CountAsync(d =>
                d.Estado == DocumentStatus.Approved &&
                d.ProximaRevision != null &&
                d.ProximaRevision <= now, ct);

        var proximasRaw = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Where(d =>
                d.Estado == DocumentStatus.Approved &&
                d.ProximaRevision != null &&
                d.ProximaRevision <= in30Days)
            .OrderBy(d => d.ProximaRevision)
            .Take(10)
            .Select(d => new { d.Id, d.Codigo, d.Titulo, Area = d.Area.Nombre, d.ProximaRevision })
            .ToListAsync(ct);

        var proximas = proximasRaw
            .Where(d => d.ProximaRevision.HasValue)
            .Select(d => new ExpirationAlertDto(
                d.Id, d.Codigo, d.Titulo, d.Area,
                d.ProximaRevision!.Value,
                (int)Math.Floor((d.ProximaRevision.Value - now).TotalDays)))
            .ToList();

        double cumplimiento = total > 0 ? Math.Round((vigentes * 100.0) / total, 1) : 0;

        return Ok(new DashboardStatsDto(
            vigentes, revision, pendientes, obsoletos,
            porVencer, vencidos, cumplimiento, proximas));
    }
}
