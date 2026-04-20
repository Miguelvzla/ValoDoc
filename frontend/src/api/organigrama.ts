import { api } from './client'

export interface OrgUnit {
  id: string
  nombre: string
  tipo: 'area' | 'role' | 'group'
  count: number | null
  children: OrgUnit[]
}

export async function getOrganigrama() {
  return api<OrgUnit[]>('/api/organigrama')
}
