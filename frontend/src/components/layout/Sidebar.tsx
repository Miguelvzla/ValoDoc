import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Network,
  GraduationCap,
  Users,
  Settings,
  ShieldCheck,
  Sparkles,
  LogOut,
  Inbox,
  PlusCircle,
  ClipboardList,
} from 'lucide-react'
import { getMyInbox } from '@/api/inbox'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  canManageDocuments,
  canManageHumanCapital,
  canManageProcesses,
  canViewAudit,
} from '@/lib/access'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  badge?: string
  show?: (user: ReturnType<typeof useAuth>['user']) => boolean
}

const primaryNavBase: NavItem[] = [
  { to: '/', label: 'Tablero', icon: LayoutDashboard },
  { to: '/bandeja', label: 'Bandeja', icon: Inbox },
  { to: '/documentos', label: 'Documentos', icon: FileText },
  { to: '/documentos/nuevo', label: 'Nuevo documento', icon: PlusCircle, show: canManageDocuments },
  { to: '/procesos', label: 'Procesos', icon: Network, show: canManageProcesses },
  { to: '/capacitacion', label: 'Capacitación', icon: GraduationCap },
]

const secondaryNav: NavItem[] = [
  { to: '/organigrama', label: 'Organigrama', icon: Users },
  { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, show: canViewAudit },
  { to: '/asistente', label: 'Asistente IA', icon: Sparkles },
  { to: '/backlog', label: 'Backlog', icon: ClipboardList },
  { to: '/admin', label: 'Administración', icon: Settings, show: canManageHumanCapital },
]

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [inboxCount, setInboxCount] = useState<number | null>(null)

  useEffect(() => {
    const load = () => {
      getMyInbox()
        .then((items) => setInboxCount(items.length))
        .catch(() => setInboxCount(null))
    }
    load()
    const id = setInterval(load, 30_000)
    return () => clearInterval(id)
  }, [])

  const primaryNav: NavItem[] = primaryNavBase
    .filter((n) => !n.show || n.show(user))
    .map((n) =>
      n.to === '/bandeja' && inboxCount && inboxCount > 0
      ? { ...n, badge: String(inboxCount) }
      : n
    )
  const visibleSecondaryNav = secondaryNav.filter((n) => !n.show || n.show(user))

  const initials = user
    ? user.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '··'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="w-60 shrink-0 bg-paper-elevated border-r border-ink-200 flex flex-col">
      {/* Brand — VALO corporate */}
      <div className="h-20 px-5 flex flex-col justify-center border-b border-ink-100">
        <div className="flex items-center">
          <img
            src="/valo-logo.jpg"
            alt="VALO"
            className="h-8 w-auto select-none"
            draggable={false}
          />
          <span className="ml-1 text-[26px] font-black text-brand-gray tracking-tight leading-none">
            Doc
          </span>
        </div>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
          Gestión Documental
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <NavSection label="Principal" items={primaryNav} />
        <NavSection label="Gestión" items={visibleSecondaryNav} className="mt-8" />
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-ink-100">
        <div className="flex items-center gap-2 p-2 rounded hover:bg-ink-100 transition-colors group">
          <div className="h-8 w-8 rounded-full bg-accent-100 text-accent-700 font-semibold flex items-center justify-center text-sm shrink-0">
            {initials}
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="text-sm font-medium text-ink-950 truncate">
              {user?.nombre ?? 'Sin sesión'}
            </p>
            <p className="text-xs text-ink-500 truncate">
              {user?.area ?? user?.roles?.[0] ?? '—'}
            </p>
          </div>
          <button
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="h-7 w-7 rounded flex items-center justify-center text-ink-400 hover:text-ink-950 hover:bg-paper-elevated transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}

function NavSection({
  label,
  items,
  className,
}: {
  label: string
  items: NavItem[]
  className?: string
}) {
  return (
    <div className={className}>
      <h4 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
        {label}
      </h4>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/' || item.to === '/documentos'}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 px-3 h-9 rounded text-sm font-medium transition-colors relative',
                  isActive
                    ? 'bg-accent-100 text-accent-900'
                    : 'text-ink-700 hover:bg-ink-100 hover:text-ink-950'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-accent-700 rounded-full" />
                  )}
                  <item.icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-accent-700' : 'text-ink-500 group-hover:text-ink-700'
                    )}
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="text-xs font-mono tabular-nums text-ink-400">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
