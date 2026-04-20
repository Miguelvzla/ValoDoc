import { createContext, useContext, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TabsCtx {
  value: string
  setValue: (v: string) => void
}
const Ctx = createContext<TabsCtx | null>(null)

export function Tabs({
  defaultValue,
  children,
  className,
}: {
  defaultValue: string
  children: ReactNode
  className?: string
}) {
  const [value, setValue] = useState(defaultValue)
  return (
    <Ctx.Provider value={{ value, setValue }}>
      <div className={className}>{children}</div>
    </Ctx.Provider>
  )
}

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="tablist"
      className={cn('flex items-center gap-1 border-b border-ink-200', className)}
    >
      {children}
    </div>
  )
}

export function TabsTrigger({
  value,
  children,
  badge,
}: {
  value: string
  children: ReactNode
  badge?: string | number
}) {
  const ctx = useContext(Ctx)!
  const active = ctx.value === value
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={() => ctx.setValue(value)}
      className={cn(
        'px-4 h-10 text-sm font-medium transition-colors relative flex items-center gap-2',
        active ? 'text-accent-700' : 'text-ink-600 hover:text-ink-950'
      )}
    >
      {children}
      {badge !== undefined && (
        <span
          className={cn(
            'text-xs font-mono tabular-nums px-1.5 py-0.5 rounded',
            active ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-500'
          )}
        >
          {badge}
        </span>
      )}
      {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-700" />}
    </button>
  )
}

export function TabsContent({ value, children }: { value: string; children: ReactNode }) {
  const ctx = useContext(Ctx)!
  if (ctx.value !== value) return null
  return <div className="animate-fade-in">{children}</div>
}
