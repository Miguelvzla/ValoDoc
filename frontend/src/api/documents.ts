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
  producto: string | null
  version: string
  confidencial: boolean
  criticidad: string | null
  tags: string | null
  fechaVigencia: string | null
  fechaVencimiento: string | null
  ultimaModificacion: string
}

export interface DocumentDetail {
  id: string
  codigo: string
  titulo: string
  tipo: DocumentType
  estado: DocumentStatus | 'draft'
  areaId: string
  area: string
  ownerId: string
  owner: string
  macroprocesoId: string | null
  macroproceso: string | null
  procesoId: string | null
  proceso: string | null
  subprocesoId: string | null
  subproceso: string | null
  productoId: string | null
  producto: string | null
  version: string
  confidencial: boolean
  criticidad: string | null
  tags: string | null
  urlFuente: string | null
  sistemaAplicacion: string | null
  fechaAprobacion: string | null
  fechaVigencia: string | null
  proximaRevision: string | null
  fechaVencimiento: string | null
  observaciones: string | null
  fechaCreacion: string
  ultimaModificacion: string
}

export interface DocumentsQuery {
  query?: string
  estado?: DocumentStatus
  tipo?: DocumentType
  areaId?: string
  productoId?: string
  criticidad?: string
  vencimiento?: '30'
}

export async function listDocuments(params: DocumentsQuery = {}): Promise<DocumentListItem[]> {
  return api<DocumentListItem[]>('/api/documentos', {
    params: params as Record<string, string | undefined>,
  })
}

export async function listRelatedDocuments(id: string): Promise<DocumentListItem[]> {
  return api<DocumentListItem[]>(`/api/documentos/${id}/related`)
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
  productoId?: string | null
  confidencial: boolean
  criticidad?: string | null
  tags?: string | null
  urlFuente?: string | null
  sistemaAplicacion?: string | null
  fechaVigencia?: string | null
  proximaRevision?: string | null
  fechaVencimiento?: string | null
  observaciones?: string | null
}

export async function createDocument(payload: CreateDocumentPayload): Promise<DocumentDetail> {
  return api<DocumentDetail>('/api/documentos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export type UpdateDocumentPayload = CreateDocumentPayload

export async function updateDocument(id: string, payload: UpdateDocumentPayload): Promise<DocumentDetail> {
  return api<DocumentDetail>(`/api/documentos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function archiveDocument(id: string): Promise<void> {
  return api<void>(`/api/documentos/${id}`, {
    method: 'DELETE',
  })
}
