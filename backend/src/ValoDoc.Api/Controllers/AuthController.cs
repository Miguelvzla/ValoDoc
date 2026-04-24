using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

/// <summary>
/// MOCK de autenticación. En producción se reemplaza por validación OIDC contra Keycloak.
/// </summary>
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    public AuthController(ValoDocDbContext db) => _db = db;

    private const string DefaultEmail = "miguel.ruggeri@valo.bank";

    [HttpPost("login")]
    public async Task<ActionResult<MockLoginResponse>> Login(
        [FromBody] MockLoginRequest? request,
        CancellationToken ct)
    {
        var email = request?.Email ?? DefaultEmail;
        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Area)
            .FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null) return NotFound(new { error = $"Usuario {email} no existe" });

        var roles = await GetRoleNamesAsync(user.Id, ct);
        var dto = new CurrentUserDto(
            user.Id, user.Nombre, user.Email,
            user.Area?.Nombre,
            roles);

        // Token mock — en prod será JWT firmado por Keycloak
        var token = $"mock.{Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(user.Id.ToString()))}";
        return Ok(new MockLoginResponse(token, dto));
    }

    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserDto>> Me(CancellationToken ct)
    {
        // Mock: resolvemos usuario por header X-User-Email o default
        var email = Request.Headers["X-User-Email"].FirstOrDefault() ?? DefaultEmail;
        var user = await _db.Users
            .AsNoTracking()
            .Include(u => u.Area)
            .FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null) return Unauthorized();

        var roles = await GetRoleNamesAsync(user.Id, ct);
        return Ok(new CurrentUserDto(
            user.Id, user.Nombre, user.Email,
            user.Area?.Nombre,
            roles));
    }

    private async Task<IReadOnlyList<string>> GetRoleNamesAsync(Guid userId, CancellationToken ct)
    {
        var roles = await _db.UserRoles
            .AsNoTracking()
            .Where(ur => ur.UserId == userId)
            .Include(ur => ur.Role)
            .OrderBy(ur => ur.Role.Nombre)
            .Select(ur => ur.Role.Nombre)
            .ToListAsync(ct);

        return roles;
    }
}
