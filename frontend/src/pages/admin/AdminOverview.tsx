import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Award,
  Building2,
  FileText,
  Link2,
  AlertTriangle,
  ArrowRight,
  Settings,
  Loader2,
} from 'lucide-react'
import { Card, CardBody } from '@/components/ui/Card'
import { cn } from '@/lib/utils'
import { getAdminOverview, type AdminOverview } from '@/api/admin'

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAdminOverview()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-[1200px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Administración
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Configuración institucional.
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          Gestioná estructura, perfiles funcionales y asignaciones. Los cambios impactan
          inmediatamente en el plan de capacitación de los usuarios vinculados.
        </p>
      </header>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : !data ? (
        <p className="text-sm text-ink-500">No pudimos cargar el resumen.</p>
      ) : (
        <>
          {/* KPIs */}
          <section className="grid grid-cols-4 gap-4 mb-10">
            <Kpi icon={Users} label="Usuarios" value={data.totalUsers} />
            <Kpi icon={Award} label="Funciones" value={data.totalRoles} />
            <Kpi icon={Building2} label="Áreas" value={data.totalAreas} />
            <Kpi
              icon={FileText}
              label="Docs vigentes"
              value={data.totalDocumentsVigentes}
              hint={`de ${data.totalDocuments} totales`}
            />
          </section>

          {/* Alerts */}
          {data.usuariosSinRol > 0 && (
            <div className="mb-8 bg-status-review-soft/40 border border-status-review/40 rounded-md p-4 flex items-start gap-3">
              <AlertTriangle className="h-4 w-4 text-status-review shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-ink-950">
                  {data.usuariosSinRol} {data.usuariosSinRol === 1 ? 'usuario' : 'usuarios'} sin rol asignado
                </p>
                <p className="text-xs text-ink-600 mt-0.5">
                  Los usuarios sin rol no reciben capacitación obligatoria.
                </p>
              </div>
              <Link to="/admin/usuarios" className="text-xs font-semibold text-accent-700 hover:underline self-center">
                Revisar →
              </Link>
            </div>
          )}

          {/* Nav cards */}
          <section className="grid grid-cols-2 gap-4">
            <NavCard
              to="/admin/roles"
              icon={Award}
              title="Perfiles y funciones"
              description={`${data.totalRoles} perfiles definidos. Crear, editar, asociar responsabilidades.`}
            />
            <NavCard
              to="/admin/usuarios"
              icon={Users}
              title="Usuarios y asignaciones"
              description={`Asignar perfiles funcionales a ${data.totalUsers} usuarios.`}
            />
            <NavCard
              to="/documentos"
              icon={Link2}
              title="Asignación doc ↔ función"
              description={`${data.totalAssignments} obligatoriedades configuradas. Editá desde cada documento.`}
            />
            <NavCard
              to="/admin/areas"
              icon={Building2}
              title="Áreas institucionales"
              description={`${data.totalAreas} áreas. Crear, editar, eliminar.`}
            />
          </section>

          <p className="mt-10 text-xs text-ink-400 text-center">
            <Settings className="inline h-3 w-3 mr-1" />
            Configuraciones avanzadas (SMTP, Keycloak, Azure Blob) se administran vía variables de entorno del backend.
          </p>
        </>
      )}
    </div>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Users
  label: string
  value: number
  hint?: string
}) {
  return (
    <Card>
      <CardBody>
        <Icon className="h-4 w-4 text-ink-500 mb-3" />
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{label}</p>
        <p className="h-display text-h1 text-ink-950 tabular-nums mt-1">{value}</p>
        {hint && <p className="text-xs text-ink-500 mt-2">{hint}</p>}
      </CardBody>
    </Card>
  )
}

function NavCard({
  to,
  icon: Icon,
  title,
  description,
}: {
  to: string
  icon: typeof Users
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group p-6 rounded-md border border-ink-200 bg-paper-elevated',
        'hover:border-accent-500 hover:shadow-sm transition-all'
      )}
    >
      <div className="flex items-start justify-between">
        <span className="inline-flex h-10 w-10 rounded bg-accent-100 text-accent-700 items-center justify-center">
          <Icon className="h-5 w-5" />
        </span>
        <ArrowRight className="h-4 w-4 text-ink-300 group-hover:text-accent-700 group-hover:translate-x-1 transition-all" />
      </div>
      <p className="mt-4 text-base font-semibold text-ink-950">{title}</p>
      <p className="mt-1 text-sm text-ink-500">{description}</p>
    </Link>
  )
}
