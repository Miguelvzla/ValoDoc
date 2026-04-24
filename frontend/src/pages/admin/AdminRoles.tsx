import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Award,
  Building2,
  Users,
  FileText,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { cn } from '@/lib/utils'
import {
  listRoles,
  createRole,
  updateRole,
  deleteRole,
  type Role,
} from '@/api/admin'
import { getAreas, type AreaRef } from '@/api/meta'

interface DraftRole {
  id?: string
  nombre: string
  descripcion: string
  objetivo: string
  responsabilidades: string
  tareas: string
  controles: string
  competencias: string
  reportaA: string
  vigenteDesde: string
  vigenteHasta: string
  areaId: string
}

export function AdminRoles() {
  const [roles, setRoles] = useState<Role[]>([])
  const [areas, setAreas] = useState<AreaRef[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DraftRole | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Role | null>(null)

  const reload = async () => {
    try {
      const [r, a] = await Promise.all([listRoles(), getAreas()])
      setRoles(r)
      setAreas(a)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando perfiles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [])

  const handleSave = async () => {
    if (!editing) return
    if (!editing.nombre.trim()) return setError('El nombre es obligatorio')
    setSaving(true)
    setError(null)
    try {
      const payload = {
        nombre: editing.nombre.trim(),
        descripcion: editing.descripcion.trim() || null,
        objetivo: editing.objetivo.trim() || null,
        responsabilidades: editing.responsabilidades.trim() || null,
        tareas: editing.tareas.trim() || null,
        controles: editing.controles.trim() || null,
        competencias: editing.competencias.trim() || null,
        reportaA: editing.reportaA.trim() || null,
        vigenteDesde: editing.vigenteDesde || null,
        vigenteHasta: editing.vigenteHasta || null,
        areaId: editing.areaId || null,
      }
      if (editing.id) await updateRole(editing.id, payload)
      else await createRole(payload)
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
    try {
      await deleteRole(confirmDelete.id)
      setConfirmDelete(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error eliminando')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-8 py-10 animate-fade-in">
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
            Capital Humano
          </p>
          <h1 className="h-display text-h1 text-ink-950 tracking-tight">Perfiles y funciones</h1>
          <p className="text-sm text-ink-500 mt-2 max-w-2xl">
            Los perfiles describen responsabilidades, funciones del puesto y documentación
            obligatoria asociada.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setEditing(emptyDraft())}
        >
          Nuevo perfil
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
                <Th>Perfil / función</Th>
                <Th className="w-56">Área asociada</Th>
                <Th className="w-28 text-right">Usuarios</Th>
                <Th className="w-28 text-right">Docs</Th>
                <Th className="w-24"><span className="sr-only">Acciones</span></Th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <Award className="h-4 w-4 text-accent-700 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-ink-950">{r.nombre}</p>
                        {r.descripcion && <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">{r.descripcion}</p>}
                        {r.objetivo && <p className="text-xs text-ink-500 mt-1 line-clamp-2">{r.objetivo}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {r.areaNombre ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-ink-400" />
                        {r.areaNombre}
                      </span>
                    ) : (
                      <span className="text-xs text-ink-400 italic">transversal</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-ink-700">
                      <Users className="h-3 w-3 text-ink-400" />
                      {r.userCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-ink-700">
                      <FileText className="h-3 w-3 text-ink-400" />
                      {r.documentCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() =>
                          setEditing({
                            id: r.id,
                            nombre: r.nombre,
                            descripcion: r.descripcion ?? '',
                            objetivo: r.objetivo ?? '',
                            responsabilidades: r.responsabilidades ?? '',
                            tareas: r.tareas ?? '',
                            controles: r.controles ?? '',
                            competencias: r.competencias ?? '',
                            reportaA: r.reportaA ?? '',
                            vigenteDesde: toDateInput(r.vigenteDesde),
                            vigenteHasta: toDateInput(r.vigenteHasta),
                            areaId: r.areaId ?? '',
                          })
                        }
                        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
                        aria-label="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(r)}
                        className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-status-pending-soft hover:text-status-pending transition-colors"
                        aria-label="Eliminar"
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
        <Modal
          title={editing.id ? 'Editar perfil' : 'Nuevo perfil'}
          onClose={() => setEditing(null)}
        >
          <div className="space-y-4">
            <FormField label="Nombre" required>
              <Input
                value={editing.nombre}
                onChange={(e) => setEditing({ ...editing, nombre: e.target.value })}
                placeholder="Ej: Analista de riesgo"
                autoFocus
              />
            </FormField>
            <FormField label="Descripción" hint="Qué hace esta función en el banco.">
              <Textarea
                value={editing.descripcion}
                onChange={(e) => setEditing({ ...editing, descripcion: e.target.value })}
                rows={3}
                placeholder="Responsabilidad funcional resumida"
              />
            </FormField>
            <FormField label="Objetivo del puesto">
              <Textarea
                value={editing.objetivo}
                onChange={(e) => setEditing({ ...editing, objetivo: e.target.value })}
                rows={2}
                placeholder="Para qué existe esta función dentro del banco"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Reporta a">
                <Input
                  value={editing.reportaA}
                  onChange={(e) => setEditing({ ...editing, reportaA: e.target.value })}
                  placeholder="Ej: Gerencia de Procesos"
                />
              </FormField>
              <FormField label="Área asociada" hint="Vacío = transversal.">
                <Select
                  value={editing.areaId}
                  onChange={(e) => setEditing({ ...editing, areaId: e.target.value })}
                >
                  <option value="">— Transversal —</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{a.nombre}</option>
                  ))}
                </Select>
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Vigente desde">
                <Input
                  type="date"
                  value={editing.vigenteDesde}
                  onChange={(e) => setEditing({ ...editing, vigenteDesde: e.target.value })}
                />
              </FormField>
              <FormField label="Vigente hasta">
                <Input
                  type="date"
                  value={editing.vigenteHasta}
                  onChange={(e) => setEditing({ ...editing, vigenteHasta: e.target.value })}
                />
              </FormField>
            </div>
            <FormField label="Responsabilidades">
              <Textarea
                value={editing.responsabilidades}
                onChange={(e) => setEditing({ ...editing, responsabilidades: e.target.value })}
                rows={4}
                placeholder="Responsabilidades principales del puesto"
              />
            </FormField>
            <FormField label="Tareas habituales">
              <Textarea
                value={editing.tareas}
                onChange={(e) => setEditing({ ...editing, tareas: e.target.value })}
                rows={4}
                placeholder="Actividades habituales que ejecuta la función"
              />
            </FormField>
            <FormField label="Controles">
              <Textarea
                value={editing.controles}
                onChange={(e) => setEditing({ ...editing, controles: e.target.value })}
                rows={3}
                placeholder="Controles que debe ejecutar o evidenciar"
              />
            </FormField>
            <FormField label="Competencias">
              <Textarea
                value={editing.competencias}
                onChange={(e) => setEditing({ ...editing, competencias: e.target.value })}
                rows={3}
                placeholder="Conocimientos, habilidades y experiencia requerida"
              />
            </FormField>
            {error && (
              <p className="flex items-start gap-1.5 text-xs text-status-pending">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {error}
              </p>
            )}
          </div>
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {editing.id ? 'Guardar cambios' : 'Crear perfil'}
            </Button>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Eliminar perfil" onClose={() => setConfirmDelete(null)}>
          <p className="text-sm text-ink-700">
            Vas a eliminar el perfil <strong className="text-ink-950">{confirmDelete.nombre}</strong>.
            Se desvincularán los <strong>{confirmDelete.userCount}</strong> usuarios y las{' '}
            <strong>{confirmDelete.documentCount}</strong> asignaciones de documentación.
          </p>
          <p className="text-sm text-ink-600 mt-3">
            Esta acción <em>no elimina</em> los documentos ni los usuarios, pero sí la relación
            con este perfil. Los usuarios afectados perderán la capacitación obligatoria asociada.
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
              Eliminar perfil
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function emptyDraft(): DraftRole {
  return {
    nombre: '',
    descripcion: '',
    objetivo: '',
    responsabilidades: '',
    tareas: '',
    controles: '',
    competencias: '',
    reportaA: '',
    vigenteDesde: '',
    vigenteHasta: '',
    areaId: '',
  }
}

function toDateInput(value: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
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
      <div
        className="bg-paper-elevated rounded-md shadow-lg w-full max-w-3xl animate-slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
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
