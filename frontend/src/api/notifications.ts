import { api } from './client'

export type NotificationType =
  | 'approvalRequested'
  | 'approvalGranted'
  | 'approvalRejected'
  | 'documentPublished'
  | 'expirationWarning'
  | 'versionUploaded'

export interface NotificationDto {
  id: string
  type: NotificationType
  mensaje: string
  documentId: string | null
  documentCodigo: string | null
  documentTitulo: string | null
  leida: boolean
  fechaCreacion: string
}

export async function listNotifications(onlyUnread = false, limit = 20) {
  return api<NotificationDto[]>('/api/notifications', {
    params: { onlyUnread, limit },
  })
}

export async function unreadCount(): Promise<number> {
  return api<number>('/api/notifications/unread-count')
}

export async function markRead(id: string) {
  return api<void>(`/api/notifications/${id}/read`, { method: 'POST' })
}

export async function markAllRead() {
  return api<void>('/api/notifications/read-all', { method: 'POST' })
}
