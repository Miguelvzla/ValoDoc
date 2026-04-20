import { api } from './client'
import type { DocumentType } from '@/data/documents'

export interface InboxItem {
  approvalId: string
  documentId: string
  documentCodigo: string
  documentTitulo: string
  tipo: DocumentType
  area: string
  owner: string
  version: string
  orden: number
  fechaEnvio: string
}

export async function getMyInbox() {
  return api<InboxItem[]>('/api/inbox/me')
}
