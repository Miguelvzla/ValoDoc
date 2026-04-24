import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  Plus,
  SlidersHorizontal,
  Download,
  Lock,
  FileText,
  FileType,
  FileCode,
  BookOpen,
  Network,
  ClipboardList,
  Loader2,
  AlertCircle,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { StatusPill } from '@/components/ui/StatusPill'
import {
  statusLabels,
  typeLabels,
  type DocumentStatus,
  type DocumentType,
} from '@/data/documents'
import { formatDate, cn } from '@/lib/utils'
import { listDocuments, type DocumentListItem } from '@/api/documents'
import { getProductos, type ProductoRef } from '@/api/meta'
import { useAuth } from '@/contexts/AuthContext'
import { canManageDocuments } from '@/lib/access'

const typeIcons: Record<DocumentType, LucideIcon> = {
  procedimiento: ClipboardList,
  politica: BookOpen,
  norma: FileType,
  manual: FileText,
  instructivo: FileCode,
  diagrama: Network,
}

const allStatuses: DocumentStatus[] = ['draft', 'approved', 'review', 'pending', 'obsolete']
const allTypes = Object.keys(typeLabels) as DocumentType[]

function isDocumentStatus(value: string | null): value is DocumentStatus {
  return !!value && allStatuses.includes(value as DocumentStatus)
}

function isDocumentType(value: string | null): value is DocumentType {
  return !!value && allTypes.includes(value as DocumentType)
}

export function Documents() {
  const { user } = useAuth()
  const mayManageDocuments = canManageDocuments(user)
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFilter = isDocumentStatus(searchParams.get('estado'))
    ? searchParams.get('estado') as DocumentStatus
    : 'all'
  const typeFilter = isDocumentType(searchParams.get('tipo'))
    ? searchParams.get('tipo') as DocumentType
    : 'all'
  const productFilter = searchParams.get('productoId') ?? 'all'
  const criticalityFilter = searchParams.get('criticidad') ?? 'all'
  const dueFilter = searchParams.get('vencimiento') === '30' ? '30' : 'all'
  const query = searchParams.get('query') ?? ''
  const [docs, setDocs] = useState<DocumentListItem[]>([])
  const [productos, setProductos] = useState<ProductoRef[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const updateFilters = (
    updates: Partial<Record<'query' | 'estado' | 'tipo' | 'productoId' | 'criticidad' | 'vencimiento', string | null>>
  ) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next)
  }

  useEffect(() => {
    getProductos()
      .then(setProductos)
      .catch(() => setProductos([]))
  }, [])

  // Debounced fetch on query/filter change
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await listDocuments({
          query: query || undefined,
          estado: statusFilter === 'all' ? undefined : (statusFilter as DocumentStatus),
          tipo: typeFilter === 'all' ? undefined : (typeFilter as DocumentType),
          productoId: productFilter === 'all' ? undefined : productFilter,
          criticidad: criticalityFilter === 'all' ? undefined : criticalityFilter,
          vencimiento: dueFilter === '30' ? '30' : undefined,
        })
        if (!controller.signal.aborted) setDocs(result)
      } catch (e) {
        if (!controller.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Error al cargar documentos')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, query ? 250 : 0)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [query, statusFilter, typeFilter, productFilter, criticalityFilter, dueFilter])

  const counts = useMemo(() => {
    const base: Record<DocumentStatus | 'all', number> = {
      all: 0,
      draft: 0,
      approved: 0,
      review: 0,
      pending: 0,
      obsolete: 0,
    }
    docs.forEach((d) => {
      base[d.estado] = (base[d.estado] ?? 0) + 1
    })
    base.all = docs.length
    return base
  }, [docs])

  const typeCounts = useMemo(() => {
    const base: Record<DocumentType | 'all', number> = {
      all: docs.length,
      procedimiento: 0,
      politica: 0,
      norma: 0,
      manual: 0,
      instructivo: 0,
      diagrama: 0,
    }
    docs.forEach((d) => {
      base[d.tipo] = (base[d.tipo] ?? 0) + 1
    })
    return base
  }, [docs])

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
            Documentos
          </p>
          <h1 className="h-display text-h1 text-ink-950 tracking-tight">
            Biblioteca institucional
          </h1>
          <p className="text-sm text-ink-500 mt-2 max-w-xl text-pretty">
            Procedimientos, políticas, normas y diagramas del banco. Todo versionado,
            trazable y con ciclo de vida BCRA.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => exportDocumentsCsv(docs)}>
            Exportar
          </Button>
          {mayManageDocuments && (
            <Link to="/documentos/nuevo">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Nuevo documento</Button>
            </Link>
          )}
        </div>
      </header>

      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 max-w-md">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Buscar por título o código…"
            value={query}
            onChange={(e) => {
              const value = e.target.value
              updateFilters({ query: value.trim() ? value : null })
            }}
          />
        </div>
        <Select
          className="w-56"
          value={productFilter}
          onChange={(e) => updateFilters({ productoId: e.target.value === 'all' ? null : e.target.value })}
          aria-label="Filtrar por producto"
        >
          <option value="all">Todos los productos</option>
          {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </Select>
        <Select
          className="w-40"
          value={criticalityFilter}
          onChange={(e) => updateFilters({ criticidad: e.target.value === 'all' ? null : e.target.value })}
          aria-label="Filtrar por criticidad"
        >
          <option value="all">Criticidad</option>
          <option value="alta">Alta</option>
          <option value="media">Media</option>
          <option value="baja">Baja</option>
        </Select>
        <Button
          variant="secondary"
          leftIcon={<SlidersHorizontal className="h-4 w-4" />}
          onClick={() => updateFilters({ query: null, estado: null, tipo: null, productoId: null, criticidad: null, vencimiento: null })}
        >
          Limpiar filtros
        </Button>
      </div>

      <div className="flex items-center gap-1 mb-6 border-b border-ink-200">
        <StatusTab
          active={statusFilter === 'all' && dueFilter === 'all'}
          onClick={() => updateFilters({ estado: null, vencimiento: null })}
          label="Todos"
          count={counts.all}
        />
        {allStatuses.map((s) => (
          <StatusTab
            key={s}
            active={statusFilter === s && dueFilter === 'all'}
            onClick={() => updateFilters({ estado: s, vencimiento: null })}
            label={statusLabels[s]}
            count={counts[s]}
          />
        ))}
        <StatusTab
          active={dueFilter === '30'}
          onClick={() => updateFilters({ estado: null, vencimiento: '30' })}
          label="Por vencer 30d"
          count={dueFilter === '30' ? docs.length : undefined}
        />
      </div>

      <div className="flex items-center gap-1 mb-6 border-b border-ink-200">
        <TypeTab
          active={typeFilter === 'all'}
          onClick={() => updateFilters({ tipo: null })}
          label="Todos los tipos"
          count={typeCounts.all}
        />
        {allTypes.map((t) => (
          <TypeTab
            key={t}
            active={typeFilter === t}
            onClick={() => updateFilters({ tipo: t })}
            label={typeLabels[t]}
            count={typeCounts[t]}
          />
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-ink-500">
          {loading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Cargando…
            </span>
          ) : (
            <>
              <span className="text-ink-950 font-semibold tabular-nums">{docs.length}</span>{' '}
              {docs.length === 1 ? 'documento' : 'documentos'}
              {query && (
                <>
                  {' '}para "<span className="text-ink-950 font-medium">{query}</span>"
                </>
              )}
            </>
          )}
        </p>
      </div>

      {error ? (
        <ErrorState error={error} />
      ) : !loading && docs.length === 0 ? (
        <EmptyState query={query} />
      ) : (
        <div
          className={cn(
            'bg-paper-elevated border border-ink-200 rounded-md overflow-hidden transition-opacity',
            loading && 'opacity-60'
          )}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50">
                <Th className="w-36">Código</Th>
                <Th>Documento</Th>
                <Th className="w-48">Área</Th>
                <Th className="w-28">Versión</Th>
                <Th className="w-32">Estado</Th>
                <Th className="w-36 text-right">Vigencia</Th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500',
        className
      )}
    >
      {children}
    </th>
  )
}

function DocumentRow({ doc }: { doc: DocumentListItem }) {
  const Icon = typeIcons[doc.tipo]
  return (
    <tr className="border-b border-ink-100 last:border-0 hover:bg-ink-50 transition-colors group">
      <td className="p-0">
        <Link
          to={`/documentos/${doc.id}`}
          className="block px-4 py-4 font-mono text-xs text-ink-600 tabular-nums"
        >
          {doc.codigo}
        </Link>
      </td>
      <td className="p-0">
        <Link to={`/documentos/${doc.id}`} className="block px-4 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 h-8 w-8 shrink-0 rounded bg-ink-100 text-ink-600 flex items-center justify-center group-hover:bg-accent-100 group-hover:text-accent-700 transition-colors">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-ink-950 line-clamp-1">{doc.titulo}</p>
                {doc.confidencial && (
                  <Lock className="h-3 w-3 text-ink-500 shrink-0" aria-label="Confidencial" />
                )}
              </div>
              <p className="text-xs text-ink-500 mt-0.5">
                {typeLabels[doc.tipo]} · {doc.macroproceso}
                {doc.proceso && ` / ${doc.proceso}`}
                {doc.producto && ` / ${doc.producto}`}
              </p>
            </div>
          </div>
        </Link>
      </td>
      <td className="px-4 py-4 text-ink-700">{doc.area}</td>
      <td className="px-4 py-4">
        <div className="flex flex-col items-start gap-1">
          <span className="font-mono text-xs text-ink-700 tabular-nums">v{doc.version}</span>
          {doc.criticidad && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">
              {doc.criticidad}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-4">
        <StatusPill status={doc.estado} />
      </td>
      <td className="px-4 py-4 text-right">
        {doc.fechaVigencia ? (
          <time className="text-xs text-ink-600 font-mono tabular-nums">
            {formatDate(doc.fechaVigencia)}
          </time>
        ) : (
          <span className="text-xs text-ink-400">—</span>
        )}
      </td>
    </tr>
  )
}

function StatusTab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-4 h-10 text-sm font-medium transition-colors relative flex items-center gap-2',
        active ? 'text-accent-700' : 'text-ink-600 hover:text-ink-950'
      )}
    >
      {label}
      {count !== undefined && (
        <span
          className={cn(
            'text-xs font-mono tabular-nums px-1.5 py-0.5 rounded',
            active ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-500'
          )}
        >
          {count}
        </span>
      )}
      {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-700" />}
    </button>
  )
}

function TypeTab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 h-9 text-xs font-semibold uppercase tracking-wider transition-colors relative flex items-center gap-2',
        active ? 'text-accent-700' : 'text-ink-600 hover:text-ink-950'
      )}
    >
      {label}
      <span
        className={cn(
          'text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded',
          active ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-500'
        )}
      >
        {count}
      </span>
      {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-700" />}
    </button>
  )
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md py-16 text-center">
      <Search className="h-8 w-8 text-ink-300 mx-auto mb-4" />
      <p className="text-ink-950 font-medium">Sin resultados</p>
      <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
        {query
          ? `No encontramos documentos que coincidan con "${query}". Probá con otros términos o revisá los filtros.`
          : 'Ajustá los filtros para ver documentos.'}
      </p>
    </div>
  )
}

function ErrorState({ error }: { error: string }) {
  return (
    <div className="bg-status-pending-soft border border-status-pending/20 rounded-md p-6 flex items-start gap-3">
      <AlertCircle className="h-5 w-5 text-status-pending shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-red-900">No pudimos cargar los documentos</p>
        <p className="text-xs text-red-900/70 mt-1 font-mono">{error}</p>
        <p className="text-xs text-ink-600 mt-3">
          Verificá que la API esté corriendo en <span className="font-mono">localhost:5237</span>.
        </p>
      </div>
    </div>
  )
}

function exportDocumentsCsv(docs: DocumentListItem[]) {
  const rows = [
    ['codigo', 'titulo', 'tipo', 'estado', 'area', 'owner', 'macroproceso', 'proceso', 'producto', 'version', 'vigencia', 'vencimiento'],
    ...docs.map((d) => [
      d.codigo,
      d.titulo,
      typeLabels[d.tipo],
      statusLabels[d.estado],
      d.area,
      d.owner,
      d.macroproceso,
      d.proceso ?? '',
      d.producto ?? '',
      d.version,
      d.fechaVigencia ?? '',
      d.fechaVencimiento ?? '',
    ]),
  ]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'documentos-valodoc.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}
