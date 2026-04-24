import { api } from './client'

export interface OcrResponse {
  text: string
  engine: string
  confidence: number
  charCount: number
  elapsedMs: number
  documentCodigo: string
  version: string
}

export async function extractOcr(documentId: string, versionId: string) {
  return api<OcrResponse>(`/api/ai/ocr/${documentId}/versions/${versionId}`, {
    method: 'POST',
  })
}
