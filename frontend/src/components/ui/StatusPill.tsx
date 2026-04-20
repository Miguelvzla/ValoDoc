import { cn } from '@/lib/utils'
import { statusLabels, type DocumentStatus } from '@/data/documents'

interface StatusPillProps {
  status: DocumentStatus
  className?: string
}

const styles: Record<DocumentStatus, { bg: string; text: string; dot: string }> = {
  draft: {
    bg: 'bg-ink-100',
    text: 'text-ink-700',
    dot: 'bg-ink-400',
  },
  pending: {
    bg: 'bg-status-pending-soft',
    text: 'text-red-900',
    dot: 'bg-status-pending',
  },
  review: {
    bg: 'bg-status-review-soft',
    text: 'text-amber-900',
    dot: 'bg-status-review',
  },
  approved: {
    bg: 'bg-status-approved-soft',
    text: 'text-emerald-900',
    dot: 'bg-status-approved',
  },
  obsolete: {
    bg: 'bg-status-obsolete-soft',
    text: 'text-ink-700',
    dot: 'bg-status-obsolete',
  },
}

export function StatusPill({ status, className }: StatusPillProps) {
  const s = styles[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 h-6 rounded-full text-xs font-semibold uppercase tracking-wider',
        s.bg,
        s.text,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} aria-hidden="true" />
      {statusLabels[status]}
    </span>
  )
}
