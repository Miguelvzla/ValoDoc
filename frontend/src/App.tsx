import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider } from '@/contexts/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { Documents } from '@/pages/Documents'
import { DocumentDetail } from '@/pages/DocumentDetail'
import { NewDocument } from '@/pages/NewDocument'
import { Inbox } from '@/pages/Inbox'
import { Assistant } from '@/pages/Assistant'
import { Training } from '@/pages/Training'
import { Organigrama } from '@/pages/Organigrama'
import { Audit } from '@/pages/Audit'
import { Backlog } from '@/pages/Backlog'
import { AdminOverviewPage } from '@/pages/admin/AdminOverview'
import { AdminRoles } from '@/pages/admin/AdminRoles'
import { AdminUsers } from '@/pages/admin/AdminUsers'
import { AdminAreas } from '@/pages/admin/AdminAreas'
import { AdminProcesses } from '@/pages/admin/AdminProcesses'
import { Login } from '@/pages/Login'
import { AuthCallback } from '@/pages/AuthCallback'
import { useAuth } from '@/contexts/AuthContext'
import {
  canManageDocuments,
  canManageHumanCapital,
  canManageProcesses,
  canViewAudit,
} from '@/lib/access'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="auth/callback" element={<AuthCallback />} />
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="bandeja" element={<Inbox />} />
            <Route path="documentos" element={<Documents />} />
            <Route path="documentos/nuevo" element={<RequireAccess allow={canManageDocuments}><NewDocument /></RequireAccess>} />
            <Route path="documentos/:id" element={<DocumentDetail />} />
            <Route path="procesos" element={<RequireAccess allow={canManageProcesses}><AdminProcesses /></RequireAccess>} />
            <Route path="capacitacion" element={<Training />} />
            <Route path="organigrama" element={<Organigrama />} />
            <Route path="auditoria" element={<RequireAccess allow={canViewAudit}><Audit /></RequireAccess>} />
            <Route path="asistente" element={<Assistant />} />
            <Route path="backlog" element={<Backlog />} />
            <Route path="admin" element={<RequireAccess allow={canManageHumanCapital}><AdminOverviewPage /></RequireAccess>} />
            <Route path="admin/roles" element={<RequireAccess allow={canManageHumanCapital}><AdminRoles /></RequireAccess>} />
            <Route path="admin/usuarios" element={<RequireAccess allow={canManageHumanCapital}><AdminUsers /></RequireAccess>} />
            <Route path="admin/areas" element={<RequireAccess allow={canManageHumanCapital}><AdminAreas /></RequireAccess>} />
            <Route path="admin/procesos" element={<RequireAccess allow={canManageProcesses}><AdminProcesses /></RequireAccess>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App

function RequireAccess({
  allow,
  children,
}: {
  allow: (user: ReturnType<typeof useAuth>['user']) => boolean
  children: ReactNode
}) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!allow(user)) return <Navigate to="/backlog" replace />
  return children
}
