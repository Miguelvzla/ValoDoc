import { Search, HelpCircle, Command } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { NotificationBell } from './NotificationBell'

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
        <button
          aria-label="Ayuda"
          className="h-9 w-9 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 hover:text-ink-950 transition-colors"
        >
          <HelpCircle className="h-5 w-5" />
        </button>
        <NotificationBell />
      </div>
    </header>
  )
}
