import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  Send,
  User as UserIcon,
  Bot,
  FileText,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { chat, type Citation } from '@/api/ai'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Citation[]
  isMock?: boolean
}

const SUGERENCIAS = [
  '¿Qué procedimiento aplica para abrir una cuenta?',
  'Resumime la política de prevención de lavado de activos',
  '¿Qué documentos debo consultar para otorgar un préstamo?',
  '¿Quién es el owner del manual del core bancario?',
]

export function Assistant() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  const submit = async (e: FormEvent, questionOverride?: string) => {
    e.preventDefault()
    const question = (questionOverride ?? input).trim()
    if (!question || loading) return

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: question }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await chat(question)
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: res.answer,
          sources: res.sources,
          isMock: res.isMock,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content:
            err instanceof Error
              ? `No pudimos conectarnos al asistente: ${err.message}`
              : 'Error desconocido al consultar el asistente.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const empty = messages.length === 0

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto w-full">
      {/* Header */}
      <header className="px-8 py-6 border-b border-ink-200 shrink-0">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 rounded bg-accent-100 text-accent-700 items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-700">
              Asistente inteligente
            </p>
            <h1 className="h-display text-h2 text-ink-950 tracking-tight">
              ¿Qué querés saber del archivo institucional?
            </h1>
          </div>
        </div>
      </header>

      {/* Conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-8">
        {empty ? (
          <EmptyState onPickSuggestion={(q) => submit(new Event('submit') as any, q)} />
        ) : (
          <div className="space-y-6">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {loading && <LoadingBubble />}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={submit}
        className="shrink-0 px-8 py-5 border-t border-ink-200 bg-paper-elevated"
      >
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Preguntale al archivo. Ej: ¿cuál es el procedimiento para…"
            disabled={loading}
            className="w-full h-12 bg-paper-elevated border border-ink-200 rounded-md pl-4 pr-14 text-sm text-ink-950 placeholder:text-ink-400 focus:outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-md bg-accent-700 text-white flex items-center justify-center hover:bg-accent-600 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            aria-label="Enviar"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-ink-400 text-center">
          Las respuestas citan documentos del archivo. Verificá siempre contra la fuente original.
        </p>
      </form>
    </div>
  )
}

function EmptyState({ onPickSuggestion }: { onPickSuggestion: (q: string) => void }) {
  return (
    <div className="max-w-2xl mx-auto py-12">
      <div className="text-center mb-10">
        <Sparkles className="h-8 w-8 text-accent-700 mx-auto mb-4" />
        <h2 className="h-display text-h2 text-ink-950 tracking-tight text-balance">
          Consultá el archivo institucional en lenguaje natural.
        </h2>
        <p className="text-sm text-ink-500 mt-3 max-w-lg mx-auto text-pretty">
          El asistente busca entre los documentos vigentes y responde citando las fuentes.
          Nunca inventa información fuera del archivo.
        </p>
      </div>

      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3">
        Sugerencias para empezar
      </p>
      <div className="grid grid-cols-2 gap-2">
        {SUGERENCIAS.map((s) => (
          <button
            key={s}
            onClick={() => onPickSuggestion(s)}
            className="text-left p-3 rounded border border-ink-200 bg-paper-elevated hover:border-accent-500 hover:bg-accent-50/40 transition-colors text-sm text-ink-800"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  return (
    <div className={cn('flex gap-3 animate-fade-in', isUser && 'flex-row-reverse')}>
      <span
        className={cn(
          'h-8 w-8 shrink-0 rounded-full flex items-center justify-center',
          isUser ? 'bg-ink-950 text-paper' : 'bg-accent-100 text-accent-700'
        )}
      >
        {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </span>
      <div className={cn('max-w-[85%] min-w-0', isUser && 'text-right')}>
        <div
          className={cn(
            'inline-block text-left px-4 py-3 rounded-md text-sm leading-relaxed whitespace-pre-wrap',
            isUser
              ? 'bg-ink-950 text-paper'
              : 'bg-paper-elevated border border-ink-200 text-ink-900'
          )}
        >
          {message.content}
        </div>

        {message.isMock && !isUser && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-500">
            <AlertTriangle className="h-3 w-3" />
            <span>
              Respuesta mock — configurá <span className="font-mono">Anthropic:ApiKey</span> en el backend para usar Claude real.
            </span>
          </div>
        )}

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-2">
              Fuentes consultadas
            </p>
            <ul className="space-y-1.5">
              {message.sources.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/documentos/${s.id}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink-50 hover:bg-ink-100 rounded text-xs transition-colors"
                  >
                    <FileText className="h-3 w-3 text-ink-500" />
                    <span className="font-mono tabular-nums text-ink-700">{s.codigo}</span>
                    <span className="text-ink-400">·</span>
                    <span className="text-ink-900 line-clamp-1">{s.titulo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

function LoadingBubble() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <span className="h-8 w-8 shrink-0 rounded-full bg-accent-100 text-accent-700 flex items-center justify-center">
        <Bot className="h-4 w-4" />
      </span>
      <div className="flex-1">
        <div className="inline-flex items-center gap-2 bg-paper-elevated border border-ink-200 rounded-md px-4 py-3">
          <span className="flex gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '0ms' }} />
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '150ms' }} />
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '300ms' }} />
          </span>
          <span className="text-sm text-ink-500">Consultando el archivo…</span>
        </div>
      </div>
    </div>
  )
}
