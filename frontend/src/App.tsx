import { BrowserRouter, Routes, Route } from 'react-router-dom'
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
import { AdminOverviewPage } from '@/pages/admin/AdminOverview'
import { AdminRoles } from '@/pages/admin/AdminRoles'
import { AdminUsers } from '@/pages/admin/AdminUsers'
import { AdminAreas } from '@/pages/admin/AdminAreas'
import { AdminProcesses } from '@/pages/admin/AdminProcesses'
import { Login } from '@/pages/Login'
import { AuthCallback } from '@/pages/AuthCallback'
import { Placeholder } from '@/pages/Placeholder'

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
          <Route path="documentos/nuevo" element={<NewDocument />} />
          <Route path="documentos/:id" element={<DocumentDetail />} />
          <Route path="procesos" element={<AdminProcesses />} />
          <Route path="capacitacion" element={<Training />} />
          <Route path="organigrama" element={<Organigrama />} />
          <Route
            path="auditoria"
            element={
              <Placeholder
                title="Trazabilidad y auditoría"
                description="Registro inmutable de todas las acciones del sistema. Cumplimiento BCRA. En desarrollo."
              />
            }
          />
          <Route path="asistente" element={<Assistant />} />
          <Route path="admin" element={<AdminOverviewPage />} />
          <Route path="admin/roles" element={<AdminRoles />} />
          <Route path="admin/usuarios" element={<AdminUsers />} />
          <Route path="admin/areas" element={<AdminAreas />} />
          <Route path="admin/procesos" element={<AdminProcesses />} />
        </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
