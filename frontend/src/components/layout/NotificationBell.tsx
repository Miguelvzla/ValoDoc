import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import {
  listNotifications,
  markAllRead,
  markRead,
  unreadCount as fetchUnread,
  type NotificationDto,
  type NotificationType,
} from '@/api/notifications'

const iconByType: Record<NotificationType, { icon: typeof CheckCircle2; color: string }> = {
  approvalRequested: { icon: Clock, color: 'text-status-review' },
  approvalGranted: { icon: CheckCircle2, color: 'text-status-approved' },
  approvalRejected: { icon: XCircle, color: 'text-status-pending' },
  documentPublished: { icon: Sparkles, color: 'text-accent-700' },
  expirationWarning: { icon: Clock, color: 'text-status-pending' },
  versionUploaded: { icon: FileText, color: 'text-ink-500' },
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [notifs, setNotifs] = useState<NotificationDto[]>([])
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const refreshCount = async () => {
    try {
      setUnread(await fetchUnread())
    } catch {}
  }

  useEffect(() => {
    refreshCount()
    const id = setInterval(refreshCount, 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const toggle = async () => {
    if (!open) {
      setLoading(true)
      try {
        setNotifs(await listNotifications(false, 12))
      } finally {
        setLoading(false)
      }
    }
    setOpen(!open)
  }

  const handleMarkRead = async (id: string) => {
    await markRead(id).catch(() => {})
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)))
    refreshCount()
  }

  const handleMarkAllRead = async () => {
    await markAllRead().catch(() => {})
    setNotifs((prev) => prev.map((n) => ({ ...n, leida: true })))
    setUnread(0)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        aria-label={`Notificaciones${unread ? ` (${unread} sin leer)` : ''}`}
        className="relative h-9 w-9 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent-700 text-white text-[10px] font-semibold font-mono flex items-center justify-center ring-2 ring-paper-elevated">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 w-96 bg-paper-elevated border border-ink-200 rounded-md shadow-lg z-50 animate-fade-in overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100">
            <div>
              <p className="text-sm font-semibold text-ink-950">Notificaciones</p>
              <p className="text-xs text-ink-500">
                {unread > 0 ? `${unread} sin leer` : 'Al día'}
              </p>
            </div>
            {unread > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-accent-700 hover:text-accent-900 flex items-center gap-1"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Marcar todas
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-ink-500">Cargando…</p>
            ) : notifs.length === 0 ? (
              <div className="py-12 text-center">
                <Bell className="h-6 w-6 text-ink-300 mx-auto mb-2" />
                <p className="text-sm text-ink-500">Sin notificaciones</p>
              </div>
            ) : (
              <ul className="divide-y divide-ink-100">
                {notifs.map((n) => {
                  const style = iconByType[n.type]
                  const Icon = style.icon
                  const content = (
                    <>
                      <span
                        className={cn(
                          'shrink-0 mt-0.5 h-7 w-7 rounded-full bg-ink-100 flex items-center justify-center',
                          style.color
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-ink-950 line-clamp-2">{n.mensaje}</p>
                        {n.documentCodigo && (
                          <p className="text-xs text-ink-500 mt-0.5 font-mono tabular-nums">
                            {n.documentCodigo}
                          </p>
                        )}
                        <p className="text-xs text-ink-400 mt-1 font-mono tabular-nums">
                          {formatDate(n.fechaCreacion)}
                        </p>
                      </div>
                      {!n.leida && (
                        <span className="shrink-0 mt-2 h-2 w-2 rounded-full bg-accent-700" />
                      )}
                    </>
                  )
                  return (
                    <li key={n.id}>
                      {n.documentId ? (
                        <Link
                          to={`/documentos/${n.documentId}`}
                          onClick={() => {
                            if (!n.leida) handleMarkRead(n.id)
                            setOpen(false)
                          }}
                          className={cn(
                            'flex items-start gap-3 px-4 py-3 hover:bg-ink-50 transition-colors',
                            !n.leida && 'bg-accent-50/40'
                          )}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          onClick={() => !n.leida && handleMarkRead(n.id)}
                          className={cn(
                            'w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-ink-50 transition-colors',
                            !n.leida && 'bg-accent-50/40'
                          )}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-ink-100 px-4 py-2 text-center">
            <Link
              to="/bandeja"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-accent-700 hover:text-accent-900"
            >
              Ver bandeja de aprobaciones
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
