import { api } from './client'

export interface Role {
  id: string
  nombre: string
  descripcion: string | null
  objetivo: string | null
  responsabilidades: string | null
  tareas: string | null
  controles: string | null
  competencias: string | null
  reportaA: string | null
  vigenteDesde: string | null
  vigenteHasta: string | null
  areaId: string | null
  areaNombre: string | null
  userCount: number
  documentCount: number
}

export interface CreateRolePayload {
  nombre: string
  descripcion?: string | null
  objetivo?: string | null
  responsabilidades?: string | null
  tareas?: string | null
  controles?: string | null
  competencias?: string | null
  reportaA?: string | null
  vigenteDesde?: string | null
  vigenteHasta?: string | null
  areaId?: string | null
}

export interface UserWithRoles {
  id: string
  nombre: string
  email: string
  area: string | null
  areaId: string | null
  roles: Array<{ id: string; nombre: string }>
}

export interface DocumentRoleAssignment {
  roleId: string
  nombre: string
  obligatorio: boolean
}

export interface AdminOverview {
  totalUsers: number
  totalRoles: number
  totalAreas: number
  totalDocuments: number
  totalDocumentsVigentes: number
  totalAssignments: number
  usuariosSinRol: number
}

export const listRoles = () => api<Role[]>('/api/roles')
export const getRole = (id: string) => api<Role>(`/api/roles/${id}`)
export const createRole = (p: CreateRolePayload) =>
  api<Role>('/api/roles', { method: 'POST', body: JSON.stringify(p) })
export const updateRole = (id: string, p: CreateRolePayload) =>
  api<void>(`/api/roles/${id}`, { method: 'PUT', body: JSON.stringify(p) })
export const deleteRole = (id: string) =>
  api<void>(`/api/roles/${id}`, { method: 'DELETE' })

export const listUsers = () => api<UserWithRoles[]>('/api/users')
export const setUserRoles = (userId: string, roleIds: string[]) =>
  api<void>(`/api/users/${userId}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ roleIds }),
  })

export const getDocumentRoles = (documentId: string) =>
  api<DocumentRoleAssignment[]>(`/api/documentos/${documentId}/roles`)
export const setDocumentRoles = (
  documentId: string,
  assignments: Array<{ roleId: string; obligatorio: boolean }>
) =>
  api<void>(`/api/documentos/${documentId}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ assignments }),
  })

export const getAdminOverview = () => api<AdminOverview>('/api/admin/overview')

export interface AreaDetail {
  id: string
  nombre: string
  userCount: number
  documentCount: number
  roleCount: number
}

export const createMacroproceso = (nombre: string) =>
  api<{ id: string; nombre: string }>('/api/macroprocesos', { method: 'POST', body: JSON.stringify({ nombre }) })
export const updateMacroproceso = (id: string, nombre: string) =>
  api<void>(`/api/macroprocesos/${id}`, { method: 'PUT', body: JSON.stringify({ nombre }) })
export const deleteMacroproceso = (id: string) =>
  api<void>(`/api/macroprocesos/${id}`, { method: 'DELETE' })
export const createProceso = (macroId: string, nombre: string) =>
  api<{ id: string; nombre: string; macroprocesoId: string }>(`/api/macroprocesos/${macroId}/procesos`, {
    method: 'POST', body: JSON.stringify({ nombre }),
  })
export const updateProceso = (id: string, nombre: string) =>
  api<void>(`/api/procesos/${id}`, { method: 'PUT', body: JSON.stringify({ nombre }) })
export const deleteProceso = (id: string) =>
  api<void>(`/api/procesos/${id}`, { method: 'DELETE' })
export const createSubproceso = (procesoId: string, nombre: string) =>
  api<{ id: string; nombre: string; procesoId: string }>(`/api/procesos/${procesoId}/subprocesos`, {
    method: 'POST', body: JSON.stringify({ nombre }),
  })
export const updateSubproceso = (id: string, nombre: string) =>
  api<void>(`/api/subprocesos/${id}`, { method: 'PUT', body: JSON.stringify({ nombre }) })
export const deleteSubproceso = (id: string) =>
  api<void>(`/api/subprocesos/${id}`, { method: 'DELETE' })

export const listAreas = () => api<AreaDetail[]>('/api/areas')
export const createArea = (nombre: string) =>
  api<AreaDetail>('/api/areas', { method: 'POST', body: JSON.stringify({ nombre }) })
export const updateArea = (id: string, nombre: string) =>
  api<void>(`/api/areas/${id}`, { method: 'PUT', body: JSON.stringify({ nombre }) })
export const deleteArea = (id: string) =>
  api<void>(`/api/areas/${id}`, { method: 'DELETE' })
