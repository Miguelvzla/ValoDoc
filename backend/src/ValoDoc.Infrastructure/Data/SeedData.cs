using Microsoft.EntityFrameworkCore;
using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;

namespace ValoDoc.Infrastructure.Data;

public static class SeedData
{
    /// <summary>
    /// True si el Full-Text Search de SQL Server está instalado y el índice fue creado.
    /// Permite a los controllers switchear de LIKE a CONTAINS/FREETEXT.
    /// </summary>
    public static bool HasFullTextSearch { get; private set; }

    public static async Task SeedAsync(ValoDocDbContext db, CancellationToken ct = default)
    {
        await db.Database.MigrateAsync(ct);

        if (!await db.Productos.AnyAsync(ct))
        {
            await SeedProductsAsync(db, ct);
        }
        if (!await db.Documents.AnyAsync(ct))
        {
            await SeedDocumentsAsync(db, ct);
        }
        if (!await db.Roles.AnyAsync(ct))
        {
            await SeedRolesAsync(db, ct);
        }

        await EnsureDemoProfilesAsync(db, ct);
        await BackfillDocumentMetadataAsync(db, ct);
        await SetupFullTextSearchAsync(db, ct);
    }

    private static async Task SetupFullTextSearchAsync(ValoDocDbContext db, CancellationToken ct)
    {
        try
        {
            await db.Database.ExecuteSqlRawAsync(@"
IF (SERVERPROPERTY('IsFullTextInstalled') = 1)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.fulltext_catalogs WHERE name = N'ValoDocCatalog')
        EXEC sp_executesql N'CREATE FULLTEXT CATALOG ValoDocCatalog';

    IF NOT EXISTS (SELECT 1 FROM sys.fulltext_indexes WHERE object_id = OBJECT_ID(N'Documents'))
    BEGIN
        DECLARE @pkName sysname = (
            SELECT TOP 1 name FROM sys.indexes
            WHERE object_id = OBJECT_ID(N'Documents') AND is_primary_key = 1
        );
        IF (@pkName IS NOT NULL)
        BEGIN
            DECLARE @sql nvarchar(max) = N'CREATE FULLTEXT INDEX ON [Documents]('
                + N'[Titulo] LANGUAGE 3082, '
                + N'[Observaciones] LANGUAGE 3082) '
                + N'KEY INDEX ' + QUOTENAME(@pkName)
                + N' ON ValoDocCatalog '
                + N'WITH CHANGE_TRACKING AUTO';
            EXEC sp_executesql @sql;
        END
    END
END", ct);

            var connection = db.Database.GetDbConnection();
            if (connection.State != System.Data.ConnectionState.Open)
                await connection.OpenAsync(ct);
            await using var command = connection.CreateCommand();
            command.CommandText = @"
SELECT CAST(COUNT(*) AS INT) FROM sys.fulltext_indexes
WHERE object_id = OBJECT_ID(N'Documents')";
            var result = await command.ExecuteScalarAsync(ct);
            HasFullTextSearch = Convert.ToInt32(result) > 0;
        }
        catch
        {
            HasFullTextSearch = false;
        }
    }

    private static async Task SeedProductsAsync(ValoDocDbContext db, CancellationToken ct)
    {
        var productos = new[]
        {
            new Producto { Id = Guid.NewGuid(), Nombre = "Prestamos personales", Descripcion = "Oferta crediticia para personas fisicas" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Cuentas y paquetes", Descripcion = "Alta, mantenimiento y baja de cuentas" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Core bancario", Descripcion = "Sistemas y operacion del core" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Sueldos y haberes", Descripcion = "Acreditaciones masivas y convenios sueldo" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Tesoreria", Descripcion = "Gestion diaria de tesoreria y conciliaciones" },
            new Producto { Id = Guid.NewGuid(), Nombre = "PLA/FT", Descripcion = "Prevencion de lavado de activos y financiamiento del terrorismo" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Capital humano", Descripcion = "Procesos internos de personas" },
            new Producto { Id = Guid.NewGuid(), Nombre = "Seguridad de la informacion", Descripcion = "Gobierno y controles de seguridad" },
        };

        db.Productos.AddRange(productos);
        await db.SaveChangesAsync(ct);
    }

    private static async Task BackfillDocumentMetadataAsync(ValoDocDbContext db, CancellationToken ct)
    {
        var products = await db.Productos.ToDictionaryAsync(p => p.Nombre, ct);
        var docs = await db.Documents.ToListAsync(ct);
        if (docs.Count == 0 || products.Count == 0) return;

        Producto? product(string name) => products.TryGetValue(name, out var p) ? p : null;

        foreach (var doc in docs)
        {
            if (doc.FechaVencimiento is null && doc.ProximaRevision is not null)
                doc.FechaVencimiento = doc.ProximaRevision;

            switch (doc.Codigo)
            {
                case "PRO-CRED-001":
                    doc.ProductoId ??= product("Prestamos personales")?.Id;
                    doc.Criticidad ??= "alta";
                    doc.Tags ??= "credito, prestamos, scoring, originacion";
                    doc.SistemaAplicacion ??= "Core bancario";
                    break;
                case "POL-COMP-014":
                    doc.ProductoId ??= product("PLA/FT")?.Id;
                    doc.Criticidad ??= "alta";
                    doc.Tags ??= "cumplimiento, PLA, FT, UIF, monitoreo";
                    doc.SistemaAplicacion ??= "Motor AML";
                    break;
                case "NOR-OP-102":
                    doc.ProductoId ??= product("Cuentas y paquetes")?.Id;
                    doc.Criticidad ??= "media";
                    doc.Tags ??= "cuentas, alta clientes, onboarding";
                    doc.SistemaAplicacion ??= "CRM";
                    break;
                case "MAN-TEC-045":
                    doc.ProductoId ??= product("Core bancario")?.Id;
                    doc.Criticidad ??= "alta";
                    doc.Tags ??= "core, operacion diaria, sistemas";
                    doc.SistemaAplicacion ??= "Core bancario";
                    break;
                case "INS-RH-029":
                    doc.ProductoId ??= product("Capital humano")?.Id;
                    doc.Criticidad ??= "baja";
                    doc.Tags ??= "onboarding, capacitacion, colaboradores";
                    doc.SistemaAplicacion ??= "HRIS";
                    break;
                case "DIA-OP-007":
                    doc.ProductoId ??= product("Sueldos y haberes")?.Id;
                    doc.Criticidad ??= "media";
                    doc.Tags ??= "sueldos, pagos, acreditaciones";
                    doc.SistemaAplicacion ??= "Pagos masivos";
                    break;
                case "PRO-TES-033":
                    doc.ProductoId ??= product("Tesoreria")?.Id;
                    doc.Criticidad ??= "alta";
                    doc.Tags ??= "tesoreria, conciliacion, cierre diario";
                    break;
                case "POL-SEG-008":
                    doc.ProductoId ??= product("Seguridad de la informacion")?.Id;
                    doc.Criticidad ??= "alta";
                    doc.Tags ??= "seguridad, gobierno, politicas";
                    break;
            }
        }

        await db.SaveChangesAsync(ct);
    }

    private static async Task SeedDocumentsAsync(ValoDocDbContext db, CancellationToken ct)
    {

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

    private static async Task SeedRolesAsync(ValoDocDbContext db, CancellationToken ct)
    {
        var areas = await db.Areas.ToListAsync(ct);
        var users = await db.Users.ToListAsync(ct);
        var docs = await db.Documents.ToListAsync(ct);
        Area findArea(string n) => areas.First(a => a.Nombre == n);

        var rolAdminSistemas = new Role { Id = Guid.NewGuid(), Nombre = "Administrador de sistemas", Descripcion = "Responsable técnico del core bancario y sistemas de soporte", Objetivo = "Asegurar la continuidad operativa de los sistemas críticos.", Responsabilidades = "Administrar accesos técnicos, monitorear disponibilidad, coordinar incidentes y mantener documentación técnica.", Tareas = "Validar operación diaria del core; coordinar ventanas de mantenimiento; documentar cambios técnicos.", Controles = "Revisión de accesos privilegiados; seguimiento de incidentes; validación de respaldos.", Competencias = "Sistemas bancarios, gestión de incidentes, seguridad operativa.", ReportaA = "Gerencia de Tecnología", AreaId = findArea("Tecnología").Id };
        var rolOficial = new Role { Id = Guid.NewGuid(), Nombre = "Oficial de cuenta", Descripcion = "Primera línea de atención comercial y análisis crediticio inicial", Objetivo = "Gestionar la relación comercial con clientes y canalizar operaciones.", Responsabilidades = "Relevar necesidades, iniciar solicitudes, verificar documentación y acompañar el circuito comercial.", Tareas = "Alta de solicitudes; seguimiento de legajos; comunicación con clientes.", Controles = "Validación documental inicial; cumplimiento de checklist comercial.", Competencias = "Atención comercial, productos bancarios, análisis básico de riesgo.", ReportaA = "Jefatura de Operaciones", AreaId = findArea("Operaciones").Id };
        var rolAnalistaRiesgo = new Role { Id = Guid.NewGuid(), Nombre = "Analista de riesgo", Descripcion = "Evaluación crediticia y análisis de cartera", Objetivo = "Evaluar riesgo crediticio y emitir análisis para la toma de decisiones.", Responsabilidades = "Analizar capacidad de pago, antecedentes, garantías y exposición crediticia.", Tareas = "Preparar informes; revisar scoring; documentar excepciones.", Controles = "Validación de políticas crediticias; trazabilidad de dictámenes.", Competencias = "Riesgo crediticio, análisis financiero, normativa interna.", ReportaA = "Gerencia de Riesgo de Crédito", AreaId = findArea("Riesgo de Crédito").Id };
        var rolAnalistaCumplimiento = new Role { Id = Guid.NewGuid(), Nombre = "Analista de cumplimiento", Descripcion = "Monitoreo PLA/FT y reporte a UIF", Objetivo = "Ejecutar controles de cumplimiento normativo y prevención PLA/FT.", Responsabilidades = "Monitorear alertas, analizar operaciones inusuales y documentar reportes.", Tareas = "Revisión de alertas; armado de casos; seguimiento de normativa.", Controles = "Evidencia de análisis; revisión de alertas cerradas; escalamiento de casos.", Competencias = "PLA/FT, normativa UIF/BCRA, análisis transaccional.", ReportaA = "Oficial de Cumplimiento", AreaId = findArea("Cumplimiento").Id };
        var rolGerente = new Role { Id = Guid.NewGuid(), Nombre = "Gerente", Descripcion = "Nivel de autorización gerencial sobre operaciones y políticas", Objetivo = "Asegurar la toma de decisiones y autorización dentro de su ámbito.", Responsabilidades = "Aprobar excepciones, supervisar cumplimiento y asignar prioridades.", Tareas = "Revisar reportes; aprobar operaciones; coordinar equipos.", Controles = "Seguimiento de indicadores; revisión de excepciones; control de aprobaciones.", Competencias = "Gestión, toma de decisiones, gobierno de procesos.", ReportaA = "Dirección", AreaId = null };
        var rolAuditor = new Role { Id = Guid.NewGuid(), Nombre = "Auditor interno", Descripcion = "Evaluación independiente de controles y cumplimiento normativo", Objetivo = "Evaluar en forma independiente el diseño y eficacia de controles.", Responsabilidades = "Revisar procesos, evidencias, logs, cumplimiento documental y planes de acción.", Tareas = "Planificar revisiones; relevar evidencias; registrar hallazgos; hacer seguimiento.", Controles = "Papeles de trabajo; trazabilidad de hallazgos; seguimiento de acciones correctivas.", Competencias = "Auditoría interna, control interno, gestión de riesgos.", ReportaA = "Comité de Auditoría", AreaId = findArea("Auditoría Interna").Id };

        db.Roles.AddRange(rolAdminSistemas, rolOficial, rolAnalistaRiesgo, rolAnalistaCumplimiento, rolGerente, rolAuditor);

        // Asignar roles a usuarios
        User findUser(string email) => users.First(u => u.Email == email);
        var userAssignments = new[]
        {
            (findUser("miguel.ruggeri@valo.bank").Id, rolAdminSistemas.Id),
            (findUser("l.pereyra@valo.bank").Id, rolAdminSistemas.Id),
            (findUser("m.fernandez@valo.bank").Id, rolAnalistaRiesgo.Id),
            (findUser("j.alvarez@valo.bank").Id, rolAnalistaCumplimiento.Id),
            (findUser("c.romero@valo.bank").Id, rolOficial.Id),
        };
        foreach (var (uid, rid) in userAssignments)
        {
            db.UserRoles.Add(new UserRole { UserId = uid, RoleId = rid });
        }

        // Asignar documentos a roles (capacitación obligatoria)
        Document findDoc(string codigo) => docs.First(d => d.Codigo == codigo);
        var docAssignments = new[]
        {
            // Admin de sistemas debe leer el manual del core
            (findDoc("MAN-TEC-045").Id, rolAdminSistemas.Id),
            // Onboarding: obligatorio para todos los roles
            (findDoc("INS-RH-029").Id, rolAdminSistemas.Id),
            (findDoc("INS-RH-029").Id, rolOficial.Id),
            (findDoc("INS-RH-029").Id, rolAnalistaRiesgo.Id),
            (findDoc("INS-RH-029").Id, rolAnalistaCumplimiento.Id),
            (findDoc("INS-RH-029").Id, rolGerente.Id),
            (findDoc("INS-RH-029").Id, rolAuditor.Id),
            // Procedimiento de crédito: para oficial y analista de riesgo
            (findDoc("PRO-CRED-001").Id, rolOficial.Id),
            (findDoc("PRO-CRED-001").Id, rolAnalistaRiesgo.Id),
            // Política PLA: para cumplimiento y auditoría
            (findDoc("POL-COMP-014").Id, rolAnalistaCumplimiento.Id),
            (findDoc("POL-COMP-014").Id, rolAuditor.Id),
        };
        foreach (var (did, rid) in docAssignments)
        {
            db.DocumentRoles.Add(new DocumentRole { DocumentId = did, RoleId = rid, Obligatorio = true });
        }

        await db.SaveChangesAsync(ct);
    }

    private static async Task EnsureDemoProfilesAsync(ValoDocDbContext db, CancellationToken ct)
    {
        var procesos = await EnsureAreaAsync(db, "Procesos", ct);
        var capitalHumano = await EnsureAreaAsync(db, "Capital Humano", ct);
        var auditoria = await EnsureAreaAsync(db, "Auditoría Interna", ct);
        var tecnologia = await EnsureAreaAsync(db, "Tecnología", ct);
        var operaciones = await EnsureAreaAsync(db, "Operaciones", ct);

        var procesosUser = await EnsureUserAsync(db, "P. Benítez", "p.benitez@valo.bank", procesos.Id, ct);
        var capitalUser = await EnsureUserAsync(db, "S. Martínez", "s.martinez@valo.bank", capitalHumano.Id, ct);
        var auditorUser = await EnsureUserAsync(db, "A. Torres", "a.torres@valo.bank", auditoria.Id, ct);
        var adminUser = await EnsureUserAsync(db, "Miguel Ruggeri", "miguel.ruggeri@valo.bank", tecnologia.Id, ct);
        var aprobadorUser = await EnsureUserAsync(db, "J. Álvarez", "j.alvarez@valo.bank", await db.Areas.Where(a => a.Nombre == "Cumplimiento").Select(a => a.Id).FirstAsync(ct), ct);
        var usuarioBanco = await EnsureUserAsync(db, "C. Romero", "c.romero@valo.bank", operaciones.Id, ct);

        var perfilProcesos = await EnsureRoleAsync(db, new Role
        {
            Id = Guid.NewGuid(),
            Nombre = "Especialista de procesos",
            Descripcion = "Gobierno del ciclo de vida documental y mejora de procesos",
            Objetivo = "Administrar la documentación institucional y asegurar que los procesos estén actualizados.",
            Responsabilidades = "Alta, baja y modificación documental; versionado; coordinación de aprobaciones; revisión de solicitudes de cambio.",
            Tareas = "Mantener metadata; preparar borradores; validar consistencia documental; publicar versiones aprobadas.",
            Controles = "Control de vigencia; revisión de trazabilidad; validación de aprobaciones completas.",
            Competencias = "Gestión por procesos, documentación normativa, control interno.",
            ReportaA = "Gerencia de Procesos",
            AreaId = procesos.Id,
        }, ct);

        var perfilCapital = await EnsureRoleAsync(db, new Role
        {
            Id = Guid.NewGuid(),
            Nombre = "Especialista de capital humano",
            Descripcion = "Administración de estructura organizacional, perfiles y funciones",
            Objetivo = "Mantener actualizada la estructura, puestos, funciones y responsabilidades.",
            Responsabilidades = "ABM de organigrama; descripción de puestos; asignación usuario-función; matriz de capacitación por función.",
            Tareas = "Crear perfiles; actualizar responsabilidades; revisar reportes de capacitación; mantener líneas de reporte.",
            Controles = "Vigencia de perfiles; usuarios sin función; documentación obligatoria por puesto.",
            Competencias = "Gestión organizacional, perfiles de puesto, capacitación.",
            ReportaA = "Gerencia de Capital Humano",
            AreaId = capitalHumano.Id,
        }, ct);

        var perfilUsuario = await EnsureRoleAsync(db, new Role
        {
            Id = Guid.NewGuid(),
            Nombre = "Usuario banco",
            Descripcion = "Colaborador que consulta documentación y propone mejoras",
            Objetivo = "Consultar procedimientos vigentes y cumplir la capacitación asignada.",
            Responsabilidades = "Leer documentación obligatoria, aplicar procesos vigentes y proponer cambios cuando detecte desvíos.",
            Tareas = "Buscar documentos; confirmar lecturas; usar el asistente; registrar propuestas de cambio.",
            Controles = "Lecturas obligatorias; trazabilidad de consultas y propuestas.",
            Competencias = "Conocimiento de procesos internos y uso de herramientas institucionales.",
            ReportaA = "Jefatura del área",
            AreaId = null,
        }, ct);

        var perfilAuditor = await EnsureRoleAsync(db, new Role
        {
            Id = Guid.NewGuid(),
            Nombre = "Auditor interno",
            Descripcion = "Evaluación independiente de controles y cumplimiento normativo",
            Objetivo = "Evaluar en forma independiente el diseño y eficacia de controles.",
            Responsabilidades = "Revisar procesos, evidencias, logs, tiempos de aprobación, vencimientos y hallazgos.",
            Tareas = "Planificar revisiones; relevar evidencias; exportar información; registrar hallazgos.",
            Controles = "Papeles de trabajo; trazabilidad de hallazgos; seguimiento de acciones correctivas.",
            Competencias = "Auditoría interna, control interno, gestión de riesgos.",
            ReportaA = "Comité de Auditoría",
            AreaId = auditoria.Id,
        }, ct);

        await EnsureUserRoleAsync(db, procesosUser.Id, perfilProcesos.Id, ct);
        await EnsureUserRoleAsync(db, capitalUser.Id, perfilCapital.Id, ct);
        await EnsureUserRoleAsync(db, auditorUser.Id, perfilAuditor.Id, ct);
        await EnsureUserRoleAsync(db, usuarioBanco.Id, perfilUsuario.Id, ct);

        var adminRole = await db.Roles.FirstOrDefaultAsync(r => r.Nombre == "Administrador de sistemas", ct);
        if (adminRole is not null)
            await EnsureUserRoleAsync(db, adminUser.Id, adminRole.Id, ct);

        var aprobadorRole = await db.Roles.FirstOrDefaultAsync(r => r.Nombre == "Analista de cumplimiento", ct);
        if (aprobadorRole is not null)
            await EnsureUserRoleAsync(db, aprobadorUser.Id, aprobadorRole.Id, ct);

        await db.SaveChangesAsync(ct);
    }

    private static async Task<Area> EnsureAreaAsync(ValoDocDbContext db, string nombre, CancellationToken ct)
    {
        var area = await db.Areas.FirstOrDefaultAsync(a => a.Nombre == nombre, ct);
        if (area is not null) return area;

        area = new Area { Id = Guid.NewGuid(), Nombre = nombre };
        db.Areas.Add(area);
        await db.SaveChangesAsync(ct);
        return area;
    }

    private static async Task<User> EnsureUserAsync(ValoDocDbContext db, string nombre, string email, Guid areaId, CancellationToken ct)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is not null)
        {
            user.Nombre = nombre;
            user.AreaId = areaId;
            return user;
        }

        user = new User { Id = Guid.NewGuid(), Nombre = nombre, Email = email, AreaId = areaId };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        return user;
    }

    private static async Task<Role> EnsureRoleAsync(ValoDocDbContext db, Role draft, CancellationToken ct)
    {
        var role = await db.Roles.FirstOrDefaultAsync(r => r.Nombre == draft.Nombre, ct);
        if (role is null)
        {
            db.Roles.Add(draft);
            await db.SaveChangesAsync(ct);
            return draft;
        }

        role.Descripcion = draft.Descripcion;
        role.Objetivo = draft.Objetivo;
        role.Responsabilidades = draft.Responsabilidades;
        role.Tareas = draft.Tareas;
        role.Controles = draft.Controles;
        role.Competencias = draft.Competencias;
        role.ReportaA = draft.ReportaA;
        role.AreaId = draft.AreaId;
        return role;
    }

    private static async Task EnsureUserRoleAsync(ValoDocDbContext db, Guid userId, Guid roleId, CancellationToken ct)
    {
        if (await db.UserRoles.AnyAsync(ur => ur.UserId == userId && ur.RoleId == roleId, ct))
            return;

        db.UserRoles.Add(new UserRole { UserId = userId, RoleId = roleId });
    }
}
