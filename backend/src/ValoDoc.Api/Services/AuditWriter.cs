using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Services;

public class AuditWriter
{
    private readonly ValoDocDbContext _db;
    private readonly CurrentUserResolver _currentUser;

    public AuditWriter(ValoDocDbContext db, CurrentUserResolver currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task AddAsync(
        string category,
        string action,
        Guid? documentId = null,
        string? detail = null,
        string? entityType = null,
        string? entityId = null,
        CancellationToken ct = default)
    {
        var user = await _currentUser.GetAsync(ct);
        _db.AuditEvents.Add(new AuditEvent
        {
            Id = Guid.NewGuid(),
            DocumentId = documentId,
            UserId = user?.Id,
            Actor = user?.Nombre ?? user?.Email ?? "system",
            Category = category,
            Action = action,
            Detail = detail,
            EntityType = entityType,
            EntityId = entityId,
            Fecha = DateTimeOffset.UtcNow,
        });
    }
}
