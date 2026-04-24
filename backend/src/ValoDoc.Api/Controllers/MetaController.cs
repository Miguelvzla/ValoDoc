using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/meta")]
public class MetaController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    public MetaController(ValoDocDbContext db) => _db = db;

    [HttpGet("areas")]
    public async Task<IActionResult> Areas(CancellationToken ct) =>
        Ok(await _db.Areas.OrderBy(a => a.Nombre).Select(a => new { a.Id, a.Nombre }).ToListAsync(ct));

    [HttpGet("usuarios")]
    public async Task<IActionResult> Users(CancellationToken ct) =>
        Ok(await _db.Users.OrderBy(u => u.Nombre).Select(u => new { u.Id, u.Nombre, u.Email }).ToListAsync(ct));

    [HttpGet("macroprocesos")]
    public async Task<IActionResult> Macro(CancellationToken ct) =>
        Ok(await _db.Macroprocesos
            .OrderBy(m => m.Nombre)
            .Select(m => new
            {
                m.Id,
                m.Nombre,
                Procesos = m.Procesos.OrderBy(p => p.Nombre).Select(p => new
                {
                    p.Id,
                    p.Nombre,
                    Subprocesos = p.Subprocesos.OrderBy(s => s.Nombre).Select(s => new { s.Id, s.Nombre })
                })
            })
            .ToListAsync(ct));

    [HttpGet("productos")]
    public async Task<IActionResult> Productos(CancellationToken ct) =>
        Ok(await _db.Productos
            .Where(p => p.Activo)
            .OrderBy(p => p.Nombre)
            .Select(p => new { p.Id, p.Nombre, p.Descripcion })
            .ToListAsync(ct));
}
