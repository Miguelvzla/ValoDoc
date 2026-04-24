# ValoDoc — Setup local

Guía para levantar el sistema completo en una máquina de desarrollo.

## Prerequisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| .NET SDK | 8.0+ | Backend |
| Node.js | 20+ (probado con 22) | Frontend |
| Docker Desktop | actual | Keycloak + MinIO |
| SQL Server Express | 2019+ | DB (localhost\SQLEXPRESS) |

Clonado el repo, los puertos usados son:

| Puerto | Servicio |
|---|---|
| 5173 | Frontend (Vite dev) |
| 5237 | Backend (ASP.NET Core) |
| 8081 | Keycloak (API + admin console) |
| 9010 | MinIO S3 API |
| 9011 | MinIO Console |
| 5341 | Seq (logs estructurados opcional dev) |
| 6333 | Qdrant |
| 11434 | Ollama |
| 9090 | Prometheus |
| 3000 | Grafana |

### OCR

Tesseract corre embebido en el backend (NuGet `Tesseract` 5.2) con los trained data en
`backend/src/ValoDoc.Api/tessdata/`. Soporta español + inglés por default.

- `Ocr:Provider = "tesseract"` (default) — imágenes con OCR real + PDFs con capa de texto
- `Ocr:Provider = "pdfpig"` — solo PDFs, imágenes como placeholder
- `Ocr:Provider = "stub"` — placeholders en todo (no requiere tessdata)

Para agregar más idiomas descargá el `.traineddata` correspondiente de
https://github.com/tesseract-ocr/tessdata_fast y configurá `Ocr:Language = "spa+eng+deu"`.

## 1. Levantar infraestructura Docker

```bash
cd infra
docker compose up -d
```

Esto arranca:
- **Keycloak** con el realm `valo` importado (4 usuarios pre-creados, password `valo123`)
- **MinIO** con bucket `valodoc-documents`, versionado y Object Lock/retención en modo governance
- **Qdrant** para búsqueda vectorial / RAG self-hosted
- **Ollama** para IA y embeddings locales
- **Prometheus + Grafana** para métricas open-source

Esperá ~30 segundos para Keycloak. Verificá:

```bash
curl http://localhost:8081/realms/valo       # 200 → Keycloak OK
curl http://localhost:9010/minio/health/live # 200 → MinIO OK
```

**Admin consoles:**
- Keycloak: http://localhost:8081 → `admin` / `admin`
- MinIO: http://localhost:9011 → `valodoc` / `valodoc-dev-secret`
- Seq logs: http://localhost:5341 → sin auth en dev
- Qdrant: http://localhost:6333/dashboard
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 → `admin` / `admin`

**Buscar logs en Seq:**
- `RequestPath = '/api/documentos'` — filtra por endpoint
- `StatusCode >= 400` — solo errores
- `@Level = 'Warning' or @Level = 'Error'`
- `Elapsed > 1000` — requests lentas (>1s)

**Usuarios Keycloak pre-creados** (todos con password `valo123`):
- `miguel.ruggeri` — administrador
- `j.alvarez` — aprobador
- `m.fernandez` — autor
- `c.romero` — autor

## 2. SQL Server

El backend espera SQL Server Express corriendo en `localhost\SQLEXPRESS` con autenticación Windows. La DB `ValoDoc` se crea automáticamente al arrancar (migraciones EF Core + seed data).

Si tu instancia se llama distinto, editá la connection string en:
`backend/src/ValoDoc.Api/appsettings.Development.json → ConnectionStrings:SqlServer`

## 3. Backend

```bash
cd backend
dotnet build
cd src/ValoDoc.Api
dotnet run
```

API en `http://localhost:5237`. Swagger en `http://localhost:5237/swagger`.

Al primer arranque:
- Se ejecutan las migraciones (crea tablas en `ValoDoc` DB)
- Se corre el seed: 9 áreas, 8 usuarios, 6 roles, 6 documentos POC, 11 asignaciones doc↔rol

## 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend en `http://localhost:5173`.

Vas a ser redirigido a `/login` → botón "Ingresar con cuenta VALO" → login real en Keycloak.

## Variables de entorno

### Backend — `appsettings.Development.json`

```json
{
  "ConnectionStrings": {
    "SqlServer": "Server=localhost\\SQLEXPRESS;Database=ValoDoc;Trusted_Connection=True;..."
  },
  "Storage": {
    "Provider": "S3",           // "Local" para filesystem, "S3" para MinIO/Azure Blob/AWS
    "S3": {
      "Endpoint": "http://localhost:9010",
      "AccessKey": "valodoc",
      "SecretKey": "valodoc-dev-secret",
      "Bucket": "valodoc-documents"
    }
  },
  "Keycloak": {
    "Authority": "http://localhost:8081/realms/valo",
    "ClientId": "valodoc-frontend"
  },
  "Anthropic": {
    "ApiKey": ""  // opcional: seteá para usar Claude real en vez del mock
  },
  "Ai": {
    "Provider": "mock" // "ollama" para IA local
  },
  "Embeddings": {
    "Provider": "disabled" // "ollama" para RAG vectorial
  },
  "Rag": {
    "Provider": "keyword" // "qdrant" para vector search
  }
}
```

Para activar el camino open-source completo:

```bash
docker exec valodoc-ollama ollama pull llama3.1:8b
docker exec valodoc-ollama ollama pull nomic-embed-text
```

Luego configurar `Ai:Provider=ollama`, `Embeddings:Provider=ollama`, `Rag:Provider=qdrant` y reindexar:

```bash
curl -X POST http://localhost:5237/api/ai/rag/reindex
```

### Frontend — `.env.local`

```
VITE_API_URL=http://localhost:5237
VITE_KEYCLOAK_URL=http://localhost:8081
VITE_KEYCLOAK_REALM=valo
VITE_KEYCLOAK_CLIENT_ID=valodoc-frontend
```

Si removés las tres vars de Keycloak del `.env.local`, el frontend vuelve al modo mock de login (útil para demos sin Docker).

## Tests

```bash
cd backend
dotnet test
```

Actualmente: **23 tests** cubriendo OCR, `LocalFileStorage`, entidades del dominio.

## Ciclo de desarrollo sugerido

1. `docker compose up -d` en `infra/` (una sola vez hasta reboot)
2. `dotnet run` en `backend/src/ValoDoc.Api` (watch opcional: `dotnet watch run`)
3. `npm run dev` en `frontend/`
4. Abrir http://localhost:5173

## Reset de datos

Para empezar de cero:

```bash
# 1. Parar backend
# 2. Dropear DB
sqlcmd -S localhost\SQLEXPRESS -E -Q "DROP DATABASE ValoDoc"

# 3. Vaciar bucket MinIO (opcional)
docker exec valodoc-minio mc rm --recursive --force local/valodoc-documents

# 4. Reiniciar backend (re-migra y re-seedea)
```

## Troubleshooting

**"Docker daemon not running"**
Abrir Docker Desktop desde el tray / menú inicio.

**"Cannot connect to SQL Server"**
Verificar servicio: `sc query MSSQL$SQLEXPRESS` → debe decir `RUNNING`.

**"Error 1785 — multiple cascade paths"**
Pasó una vez al diseñar el schema. Si aparece, eliminá la migración problemática con `dotnet ef migrations remove` y regenerá.

**"Login con Keycloak no redirige"**
Verificá que el redirect URI `http://localhost:5173/*` esté en el realm. Ver `infra/keycloak/valo-realm.json`.

**Token inválido al llamar API**
Usualmente es desfase de reloj entre Keycloak y la máquina. Reiniciá el container: `docker restart valodoc-keycloak`.
