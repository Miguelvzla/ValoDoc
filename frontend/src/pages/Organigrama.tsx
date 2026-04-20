import { useEffect, useState } from 'react'
import { Building2, Award, Users, ChevronRight, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getOrganigrama, type OrgUnit } from '@/api/organigrama'

export function Organigrama() {
  const [tree, setTree] = useState<OrgUnit[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    getOrganigrama()
      .then((data) => {
        setTree(data)
        setExpanded(new Set(data.map((u) => u.id)))
      })
      .finally(() => setLoading(false))
  }, [])

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <div className="max-w-[1100px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Organigrama
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Estructura institucional.
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          Áreas y roles del banco VALO. Cada rol puede tener documentos obligatorios
          asociados que se asignan automáticamente a sus usuarios.
        </p>
      </header>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : (
        <div className="bg-paper-elevated border border-ink-200 rounded-md divide-y divide-ink-100">
          {tree.map((unit) => (
            <OrgNode key={unit.id || unit.nombre} unit={unit} expanded={expanded} onToggle={toggle} depth={0} />
          ))}
        </div>
      )}
    </div>
  )
}

function OrgNode({
  unit,
  expanded,
  onToggle,
  depth,
}: {
  unit: OrgUnit
  expanded: Set<string>
  onToggle: (id: string) => void
  depth: number
}) {
  const Icon = unit.tipo === 'area' ? Building2 : unit.tipo === 'group' ? Users : Award
  const isOpen = expanded.has(unit.id)
  const hasChildren = unit.children.length > 0

  return (
    <div>
      <button
        onClick={() => hasChildren && onToggle(unit.id)}
        disabled={!hasChildren}
        className={cn(
          'w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-ink-50 transition-colors',
          !hasChildren && 'cursor-default'
        )}
        style={{ paddingLeft: `${20 + depth * 24}px` }}
      >
        {hasChildren ? (
          <ChevronRight
            className={cn('h-3.5 w-3.5 text-ink-400 transition-transform shrink-0', isOpen && 'rotate-90')}
          />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            unit.tipo === 'area' && 'text-accent-700',
            unit.tipo === 'role' && 'text-ink-500',
            unit.tipo === 'group' && 'text-ink-700'
          )}
        />
        <span
          className={cn(
            'flex-1 text-sm',
            unit.tipo === 'area' && 'font-semibold text-ink-950',
            unit.tipo === 'role' && 'text-ink-800',
            unit.tipo === 'group' && 'italic text-ink-600'
          )}
        >
          {unit.nombre}
        </span>
        {unit.count !== null && unit.count !== undefined && (
          <span className="text-xs font-mono tabular-nums text-ink-500">
            {unit.tipo === 'area'
              ? `${unit.count} rol${unit.count === 1 ? '' : 'es'}`
              : unit.tipo === 'role'
                ? `${unit.count} usuario${unit.count === 1 ? '' : 's'}`
                : `${unit.count}`}
          </span>
        )}
      </button>

      {isOpen && unit.children.length > 0 && (
        <div className="bg-ink-50/40 border-t border-ink-100">
          {unit.children.map((child) => (
            <OrgNode
              key={child.id || child.nombre}
              unit={child}
              expanded={expanded}
              onToggle={onToggle}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
