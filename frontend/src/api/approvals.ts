import { api } from './client'

export type ApprovalStatus = 'pendiente' | 'aprobado' | 'rechazado'

export interface DocumentApprovalDto {
  id: string
  documentId: string
  areaId: string
  area: string
  usuarioId: string | null
  usuario: string | null
  estado: ApprovalStatus
  orden: number
  comentario: string | null
  fecha: string | null
}

export async function listApprovals(documentId: string) {
  return api<DocumentApprovalDto[]>(`/api/documentos/${documentId}/approvals`)
}

export async function registerDecision(
  documentId: string,
  approvalId: string,
  decision: ApprovalStatus,
  comentario?: string
) {
  return api<DocumentApprovalDto>(
    `/api/documentos/${documentId}/approvals/${approvalId}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, comentario }),
    }
  )
}

export async function submitForReview(
  documentId: string,
  areaIds: string[],
  secuencial = false
) {
  return api<void>(`/api/documentos/${documentId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ areaIds, secuencial }),
  })
}
