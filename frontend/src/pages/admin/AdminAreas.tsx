import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Building2,
  Users,
  FileText,
  Award,
  X,
  Loader2,
  AlertCircle,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { cn } from '@/lib/utils'
import {
  listAreas,
  createArea,
  updateArea,
  deleteArea,
  type AreaDetail,
} from '@/api/admin'

interface Draft {
  id?: string
  nombre: string
}

export function AdminAreas() {
  const [areas, setAreas] = useState<AreaDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<AreaDetail | null>(null)

  const reload = async () => {
    try {
      setAreas(await listAreas())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [])

  const save = async () => {
    if (!editing) return
    if (!editing.nombre.trim()) return setError('El nombre es obligatorio')
    setSaving(true)
    setError(null)
    try {
      if (editing.id) await updateArea(editing.id, editing.nombre.trim())
      else await createArea(editing.nombre.trim())
      setEditing(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error guardando')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    setSaving(true)
    setError(null)
    try {
      await deleteArea(confirmDelete.id)
      setConfirmDelete(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error eliminando')
    } finally {
      setSaving(false)
    }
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
            Áreas institucionales
          </p>
          <h1 className="h-display text-h1 text-ink-950 tracking-tight">
            Estructura organizacional.
          </h1>
          <p className="text-sm text-ink-500 mt-2 max-w-2xl">
            Las áreas agrupan usuarios, documentos y funciones. Cambios acá se propagan al
            organigrama y a la navegación.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setEditing({ nombre: '' })}
        >
          Nueva área
        </Button>
      </header>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : (
        <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50">
                <Th>Área</Th>
                <Th className="w-32 text-right">Usuarios</Th>
                <Th className="w-32 text-right">Funciones</Th>
                <Th className="w-32 text-right">Documentos</Th>
                <Th className="w-24">
                  <span className="sr-only">Acciones</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-4 w-4 text-accent-700 shrink-0" />
                      <p className="font-medium text-ink-950">{a.nombre}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <InlineCount icon={Users} value={a.userCount} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <InlineCount icon={Award} value={a.roleCount} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <InlineCount icon={FileText} value={a.documentCount} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditing({ id: a.id, nombre: a.nombre })}
                        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
                        aria-label="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(a)}
                        className={cn(
                          'h-7 w-7 flex items-center justify-center rounded transition-colors',
                          a.userCount > 0 || a.documentCount > 0
                            ? 'text-ink-300 cursor-not-allowed'
                            : 'text-ink-500 hover:bg-status-pending-soft hover:text-status-pending'
                        )}
                        aria-label="Eliminar"
                        disabled={a.userCount > 0 || a.documentCount > 0}
                        title={
                          a.userCount > 0 || a.documentCount > 0
                            ? 'No se puede eliminar: tiene usuarios o documentos asociados'
                            : 'Eliminar'
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Editar área' : 'Nueva área'} onClose={() => setEditing(null)}>
          <FormField label="Nombre" required>
            <Input
              value={editing.nombre}
              onChange={(e) => setEditing({ ...editing, nombre: e.target.value })}
              placeholder="Ej: Marketing"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && save()}
            />
          </FormField>
          {error && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-status-pending">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              {error}
            </p>
          )}
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} loading={saving} leftIcon={<Check className="h-4 w-4" />}>
              {editing.id ? 'Guardar' : 'Crear área'}
            </Button>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Eliminar área" onClose={() => setConfirmDelete(null)}>
          <p className="text-sm text-ink-700">
            Vas a eliminar el área <strong className="text-ink-950">{confirmDelete.nombre}</strong>.
          </p>
          <p className="text-sm text-ink-600 mt-2">
            El área no tiene usuarios ni documentos asociados, así que la baja es segura.
          </p>
          {error && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-status-pending">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              {error}
            </p>
          )}
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={saving}>
              Eliminar
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function InlineCount({ icon: Icon, value }: { icon: typeof Users; value: number }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 font-mono tabular-nums',
      value === 0 ? 'text-ink-400' : 'text-ink-700'
    )}>
      <Icon className="h-3 w-3" />
      {value}
    </span>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn('px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500', className)}>
      {children}
    </th>
  )
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
      <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-md animate-slide-up">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
          <h2 className="text-h3 font-semibold text-ink-950">{title}</h2>
          <button
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}
