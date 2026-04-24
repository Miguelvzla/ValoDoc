import { api } from './client'
import type { DocumentStatus } from '@/data/documents'

export interface DocumentVersionDto {
  id: string
  documentId: string
  version: string
  comentario: string | null
  estado: DocumentStatus | 'draft'
  urlArchivo: string | null
  creadoPor: string | null
  fechaCreacion: string
  ocrEngine: string | null
  ocrConfidence: number | null
  textoExtraidoCaracteres: number | null
  ocrProcesadoEn: string | null
}

export async function listVersions(documentId: string) {
  return api<DocumentVersionDto[]>(`/api/documentos/${documentId}/versions`)
}

export async function uploadVersion(
  documentId: string,
  file: File,
  version: string,
  comentario?: string
): Promise<DocumentVersionDto> {
  const form = new FormData()
  form.append('file', file)
  form.append('version', version)
  if (comentario) form.append('comentario', comentario)

  const base = import.meta.env.VITE_API_URL ?? 'http://localhost:5237'
  const res = await fetch(`${base}/api/documentos/${documentId}/versions`, {
    method: 'POST',
    body: form,
  })
  if (!res.ok) {
    let body: unknown
    try { body = await res.json() } catch {}
    throw new Error(`Upload failed (${res.status}): ${JSON.stringify(body)}`)
  }
  return (await res.json()) as DocumentVersionDto
}

export function downloadUrl(documentId: string, versionId: string) {
  const base = import.meta.env.VITE_API_URL ?? 'http://localhost:5237'
  return `${base}/api/documentos/${documentId}/versions/${versionId}/file`
}

export function inlineUrl(documentId: string, versionId: string) {
  return `${downloadUrl(documentId, versionId)}?inline=true`
}

/** Mime/extension detection from filename or explicit content type */
export type PreviewKind = 'pdf' | 'image' | 'text' | 'office' | 'unknown'

export function detectPreviewKind(fileName: string | null | undefined): PreviewKind {
  if (!fileName) return 'unknown'
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return 'pdf'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image'
  if (['txt', 'md', 'csv', 'log', 'json', 'xml'].includes(ext)) return 'text'
  if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'vsdx'].includes(ext)) return 'office'
  return 'unknown'
}
