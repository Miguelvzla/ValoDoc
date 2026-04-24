import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Download,
  FileClock,
  FileText,
  GraduationCap,
  Loader2,
  Search,
  ShieldCheck,
  Workflow,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { cn, formatDateLong } from '@/lib/utils'
import { listAudit, type AuditCategory, type AuditEvent } from '@/api/audit'

type Tab = 'all' | AuditCategory

const categories: { key: Tab; label: string; icon: typeof ShieldCheck }[] = [
  { key: 'all', label: 'Todo', icon: ShieldCheck },
  { key: 'documento', label: 'Documentos', icon: FileText },
  { key: 'version', label: 'Versiones', icon: FileClock },
  { key: 'workflow', label: 'Workflow', icon: Workflow },
  { key: 'capacitacion', label: 'Capacitación', icon: GraduationCap },
]

export function Audit() {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    setLoading(true)
    setError(null)
    listAudit({ category: tab === 'all' ? undefined : tab, limit: 300 })
      .then(setEvents)
      .catch((e) => setError(e instanceof Error ? e.message : 'No pudimos cargar la auditoría'))
      .finally(() => setLoading(false))
  }, [tab])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return events
    return events.filter((e) =>
      [e.codigo, e.titulo, e.actor, e.action, e.detail, e.category]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(q))
    )
  }, [events, query])

  const counts = useMemo(() => {
    const base: Record<Tab, number> = { all: events.length, documento: 0, version: 0, workflow: 0, capacitacion: 0 }
    events.forEach((e) => {
      if (e.category in base) base[e.category as Tab] += 1
    })
    return base
  }, [events])

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
            Auditoría
          </p>
          <h1 className="h-display text-h1 text-ink-950 tracking-tight">
            Trazabilidad operativa.
          </h1>
          <p className="text-sm text-ink-500 mt-2 max-w-2xl">
            Registro consolidado de documentos, versiones, aprobaciones y capacitación.
          </p>
        </div>
        <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => exportAuditCsv(filtered)}>
          Exportar CSV
        </Button>
      </header>

      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 max-w-md">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Buscar por documento, usuario o acción..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center gap-1 mb-6 border-b border-ink-200">
        {categories.map((c) => (
          <AuditTab
            key={c.key}
            active={tab === c.key}
            icon={c.icon}
            label={c.label}
            count={counts[c.key]}
            onClick={() => setTab(c.key)}
          />
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-status-pending-soft border border-status-pending/20 rounded-md p-6 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-status-pending shrink-0 mt-0.5" />
          <p className="text-sm text-red-900">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md py-16 text-center">
          <ShieldCheck className="h-8 w-8 text-ink-300 mx-auto mb-3" />
          <p className="text-ink-950 font-medium">Sin eventos</p>
          <p className="text-sm text-ink-500 mt-1">No hay acciones que coincidan con los filtros.</p>
        </div>
      ) : (
        <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50">
                <Th className="w-48">Fecha</Th>
                <Th className="w-36">Tipo</Th>
                <Th>Acción</Th>
                <Th>Documento</Th>
                <Th className="w-48">Usuario</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((event) => (
                <tr key={event.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50 transition-colors">
                  <td className="px-4 py-3">
                    <time className="font-mono text-xs text-ink-700 tabular-nums">{formatDateLong(event.fecha)}</time>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2 py-0.5 rounded bg-ink-100 text-[10px] font-semibold uppercase tracking-wider text-ink-600">
                      {event.category}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink-950">{event.action}</p>
                    {event.detail && <p className="text-xs text-ink-500 mt-0.5">{event.detail}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {event.documentId ? (
                      <Link to={`/documentos/${event.documentId}`} className="hover:text-accent-700">
                        <span className="font-mono text-xs tabular-nums text-ink-600">{event.codigo}</span>
                        <p className="text-ink-950 font-medium line-clamp-1">{event.titulo}</p>
                      </Link>
                    ) : (
                      <span className="text-ink-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-800">{event.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function AuditTab({
  active,
  icon: Icon,
  label,
  count,
  onClick,
}: {
  active: boolean
  icon: typeof ShieldCheck
  label: string
  count: number
  onClick: () => void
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
      <span className={cn('text-xs font-mono tabular-nums px-1.5 py-0.5 rounded', active ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-500')}>
        {count}
      </span>
      {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-700" />}
    </button>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn('px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500', className)}>
      {children}
    </th>
  )
}

function exportAuditCsv(events: AuditEvent[]) {
  const rows = [
    ['fecha', 'categoria', 'accion', 'documento', 'titulo', 'usuario', 'detalle'],
    ...events.map((e) => [e.fecha, e.category, e.action, e.codigo ?? '', e.titulo ?? '', e.actor, e.detail ?? '']),
  ]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'auditoria-valodoc.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}
