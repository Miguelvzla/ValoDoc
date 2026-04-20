import { Construction } from 'lucide-react'

export function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="max-w-[1440px] mx-auto px-8 py-10 animate-fade-in">
      <div className="max-w-lg mx-auto mt-20 text-center">
        <span className="inline-flex h-12 w-12 rounded-full bg-accent-100 text-accent-700 items-center justify-center mb-6">
          <Construction className="h-5 w-5" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Próximamente
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight mb-3">{title}</h1>
        <p className="text-sm text-ink-500 text-pretty">{description}</p>
      </div>
    </div>
  )
}
