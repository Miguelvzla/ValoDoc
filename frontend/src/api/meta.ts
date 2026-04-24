import { api } from './client'

export interface AreaRef { id: string; nombre: string }
export interface UserRef { id: string; nombre: string; email: string }
export interface SubprocesoRef { id: string; nombre: string }
export interface ProcesoRef { id: string; nombre: string; subprocesos: SubprocesoRef[] }
export interface MacroprocesoRef { id: string; nombre: string; procesos: ProcesoRef[] }
export interface ProductoRef { id: string; nombre: string; descripcion: string | null }

export const getAreas = () => api<AreaRef[]>('/api/meta/areas')
export const getUsers = () => api<UserRef[]>('/api/meta/usuarios')
export const getMacroprocesos = () => api<MacroprocesoRef[]>('/api/meta/macroprocesos')
export const getProductos = () => api<ProductoRef[]>('/api/meta/productos')
