import { Search, Bell, HelpCircle, Command } from 'lucide-react'
import { Input } from '@/components/ui/Input'

export function TopBar() {
  return (
    <header className="h-16 shrink-0 bg-paper-elevated border-b border-ink-200 px-8 flex items-center gap-6">
      <div className="flex-1 max-w-xl">
        <Input
          placeholder="Buscar documentos, procesos o áreas…"
          leftIcon={<Search className="h-4 w-4" />}
          rightAdornment={
            <span className="flex items-center gap-1">
              <Command className="h-3 w-3" />K
            </span>
          }
        />
      </div>

      <div className="flex items-center gap-1">
        <IconButton label="Ayuda">
          <HelpCircle className="h-5 w-5" />
        </IconButton>
        <IconButton label="Notificaciones" hasIndicator>
          <Bell className="h-5 w-5" />
        </IconButton>
      </div>
    </header>
  )
}

function IconButton({
  children,
  label,
  hasIndicator,
}: {
  children: React.ReactNode
  label: string
  hasIndicator?: boolean
}) {
  return (
    <button
      aria-label={label}
      className="relative h-9 w-9 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
    >
      {children}
      {hasIndicator && (
        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent-700 ring-2 ring-paper-elevated" />
      )}
    </button>
  )
}
