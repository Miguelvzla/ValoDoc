import { api } from './client'

export interface OrgProcessLink {
  macroprocesoId: string | null
  macroproceso: string | null
  procesoId: string | null
  proceso: string | null
  subprocesoId: string | null
  subproceso: string | null
  documentCount: number
}

export interface OrgUnit {
  id: string
  nombre: string
  tipo: 'area' | 'role' | 'group'
  count: number | null
  children: OrgUnit[]
  descripcion: string | null
  documentCount: number
  procesos: OrgProcessLink[] | null
}

export async function getOrganigrama() {
  return api<OrgUnit[]>('/api/organigrama')
}
