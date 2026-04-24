import { api } from './client'

export type AuditCategory = 'documento' | 'version' | 'workflow' | 'capacitacion'

export interface AuditEvent {
  id: string
  documentId: string | null
  codigo: string | null
  titulo: string | null
  actor: string
  category: AuditCategory | string
  action: string
  detail: string | null
  entityType: string | null
  source: 'registro' | 'derivado' | string
  fecha: string
}

export interface AuditQuery {
  documentId?: string
  category?: AuditCategory | string
  limit?: number
}

export async function listAudit(params: AuditQuery = {}) {
  return api<AuditEvent[]>('/api/auditoria', {
    params: params as Record<string, string | number | boolean | undefined>,
  })
}
