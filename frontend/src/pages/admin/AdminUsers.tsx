import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  Building2,
  Mail,
  Pencil,
  Loader2,
  X,
  Check,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import {
  listUsers,
  listRoles,
  setUserRoles,
  type UserWithRoles,
  type Role,
} from '@/api/admin'

export function AdminUsers() {
  const [users, setUsers] = useState<UserWithRoles[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<UserWithRoles | null>(null)
  const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reload = async () => {
    try {
      const [u, r] = await Promise.all([listUsers(), listRoles()])
      setUsers(u)
      setRoles(r)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [])

  const startEdit = (u: UserWithRoles) => {
    setEditing(u)
    setSelectedRoles(new Set(u.roles.map((r) => r.id)))
    setError(null)
  }

  const save = async () => {
    if (!editing) return
    setSaving(true)
    setError(null)
    try {
      await setUserRoles(editing.id, Array.from(selectedRoles))
      setEditing(null)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error guardando')
    } finally {
      setSaving(false)
    }
  }

  const filtered = users.filter((u) =>
    query === '' ||
    u.nombre.toLowerCase().includes(query.toLowerCase()) ||
    u.email.toLowerCase().includes(query.toLowerCase())
  )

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

      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Usuarios
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Usuarios y funciones
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          Asigná perfiles funcionales a los usuarios. Las responsabilidades y la capacitación
          obligatoria se derivan automáticamente de esas funciones.
        </p>
      </header>

      <div className="max-w-md mb-6">
        <Input
          leftIcon={<Mail className="h-4 w-4" />}
          placeholder="Buscar por nombre o email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : (
        <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50">
                <Th>Usuario</Th>
                <Th className="w-48">Área</Th>
                <Th>Funciones asignadas</Th>
                <Th className="w-24"><span className="sr-only">Acciones</span></Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <span className="h-8 w-8 rounded-full bg-accent-100 text-accent-700 font-semibold text-xs flex items-center justify-center shrink-0">
                        {u.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                      <div>
                        <p className="font-medium text-ink-950">{u.nombre}</p>
                        <p className="text-xs text-ink-500 font-mono">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {u.area ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-ink-400" />
                        {u.area}
                      </span>
                    ) : (
                      <span className="text-xs text-ink-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.roles.length === 0 ? (
                      <span className="text-xs text-status-review font-medium">Sin función asignada</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {u.roles.map((r) => (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-accent-100 text-accent-900 text-[11px] font-semibold uppercase tracking-wider"
                          >
                            <Award className="h-2.5 w-2.5" />
                            {r.nombre}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => startEdit(u)}
                      className="h-7 w-7 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
                      aria-label="Editar funciones"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
          <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-lg animate-slide-up max-h-[90vh] flex flex-col">
            <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
              <div>
                <h2 className="text-h3 font-semibold text-ink-950">Funciones de {editing.nombre}</h2>
                <p className="text-xs text-ink-500 font-mono">{editing.email}</p>
              </div>
              <button
                onClick={() => setEditing(null)}
                className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="p-6 overflow-y-auto flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3">
                Seleccioná las funciones aplicables
              </p>
              <div className="border border-ink-200 rounded-md divide-y divide-ink-100">
                {roles.map((r) => {
                  const selected = selectedRoles.has(r.id)
                  return (
                    <label
                      key={r.id}
                      className={cn(
                        'flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors',
                        selected ? 'bg-accent-50' : 'hover:bg-ink-50'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {
                          const next = new Set(selectedRoles)
                          next.has(r.id) ? next.delete(r.id) : next.add(r.id)
                          setSelectedRoles(next)
                        }}
                        className="sr-only peer"
                      />
                      <span
                        className={cn(
                          'h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                          selected ? 'bg-accent-700 border-accent-700' : 'bg-paper-elevated border-ink-300'
                        )}
                      >
                        {selected && <Check className="h-3 w-3 text-white" />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm', selected ? 'text-ink-950 font-medium' : 'text-ink-800')}>
                          {r.nombre}
                        </p>
                        {r.descripcion && (
                          <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">{r.descripcion}</p>
                        )}
                        {r.areaNombre && (
                          <p className="text-xs text-ink-400 mt-0.5">{r.areaNombre}</p>
                        )}
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
            <footer className="px-6 py-4 border-t border-ink-100 flex items-center justify-between">
              {error ? (
                <p className="flex items-center gap-1.5 text-xs text-status-pending">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {error}
                </p>
              ) : (
                <p className="text-xs text-ink-500">
                  <span className="font-mono tabular-nums text-ink-950 font-semibold">
                    {selectedRoles.size}
                  </span>{' '}
                  seleccionado{selectedRoles.size === 1 ? '' : 's'}
                </p>
              )}
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(null)} disabled={saving}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={save} loading={saving}>
                  Guardar
                </Button>
              </div>
            </footer>
          </div>
        </div>
      )}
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
