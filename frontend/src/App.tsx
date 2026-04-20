import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { Documents } from '@/pages/Documents'
import { DocumentDetail } from '@/pages/DocumentDetail'
import { NewDocument } from '@/pages/NewDocument'
import { Login } from '@/pages/Login'
import { Placeholder } from '@/pages/Placeholder'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="documentos" element={<Documents />} />
          <Route path="documentos/nuevo" element={<NewDocument />} />
          <Route path="documentos/:id" element={<DocumentDetail />} />
          <Route
            path="procesos"
            element={
              <Placeholder
                title="Mapa de procesos"
                description="Vista jerárquica del banco: macroprocesos, procesos y subprocesos con navegación visual. En desarrollo."
              />
            }
          />
          <Route
            path="capacitacion"
            element={
              <Placeholder
                title="Capacitación por rol"
                description="Asignación automática de documentación obligatoria por rol, con seguimiento de avance. En desarrollo."
              />
            }
          />
          <Route
            path="organigrama"
            element={
              <Placeholder
                title="Organigrama institucional"
                description="Jerarquía de áreas y roles vinculada al Manual de Funciones. En desarrollo."
              />
            }
          />
          <Route
            path="auditoria"
            element={
              <Placeholder
                title="Trazabilidad y auditoría"
                description="Registro inmutable de todas las acciones del sistema. Cumplimiento BCRA. En desarrollo."
              />
            }
          />
          <Route
            path="asistente"
            element={
              <Placeholder
                title="Asistente inteligente"
                description="Consultas en lenguaje natural sobre la documentación del banco con respuestas citadas. En desarrollo."
              />
            }
          />
          <Route
            path="admin"
            element={
              <Placeholder
                title="Administración"
                description="Gestión de usuarios, flujos de aprobación, metadatos y configuración institucional."
              />
            }
          />
        </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
