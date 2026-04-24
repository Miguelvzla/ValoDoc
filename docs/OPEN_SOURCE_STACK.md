# ValoDoc — Camino Open Source

Decisión de arquitectura: ValoDoc no requiere servicios pagos para cerrar el producto. Los conectores cloud quedan como opciones futuras, no como dependencia base.

## Stack elegido

| Necesidad | Implementación base |
|---|---|
| Storage inmutable | MinIO con versionado + Object Lock / retención |
| OCR | Tesseract + PdfPig; OCRmyPDF queda como mejora para PDFs escaneados complejos |
| Extracción de Office/PDF | Apache Tika como siguiente conector recomendado |
| IA local | Ollama (`Ai:Provider=ollama`) |
| Embeddings | Ollama (`nomic-embed-text`) |
| Vector search / RAG | Qdrant (`Rag:Provider=qdrant`) |
| Observabilidad | `/metrics` Prometheus + Grafana |
| Auditoría | `AuditEvents` en SQL + eventos derivados históricos |
| Firma | Aprobación interna + log de auditoría; no se requiere firma digital calificada |

## Regla de respuesta del asistente

El asistente responde en modo cerrado sobre el repositorio documental:

- No navega internet.
- No llama al modelo si no encuentra documentos relevantes en ValoDoc.
- Cuando usa Ollama, el prompt exige responder solo con el contexto documental provisto.
- Si falta evidencia, responde que no hay documentación suficiente y devuelve `sources: []`.

## Comparación contra la propuesta original

| Frente | Propuesta original / paga | Camino elegido open source | Impacto |
|---|---|---|---|
| IA generativa | Claude / conector cloud pago | Ollama local (`llama3.1:8b`) | Sin costo por token; requiere CPU/RAM/GPU propia |
| Embeddings y RAG | Servicio administrado o API externa | Ollama embeddings + Qdrant | Datos quedan on-prem; hay que operar el indice |
| OCR avanzado | Azure Document Intelligence u OCR cloud | Tesseract + PdfPig; OCRmyPDF/Tika como extensiones | Cubre base local; documentos dificiles pueden requerir tuning |
| Storage inmutable | Azure Blob immutable / AWS S3 Object Lock | MinIO con versionado + Object Lock | Evita lock-in; backups y retencion quedan bajo operacion propia |
| Firma digital | Proveedor de firma calificada | Aprobacion interna + auditoria | Alineado a tu definicion funcional; no valida como firma calificada externa |
| Observabilidad | Application Insights / SaaS | Prometheus + Grafana + Seq dev | Sin licencia SaaS; dashboards a mantener internamente |
| Busqueda | Motor administrado | SQL keyword + Qdrant vectorial | Empieza simple y escala localmente |

## Servicios Docker

`infra/docker-compose.yml` levanta:

- Keycloak
- MinIO
- Qdrant
- Ollama
- Prometheus
- Grafana
- Seq se conserva como herramienta dev opcional heredada

URLs locales:

- MinIO: http://localhost:9011
- Qdrant: http://localhost:6333/dashboard
- Ollama API: http://localhost:11434
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 (`admin` / `admin`)

## Activar IA local y RAG

Primero descargar modelos en Ollama:

```bash
docker exec valodoc-ollama ollama pull llama3.1:8b
docker exec valodoc-ollama ollama pull nomic-embed-text
```

Luego configurar backend:

```json
{
  "Ai": { "Provider": "ollama" },
  "Embeddings": { "Provider": "ollama" },
  "Rag": { "Provider": "qdrant" }
}
```

Reindexar documentos:

```bash
curl -X POST http://localhost:5237/api/ai/rag/reindex
```

Si no se habilita RAG vectorial, el asistente sigue usando búsqueda por keywords sobre SQL Server.

## Siguiente endurecimiento recomendado

- Agregar hash-chain a `AuditEvents` para detectar manipulación histórica.
- Sumar Apache Tika para DOCX/PPTX/XLSX y metadatos.
- Sumar OCRmyPDF para PDFs escaneados con capa de texto buscable.
- Agregar Playwright para E2E de carga, aprobación, capacitación y auditoría.
