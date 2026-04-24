import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  FilePenLine,
  GitBranch,
  Network,
  SearchCheck,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'

const profiles = [
  {
    title: 'Usuario banco',
    description: 'Consulta documentación vigente, usa el asistente, confirma lecturas y propone cambios sobre textos.',
    to: '/documentos',
    cta: 'Probar consulta',
    email: 'c.romero@valo.bank',
    icon: Users,
  },
  {
    title: 'Procesos',
    description: 'Administra el ciclo documental: ABM, versionado, metadata, flujos, publicación y obsolescencia.',
    to: '/documentos',
    cta: 'Probar documentación',
    email: 'p.benitez@valo.bank',
    icon: FilePenLine,
  },
  {
    title: 'Capital Humano',
    description: 'Gestiona estructura organizacional, perfiles laborales, funciones y responsabilidades por puesto.',
    to: '/organigrama',
    cta: 'Probar estructura',
    email: 's.martinez@valo.bank',
    icon: Building2,
  },
  {
    title: 'Auditoría',
    description: 'Verifica trazabilidad, logs, tiempos de aprobación, evidencias, vencimientos y hallazgos.',
    to: '/auditoria',
    cta: 'Probar auditoría',
    email: 'a.torres@valo.bank',
    icon: SearchCheck,
  },
  {
    title: 'Aprobador',
    description: 'Revisa documentos y solicitudes asignadas, aprueba, rechaza o pide aclaraciones.',
    to: '/bandeja',
    cta: 'Probar bandeja',
    email: 'j.alvarez@valo.bank',
    icon: BadgeCheck,
  },
  {
    title: 'Admin sistema',
    description: 'Configura usuarios técnicos, seguridad, integraciones y parámetros de plataforma.',
    to: '/admin',
    cta: 'Probar admin',
    email: 'miguel.ruggeri@valo.bank',
    icon: Settings,
  },
]

const backlog = [
  {
    phase: '1',
    title: 'Separar perfiles de acceso y funciones laborales',
    owner: 'Base de seguridad',
    description:
      'Distinguir permisos de app de puestos reales. Acceso: usuario, procesos, capital humano, auditoria, aprobador y admin. Funciones: oficial, analista, gerente, auditor interno, etc.',
    status: 'Próximo',
  },
  {
    phase: '2',
    title: 'Capital Humano: estructura, perfiles y funciones',
    owner: 'Capital Humano',
    description:
      'Convertir el ABM actual de roles en catálogo de puestos: objetivo, responsabilidades, tareas, controles, competencias, reporta a, vigencia y documentos obligatorios.',
    status: 'Próximo',
  },
  {
    phase: '3',
    title: 'Macroprocesos en modo diagrama',
    owner: 'Procesos',
    description:
      'Agregar una vista visual para macroproceso > proceso > subproceso, con nodos conectados, edición controlada y navegación hacia documentos vinculados.',
    status: 'Diseño',
  },
  {
    phase: '4',
    title: 'Solicitudes de cambio sobre texto seleccionado',
    owner: 'Usuarios + Procesos',
    description:
      'Permitir que cualquier usuario marque un fragmento, proponga una modificación y la envíe a Procesos. No altera el documento vigente hasta revisión y aprobación.',
    status: 'Diseño',
  },
  {
    phase: '5',
    title: 'Workflow de cambio documental',
    owner: 'Procesos + Aprobadores',
    description:
      'Procesos evalúa propuestas, rechaza, pide aclaración o genera una nueva versión borrador. Luego sigue el flujo formal de aprobación por área.',
    status: 'Diseño',
  },
  {
    phase: '6',
    title: 'Auditoría operativa avanzada',
    owner: 'Auditoría',
    description:
      'Tablero con tiempos de aprobación, SLA, rechazos, vencimientos, cambios por usuario, evidencia exportable, trazabilidad por documento y registro de hallazgos.',
    status: 'Próximo',
  },
  {
    phase: '7',
    title: 'RBAC real en backend y frontend',
    owner: 'Seguridad',
    description:
      'Aplicar permisos en endpoints y rutas. La UI ocultará acciones no permitidas, pero el bloqueo fuerte quedará en API.',
    status: 'Necesario',
  },
]

export function Backlog() {
  const { mode } = useAuth()

  return (
    <div className="max-w-[1280px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Mesa de prueba
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Perfiles, alcance y próximos pasos
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-3xl">
          Esta pantalla centraliza las miradas de prueba y el backlog funcional acordado:
          usuarios del banco, Procesos, Capital Humano, Auditoría, aprobadores y administración técnica.
        </p>
      </header>

      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-h3 font-semibold text-ink-950">Botones por perfil</h2>
            <p className="text-sm text-ink-500 mt-1">
              Accesos rápidos para validar cada flujo. En modo mock también cambian el usuario activo.
            </p>
            {mode === 'oidc' && (
              <p className="text-xs text-ink-400 mt-1">
                Con Keycloak activo, los botones navegan sin cambiar la sesión institucional.
              </p>
            )}
          </div>
          <Link
            to="/admin/procesos"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-200 bg-paper-elevated px-4 text-sm font-medium text-ink-800 hover:border-accent-500 hover:text-accent-700 transition-colors"
          >
            <Network className="h-4 w-4" />
            Macroprocesos
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {profiles.map((profile) => (
            <ProfileCard key={profile.title} {...profile} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-[1fr_320px] gap-6">
        <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-ink-100">
            <h2 className="text-h3 font-semibold text-ink-950">Backlog de próximos pasos</h2>
            <p className="text-sm text-ink-500 mt-1">
              Orden recomendado para convertir el prototipo en operación controlada.
            </p>
          </div>
          <div className="divide-y divide-ink-100">
            {backlog.map((item) => (
              <BacklogRow key={item.phase} {...item} />
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="bg-ink-950 text-paper rounded-md p-5">
            <ClipboardCheck className="h-5 w-5 text-accent-300 mb-4" />
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">
              Definición actual
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-100">
              ValoDoc será repositorio documental, motor de capacitación por función, trazabilidad
              auditada y canal formal para proponer cambios sin alterar documentos vigentes.
            </p>
          </div>

          <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
            <GitBranch className="h-5 w-5 text-accent-700 mb-4" />
            <p className="text-sm font-semibold text-ink-950">Separación clave</p>
            <p className="text-sm text-ink-500 mt-2 leading-relaxed">
              Los perfiles de acceso gobiernan permisos. Las funciones laborales describen
              responsabilidades, procesos y documentación obligatoria.
            </p>
          </div>

          <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
            <ShieldCheck className="h-5 w-5 text-accent-700 mb-4" />
            <p className="text-sm font-semibold text-ink-950">Regla de control</p>
            <p className="text-sm text-ink-500 mt-2 leading-relaxed">
              Un usuario puede proponer cambios. Solo Procesos puede convertirlos en borrador
              documental y enviarlos al circuito de aprobación.
            </p>
          </div>
        </aside>
      </section>
    </div>
  )
}

function ProfileCard({
  title,
  description,
  to,
  cta,
  email,
  icon: Icon,
}: {
  title: string
  description: string
  to: string
  cta: string
  email: string
  icon: typeof Users
}) {
  const navigate = useNavigate()
  const { mode, switchMockUser } = useAuth()

  const handleClick = async () => {
    if (mode === 'mock') {
      await switchMockUser(email)
    }
    navigate(to)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'group min-h-[180px] rounded-md border border-ink-200 bg-paper-elevated p-5 text-left',
        'hover:border-accent-500 hover:shadow-sm transition-all flex flex-col'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-accent-100 text-accent-700">
          <Icon className="h-5 w-5" />
        </span>
        <ArrowRight className="h-4 w-4 text-ink-300 group-hover:text-accent-700 group-hover:translate-x-1 transition-all" />
      </div>
      <p className="mt-4 text-base font-semibold text-ink-950">{title}</p>
      <p className="mt-1 text-sm text-ink-500 leading-relaxed flex-1">{description}</p>
      <span className="mt-4 text-xs font-semibold uppercase tracking-wider text-accent-700">
        {cta}
      </span>
      <span className="mt-1 font-mono text-[11px] text-ink-400">{email}</span>
    </button>
  )
}

function BacklogRow({
  phase,
  title,
  owner,
  description,
  status,
}: {
  phase: string
  title: string
  owner: string
  description: string
  status: string
}) {
  return (
    <article className="grid grid-cols-[64px_1fr_130px] gap-4 px-6 py-4 hover:bg-ink-50 transition-colors">
      <div className="h-9 w-9 rounded bg-ink-950 text-paper flex items-center justify-center font-mono text-sm tabular-nums">
        {phase}
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-ink-950">{title}</h3>
          <span className="inline-flex h-5 items-center rounded-sm bg-ink-100 px-2 text-[11px] font-semibold text-ink-600">
            {owner}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-500 leading-relaxed">{description}</p>
      </div>
      <div className="text-right">
        <span className="inline-flex h-6 items-center rounded-sm bg-accent-50 px-2 text-[11px] font-semibold uppercase tracking-wider text-accent-800">
          {status}
        </span>
      </div>
    </article>
  )
}
