import { useEffect, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Network,
  ChevronRight,
  Check,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import { getMacroprocesos, type MacroprocesoRef } from '@/api/meta'
import {
  createMacroproceso,
  updateMacroproceso,
  deleteMacroproceso,
  createProceso,
  updateProceso,
  deleteProceso,
  createSubproceso,
  updateSubproceso,
  deleteSubproceso,
} from '@/api/admin'

type NodeType = 'macro' | 'proceso' | 'subproceso'

interface EditState {
  type: NodeType
  parentId?: string
  id?: string
  nombre: string
}

export function AdminProcesses() {
  const [tree, setTree] = useState<MacroprocesoRef[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<EditState | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = async () => {
    try {
      const data = await getMacroprocesos()
      setTree(data)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { reload() }, [])

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const startAdd = (type: NodeType, parentId?: string) => {
    setEditing({ type, parentId, nombre: '' })
    setError(null)
  }

  const startEdit = (type: NodeType, id: string, nombre: string) => {
    setEditing({ type, id, nombre })
    setError(null)
  }

  const save = async () => {
    if (!editing || !editing.nombre.trim()) {
      setError('Nombre requerido')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const n = editing.nombre.trim()
      if (editing.id) {
        if (editing.type === 'macro') await updateMacroproceso(editing.id, n)
        else if (editing.type === 'proceso') await updateProceso(editing.id, n)
        else await updateSubproceso(editing.id, n)
      } else {
        if (editing.type === 'macro') await createMacroproceso(n)
        else if (editing.type === 'proceso' && editing.parentId) {
          await createProceso(editing.parentId, n)
          setExpanded((prev) => new Set(prev).add(editing.parentId!))
        } else if (editing.type === 'subproceso' && editing.parentId) {
          await createSubproceso(editing.parentId, n)
          setExpanded((prev) => new Set(prev).add(editing.parentId!))
        }
      }
      setEditing(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (type: NodeType, id: string, nombre: string) => {
    if (!confirm(`¿Eliminar ${type === 'macro' ? 'macroproceso' : type} "${nombre}"?`)) return
    try {
      if (type === 'macro') await deleteMacroproceso(id)
      else if (type === 'proceso') await deleteProceso(id)
      else await deleteSubproceso(id)
      await reload()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al eliminar')
    }
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') save()
    if (e.key === 'Escape') setEditing(null)
  }

  return (
    <div className="max-w-[1100px] mx-auto px-8 py-10 animate-fade-in">
      <nav className="mb-4">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-950 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Administración
        </Link>
      </nav>

      <header className="mb-8 flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
            Mapa de procesos
          </p>
          <h1 className="h-display text-h1 text-ink-950 tracking-tight">
            Macroprocesos, procesos y subprocesos.
          </h1>
          <p className="text-sm text-ink-500 mt-2 max-w-2xl">
            Estructura jerárquica del banco a la que se asocian los documentos. Los
            cambios se reflejan en el wizard de nuevo documento y en los filtros de la
            biblioteca.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => startAdd('macro')}>
          Nuevo macroproceso
        </Button>
      </header>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : (
        <div className="bg-paper-elevated border border-ink-200 rounded-md divide-y divide-ink-100">
          {editing && editing.type === 'macro' && !editing.id && (
            <EditRow
              placeholder="Nombre del macroproceso"
              value={editing.nombre}
              onChange={(v) => setEditing({ ...editing!, nombre: v })}
              onSave={save}
              onCancel={() => setEditing(null)}
              onKey={onKey}
              saving={saving}
              depth={0}
            />
          )}
          {tree.map((macro) => (
            <MacroNode
              key={macro.id}
              macro={macro}
              expanded={expanded}
              toggle={toggle}
              editing={editing}
              setEditing={setEditing}
              save={save}
              saving={saving}
              onKey={onKey}
              startAdd={startAdd}
              startEdit={startEdit}
              handleDelete={handleDelete}
              error={error}
            />
          ))}
          {tree.length === 0 && !editing && (
            <div className="py-10 text-center text-sm text-ink-500">
              No hay macroprocesos. Creá el primero para empezar a armar el mapa institucional.
            </div>
          )}
        </div>
      )}

      {error && !editing && (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-status-pending">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
    </div>
  )
}

function MacroNode({
  macro,
  expanded,
  toggle,
  editing,
  setEditing,
  save,
  saving,
  onKey,
  startAdd,
  startEdit,
  handleDelete,
  error,
}: {
  macro: MacroprocesoRef
  expanded: Set<string>
  toggle: (id: string) => void
  editing: EditState | null
  setEditing: (e: EditState | null) => void
  save: () => void
  saving: boolean
  onKey: (e: KeyboardEvent) => void
  startAdd: (type: NodeType, parentId?: string) => void
  startEdit: (type: NodeType, id: string, nombre: string) => void
  handleDelete: (type: NodeType, id: string, nombre: string) => void
  error: string | null
}) {
  const isOpen = expanded.has(macro.id)
  const isEditing = editing?.id === macro.id && editing.type === 'macro'
  const addingProc = editing?.type === 'proceso' && editing.parentId === macro.id && !editing.id

  return (
    <div>
      <div className="group flex items-center gap-2 px-4 py-3 hover:bg-ink-50 transition-colors">
        <button
          onClick={() => toggle(macro.id)}
          className="h-6 w-6 flex items-center justify-center rounded hover:bg-ink-200 shrink-0"
          aria-label={isOpen ? 'Contraer' : 'Expandir'}
        >
          <ChevronRight className={cn('h-4 w-4 text-ink-500 transition-transform', isOpen && 'rotate-90')} />
        </button>
        <Network className="h-4 w-4 text-accent-700 shrink-0" />
        {isEditing ? (
          <InlineEdit
            value={editing!.nombre}
            onChange={(v) => setEditing({ ...editing!, nombre: v })}
            onSave={save}
            onCancel={() => setEditing(null)}
            onKey={onKey}
            saving={saving}
            autoFocus
          />
        ) : (
          <>
            <span className="flex-1 font-semibold text-ink-950">{macro.nombre}</span>
            <span className="text-xs text-ink-500 font-mono tabular-nums">
              {macro.procesos.length} {macro.procesos.length === 1 ? 'proceso' : 'procesos'}
            </span>
            <NodeActions
              onAdd={() => startAdd('proceso', macro.id)}
              onEdit={() => startEdit('macro', macro.id, macro.nombre)}
              onDelete={() => handleDelete('macro', macro.id, macro.nombre)}
              addLabel="Agregar proceso"
            />
          </>
        )}
      </div>

      {isOpen && (
        <div className="bg-ink-50/50 border-t border-ink-100">
          {addingProc && (
            <EditRow
              placeholder="Nombre del proceso"
              value={editing!.nombre}
              onChange={(v) => setEditing({ ...editing!, nombre: v })}
              onSave={save}
              onCancel={() => setEditing(null)}
              onKey={onKey}
              saving={saving}
              depth={1}
            />
          )}
          {macro.procesos.map((proc) => (
            <ProcNode
              key={proc.id}
              proc={proc}
              macroId={macro.id}
              expanded={expanded}
              toggle={toggle}
              editing={editing}
              setEditing={setEditing}
              save={save}
              saving={saving}
              onKey={onKey}
              startAdd={startAdd}
              startEdit={startEdit}
              handleDelete={handleDelete}
            />
          ))}
          {macro.procesos.length === 0 && !addingProc && (
            <div className="pl-14 pr-4 py-2 text-xs text-ink-400 italic">
              Sin procesos. <button onClick={() => startAdd('proceso', macro.id)} className="text-accent-700 font-medium hover:underline">Agregar el primero</button>.
            </div>
          )}
        </div>
      )}
      {isEditing && error && (
        <p className="px-14 pb-2 text-xs text-status-pending flex items-center gap-1.5">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
    </div>
  )
}

function ProcNode({
  proc,
  expanded,
  toggle,
  editing,
  setEditing,
  save,
  saving,
  onKey,
  startAdd,
  startEdit,
  handleDelete,
}: {
  proc: MacroprocesoRef['procesos'][number]
  macroId: string
  expanded: Set<string>
  toggle: (id: string) => void
  editing: EditState | null
  setEditing: (e: EditState | null) => void
  save: () => void
  saving: boolean
  onKey: (e: KeyboardEvent) => void
  startAdd: (type: NodeType, parentId?: string) => void
  startEdit: (type: NodeType, id: string, nombre: string) => void
  handleDelete: (type: NodeType, id: string, nombre: string) => void
}) {
  const isOpen = expanded.has(proc.id)
  const isEditing = editing?.id === proc.id && editing.type === 'proceso'
  const addingSub = editing?.type === 'subproceso' && editing.parentId === proc.id && !editing.id

  return (
    <div>
      <div className="group flex items-center gap-2 pl-10 pr-4 py-2.5 hover:bg-ink-100/60 transition-colors">
        <button
          onClick={() => toggle(proc.id)}
          className="h-5 w-5 flex items-center justify-center rounded hover:bg-ink-200 shrink-0"
          aria-label={isOpen ? 'Contraer' : 'Expandir'}
        >
          <ChevronRight className={cn('h-3.5 w-3.5 text-ink-500 transition-transform', isOpen && 'rotate-90')} />
        </button>
        <span className="h-1.5 w-1.5 rounded-full bg-accent-500 shrink-0" />
        {isEditing ? (
          <InlineEdit
            value={editing!.nombre}
            onChange={(v) => setEditing({ ...editing!, nombre: v })}
            onSave={save}
            onCancel={() => setEditing(null)}
            onKey={onKey}
            saving={saving}
            autoFocus
          />
        ) : (
          <>
            <span className="flex-1 text-sm text-ink-900">{proc.nombre}</span>
            <span className="text-xs text-ink-500 font-mono tabular-nums">
              {proc.subprocesos.length} sub
            </span>
            <NodeActions
              onAdd={() => startAdd('subproceso', proc.id)}
              onEdit={() => startEdit('proceso', proc.id, proc.nombre)}
              onDelete={() => handleDelete('proceso', proc.id, proc.nombre)}
              addLabel="Agregar subproceso"
            />
          </>
        )}
      </div>

      {isOpen && (
        <div className="bg-ink-100/30">
          {addingSub && (
            <EditRow
              placeholder="Nombre del subproceso"
              value={editing!.nombre}
              onChange={(v) => setEditing({ ...editing!, nombre: v })}
              onSave={save}
              onCancel={() => setEditing(null)}
              onKey={onKey}
              saving={saving}
              depth={2}
            />
          )}
          {proc.subprocesos.map((sub) => {
            const isSubEditing = editing?.id === sub.id && editing.type === 'subproceso'
            return (
              <div
                key={sub.id}
                className="group flex items-center gap-2 pl-16 pr-4 py-2 hover:bg-ink-200/40 transition-colors"
              >
                <span className="h-1 w-1 rounded-full bg-ink-400 shrink-0 ml-2" />
                {isSubEditing ? (
                  <InlineEdit
                    value={editing!.nombre}
                    onChange={(v) => setEditing({ ...editing!, nombre: v })}
                    onSave={save}
                    onCancel={() => setEditing(null)}
                    onKey={onKey}
                    saving={saving}
                    autoFocus
                  />
                ) : (
                  <>
                    <span className="flex-1 text-sm text-ink-700">{sub.nombre}</span>
                    <NodeActions
                      onEdit={() => startEdit('subproceso', sub.id, sub.nombre)}
                      onDelete={() => handleDelete('subproceso', sub.id, sub.nombre)}
                    />
                  </>
                )}
              </div>
            )
          })}
          {proc.subprocesos.length === 0 && !addingSub && (
            <div className="pl-20 pr-4 py-1.5 text-xs text-ink-400 italic">
              Sin subprocesos. <button onClick={() => startAdd('subproceso', proc.id)} className="text-accent-700 font-medium hover:underline">Agregar</button>.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function InlineEdit({
  value,
  onChange,
  onSave,
  onCancel,
  onKey,
  saving,
  autoFocus,
}: {
  value: string
  onChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
  onKey: (e: KeyboardEvent) => void
  saving: boolean
  autoFocus?: boolean
}) {
  return (
    <>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKey}
        autoFocus={autoFocus}
        className="flex-1 h-8"
      />
      <button
        onClick={onSave}
        disabled={saving}
        className="h-7 w-7 flex items-center justify-center rounded bg-accent-700 text-white hover:bg-accent-600 disabled:opacity-50"
        aria-label="Guardar"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
      </button>
      <button
        onClick={onCancel}
        disabled={saving}
        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-200"
        aria-label="Cancelar"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </>
  )
}

function EditRow({
  placeholder,
  value,
  onChange,
  onSave,
  onCancel,
  onKey,
  saving,
  depth,
}: {
  placeholder: string
  value: string
  onChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
  onKey: (e: KeyboardEvent) => void
  saving: boolean
  depth: number
}) {
  const pl = depth === 0 ? 'pl-14' : depth === 1 ? 'pl-20' : 'pl-28'
  return (
    <div className={cn('flex items-center gap-2 pr-4 py-2.5 bg-accent-50/40 animate-fade-in', pl)}>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onKeyDown={onKey}
        autoFocus
        className="flex-1 h-8"
      />
      <button
        onClick={onSave}
        disabled={saving}
        className="h-7 px-3 rounded bg-accent-700 text-white text-xs font-semibold hover:bg-accent-600 disabled:opacity-50 flex items-center gap-1.5"
      >
        {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
        Crear
      </button>
      <button
        onClick={onCancel}
        disabled={saving}
        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-200"
        aria-label="Cancelar"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function NodeActions({
  onAdd,
  onEdit,
  onDelete,
  addLabel,
}: {
  onAdd?: () => void
  onEdit: () => void
  onDelete: () => void
  addLabel?: string
}) {
  return (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
      {onAdd && (
        <button
          onClick={onAdd}
          className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-accent-100 hover:text-accent-700"
          title={addLabel}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        onClick={onEdit}
        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-200 hover:text-ink-950"
        title="Renombrar"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onDelete}
        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-status-pending-soft hover:text-status-pending"
        title="Eliminar"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
