using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly CurrentUserResolver _currentUser;

    public NotificationsController(ValoDocDbContext db, CurrentUserResolver currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<NotificationDto>>> List(
        [FromQuery] bool onlyUnread = false,
        [FromQuery] int limit = 20,
        CancellationToken ct = default)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var query = _db.Notifications
            .AsNoTracking()
            .Include(n => n.Document)
            .Where(n => n.UserId == user.Id);

        if (onlyUnread) query = query.Where(n => !n.Leida);

        var items = await query
            .OrderByDescending(n => n.FechaCreacion)
            .Take(Math.Clamp(limit, 1, 100))
            .Select(n => new NotificationDto(
                n.Id, n.Type, n.Mensaje,
                n.DocumentId,
                n.Document != null ? n.Document.Codigo : null,
                n.Document != null ? n.Document.Titulo : null,
                n.Leida, n.FechaCreacion))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("unread-count")]
    public async Task<ActionResult<int>> UnreadCount(CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var count = await _db.Notifications.CountAsync(n => n.UserId == user.Id && !n.Leida, ct);
        return Ok(count);
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == id && n.UserId == user.Id, ct);
        if (notification is null) return NotFound();

        if (!notification.Leida)
        {
            notification.Leida = true;
            notification.FechaLectura = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        var now = DateTimeOffset.UtcNow;
        await _db.Notifications
            .Where(n => n.UserId == user.Id && !n.Leida)
            .ExecuteUpdateAsync(s => s
                .SetProperty(n => n.Leida, true)
                .SetProperty(n => n.FechaLectura, now), ct);

        return NoContent();
    }
}
