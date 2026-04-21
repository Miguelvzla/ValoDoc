# ValoDoc — Arquitectura

Resumen de alto nivel de cómo están conectadas las piezas.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite + TypeScript + Tailwind v3 |
| Backend | .NET 8 + ASP.NET Core Web API |
| ORM | EF Core 8 |
| Base de datos | SQL Server (Express en dev) |
| Auth | Keycloak 25 (OIDC) con fallback mock |
| Storage | S3-compatible (MinIO en dev, Azure Blob / AWS S3 en prod) |
| IA | Anthropic Claude (opus-4-7) con fallback mock |
| OCR | Stub (reemplazable por Azure Document Intelligence) |

## Solución backend

```
backend/
├── src/
│   ├── ValoDoc.Api/              — controllers, DTOs, composition root
│   │   ├── Controllers/          — REST endpoints
│   │   ├── Contracts/            — DTOs (records)
│   │   ├── Services/             — servicios de aplicación (CurrentUserResolver, IAiService)
│   │   └── Program.cs            — bootstrap, DI, middleware pipeline
│   ├── ValoDoc.Domain/           — entidades + enums (sin dependencias externas)
│   │   ├── Entities/
│   │   └── Enums/
│   └── ValoDoc.Infrastructure/   — EF Core, storage, OCR
│       ├── Data/                 — DbContext + Migrations + SeedData
│       ├── Storage/              — IFileStorage, LocalFileStorage, S3FileStorage
│       └── Ocr/                  — IOcrService, StubOcrService
└── tests/
    └── ValoDoc.Tests/            — xUnit, 19 tests
```

## Dominio

```
Document ──── 1:N ──── DocumentVersion   (historial inmutable)
   │
   ├──── 1:N ──── DocumentApproval       (workflow multiárea)
   │                   │
   │                   └── Area + User
   │
   ├──── N:M ──── Role (vía DocumentRole con flag Obligatorio)
   │                   │
   │                   └── N:M ──── User (vía UserRole)
   │
   ├── Area, Owner (User), Macroproceso → Proceso → Subproceso

TrainingProgress  (User × Document + VersionLeida)
Notification      (per-User, con DocumentId opcional)
```

## Flujos principales

### Crear + enviar a revisión

```
Usuario → wizard /documentos/nuevo
   ├─ Step 1: elige método (upload / scan / ai) + archivo
   ├─ Step 2: metadata (tipo, código, área, owner, proceso, etc.)
   └─ Step 3: aprobadores + submit

Frontend → POST /api/documentos (metadata)
       ↘ POST /api/documentos/{id}/versions (multipart: file + version + comentario)
                Backend → IFileStorage.SaveAsync (MinIO)
                      ↘ DocumentVersion row (SQL)
       ↘ POST /api/documentos/{id}/submit (areaIds, secuencial)
                Backend → DocumentApprovals rows
                       ↘ Notifications a usuarios de cada área
                       ↘ Document.Estado = Review
```

### Aprobación

```
Aprobador → /bandeja (GET /api/inbox/me)
         → Aprobar inline o Rechazar con comentario
         → POST /api/documentos/{id}/approvals/{id}/decision

Backend:
  - Actualiza DocumentApproval
  - Si todas aprobaron → Document.Estado = Approved,
    FechaAprobacion = now, ProximaRevision = +1 año,
    Notification al owner "documentPublished"
  - Si alguna rechazó → Document.Estado = Draft,
    Notification al owner "approvalRejected"
```

### Autenticación

```
Frontend inicia → redirect a Keycloak
Keycloak → login + PKCE → redirect /auth/callback?code=...
Frontend intercambia code por access_token (JWT firmado RS256)
Frontend → API con Authorization: Bearer <JWT>
Backend:
  - JwtBearer middleware valida firma contra JWKS de Keycloak
  - CurrentUserResolver extrae email del claim
  - Resuelve User desde DB
```

Si `Keycloak:Authority` no está configurado, el backend acepta header `X-User-Email` (modo mock).

### Capacitación automática por rol

```
Al cargar /capacitacion:
  1. GET /api/training/me
  2. Backend:
     - Lee mis roles (UserRole)
     - Busca DocumentRoles donde RoleId está en mis roles y Obligatorio=true
     - Join con Document (solo Approved) y TrainingProgress
     - Detecta desactualizados: VersionLeida != VersionActual

Marcar como leído:
  POST /api/training/{docId}/mark-read
  - Upsert TrainingProgress con VersionActual como VersionLeida
  - El cumplimiento se recalcula en tiempo real
```

### Asistente IA

```
Usuario → /asistente → input
Frontend → POST /api/ai/chat { question }
Backend:
  - Extrae keywords de la pregunta
  - FindRelevantDocuments: top 6 por scoring (código 3pt, título 2pt, observaciones 1pt)
  - Pasa al modelo como system prompt estructurado
  - Claude responde con citas

Si Anthropic:ApiKey no está seteado → MockAiService responde con canned text.
```

## Puntos de extensión (swap por implementación real)

| Hoy | Prod |
|---|---|
| `LocalFileStorage` / MinIO | Azure Blob con Immutable Policies |
| `StubOcrService` | `AzureDocIntelligenceOcrService` (impl nueva, mismo `IOcrService`) |
| Mock `X-User-Email` | JWT Keycloak (ya listo, solo setear `Keycloak:Authority`) |
| RAG por keyword scoring | Embeddings + vector store (pgvector / Azure AI Search) |
| SMTP notificaciones | `INotificationChannel` + SendGrid/SES/SMTP |
| Full-text search LIKE | SQL Server FTS index / Elasticsearch |

Todos los servicios están detrás de interfaces (`IFileStorage`, `IOcrService`, `IAiService`): swap es clase nueva + 1 línea de DI, sin tocar controllers ni dominio.

## Observabilidad futura

- **Serilog + Seq** (on-prem) o **Application Insights** (Azure)
- Métricas de tiempo de upload / download / OCR por engine
- Audit log inmutable con hash-chain (BCRA)

## Cumplimiento BCRA

Piezas ya implementadas:
- Versionado nativo S3 (cada versión es inmutable por diseño del bucket)
- Auditoría append-only derivada de DocumentVersions + DocumentApprovals + Notifications
- Estados documentales formales (Draft → Review → Approved → Obsolete)
- Fechas de vigencia y próxima revisión obligatorias

Pendiente para certificación:
- Retención configurable por tipo documental (hoy el bucket retiene todo)
- Firma digital cualificada en aprobaciones (hoy es clic)
- Backup automático a región secundaria
- Reporte exportable para auditoría externa
