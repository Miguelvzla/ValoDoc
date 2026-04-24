using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public AdminController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet("overview")]
    public async Task<ActionResult<AdminOverviewDto>> Overview(CancellationToken ct)
    {
        if (!await _access.CanManageHumanCapitalAsync(ct))
            return _access.Forbidden("Solo Capital Humano o Admin sistema pueden ver esta administración.");

        var users = await _db.Users.CountAsync(ct);
        var roles = await _db.Roles.CountAsync(ct);
        var areas = await _db.Areas.CountAsync(ct);
        var docs = await _db.Documents.CountAsync(ct);
        var docsVigentes = await _db.Documents.CountAsync(d => d.Estado == DocumentStatus.Approved, ct);
        var assignments = await _db.DocumentRoles.CountAsync(ct);

        var usersWithRole = await _db.UserRoles.Select(ur => ur.UserId).Distinct().CountAsync(ct);
        var usersWithoutRole = users - usersWithRole;

        return Ok(new AdminOverviewDto(
            users, roles, areas, docs, docsVigentes,
            assignments, usersWithoutRole));
    }
}
