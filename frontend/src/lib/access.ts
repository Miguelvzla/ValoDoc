import type { CurrentUser } from '@/api/auth'

export function hasAdminAccess(user: CurrentUser | null) {
  return hasAny(user, ['administrador', 'admin', 'admin sistema', 'administrador de sistemas'])
}

export function canManageDocuments(user: CurrentUser | null) {
  return hasAdminAccess(user) || hasAny(user, ['procesos', 'especialista de procesos'])
}

export function canManageProcesses(user: CurrentUser | null) {
  return canManageDocuments(user)
}

export function canManageHumanCapital(user: CurrentUser | null) {
  return hasAdminAccess(user) || hasAny(user, ['capital humano', 'capital_humano', 'especialista de capital humano'])
}

export function canViewAudit(user: CurrentUser | null) {
  return hasAdminAccess(user) || canManageDocuments(user) || hasAny(user, ['auditoria', 'auditoría', 'auditoria interna', 'auditor interno', 'auditor'])
}

export function canViewTrainingDashboard(user: CurrentUser | null) {
  return hasAdminAccess(user) || canManageHumanCapital(user) || canViewAudit(user)
}

function hasAny(user: CurrentUser | null, expected: string[]) {
  if (!user) return false
  const values = [user.area, ...(user.roles ?? [])]
    .filter((v): v is string => Boolean(v))
    .map(normalize)
  const set = new Set(values)
  return expected.map(normalize).some((value) => set.has(value))
}

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}
