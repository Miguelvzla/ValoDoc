# ValoDoc

Plataforma integral de gestión documental, procesos y conocimiento organizacional para entornos bancarios regulados.

## Stack

- **Backend:** .NET 8 (ASP.NET Core Web API) + EF Core
- **Base de datos:** SQL Server (Express en dev)
- **Frontend:** React 19 + Vite + TypeScript + Tailwind v3
- **Auth:** Keycloak (OIDC) — con fallback mock para demos
- **Storage:** MinIO local (S3-compatible) — compatible con Azure Blob / AWS S3 cambiando config
- **IA:** Claude API (Anthropic) — con fallback mock
- **OCR:** Stub funcional — reemplazable por Azure Document Intelligence

## Estructura

```
ValoDocs/
├── backend/
│   ├── src/
│   │   ├── ValoDoc.Api/             controllers + DI
│   │   ├── ValoDoc.Domain/          entidades + enums
│   │   └── ValoDoc.Infrastructure/  EF Core, storage, OCR
│   └── tests/
│       └── ValoDoc.Tests/           xUnit
├── frontend/                        Vite + React + TS
├── design-system/                   MASTER.md + page overrides
├── infra/
│   ├── docker-compose.yml           Keycloak + MinIO
│   └── keycloak/valo-realm.json     Realm + usuarios de prueba
├── docs/
│   ├── SETUP.md                     Guía de setup local
│   ├── ARCHITECTURE.md              Arquitectura + flujos
│   └── brand/                       Assets de marca VALO
└── aFuncional/                      Documentos funcionales originales
```

## Setup rápido

```bash
# 1. Infra
cd infra && docker compose up -d

# 2. Backend (terminal aparte)
cd backend && dotnet run --project src/ValoDoc.Api

# 3. Frontend (terminal aparte)
cd frontend && npm install && npm run dev
```

Abrir **http://localhost:5173**. Login: `miguel.ruggeri` / `valo123`.

Ver `docs/SETUP.md` para detalles y troubleshooting.

## Funcionalidad actual

| Fase del funcional original | Estado |
|---|---|
| **Fase 1** — Carga, viewer, versionado, workflow básico, buscador, login | ✅ |
| **Fase 2** — Multiárea, semáforo, notificaciones, vencimientos | ✅ |
| **Fase 3** — Asistente IA (chat + draft + summary), OCR stub | ✅ (OCR stub, prod requiere Azure) |
| **Fase 4** — Organigrama, capacitación por rol, dashboard de cumplimiento | ✅ |

| Admin CRUDs | Estado |
|---|---|
| Áreas | ✅ |
| Roles | ✅ |
| Usuarios (asignación de roles) | ✅ |
| Macroprocesos / procesos / subprocesos | ✅ |
| Doc ↔ Rol | ✅ |

## Tests

```bash
cd backend
dotnet test
```

Actualmente: 19 tests cubriendo OCR stub, storage local, entidades del dominio.

## Pendiente para producción

- Azure Blob con Immutable Policies (reemplaza MinIO, 1 cambio de config)
- Azure Document Intelligence (reemplaza StubOcrService, 1 clase nueva)
- Embeddings + vector search para el asistente IA (reemplaza scoring LIKE)
- Firma digital calificada en aprobaciones (hoy aprobación por clic)
- Observabilidad (Serilog + Seq / Application Insights)
- Tests de integración end-to-end
- CI/CD pipeline

## Documentación

- [`docs/SETUP.md`](docs/SETUP.md) — setup local paso a paso
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — diagramas de flujo + puntos de extensión
- [`design-system/MASTER.md`](design-system/MASTER.md) — tokens, componentes, voz y tono
