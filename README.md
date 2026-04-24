# ValoDoc

Plataforma integral de gestión documental, procesos y conocimiento organizacional para entornos bancarios regulados.

## Stack

- **Backend:** .NET 8 (ASP.NET Core Web API) + EF Core
- **Base de datos:** SQL Server (Express en dev)
- **Frontend:** React 19 + Vite + TypeScript + Tailwind v3
- **Auth:** Keycloak (OIDC) — con fallback mock para demos
- **Storage:** MinIO local (S3-compatible) con versionado; Azure Blob / AWS S3 quedan como conectores opcionales
- **IA:** Ollama local, Anthropic opcional y fallback mock
- **OCR:** Tesseract + PdfPig funcional; OCRmyPDF / Apache Tika como extensiones open source
- **RAG:** Qdrant + embeddings locales con Ollama
- **Observabilidad:** `/metrics` para Prometheus + Grafana en Docker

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
│   ├── docker-compose.yml           Keycloak + MinIO + Qdrant + Ollama + observabilidad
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
| **Fase 3** — Asistente IA (chat + draft + summary), OCR integrado | ✅ (Tesseract/PdfPig + Ollama/Qdrant local; cloud opcional) |
| **Fase 4** — Organigrama, capacitación por rol, dashboard de cumplimiento | ✅ |
| **Transversal** — Auditoría, trazabilidad, relaciones y exportaciones | ✅ |

## Backlog funcional cerrado

Validado contra `aFuncional/` y el código al 2026-04-24:

- Alta documental completa por archivo, escaneo OCR o borrador IA versionado.
- OCR persistido por versión y buscable desde la biblioteca.
- Bitácora global de auditoría y auditoría por documento.
- Documentos relacionados por proceso, producto y tags.
- Exportación CSV de biblioteca y auditoría.
- Acciones de compartir e imprimir en el detalle documental.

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

Actualmente: 23 tests cubriendo OCR, storage local, entidades del dominio.

## Pendiente para producción

- Endurecer MinIO Object Lock/retención y backups
- OCRmyPDF / Apache Tika para PDFs escaneados complejos y Office avanzado
- Reindexación operacional de Qdrant + embeddings locales
- Hash-chain sobre `AuditEvents`
- Dashboards Prometheus/Grafana
- Tests de integración end-to-end
- CI/CD pipeline

## Documentación

- [`docs/SETUP.md`](docs/SETUP.md) — setup local paso a paso
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — diagramas de flujo + puntos de extensión
- [`docs/OPEN_SOURCE_STACK.md`](docs/OPEN_SOURCE_STACK.md) — camino self-hosted sin servicios pagos obligatorios
- [`docs/PRODUCT_BACKLOG.md`](docs/PRODUCT_BACKLOG.md) — backlog funcional priorizado
- [`design-system/MASTER.md`](design-system/MASTER.md) — tokens, componentes, voz y tono
