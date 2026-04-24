import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Award,
  Loader2,
  BarChart3,
  Users,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn, formatDate } from '@/lib/utils'
import {
  getMyTraining,
  markDocRead,
  getTrainingDashboard,
  type MyTraining,
  type TrainingDashboard,
  type TrainingItem,
} from '@/api/training'
import { typeLabels } from '@/data/documents'
import { useAuth } from '@/contexts/AuthContext'
import { canViewTrainingDashboard } from '@/lib/access'

type Tab = 'me' | 'dashboard'

export function Training() {
  const { user } = useAuth()
  const mayViewDashboard = canViewTrainingDashboard(user)
  const [tab, setTab] = useState<Tab>('me')

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Capacitación
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Tu plan de lectura obligatoria.
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          Los documentos asignados a tu rol deben estar leídos y actualizados. La última
          versión aprobada reemplaza la anterior automáticamente.
        </p>
      </header>

      <div className="flex items-center gap-1 mb-6 border-b border-ink-200">
        <TabButton active={tab === 'me'} onClick={() => setTab('me')} icon={GraduationCap} label="Mi plan" />
        {mayViewDashboard && (
          <TabButton active={tab === 'dashboard'} onClick={() => setTab('dashboard')} icon={BarChart3} label="Cumplimiento institucional" />
        )}
      </div>

      {tab === 'me' || !mayViewDashboard ? <MyPlan /> : <DashboardView />}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: typeof GraduationCap
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-4 h-10 text-sm font-medium transition-colors relative flex items-center gap-2',
        active ? 'text-accent-700' : 'text-ink-600 hover:text-ink-950'
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
      {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-700" />}
    </button>
  )
}

/* ========== Mi Plan ========== */

function MyPlan() {
  const [data, setData] = useState<MyTraining | null>(null)
  const [loading, setLoading] = useState(true)
  const [markingId, setMarkingId] = useState<string | null>(null)

  const reload = async () => {
    try {
      setData(await getMyTraining())
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [])

  const handleMark = async (item: TrainingItem) => {
    setMarkingId(item.documentId)
    try {
      await markDocRead(item.documentId)
      await reload()
    } finally {
      setMarkingId(null)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
      </div>
    )
  }

  if (!data) {
    return <p className="text-sm text-ink-500">No pudimos cargar tu plan. Probá recargar.</p>
  }

  const { summary, myRoles, items } = data

  return (
    <div>
      {/* Funciones + summary */}
      <div className="grid grid-cols-[2fr_3fr] gap-4 mb-8">
        <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
          <div className="flex items-center gap-2 mb-3">
            <Award className="h-4 w-4 text-accent-700" />
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Tus funciones
            </p>
          </div>
          {myRoles.length === 0 ? (
            <p className="text-sm text-ink-500 italic">Sin funciones asignadas.</p>
          ) : (
            <ul className="space-y-1.5">
              {myRoles.map((r) => (
                <li
                  key={r}
                  className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-accent-100 text-accent-900 text-xs font-semibold mr-2"
                >
                  <Award className="h-3 w-3" />
                  {r}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-ink-950 text-paper rounded-md p-5 grid grid-cols-4 gap-4">
          <SummaryCell label="Total" value={summary.total} tone="default" />
          <SummaryCell label="Leídos" value={summary.leidos} tone="approved" />
          <SummaryCell label="Pendientes" value={summary.pendientes} tone="pending" />
          <SummaryCell label="Cumplimiento" value={`${summary.cumplimiento}%`} tone="brand" />
        </div>
      </div>

      {/* Items */}
      {items.length === 0 ? (
        <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md py-16 text-center">
          <GraduationCap className="h-8 w-8 text-ink-300 mx-auto mb-3" />
          <p className="text-ink-950 font-medium">Sin documentación obligatoria asignada</p>
          <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
            Tu rol actual no tiene documentos marcados como obligatorios. Consultá con
            Capital Humano si creés que falta algo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <TrainingCard
              key={item.documentId}
              item={item}
              marking={markingId === item.documentId}
              onMarkRead={() => handleMark(item)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function SummaryCell({
  label,
  value,
  tone,
}: {
  label: string
  value: string | number
  tone: 'default' | 'approved' | 'pending' | 'brand'
}) {
  const valueClass = {
    default: 'text-paper',
    approved: 'text-emerald-300',
    pending: 'text-rose-300',
    brand: 'text-accent-300',
  }[tone]
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">{label}</p>
      <p className={cn('mt-1 h-display text-[32px] tabular-nums leading-none', valueClass)}>
        {value}
      </p>
    </div>
  )
}

function TrainingCard({
  item,
  marking,
  onMarkRead,
}: {
  item: TrainingItem
  marking: boolean
  onMarkRead: () => void
}) {
  const status = item.desactualizado ? 'desactualizado' : item.leido ? 'leido' : 'pendiente'
  return (
    <div
      className={cn(
        'bg-paper-elevated border rounded-md p-5 transition-colors',
        status === 'leido' && 'border-ink-200 bg-status-approved-soft/30',
        status === 'desactualizado' && 'border-status-review/40 bg-status-review-soft/30',
        status === 'pendiente' && 'border-ink-200'
      )}
    >
      <div className="flex items-start gap-4">
        <span
          className={cn(
            'h-10 w-10 shrink-0 rounded flex items-center justify-center',
            status === 'leido' && 'bg-status-approved-soft text-status-approved',
            status === 'desactualizado' && 'bg-status-review-soft text-status-review',
            status === 'pendiente' && 'bg-ink-100 text-ink-500'
          )}
        >
          {status === 'leido' ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : status === 'desactualizado' ? (
            <AlertTriangle className="h-5 w-5" />
          ) : (
            <Clock className="h-5 w-5" />
          )}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 text-xs">
            <Link
              to={`/documentos/${item.documentId}`}
              className="font-mono tabular-nums text-ink-500 hover:text-accent-700"
            >
              {item.codigo}
            </Link>
            <span className="text-ink-300">·</span>
            <span className="uppercase tracking-wider text-ink-500 font-semibold">
              {typeLabels[item.tipo]}
            </span>
            <span className="text-ink-300">·</span>
            <span className="font-mono tabular-nums text-ink-500">v{item.version}</span>
            {status === 'desactualizado' && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-status-review-soft text-status-review text-[10px] font-semibold uppercase tracking-wider">
                Nueva versión
              </span>
            )}
          </div>
          <Link
            to={`/documentos/${item.documentId}`}
            className="block font-semibold text-ink-950 hover:text-accent-700 transition-colors"
          >
            {item.titulo}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
            <span>Área: <span className="text-ink-700">{item.area}</span></span>
            <span>
              Asignado por función: <span className="text-ink-700">{item.rolesQueLoAsignaron.join(' · ')}</span>
            </span>
            {item.leido && item.visualizadoEn && (
              <span>
                {status === 'desactualizado' ? 'Última lectura' : 'Leído'}: v{item.versionLeida}{' '}
                <time className="font-mono tabular-nums">{formatDate(item.visualizadoEn)}</time>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to={`/documentos/${item.documentId}`}>
            <Button variant="ghost" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
              Ver
            </Button>
          </Link>
          {status !== 'leido' && (
            <Button
              size="sm"
              onClick={onMarkRead}
              loading={marking}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              className="!bg-status-approved hover:!bg-emerald-700"
            >
              {status === 'desactualizado' ? 'Confirmar nueva versión' : 'Marcar como leído'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ========== Dashboard ========== */

function DashboardView() {
  const [data, setData] = useState<TrainingDashboard | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getTrainingDashboard()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
      </div>
    )
  }

  if (!data) return <p className="text-sm text-ink-500">Sin datos.</p>

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-4 gap-4">
        <GlobalKpi icon={Users} label="Usuarios" value={data.totalUsuarios} hint="con al menos un rol" />
        <GlobalKpi icon={FileText} label="Asignaciones" value={data.totalAsignaciones} hint="docs obligatorios totales" />
        <GlobalKpi icon={CheckCircle2} label="Completadas" value={data.totalCompletados} hint="leídas en versión vigente" />
        <GlobalKpi
          icon={Award}
          label="Cumplimiento global"
          value={`${data.cumplimientoGlobal}%`}
          hint="leídos / asignados"
          highlight
        />
      </div>

      {/* Por área */}
      <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
        <div className="px-6 py-4 border-b border-ink-100">
          <h3 className="text-h3 font-semibold text-ink-950">Cumplimiento por área</h3>
          <p className="text-sm text-ink-500 mt-1">Ordenado de menor a mayor cumplimiento.</p>
        </div>
        {data.porArea.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-ink-500">Sin datos por área.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-100 bg-ink-50">
                <Th>Área</Th>
                <Th className="w-28 text-right">Usuarios</Th>
                <Th className="w-32 text-right">Asignaciones</Th>
                <Th className="w-32 text-right">Completadas</Th>
                <Th className="w-40">Cumplimiento</Th>
              </tr>
            </thead>
            <tbody>
              {data.porArea.map((a) => (
                <tr key={a.area} className="border-b border-ink-100 last:border-0 hover:bg-ink-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-ink-950">{a.area}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">{a.usuarios}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">{a.asignaciones}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">{a.completados}</td>
                  <td className="px-4 py-3">
                    <CumplimientoBar pct={a.cumplimiento} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Por usuario */}
      <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
        <div className="px-6 py-4 border-b border-ink-100">
          <h3 className="text-h3 font-semibold text-ink-950">Cumplimiento por usuario</h3>
          <p className="text-sm text-ink-500 mt-1">Ordenado por cumplimiento ascendente.</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50">
              <Th>Usuario</Th>
              <Th>Área</Th>
              <Th>Funciones</Th>
              <Th className="w-24 text-right">Asig.</Th>
              <Th className="w-24 text-right">Leídos</Th>
              <Th className="w-36">Cumplimiento</Th>
            </tr>
          </thead>
          <tbody>
            {data.porUsuario.map((u) => (
              <tr key={u.userId} className="border-b border-ink-100 last:border-0 hover:bg-ink-50 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium text-ink-950">{u.nombre}</p>
                  <p className="text-xs text-ink-500 font-mono">{u.email}</p>
                </td>
                <td className="px-4 py-3 text-ink-700">{u.area ?? '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {u.roles.length === 0 ? (
                      <span className="text-xs text-ink-400 italic">sin función</span>
                    ) : (
                      u.roles.map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center px-2 h-5 rounded bg-ink-100 text-ink-700 text-[10px] font-semibold uppercase tracking-wider"
                        >
                          {r}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">{u.asignados}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">{u.leidos}</td>
                <td className="px-4 py-3">
                  <CumplimientoBar pct={u.cumplimiento} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn('px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500', className)}>
      {children}
    </th>
  )
}

function GlobalKpi({
  icon: Icon,
  label,
  value,
  hint,
  highlight,
}: {
  icon: typeof Users
  label: string
  value: string | number
  hint: string
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        'border rounded-md p-5',
        highlight ? 'bg-ink-950 text-paper border-ink-950' : 'bg-paper-elevated border-ink-200'
      )}
    >
      <Icon className={cn('h-4 w-4 mb-3', highlight ? 'text-accent-300' : 'text-ink-500')} />
      <p className={cn('text-xs font-semibold uppercase tracking-wider', highlight ? 'text-ink-400' : 'text-ink-500')}>
        {label}
      </p>
      <p className={cn('h-display text-h1 tabular-nums mt-1', highlight ? 'text-paper' : 'text-ink-950')}>
        {value}
      </p>
      <p className={cn('text-xs mt-2', highlight ? 'text-ink-400' : 'text-ink-500')}>{hint}</p>
    </div>
  )
}

function CumplimientoBar({ pct }: { pct: number }) {
  const tone = pct >= 80 ? 'approved' : pct >= 50 ? 'review' : 'pending'
  const barClass = {
    approved: 'bg-status-approved',
    review: 'bg-status-review',
    pending: 'bg-status-pending',
  }[tone]
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-ink-100 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', barClass)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono tabular-nums text-ink-700 w-12 text-right">{pct}%</span>
    </div>
  )
}
