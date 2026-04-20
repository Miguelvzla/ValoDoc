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
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardBody, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusPill } from '@/components/ui/StatusPill'
import { typeLabels } from '@/data/documents'
import { formatDateLong } from '@/lib/utils'
import { listDocuments, type DocumentListItem } from '@/api/documents'

export function Dashboard() {
  const [docs, setDocs] = useState<DocumentListItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listDocuments()
      .then(setDocs)
      .catch(() => setDocs([]))
      .finally(() => setLoading(false))
  }, [])

  const recientes = docs.slice(0, 5)
  const pendientesMios = docs.filter((d) => d.estado === 'review' || d.estado === 'pending').slice(0, 3)

  const counts = {
    vigentes: docs.filter((d) => d.estado === 'approved').length,
    revision: docs.filter((d) => d.estado === 'review').length,
    pendientes: docs.filter((d) => d.estado === 'pending' || d.estado === 'draft').length,
    total: docs.length,
  }
  const cumplimiento = counts.total > 0 ? ((counts.vigentes / counts.total) * 100).toFixed(1) : '—'

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      {/* Hero editorial */}
      <header className="mb-10 pb-8 border-b border-ink-200">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-3">
          Tablero · Lunes 20 de abril, 2026
        </p>
        <h1 className="h-display text-display text-ink-950 text-balance max-w-2xl">
          Buen día, Miguel.
          <span className="italic text-ink-500"> Hoy tenés </span>
          <span className="text-accent-700">
            {loading ? '—' : `${pendientesMios.length} ${pendientesMios.length === 1 ? 'documento' : 'documentos'}`}
          </span>
          <span className="italic text-ink-500"> esperando tu revisión.</span>
        </h1>
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-4 gap-4 mb-10">
        <KpiCard
          label="Vigentes"
          value={loading ? '—' : String(counts.vigentes)}
          delta={`sobre ${counts.total} totales`}
          icon={CheckCircle2}
          accent="approved"
        />
        <KpiCard
          label="En revisión"
          value={loading ? '—' : String(counts.revision)}
          delta="esperando aprobación"
          icon={Clock}
          accent="review"
        />
        <KpiCard
          label="Pendientes"
          value={loading ? '—' : String(counts.pendientes)}
          delta="borradores o pendientes"
          icon={AlertTriangle}
          accent="pending"
        />
        <KpiCard
          label="Cumplimiento"
          value={loading ? '—' : `${cumplimiento}%`}
          delta="vigentes / total"
          trend="up"
          icon={TrendingUp}
          accent="brand"
        />
      </section>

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
              <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="h-3.5 w-3.5" />}>
                Ver todos
              </Button>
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
                <span className="text-xs font-mono tabular-nums text-accent-700 font-semibold">
                  {pendientesMios.length} pendientes
                </span>
              </div>
              <CardDescription>Esperando tu aprobación</CardDescription>
            </CardHeader>
            <CardBody className="pt-0 space-y-3">
              {pendientesMios.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/documentos/${doc.id}`}
                  className="block group p-4 rounded border border-ink-100 hover:border-ink-300 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-mono text-xs text-ink-500 tabular-nums">
                      {doc.codigo}
                    </span>
                    <StatusPill status={doc.estado} />
                  </div>
                  <p className="text-sm font-medium text-ink-950 line-clamp-2 mb-3 group-hover:text-accent-700 transition-colors">
                    {doc.titulo}
                  </p>
                  <div className="flex items-center justify-between text-xs text-ink-500">
                    <span>{doc.area}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              ))}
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
}

function KpiCard({ label, value, delta, trend, icon: Icon, accent }: KpiProps) {
  const accentStyles = {
    approved: 'bg-status-approved-soft text-emerald-900',
    review: 'bg-status-review-soft text-amber-900',
    pending: 'bg-status-pending-soft text-red-900',
    brand: 'bg-accent-100 text-accent-900',
  }[accent]

  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md p-5 flex flex-col">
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
}
