import { api } from './client'

export interface ExpirationAlert {
  documentId: string
  codigo: string
  titulo: string
  area: string
  proximaRevision: string
  diasRestantes: number
}

export interface DashboardStats {
  totalVigentes: number
  totalRevision: number
  totalPendientes: number
  totalObsoletos: number
  porVencer30Dias: number
  vencidos: number
  cumplimiento: number
  proximasRevisiones: ExpirationAlert[]
}

export async function getDashboardStats() {
  return api<DashboardStats>('/api/dashboard/stats')
}
