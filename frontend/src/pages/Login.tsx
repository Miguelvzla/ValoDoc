import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Lock, KeyRound, AlertCircle, Users } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatDateLong } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'

export function Login() {
  const navigate = useNavigate()
  const { login, switchMockUser, mode } = useAuth()
  const [loading, setLoading] = useState(false)
  const [profileLoading, setProfileLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async () => {
    setLoading(true)
    setError(null)
    try {
      await login()
      navigate('/')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  const handleProfileLogin = async (email: string, target = '/backlog') => {
    setProfileLoading(email)
    setError(null)
    try {
      await switchMockUser(email)
      navigate(target)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cambiar el perfil.')
    } finally {
      setProfileLoading(null)
    }
  }

  return (
    <div className="min-h-screen flex bg-paper">
      {/* Left — editorial */}
      <div className="hidden lg:flex flex-1 bg-ink-950 text-paper relative overflow-hidden flex-col justify-between p-12">
        {/* Grain overlay */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
          aria-hidden
        />
        {/* Decorative accent line */}
        <div className="absolute top-0 left-12 w-px h-full bg-accent-700/30" aria-hidden />

        <div className="relative">
          <div className="flex items-baseline gap-2 mb-1">
            <img src="/valo-logo.jpg" alt="VALO" className="h-8 w-auto bg-white rounded-sm p-1" />
            <span className="text-[26px] font-black text-ink-300 tracking-tight leading-none">
              Doc
            </span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-500">
            Gestión Documental
          </p>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-500 mb-6">
            Manifiesto editorial
          </p>
          <blockquote className="h-display text-[36px] leading-[1.2] text-paper italic text-balance mb-8">
            "Documentar no es archivar. Es hacer que el banco piense en voz alta — y recordar,
            con precisión, lo que decidió."
          </blockquote>
          <p className="text-sm text-ink-300 max-w-md leading-relaxed">
            ValoDoc centraliza procedimientos, políticas, normas e instructivos en un único
            sistema. Trazable. Versionado. Auditable. Alineado a los requerimientos del BCRA y
            a la estructura organizacional del banco.
          </p>
        </div>

        <div className="relative flex items-center justify-between text-xs text-ink-400">
          <span className="font-mono tabular-nums">v1.0.0-alpha</span>
          <time className="font-mono tabular-nums">{formatDateLong(new Date())}</time>
        </div>
      </div>

      {/* Right — login */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16 relative">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-12">
            <img src="/valo-logo.jpg" alt="VALO" className="h-8 w-auto" />
            <span className="text-[26px] font-black text-brand-gray tracking-tight leading-none">
              Doc
            </span>
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-700 mb-3">
            Acceso institucional
          </p>
          <h1 className="h-display text-[40px] leading-[1.1] text-ink-950 tracking-tight mb-3">
            Bienvenido.
          </h1>
          <p className="text-sm text-ink-600 mb-10 text-pretty">
            Ingresá con tu cuenta corporativa para acceder a la documentación institucional del
            banco.
          </p>

          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full"
              leftIcon={<KeyRound className="h-4 w-4" />}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={handleLogin}
              loading={loading}
            >
              Ingresar con cuenta VALO
            </Button>
            {error ? (
              <p className="flex items-start gap-1.5 text-xs text-status-pending">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {error}
              </p>
            ) : (
              <p className="text-xs text-ink-400 text-center pt-1">
                Serás redirigido a Keycloak para autenticarte con tu usuario de Active Directory.
              </p>
            )}
          </div>

          {mode === 'mock' && (
            <div className="mt-8 rounded-md border border-ink-200 bg-paper-elevated p-4">
              <div className="mb-3 flex items-center gap-2">
                <Users className="h-4 w-4 text-accent-700" />
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Probar como
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {demoProfiles.map((profile) => (
                  <button
                    key={profile.email}
                    type="button"
                    onClick={() => handleProfileLogin(profile.email, profile.to)}
                    disabled={profileLoading !== null}
                    className="min-h-14 rounded border border-ink-200 bg-white px-3 py-2 text-left hover:border-accent-500 hover:bg-accent-50/40 disabled:opacity-60 transition-colors"
                  >
                    <span className="block text-sm font-semibold text-ink-950">{profile.label}</span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-400">
                      {profile.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12 pt-8 border-t border-ink-200 grid grid-cols-2 gap-4 text-xs text-ink-500">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
              <span>Cumplimiento BCRA Com. A-7894</span>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
              <span>Cifrado extremo a extremo</span>
            </div>
          </div>

          <p className="mt-16 text-xs text-ink-400 text-center">
            ¿Problemas para ingresar? Contactá al <a href="#" className="text-accent-700 font-medium hover:underline">soporte de Tecnología</a>.
          </p>
        </div>
      </div>
    </div>
  )
}

const demoProfiles = [
  { label: 'Usuario banco', email: 'c.romero@valo.bank', to: '/documentos' },
  { label: 'Procesos', email: 'p.benitez@valo.bank', to: '/documentos' },
  { label: 'Capital Humano', email: 's.martinez@valo.bank', to: '/admin' },
  { label: 'Auditoría', email: 'a.torres@valo.bank', to: '/auditoria' },
  { label: 'Aprobador', email: 'j.alvarez@valo.bank', to: '/bandeja' },
  { label: 'Admin sistema', email: 'miguel.ruggeri@valo.bank', to: '/admin' },
]
