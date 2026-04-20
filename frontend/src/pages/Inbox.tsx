import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  FileText,
  FileType,
  FileCode,
  BookOpen,
  Network,
  ClipboardList,
  Clock,
  Inbox as InboxIcon,
  AlertCircle,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { typeLabels, type DocumentType } from '@/data/documents'
import { cn, formatDateLong } from '@/lib/utils'
import { getMyInbox, type InboxItem } from '@/api/inbox'
import { registerDecision } from '@/api/approvals'
import { useAuth } from '@/contexts/AuthContext'

const typeIcons: Record<DocumentType, LucideIcon> = {
  procedimiento: ClipboardList,
  politica: BookOpen,
  norma: FileType,
  manual: FileText,
  instructivo: FileCode,
  diagrama: Network,
}

export function Inbox() {
  const { user } = useAuth()
  const [items, setItems] = useState<InboxItem[]>([])
  const [loading, setLoading] = useState(true)
  const [decidingId, setDecidingId] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectComment, setRejectComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reload = async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await getMyInbox())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar la bandeja')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
  }, [])

  const decide = async (item: InboxItem, decision: 'aprobado' | 'rechazado', comentario?: string) => {
    setDecidingId(item.approvalId)
    try {
      await registerDecision(item.documentId, item.approvalId, decision, comentario)
      setRejectingId(null)
      setRejectComment('')
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al registrar la decisión')
    } finally {
      setDecidingId(null)
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8 pb-6 border-b border-ink-200">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Bandeja de aprobaciones
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          {loading ? 'Tu bandeja.' : items.length === 0 ? (
            <>Tu bandeja <span className="italic text-ink-500">— está vacía.</span></>
          ) : (
            <>
              Tenés{' '}
              <span className="text-accent-700">
                {items.length} {items.length === 1 ? 'documento' : 'documentos'}
              </span>{' '}
              <span className="italic text-ink-500">para revisar.</span>
            </>
          )}
        </h1>
        <p className="text-sm text-ink-500 mt-2">
          {user?.area
            ? `Aprobaciones pendientes para el área de ${user.area}.`
            : 'Aprobaciones asignadas específicamente a vos.'}
        </p>
      </header>

      {error && (
        <div className="mb-6 bg-status-pending-soft border border-status-pending/20 rounded-md p-4 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-status-pending shrink-0 mt-0.5" />
          <p className="text-sm text-red-900">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <EmptyInbox />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <InboxCard
              key={item.approvalId}
              item={item}
              deciding={decidingId === item.approvalId}
              rejecting={rejectingId === item.approvalId}
              rejectComment={rejectComment}
              onRejectCommentChange={setRejectComment}
              onApprove={() => decide(item, 'aprobado')}
              onStartReject={() => setRejectingId(item.approvalId)}
              onConfirmReject={() => decide(item, 'rechazado', rejectComment)}
              onCancelReject={() => {
                setRejectingId(null)
                setRejectComment('')
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CardProps {
  item: InboxItem
  deciding: boolean
  rejecting: boolean
  rejectComment: string
  onRejectCommentChange: (v: string) => void
  onApprove: () => void
  onStartReject: () => void
  onConfirmReject: () => void
  onCancelReject: () => void
}

function InboxCard({
  item,
  deciding,
  rejecting,
  rejectComment,
  onRejectCommentChange,
  onApprove,
  onStartReject,
  onConfirmReject,
  onCancelReject,
}: CardProps) {
  const Icon = typeIcons[item.tipo]
  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md p-5 animate-slide-up">
      <div className="flex items-start gap-4">
        <span className="h-10 w-10 shrink-0 rounded bg-ink-100 text-ink-700 flex items-center justify-center">
          <Icon className="h-5 w-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Link
                  to={`/documentos/${item.documentId}`}
                  className="font-mono text-xs text-ink-500 tabular-nums hover:text-accent-700"
                >
                  {item.documentCodigo}
                </Link>
                <span className="text-xs text-ink-300">·</span>
                <span className="text-xs uppercase tracking-wider text-ink-500 font-semibold">
                  {typeLabels[item.tipo]}
                </span>
                <span className="text-xs text-ink-300">·</span>
                <span className="font-mono text-xs text-ink-500 tabular-nums">
                  v{item.version}
                </span>
              </div>
              <Link
                to={`/documentos/${item.documentId}`}
                className="block font-semibold text-ink-950 hover:text-accent-700 transition-colors line-clamp-2"
              >
                {item.documentTitulo}
              </Link>
              <div className="mt-2 flex items-center gap-4 text-xs text-ink-500">
                <span>Área responsable: <span className="text-ink-700">{item.area}</span></span>
                <span>Owner: <span className="text-ink-700">{item.owner}</span></span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Enviado el {formatDateLong(item.fechaEnvio)}
                </span>
              </div>
            </div>

            {!rejecting && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<XCircle className="h-4 w-4" />}
                  onClick={onStartReject}
                  disabled={deciding}
                  className="text-status-pending hover:bg-status-pending-soft"
                >
                  Rechazar
                </Button>
                <Button
                  size="sm"
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={onApprove}
                  loading={deciding}
                  className={cn(
                    '!bg-status-approved hover:!bg-emerald-700'
                  )}
                >
                  Aprobar
                </Button>
              </div>
            )}
          </div>

          {rejecting && (
            <div className="mt-4 p-4 bg-status-pending-soft/40 border border-status-pending/20 rounded animate-slide-up">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-status-pending mb-2">
                <MessageSquare className="h-3.5 w-3.5" />
                Motivo del rechazo <span className="text-status-pending">*</span>
              </label>
              <Textarea
                value={rejectComment}
                onChange={(e) => onRejectCommentChange(e.target.value)}
                placeholder="Indicá qué debe corregir el autor antes de reenviar."
                rows={3}
                autoFocus
              />
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={onCancelReject} disabled={deciding}>
                  Cancelar
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={onConfirmReject}
                  loading={deciding}
                  disabled={!rejectComment.trim()}
                >
                  Confirmar rechazo
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyInbox() {
  return (
    <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md py-16 text-center">
      <div className="inline-flex h-12 w-12 rounded-full bg-status-approved-soft text-status-approved items-center justify-center mb-4">
        <InboxIcon className="h-5 w-5" />
      </div>
      <p className="text-ink-950 font-medium">Sin aprobaciones pendientes</p>
      <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
        Cuando tu área sea asignada a revisar un documento, vas a verlo acá con la opción de
        aprobar o rechazar con un clic.
      </p>
    </div>
  )
}
