import { api } from './client'
import type { DocumentType } from '@/data/documents'

export interface TrainingItem {
  documentId: string
  codigo: string
  titulo: string
  tipo: DocumentType
  area: string
  version: string
  leido: boolean
  versionLeida: string | null
  visualizadoEn: string | null
  desactualizado: boolean
  rolesQueLoAsignaron: string[]
}

export interface TrainingSummary {
  total: number
  leidos: number
  pendientes: number
  desactualizados: number
  cumplimiento: number
}

export interface MyTraining {
  summary: TrainingSummary
  myRoles: string[]
  items: TrainingItem[]
}

export interface TrainingDashboardRow {
  area: string
  usuarios: number
  asignaciones: number
  completados: number
  cumplimiento: number
}

export interface TrainingDashboardUser {
  userId: string
  nombre: string
  email: string
  area: string | null
  roles: string[]
  asignados: number
  leidos: number
  cumplimiento: number
}

export interface TrainingDashboard {
  totalUsuarios: number
  totalAsignaciones: number
  totalCompletados: number
  cumplimientoGlobal: number
  porArea: TrainingDashboardRow[]
  porUsuario: TrainingDashboardUser[]
}

export async function getMyTraining() {
  return api<MyTraining>('/api/training/me')
}

export async function markDocRead(documentId: string) {
  return api<void>(`/api/training/${documentId}/mark-read`, { method: 'POST' })
}

export async function getTrainingDashboard() {
  return api<TrainingDashboard>('/api/training/dashboard')
}
