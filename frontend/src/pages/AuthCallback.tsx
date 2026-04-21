import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, AlertCircle } from 'lucide-react'
import { userManager } from '@/api/oidc'

export function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userManager) {
      navigate('/login', { replace: true })
      return
    }
    userManager
      .signinRedirectCallback()
      .then(() => {
        navigate('/', { replace: true })
      })
      .catch((err) => {
        setError(err?.message ?? 'Error al procesar el callback de autenticación')
      })
  }, [navigate])

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-6">
      {error ? (
        <div className="max-w-md text-center">
          <AlertCircle className="h-8 w-8 text-status-pending mx-auto mb-4" />
          <h2 className="h-display text-h2 text-ink-950 mb-2">No pudimos iniciar sesión</h2>
          <p className="text-sm text-ink-500 mb-6">{error}</p>
          <button
            onClick={() => (window.location.href = '/login')}
            className="text-sm font-semibold text-accent-700 hover:underline"
          >
            Volver a intentar
          </button>
        </div>
      ) : (
        <div className="text-center">
          <Loader2 className="h-6 w-6 text-accent-700 mx-auto mb-3 animate-spin" />
          <p className="text-sm text-ink-500">Procesando autenticación…</p>
        </div>
      )}
    </div>
  )
}
