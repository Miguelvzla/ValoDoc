using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Services;

public class AppAccessService
{
    private readonly ValoDocDbContext _db;
    private readonly CurrentUserResolver _currentUser;
    private readonly IHttpContextAccessor _http;

    public AppAccessService(
        ValoDocDbContext db,
        CurrentUserResolver currentUser,
        IHttpContextAccessor http)
    {
        _db = db;
        _currentUser = currentUser;
        _http = http;
    }

    public ObjectResult Forbidden(string message) =>
        new(new { error = message }) { StatusCode = StatusCodes.Status403Forbidden };

    public async Task<bool> CanManageDocumentsAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.Procesos);

    public async Task<bool> CanManageProcessesAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.Procesos);

    public async Task<bool> CanManageHumanCapitalAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.CapitalHumano);

    public async Task<bool> CanManageDocumentFunctionAssignmentsAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.Procesos, AppProfile.CapitalHumano);

    public async Task<bool> CanViewAuditAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.Procesos, AppProfile.Auditoria);

    public async Task<bool> CanViewTrainingDashboardAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.CapitalHumano, AppProfile.Auditoria);

    public async Task<bool> CanRunOperationalAiAsync(CancellationToken ct) =>
        await HasAnyProfileAsync(ct, AppProfile.AdminSistema, AppProfile.Procesos);

    public async Task<bool> CanDecideApprovalAsync(Guid approvalAreaId, Guid? assignedUserId, CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return false;
        if (await HasAnyProfileAsync(ct, AppProfile.AdminSistema)) return true;
        if (assignedUserId.HasValue && assignedUserId.Value == user.Id) return true;
        return user.AreaId.HasValue && user.AreaId.Value == approvalAreaId;
    }

    private async Task<bool> HasAnyProfileAsync(CancellationToken ct, params AppProfile[] profiles)
    {
        var current = await ResolveCurrentProfileAsync(ct);
        return profiles.Any(p => p switch
        {
            AppProfile.AdminSistema => current.AdminSistema,
            AppProfile.Procesos => current.Procesos,
            AppProfile.CapitalHumano => current.CapitalHumano,
            AppProfile.Auditoria => current.Auditoria,
            _ => false,
        });
    }

    private async Task<ResolvedAccessProfile> ResolveCurrentProfileAsync(CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        if (user is not null)
        {
            if (!string.IsNullOrWhiteSpace(user.Area?.Nombre))
                names.Add(user.Area.Nombre);

            var dbRoles = await _db.UserRoles
                .AsNoTracking()
                .Include(ur => ur.Role)
                .Where(ur => ur.UserId == user.Id)
                .Select(ur => ur.Role.Nombre)
                .ToListAsync(ct);

            foreach (var role in dbRoles)
                names.Add(role);
        }

        var claims = _http.HttpContext?.User?.Claims ?? [];
        foreach (var claim in claims)
        {
            if (claim.Type.Contains("role", StringComparison.OrdinalIgnoreCase) ||
                claim.Type.EndsWith("/role", StringComparison.OrdinalIgnoreCase))
            {
                names.Add(claim.Value);
            }
        }

        var normalized = names.Select(Normalize).ToHashSet(StringComparer.OrdinalIgnoreCase);

        return new ResolvedAccessProfile(
            AdminSistema: normalized.Overlaps(["administrador", "admin", "admin sistema", "administrador de sistemas"]),
            Procesos: normalized.Overlaps(["procesos", "especialista de procesos"]),
            CapitalHumano: normalized.Overlaps(["capital humano", "capital_humano", "especialista de capital humano"]),
            Auditoria: normalized.Overlaps(["auditoria", "auditoria interna", "auditor", "auditor interno"]));
    }

    private static string Normalize(string value)
    {
        var normalized = value.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normalized.Length);
        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                sb.Append(ch);
        }
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    private enum AppProfile
    {
        AdminSistema,
        Procesos,
        CapitalHumano,
        Auditoria,
    }

    private sealed record ResolvedAccessProfile(
        bool AdminSistema,
        bool Procesos,
        bool CapitalHumano,
        bool Auditoria);
}
