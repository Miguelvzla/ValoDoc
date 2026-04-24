import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ChevronRight,
  Calendar,
  Plus,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardBody, CardDescription } from '@/components/ui/Card'
import { StatusPill } from '@/components/ui/StatusPill'
import { typeLabels } from '@/data/documents'
import { formatDateLong, cn } from '@/lib/utils'
import { listDocuments, type DocumentListItem } from '@/api/documents'
import { getDashboardStats, type DashboardStats } from '@/api/dashboard'
import { getMyInbox, type InboxItem } from '@/api/inbox'
import { useAuth } from '@/contexts/AuthContext'

export function Dashboard() {
  const { user } = useAuth()
  const [docs, setDocs] = useState<DocumentListItem[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [inbox, setInbox] = useState<InboxItem[]>([])
  useEffect(() => {
    Promise.all([
      listDocuments(),
      getDashboardStats(),
      getMyInbox().catch(() => []),
    ])
      .then(([d, s, i]) => {
        setDocs(d)
        setStats(s)
        setInbox(i)
      })
      .catch(() => {})
  }, [])

  const recientes = docs.slice(0, 5)
  const firstName = user?.nombre.split(' ')[0] ?? ''

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      {/* Hero editorial */}
      <header className="mb-10 pb-8 border-b border-ink-200 flex items-start justify-between gap-8">
        <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-3">
          Tablero · Lunes 20 de abril, 2026
        </p>
        <h1 className="h-display text-display text-ink-950 text-balance max-w-2xl">
          Buen día{firstName && `, ${firstName}`}.
          {inbox.length > 0 ? (
            <>
              <span className="italic text-ink-500"> Hoy tenés </span>
              <span className="text-accent-700">
                {inbox.length} {inbox.length === 1 ? 'documento' : 'documentos'}
              </span>
              <span className="italic text-ink-500"> esperando tu revisión.</span>
            </>
          ) : (
            <span className="italic text-ink-500"> Tu bandeja está al día.</span>
          )}
        </h1>
        </div>
        <Link
          to="/documentos/nuevo"
          className="mt-2 shrink-0 inline-flex h-9 items-center justify-center gap-2 rounded-md bg-accent-700 px-4 text-sm font-medium text-white transition-colors hover:bg-accent-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Nuevo documento
        </Link>
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-4 gap-4 mb-10">
        <KpiCard
          label="Vigentes"
          value={stats ? String(stats.totalVigentes) : '—'}
          delta={
            stats
              ? `sobre ${stats.totalVigentes + stats.totalRevision + stats.totalPendientes + stats.totalObsoletos} totales`
              : 'cargando'
          }
          icon={CheckCircle2}
          accent="approved"
          to="/documentos?estado=approved"
        />
        <KpiCard
          label="En revisión"
          value={stats ? String(stats.totalRevision) : '—'}
          delta={inbox.length > 0 ? `${inbox.length} en tu bandeja` : 'esperando aprobación'}
          icon={Clock}
          accent="review"
          to="/documentos?estado=review"
        />
        <KpiCard
          label="Por vencer 30d"
          value={stats ? String(stats.porVencer30Dias + stats.vencidos) : '—'}
          delta={stats && stats.vencidos > 0 ? `${stats.vencidos} ya vencidos` : 'próximas revisiones'}
          icon={AlertTriangle}
          accent={stats && stats.vencidos > 0 ? 'pending' : 'review'}
          to="/documentos?vencimiento=30"
        />
        <KpiCard
          label="Cumplimiento"
          value={stats ? `${stats.cumplimiento}%` : '—'}
          delta="vigentes / total"
          trend="up"
          icon={TrendingUp}
          accent="brand"
        />
      </section>

      {/* Upcoming expirations */}
      {stats && stats.proximasRevisiones.length > 0 && (
        <section className="mb-10">
          <Card className="border-status-review/40 bg-status-review-soft/30">
            <CardHeader className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 h-9 w-9 rounded bg-status-review-soft text-status-review flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>Próximas a vencer</CardTitle>
                  <CardDescription>
                    Documentos vigentes cuya próxima revisión se acerca (o ya pasó).
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <div className="border-t border-ink-100">
              <table className="w-full text-sm">
                <tbody>
                  {stats.proximasRevisiones.map((alert, i) => {
                    const urgente = alert.diasRestantes <= 0
                    return (
                      <tr
                        key={alert.documentId}
                        className={cn(
                          'hover:bg-paper-elevated transition-colors',
                          i !== stats.proximasRevisiones.length - 1 && 'border-b border-ink-100'
                        )}
                      >
                        <td className="pl-6 pr-3 py-3 w-32">
                          <Link
                            to={`/documentos/${alert.documentId}`}
                            className="font-mono text-xs text-ink-500 tabular-nums hover:text-accent-700"
                          >
                            {alert.codigo}
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          <Link
                            to={`/documentos/${alert.documentId}`}
                            className="font-medium text-ink-950 hover:text-accent-700 line-clamp-1 block"
                          >
                            {alert.titulo}
                          </Link>
                          <p className="text-xs text-ink-500 mt-0.5">{alert.area}</p>
                        </td>
                        <td className="px-3 py-3 w-40">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Calendar className="h-3 w-3 text-ink-400" />
                            <time className="font-mono tabular-nums text-ink-600">
                              {formatDateLong(alert.proximaRevision)}
                            </time>
                          </div>
                        </td>
                        <td className="pr-6 pl-3 py-3 w-36 text-right">
                          <span
                            className={cn(
                              'inline-flex items-center px-2.5 h-6 rounded-full text-xs font-semibold uppercase tracking-wider font-mono tabular-nums',
                              urgente
                                ? 'bg-status-pending-soft text-status-pending'
                                : 'bg-status-review-soft text-status-review'
                            )}
                          >
                            {urgente
                              ? `Vencido ${Math.abs(alert.diasRestantes)}d`
                              : `En ${alert.diasRestantes}d`}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      )}

      {/* Two-col */}
      <section className="grid grid-cols-3 gap-6">
        {/* Recientes (2 cols) */}
        <div className="col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex items-start justify-between">
              <div>
                <CardTitle>Modificados recientemente</CardTitle>
                <CardDescription>
                  Últimos cambios en documentos que sigo o administro
                </CardDescription>
              </div>
              <Link
                to="/documentos"
                className="inline-flex h-7 items-center justify-center gap-1 rounded-sm px-3 text-xs font-medium text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              >
                Ver todos
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <div className="border-t border-ink-100">
              <table className="w-full text-sm">
                <tbody>
                  {recientes.map((doc, i) => (
                    <tr
                      key={doc.id}
                      className={`group hover:bg-ink-50 transition-colors cursor-pointer ${
                        i !== recientes.length - 1 ? 'border-b border-ink-100' : ''
                      }`}
                      onClick={() => (window.location.href = `/documentos/${doc.id}`)}
                    >
                      <td className="pl-6 pr-3 py-3.5 w-32">
                        <Link
                          to={`/documentos/${doc.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono text-xs text-ink-500 tabular-nums hover:text-accent-700"
                        >
                          {doc.codigo}
                        </Link>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-ink-950 line-clamp-1 group-hover:text-accent-700 transition-colors">
                          {doc.titulo}
                        </p>
                        <p className="text-xs text-ink-500 mt-0.5">
                          {typeLabels[doc.tipo]} · v{doc.version} · {doc.area}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusPill status={doc.estado} />
                      </td>
                      <td className="pr-6 pl-3 py-3.5 text-right">
                        <time className="text-xs text-ink-400 font-mono tabular-nums">
                          {formatDateLong(doc.ultimaModificacion)}
                        </time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Procesos hotspot */}
          <Card>
            <CardHeader>
              <CardTitle>Procesos con más actividad</CardTitle>
              <CardDescription>Dónde se está moviendo la documentación</CardDescription>
            </CardHeader>
            <CardBody className="pt-0">
              <div className="grid grid-cols-3 gap-px bg-ink-100 rounded overflow-hidden">
                {[
                  { label: 'Crédito', pct: 38, count: 342 },
                  { label: 'Operaciones', pct: 24, count: 215 },
                  { label: 'Cumplimiento', pct: 18, count: 163 },
                ].map((p) => (
                  <div key={p.label} className="bg-paper-elevated p-5">
                    <p className="text-xs uppercase tracking-wider text-ink-500 font-semibold mb-2">
                      {p.label}
                    </p>
                    <p className="text-h1 h-display text-ink-950 tabular-nums">{p.count}</p>
                    <div className="mt-3 h-1 bg-ink-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-700 rounded-full"
                        style={{ width: `${p.pct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-ink-500 font-mono tabular-nums">
                      {p.pct}% del total
                    </p>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Pendientes (1 col) */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Tu bandeja</CardTitle>
                <Link
                  to="/bandeja"
                  className="text-xs font-mono tabular-nums text-accent-700 font-semibold hover:underline"
                >
                  {inbox.length} pendiente{inbox.length === 1 ? '' : 's'}
                </Link>
              </div>
              <CardDescription>Esperando tu aprobación</CardDescription>
            </CardHeader>
            <CardBody className="pt-0 space-y-3">
              {inbox.length === 0 ? (
                <p className="text-xs text-ink-500 italic text-center py-4">
                  No tenés aprobaciones pendientes.
                </p>
              ) : (
                inbox.slice(0, 3).map((item) => (
                <Link
                  key={item.approvalId}
                  to={`/documentos/${item.documentId}`}
                  className="block group p-4 rounded border border-ink-100 hover:border-ink-300 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-mono text-xs text-ink-500 tabular-nums">
                      {item.documentCodigo}
                    </span>
                    <StatusPill status="review" />
                  </div>
                  <p className="text-sm font-medium text-ink-950 line-clamp-2 mb-3 group-hover:text-accent-700 transition-colors">
                    {item.documentTitulo}
                  </p>
                  <div className="flex items-center justify-between text-xs text-ink-500">
                    <span>{item.area}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
                ))
              )}
            </CardBody>
          </Card>

          {/* Quote card (editorial touch) */}
          <Card className="bg-ink-950 border-ink-950 text-paper relative overflow-hidden">
            <CardBody className="p-6">
              <FileText className="h-6 w-6 text-accent-300 mb-4" />
              <p className="h-display italic text-[22px] leading-snug text-paper text-balance">
                "Documentar no es archivar. Es hacer que el banco piense en voz alta."
              </p>
              <p className="mt-4 text-xs uppercase tracking-wider text-ink-400 font-semibold">
                Principio editorial — ValoDoc
              </p>
            </CardBody>
          </Card>
        </div>
      </section>
    </div>
  )
}

interface KpiProps {
  label: string
  value: string
  delta: string
  trend?: 'up' | 'down'
  icon: typeof FileText
  accent: 'approved' | 'review' | 'pending' | 'brand'
  to?: string
}

function KpiCard({ label, value, delta, trend, icon: Icon, accent, to }: KpiProps) {
  const accentStyles = {
    approved: 'bg-status-approved-soft text-emerald-900',
    review: 'bg-status-review-soft text-amber-900',
    pending: 'bg-status-pending-soft text-red-900',
    brand: 'bg-accent-100 text-accent-900',
  }[accent]

  const content = (
    <div className="bg-paper-elevated border border-ink-200 rounded-md p-5 flex flex-col transition-[border-color,transform,background-color] group-hover:border-accent-500 group-hover:-translate-y-0.5">
      <div className="flex items-start justify-between mb-4">
        <span className={`inline-flex h-8 w-8 rounded items-center justify-center ${accentStyles}`}>
          <Icon className="h-4 w-4" />
        </span>
        {trend === 'up' && (
          <span className="text-xs font-mono tabular-nums text-status-approved font-semibold">
            ↑
          </span>
        )}
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1">
        {label}
      </p>
      <p className="h-display text-h1 text-ink-950 tabular-nums">{value}</p>
      <p className="text-xs text-ink-500 mt-2">{delta}</p>
    </div>
  )

  if (!to) return content

  return (
    <Link
      to={to}
      className="group block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      aria-label={`Ver documentos: ${label}`}
    >
      {content}
    </Link>
  )
}
