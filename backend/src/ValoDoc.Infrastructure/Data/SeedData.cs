using Microsoft.EntityFrameworkCore;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;

namespace ValoDoc.Infrastructure.Data;

public static class SeedData
{
    public static async Task SeedAsync(ValoDocDbContext db, CancellationToken ct = default)
    {
        await db.Database.MigrateAsync(ct);

        if (await db.Documents.AnyAsync(ct)) return;

        // ---- Areas ----
        var areas = new[]
        {
            new Area { Id = Guid.NewGuid(), Nombre = "Riesgo de Crédito" },
            new Area { Id = Guid.NewGuid(), Nombre = "Cumplimiento" },
            new Area { Id = Guid.NewGuid(), Nombre = "Operaciones" },
            new Area { Id = Guid.NewGuid(), Nombre = "Tecnología" },
            new Area { Id = Guid.NewGuid(), Nombre = "Tesorería" },
            new Area { Id = Guid.NewGuid(), Nombre = "Capital Humano" },
            new Area { Id = Guid.NewGuid(), Nombre = "Seguridad" },
            new Area { Id = Guid.NewGuid(), Nombre = "Legales" },
            new Area { Id = Guid.NewGuid(), Nombre = "Auditoría Interna" },
        };
        db.Areas.AddRange(areas);

        // ---- Users ----
        Area findArea(string n) => areas.First(a => a.Nombre == n);
        var users = new[]
        {
            new User { Id = Guid.NewGuid(), Nombre = "M. Fernández", Email = "m.fernandez@valo.bank", AreaId = findArea("Riesgo de Crédito").Id },
            new User { Id = Guid.NewGuid(), Nombre = "J. Álvarez", Email = "j.alvarez@valo.bank", AreaId = findArea("Cumplimiento").Id },
            new User { Id = Guid.NewGuid(), Nombre = "C. Romero", Email = "c.romero@valo.bank", AreaId = findArea("Operaciones").Id },
            new User { Id = Guid.NewGuid(), Nombre = "L. Pereyra", Email = "l.pereyra@valo.bank", AreaId = findArea("Tecnología").Id },
            new User { Id = Guid.NewGuid(), Nombre = "S. Martínez", Email = "s.martinez@valo.bank", AreaId = findArea("Capital Humano").Id },
            new User { Id = Guid.NewGuid(), Nombre = "D. López", Email = "d.lopez@valo.bank", AreaId = findArea("Tesorería").Id },
            new User { Id = Guid.NewGuid(), Nombre = "R. Giménez", Email = "r.gimenez@valo.bank", AreaId = findArea("Seguridad").Id },
            new User { Id = Guid.NewGuid(), Nombre = "Miguel Ruggeri", Email = "miguel.ruggeri@valo.bank", AreaId = findArea("Tecnología").Id },
        };
        db.Users.AddRange(users);

        // ---- Procesos ----
        var mpCredito = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Crédito" };
        var mpOperaciones = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Operaciones Bancarias" };
        var mpCumplimiento = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Cumplimiento Normativo" };
        var mpFinanzas = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Finanzas" };
        var mpTec = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Tecnología" };
        var mpRRHH = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Gestión de Personas" };
        var mpCiber = new Macroproceso { Id = Guid.NewGuid(), Nombre = "Ciberseguridad" };
        db.Macroprocesos.AddRange(mpCredito, mpOperaciones, mpCumplimiento, mpFinanzas, mpTec, mpRRHH, mpCiber);

        var pOriginacion = new Proceso { Id = Guid.NewGuid(), Nombre = "Originación", MacroprocesoId = mpCredito.Id };
        var pPLA = new Proceso { Id = Guid.NewGuid(), Nombre = "PLA/FT", MacroprocesoId = mpCumplimiento.Id };
        var pCuentas = new Proceso { Id = Guid.NewGuid(), Nombre = "Cuentas", MacroprocesoId = mpOperaciones.Id };
        var pCore = new Proceso { Id = Guid.NewGuid(), Nombre = "Core Bancario", MacroprocesoId = mpTec.Id };
        var pIncorp = new Proceso { Id = Guid.NewGuid(), Nombre = "Incorporación", MacroprocesoId = mpRRHH.Id };
        var pPagos = new Proceso { Id = Guid.NewGuid(), Nombre = "Pagos", MacroprocesoId = mpOperaciones.Id };
        var pTesoreria = new Proceso { Id = Guid.NewGuid(), Nombre = "Tesorería", MacroprocesoId = mpFinanzas.Id };
        var pGobSeg = new Proceso { Id = Guid.NewGuid(), Nombre = "Gobierno de Seguridad", MacroprocesoId = mpCiber.Id };
        db.Procesos.AddRange(pOriginacion, pPLA, pCuentas, pCore, pIncorp, pPagos, pTesoreria, pGobSeg);

        var subs = new[]
        {
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Evaluación crediticia", ProcesoId = pOriginacion.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Monitoreo de operaciones", ProcesoId = pPLA.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Alta de clientes", ProcesoId = pCuentas.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Operación diaria", ProcesoId = pCore.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Primera semana", ProcesoId = pIncorp.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Acreditaciones masivas", ProcesoId = pPagos.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Cierre diario", ProcesoId = pTesoreria.Id },
            new Subproceso { Id = Guid.NewGuid(), Nombre = "Políticas y normas", ProcesoId = pGobSeg.Id },
        };
        db.Subprocesos.AddRange(subs);

        // ---- Documents (POC — uno por tipo) ----
        User findUser(string n) => users.First(u => u.Nombre == n);
        var now = DateTimeOffset.UtcNow;

        var docs = new List<Document>
        {
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "PRO-CRED-001",
                Titulo = "Otorgamiento de préstamos personales",
                Tipo = DocumentType.Procedimiento,
                Estado = DocumentStatus.Approved,
                AreaId = findArea("Riesgo de Crédito").Id,
                OwnerId = findUser("M. Fernández").Id,
                MacroprocesoId = mpCredito.Id,
                ProcesoId = pOriginacion.Id,
                SubprocesoId = subs[0].Id,
                VersionActual = "3.2",
                Confidencial = false,
                FechaAprobacion = new DateTimeOffset(2026, 1, 15, 0, 0, 0, TimeSpan.Zero),
                FechaVigencia = new DateTimeOffset(2026, 1, 15, 0, 0, 0, TimeSpan.Zero),
                ProximaRevision = new DateTimeOffset(2027, 1, 15, 0, 0, 0, TimeSpan.Zero),
                FechaCreacion = now.AddYears(-2),
                UltimaModificacion = new DateTimeOffset(2026, 1, 15, 0, 0, 0, TimeSpan.Zero),
            },
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "POL-COMP-014",
                Titulo = "Política de prevención de lavado de activos",
                Tipo = DocumentType.Politica,
                Estado = DocumentStatus.Review,
                AreaId = findArea("Cumplimiento").Id,
                OwnerId = findUser("J. Álvarez").Id,
                MacroprocesoId = mpCumplimiento.Id,
                ProcesoId = pPLA.Id,
                SubprocesoId = subs[1].Id,
                VersionActual = "5.0",
                Confidencial = true,
                FechaAprobacion = new DateTimeOffset(2025, 6, 20, 0, 0, 0, TimeSpan.Zero),
                FechaVigencia = new DateTimeOffset(2025, 6, 20, 0, 0, 0, TimeSpan.Zero),
                ProximaRevision = new DateTimeOffset(2026, 6, 20, 0, 0, 0, TimeSpan.Zero),
                FechaCreacion = now.AddYears(-3),
                UltimaModificacion = new DateTimeOffset(2026, 4, 12, 0, 0, 0, TimeSpan.Zero),
            },
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "NOR-OP-102",
                Titulo = "Norma operativa de apertura de cuentas",
                Tipo = DocumentType.Norma,
                Estado = DocumentStatus.Pending,
                AreaId = findArea("Operaciones").Id,
                OwnerId = findUser("C. Romero").Id,
                MacroprocesoId = mpOperaciones.Id,
                ProcesoId = pCuentas.Id,
                SubprocesoId = subs[2].Id,
                VersionActual = "2.1",
                Confidencial = false,
                FechaCreacion = now.AddMonths(-1),
                UltimaModificacion = new DateTimeOffset(2026, 4, 18, 0, 0, 0, TimeSpan.Zero),
            },
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "MAN-TEC-045",
                Titulo = "Manual de uso del core bancario",
                Tipo = DocumentType.Manual,
                Estado = DocumentStatus.Approved,
                AreaId = findArea("Tecnología").Id,
                OwnerId = findUser("L. Pereyra").Id,
                MacroprocesoId = mpTec.Id,
                ProcesoId = pCore.Id,
                SubprocesoId = subs[3].Id,
                VersionActual = "7.3",
                Confidencial = false,
                FechaAprobacion = new DateTimeOffset(2025, 11, 30, 0, 0, 0, TimeSpan.Zero),
                FechaVigencia = new DateTimeOffset(2025, 11, 30, 0, 0, 0, TimeSpan.Zero),
                ProximaRevision = new DateTimeOffset(2026, 11, 30, 0, 0, 0, TimeSpan.Zero),
                FechaCreacion = now.AddYears(-4),
                UltimaModificacion = new DateTimeOffset(2025, 11, 30, 0, 0, 0, TimeSpan.Zero),
            },
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "INS-RH-029",
                Titulo = "Instructivo de onboarding de colaboradores",
                Tipo = DocumentType.Instructivo,
                Estado = DocumentStatus.Approved,
                AreaId = findArea("Capital Humano").Id,
                OwnerId = findUser("S. Martínez").Id,
                MacroprocesoId = mpRRHH.Id,
                ProcesoId = pIncorp.Id,
                SubprocesoId = subs[4].Id,
                VersionActual = "4.0",
                Confidencial = false,
                FechaAprobacion = new DateTimeOffset(2026, 2, 28, 0, 0, 0, TimeSpan.Zero),
                FechaVigencia = new DateTimeOffset(2026, 2, 28, 0, 0, 0, TimeSpan.Zero),
                ProximaRevision = new DateTimeOffset(2027, 2, 28, 0, 0, 0, TimeSpan.Zero),
                FechaCreacion = now.AddYears(-1),
                UltimaModificacion = new DateTimeOffset(2026, 2, 28, 0, 0, 0, TimeSpan.Zero),
            },
            new Document
            {
                Id = Guid.NewGuid(),
                Codigo = "DIA-OP-007",
                Titulo = "Diagrama de flujo — Acreditación de sueldos",
                Tipo = DocumentType.Diagrama,
                Estado = DocumentStatus.Obsolete,
                AreaId = findArea("Operaciones").Id,
                OwnerId = findUser("C. Romero").Id,
                MacroprocesoId = mpOperaciones.Id,
                ProcesoId = pPagos.Id,
                SubprocesoId = subs[5].Id,
                VersionActual = "1.5",
                Confidencial = false,
                FechaAprobacion = new DateTimeOffset(2023, 5, 10, 0, 0, 0, TimeSpan.Zero),
                FechaVigencia = new DateTimeOffset(2023, 5, 10, 0, 0, 0, TimeSpan.Zero),
                ProximaRevision = new DateTimeOffset(2024, 5, 10, 0, 0, 0, TimeSpan.Zero),
                FechaCreacion = now.AddYears(-4),
                UltimaModificacion = new DateTimeOffset(2024, 6, 1, 0, 0, 0, TimeSpan.Zero),
            },
        };

        db.Documents.AddRange(docs);
        await db.SaveChangesAsync(ct);
    }
}
