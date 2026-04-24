using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Entities;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/macroprocesos")]
public class MacroprocesosController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public MacroprocesosController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar macroprocesos.");

        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        var nombre = request.Nombre.Trim();
        if (await _db.Macroprocesos.AnyAsync(m => m.Nombre == nombre, ct))
            return Conflict(new { error = $"Ya existe un macroproceso {nombre}" });

        var entity = new Macroproceso { Id = Guid.NewGuid(), Nombre = nombre };
        _db.Macroprocesos.Add(entity);
        await _db.SaveChangesAsync(ct);
        return Ok(new { entity.Id, entity.Nombre });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar macroprocesos.");

        var m = await _db.Macroprocesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (m is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        var nombre = request.Nombre.Trim();
        if (nombre != m.Nombre && await _db.Macroprocesos.AnyAsync(x => x.Nombre == nombre, ct))
            return Conflict(new { error = "Nombre duplicado" });
        m.Nombre = nombre;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar macroprocesos.");

        var m = await _db.Macroprocesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (m is null) return NotFound();

        var procCount = await _db.Procesos.CountAsync(p => p.MacroprocesoId == id, ct);
        var docCount = await _db.Documents.CountAsync(d => d.MacroprocesoId == id, ct);
        if (procCount > 0)
            return Conflict(new { error = $"Tiene {procCount} procesos hijos. Eliminá primero los procesos." });
        if (docCount > 0)
            return Conflict(new { error = $"Hay {docCount} documentos asociados. Reasigná primero." });

        _db.Macroprocesos.Remove(m);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("{macroId:guid}/procesos")]
    public async Task<IActionResult> CreateProceso(Guid macroId, [FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar procesos.");

        if (!await _db.Macroprocesos.AnyAsync(m => m.Id == macroId, ct)) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        var p = new Proceso { Id = Guid.NewGuid(), Nombre = request.Nombre.Trim(), MacroprocesoId = macroId };
        _db.Procesos.Add(p);
        await _db.SaveChangesAsync(ct);
        return Ok(new { p.Id, p.Nombre, p.MacroprocesoId });
    }
}

[ApiController]
[Route("api/procesos")]
public class ProcesosController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public ProcesosController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar procesos.");

        var p = await _db.Procesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        p.Nombre = request.Nombre.Trim();
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar procesos.");

        var p = await _db.Procesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return NotFound();

        var subCount = await _db.Subprocesos.CountAsync(s => s.ProcesoId == id, ct);
        var docCount = await _db.Documents.CountAsync(d => d.ProcesoId == id, ct);
        if (subCount > 0)
            return Conflict(new { error = $"Tiene {subCount} subprocesos hijos. Eliminá primero los subprocesos." });
        if (docCount > 0)
            return Conflict(new { error = $"Hay {docCount} documentos asociados." });

        _db.Procesos.Remove(p);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("{procesoId:guid}/subprocesos")]
    public async Task<IActionResult> CreateSubproceso(Guid procesoId, [FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar subprocesos.");

        if (!await _db.Procesos.AnyAsync(p => p.Id == procesoId, ct)) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        var s = new Subproceso { Id = Guid.NewGuid(), Nombre = request.Nombre.Trim(), ProcesoId = procesoId };
        _db.Subprocesos.Add(s);
        await _db.SaveChangesAsync(ct);
        return Ok(new { s.Id, s.Nombre, s.ProcesoId });
    }
}

[ApiController]
[Route("api/subprocesos")]
public class SubprocesosController : ControllerBase
{
    private readonly ValoDocDbContext _db;
    private readonly AppAccessService _access;
    public SubprocesosController(ValoDocDbContext db, AppAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ProcessNameRequest request, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar subprocesos.");

        var s = await _db.Subprocesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (s is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { error = "Nombre requerido" });
        s.Nombre = request.Nombre.Trim();
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!await _access.CanManageProcessesAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden administrar subprocesos.");

        var s = await _db.Subprocesos.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (s is null) return NotFound();

        var docCount = await _db.Documents.CountAsync(d => d.SubprocesoId == id, ct);
        if (docCount > 0)
            return Conflict(new { error = $"Hay {docCount} documentos asociados." });

        _db.Subprocesos.Remove(s);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
