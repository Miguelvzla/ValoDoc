using Microsoft.EntityFrameworkCore;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Services;

/// <summary>
/// Mock: resuelve el usuario actual por header X-User-Email.
/// En producción se reemplaza por lectura del JWT emitido por Keycloak.
/// </summary>
public class CurrentUserResolver
{
    private const string DefaultEmail = "miguel.ruggeri@valo.bank";
    private readonly ValoDocDbContext _db;
    private readonly IHttpContextAccessor _http;

    public CurrentUserResolver(ValoDocDbContext db, IHttpContextAccessor http)
    {
        _db = db;
        _http = http;
    }

    public async Task<User?> GetAsync(CancellationToken ct = default)
    {
        var email = _http.HttpContext?.Request.Headers["X-User-Email"].FirstOrDefault() ?? DefaultEmail;
        return await _db.Users.Include(u => u.Area).FirstOrDefaultAsync(u => u.Email == email, ct);
    }
}
