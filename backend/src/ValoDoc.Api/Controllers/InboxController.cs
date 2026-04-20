using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/inbox")]
public class InboxController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly CurrentUserResolver _currentUser;

    public InboxController(ValoDocDbContext db, CurrentUserResolver currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet("me")]
    public async Task<ActionResult<IReadOnlyList<InboxItemDto>>> MyInbox(CancellationToken ct)
    {
        var user = await _currentUser.GetAsync(ct);
        if (user is null) return Unauthorized();

        // Aprobaciones pendientes para el área del usuario actual
        // (o asignadas específicamente al usuario)
        var query = _db.DocumentApprovals
            .AsNoTracking()
            .Include(a => a.Document)
                .ThenInclude(d => d.Owner)
            .Include(a => a.Document)
                .ThenInclude(d => d.Area)
            .Where(a => a.Estado == ApprovalStatus.Pendiente);

        if (user.AreaId.HasValue)
        {
            query = query.Where(a => a.AreaId == user.AreaId.Value || a.UsuarioId == user.Id);
        }
        else
        {
            query = query.Where(a => a.UsuarioId == user.Id);
        }

        var items = await query
            .OrderBy(a => a.Orden)
            .ThenByDescending(a => a.Document.UltimaModificacion)
            .Select(a => new InboxItemDto(
                a.Id,
                a.DocumentId,
                a.Document.Codigo,
                a.Document.Titulo,
                a.Document.Tipo,
                a.Document.Area.Nombre,
                a.Document.Owner.Nombre,
                a.Document.VersionActual,
                a.Orden,
                a.Document.UltimaModificacion))
            .ToListAsync(ct);

        return Ok(items);
    }
}
