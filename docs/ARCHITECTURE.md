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
| Storage | S3-compatible (MinIO en base self-hosted; Azure Blob / AWS S3 opcional) |
| IA | Ollama local / Anthropic opcional / fallback mock |
| OCR | Tesseract + PdfPig (OCRmyPDF / Apache Tika como extensiones open source) |
| RAG | Qdrant + embeddings Ollama, con fallback por keywords |
| Observabilidad | Prometheus `/metrics` + Grafana |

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
│       └── Ocr/                  — IOcrService, Tesseract/PdfPig/Stub providers
└── tests/
    └── ValoDoc.Tests/            — xUnit, 23 tests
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
AuditEvent        (append-only operativo por documento/usuario)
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
  - Si RAG esta habilitado, consulta Qdrant con embeddings locales
  - Si RAG no esta habilitado, usa top 6 por scoring (codigo 3pt, titulo 2pt, observaciones 1pt)
  - Si no encuentra documentos relevantes, NO llama al modelo y responde sin fuentes
  - Pasa al modelo como system prompt estructurado
  - Ollama responde con citas cuando `Ai:Provider=ollama`

Si `Ai:Provider` queda en `mock`, `MockAiService` responde texto de demo solo cuando hay contexto documental. Anthropic queda como conector opcional, no como dependencia base.

Regla de endurecimiento: el chat no navega internet ni usa conocimiento general como fuente. Cuando no hay evidencia en ValoDoc, el backend corta antes de invocar IA y devuelve: "No encontre documentacion suficiente en ValoDoc...".
```

### Auditoría

```
Mutación funcional → AuditWriter
  ├── Documento creado / actualizado / dado de baja
  ├── Versión cargada / OCR procesado
  ├── Enviado a revisión / aprobado / rechazado
  └── Lectura obligatoria confirmada / roles vinculados

Frontend:
  /auditoria → GET /api/auditoria
  /documentos/{id} / pestaña Auditoría → GET /api/auditoria?documentId=...
```

## Puntos de extensión

| Base actual | Extension opcional |
|---|---|
| `LocalFileStorage` / MinIO | Azure Blob o AWS S3 si se decide operar en cloud |
| `TesseractOcrService` / `PdfPigOcrService` | OCRmyPDF / Apache Tika / Azure opcional (mismo `IOcrService`) |
| Mock `X-User-Email` | JWT Keycloak (ya listo, solo setear `Keycloak:Authority`) |
| RAG por keyword scoring | Qdrant + Ollama embeddings |
| SMTP notificaciones | `INotificationChannel` + SendGrid/SES/SMTP |
| Full-text search LIKE | SQL Server FTS index / Elasticsearch |

Todos los servicios están detrás de interfaces (`IFileStorage`, `IOcrService`, `IAiService`): swap es clase nueva + 1 línea de DI, sin tocar controllers ni dominio.

## Observabilidad

- `/metrics` expuesto desde ASP.NET para Prometheus.
- Prometheus y Grafana incluidos en `infra/docker-compose.yml`.
- Seq se conserva como herramienta dev de logs.
- Pendiente: métricas especificas de upload / download / OCR por engine.
- Pendiente: hash-chain sobre `AuditEvents` para evidencia anti-manipulacion.

## Cumplimiento BCRA

Piezas ya implementadas:
- Versionado nativo S3 (cada versión es inmutable por diseño del bucket)
- Auditoría append-only vía AuditEvent + eventos históricos derivados
- Estados documentales formales (Draft → Review → Approved → Obsolete)
- Fechas de vigencia y próxima revisión obligatorias

Pendiente para certificación:
- Retención configurable por tipo documental (hoy el bucket retiene todo)
- Hash-chain sobre `AuditEvents`
- Backup automático a región secundaria
- Reporte exportable para auditoría externa
