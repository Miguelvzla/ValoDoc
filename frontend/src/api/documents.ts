import { api } from './client'
import type { DocumentStatus, DocumentType } from '@/data/documents'

export interface DocumentListItem {
  id: string
  codigo: string
  titulo: string
  tipo: DocumentType
  estado: DocumentStatus | 'draft'
  area: string
  owner: string
  macroproceso: string
  proceso: string | null
  version: string
  confidencial: boolean
  fechaVigencia: string | null
  ultimaModificacion: string
}

export interface DocumentDetail {
  id: string
  codigo: string
  titulo: string
  tipo: DocumentType
  estado: DocumentStatus | 'draft'
  area: string
  owner: string
  macroproceso: string | null
  proceso: string | null
  subproceso: string | null
  version: string
  confidencial: boolean
  fechaAprobacion: string | null
  fechaVigencia: string | null
  proximaRevision: string | null
  observaciones: string | null
  fechaCreacion: string
  ultimaModificacion: string
}

export interface DocumentsQuery {
  query?: string
  estado?: DocumentStatus
  tipo?: DocumentType
  areaId?: string
}

export async function listDocuments(params: DocumentsQuery = {}): Promise<DocumentListItem[]> {
  return api<DocumentListItem[]>('/api/documentos', {
    params: params as Record<string, string | undefined>,
  })
}

export async function getDocument(id: string): Promise<DocumentDetail> {
  return api<DocumentDetail>(`/api/documentos/${id}`)
}

export interface CreateDocumentPayload {
  codigo: string
  titulo: string
  tipo: DocumentType
  areaId: string
  ownerId: string
  macroprocesoId?: string | null
  procesoId?: string | null
  subprocesoId?: string | null
  confidencial: boolean
  fechaVigencia?: string | null
  proximaRevision?: string | null
  observaciones?: string | null
}

export async function createDocument(payload: CreateDocumentPayload): Promise<DocumentDetail> {
  return api<DocumentDetail>('/api/documentos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
