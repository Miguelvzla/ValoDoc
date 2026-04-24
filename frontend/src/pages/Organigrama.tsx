import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { Award, Building2, FileText, Loader2, Network, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getOrganigrama, type OrgProcessLink, type OrgUnit } from '@/api/organigrama'

interface RoleRow {
  area: string
  areaTipo: OrgUnit['tipo']
  role: OrgUnit
}

export function Organigrama() {
  const [tree, setTree] = useState<OrgUnit[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getOrganigrama()
      .then(setTree)
      .finally(() => setLoading(false))
  }, [])

  const diagramUnits = useMemo(
    () => tree.filter((unit) => unit.tipo === 'area' || unit.tipo === 'group'),
    [tree]
  )

  const roleRows = useMemo<RoleRow[]>(
    () =>
      diagramUnits
        .flatMap((unit) =>
          unit.children.map((role) => ({
            area: unit.nombre,
            areaTipo: unit.tipo,
            role,
          }))
        )
        .sort((a, b) => a.area.localeCompare(b.area) || a.role.nombre.localeCompare(b.role.nombre)),
    [diagramUnits]
  )

  const totals = useMemo(() => {
    const processKeys = new Set<string>()
    let userCount = 0
    let documentCount = 0

    for (const { role } of roleRows) {
      userCount += role.count ?? 0
      documentCount += role.documentCount ?? 0
      for (const process of role.procesos ?? []) processKeys.add(processKey(process))
    }

    return {
      areas: diagramUnits.filter((unit) => unit.tipo === 'area').length,
      roles: roleRows.length,
      users: userCount,
      documents: documentCount,
      processes: processKeys.size,
    }
  }, [diagramUnits, roleRows])

  return (
    <div className="max-w-[1280px] mx-auto px-8 py-10 animate-fade-in">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Organigrama
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          Estructura institucional
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          Puestos, areas y vinculacion operativa con procesos a partir de la documentacion asignada.
        </p>
      </header>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
            <Metric label="Areas" value={totals.areas} icon={Building2} />
            <Metric label="Puestos" value={totals.roles} icon={Award} />
            <Metric label="Usuarios" value={totals.users} icon={Users} />
            <Metric label="Procesos" value={totals.processes} icon={Network} />
            <Metric label="Docs rol" value={totals.documents} icon={FileText} />
          </div>

          {diagramUnits.length === 0 ? (
            <div className="bg-paper-elevated border border-ink-200 rounded-md px-6 py-12 text-center text-sm text-ink-500">
              No hay áreas ni funciones cargadas.
            </div>
          ) : (
            <>
              <section>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-h3 font-semibold text-ink-950">Diagrama estructural</h2>
                    <p className="text-sm text-ink-500 mt-1">
                      Banco, areas, puestos y procesos vinculados.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-md border border-ink-200 bg-paper-elevated px-6 py-8">
                  <div className="mx-auto flex w-full min-w-[760px] flex-col items-center">
                    <div className="rounded-md border border-accent-200 bg-accent-50 px-5 py-3 text-center shadow-sm">
                      <div className="flex items-center justify-center gap-2 text-sm font-semibold text-accent-900">
                        <Building2 className="h-4 w-4" />
                        Banco VALO
                      </div>
                      <div className="mt-1 text-xs text-accent-800">
                        {totals.areas} areas / {totals.roles} puestos
                      </div>
                    </div>

                    <div className="h-8 w-px bg-ink-200" />

                    <div className="relative w-full pt-8 before:absolute before:left-[8%] before:right-[8%] before:top-0 before:h-px before:bg-ink-200 before:content-['']">
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-5">
                        {diagramUnits.map((unit) => (
                          <OrgColumn key={unit.id || unit.nombre} unit={unit} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <ProcessMatrix rows={roleRows} />
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: ComponentType<{ className?: string }>
}) {
  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-500">{label}</span>
        <Icon className="h-4 w-4 text-accent-700" />
      </div>
      <p className="mt-2 font-mono text-2xl leading-none tabular-nums text-ink-950">{value}</p>
    </div>
  )
}

function OrgColumn({ unit }: { unit: OrgUnit }) {
  const roles = unit.children
  const Icon = unit.tipo === 'group' ? Users : Building2
  const processCount = unit.procesos?.length ?? 0

  return (
    <div className="relative min-w-0 before:absolute before:-top-8 before:left-1/2 before:h-8 before:w-px before:bg-ink-200 before:content-['']">
      <div
        className={cn(
          'rounded-md border px-4 py-3 shadow-sm',
          unit.tipo === 'group'
            ? 'border-ink-300 bg-ink-50'
            : 'border-accent-200 bg-white'
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-sm',
              unit.tipo === 'group' ? 'bg-ink-100 text-ink-700' : 'bg-accent-50 text-accent-700'
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-semibold text-ink-950">{unit.nombre}</h3>
            <p className="mt-1 text-xs text-ink-500">
              {roles.length} puesto{roles.length === 1 ? '' : 's'} / {processCount} proceso
              {processCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {roles.map((role) => (
          <RoleNode key={role.id || role.nombre} role={role} />
        ))}
      </div>
    </div>
  )
}

function RoleNode({ role }: { role: OrgUnit }) {
  const processes = role.procesos ?? []
  const visibleProcesses = processes.slice(0, 3)
  const hiddenCount = Math.max(0, processes.length - visibleProcesses.length)

  return (
    <div className="relative rounded-md border border-ink-200 bg-ink-50 px-3 py-3 before:absolute before:-top-3 before:left-1/2 before:h-3 before:w-px before:bg-ink-200 before:content-['']">
      <div className="flex items-start gap-2">
        <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium text-ink-950">{role.nombre}</p>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1 rounded-sm border border-ink-200 bg-white px-1.5 py-0.5">
              <Users className="h-3 w-3" />
              {role.count ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 rounded-sm border border-ink-200 bg-white px-1.5 py-0.5">
              <FileText className="h-3 w-3" />
              {role.documentCount ?? 0}
            </span>
          </div>
        </div>
      </div>

      {visibleProcesses.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {visibleProcesses.map((process) => (
            <ProcessChip key={processKey(process)} process={process} />
          ))}
          {hiddenCount > 0 && (
            <span className="rounded-sm border border-ink-200 bg-white px-2 py-1 text-[11px] text-ink-500">
              +{hiddenCount}
            </span>
          )}
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-ink-400">Sin proceso vinculado</p>
      )}
    </div>
  )
}

function ProcessMatrix({ rows }: { rows: RoleRow[] }) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-h3 font-semibold text-ink-950">Matriz puesto-proceso</h2>
        <p className="text-sm text-ink-500 mt-1">
          Relacion calculada desde documentos asignados a cada puesto.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-ink-200 bg-paper-elevated">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-ink-200 bg-ink-50">
              <Th>Area</Th>
              <Th>Puesto</Th>
              <Th className="w-28 text-right">Usuarios</Th>
              <Th>Procesos asociados</Th>
              <Th className="w-24 text-right">Docs</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ area, areaTipo, role }) => {
              const processes = role.procesos ?? []
              return (
                <tr key={`${area}-${role.id || role.nombre}`} className="border-b border-ink-100 last:border-0">
                  <td className="px-4 py-3 text-ink-700">
                    <span className={cn(areaTipo === 'group' && 'italic text-ink-500')}>{area}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2">
                      <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
                      <span className="font-medium text-ink-950">{role.nombre}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">
                    {role.count ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    {processes.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {processes.slice(0, 5).map((process) => (
                          <ProcessChip key={processKey(process)} process={process} />
                        ))}
                        {processes.length > 5 && (
                          <span className="rounded-sm border border-ink-200 bg-ink-50 px-2 py-1 text-[11px] text-ink-500">
                            +{processes.length - 5}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs italic text-ink-400">Sin proceso vinculado</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-700">
                    {role.documentCount ?? 0}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function ProcessChip({ process }: { process: OrgProcessLink }) {
  const label = processLabel(process)

  return (
    <span
      title={`${label} (${process.documentCount} doc${process.documentCount === 1 ? '' : 's'})`}
      className="max-w-full rounded-sm border border-ink-200 bg-white px-2 py-1 text-[11px] normal-case tracking-normal text-ink-700"
    >
      <span className="inline-block max-w-[220px] truncate align-bottom">{label}</span>
      <span className="ml-1 font-mono text-ink-400 tabular-nums">{process.documentCount}</span>
    </span>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={cn('px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500', className)}>
      {children}
    </th>
  )
}

function processLabel(process: OrgProcessLink) {
  const parts = [process.macroproceso, process.proceso, process.subproceso].filter(
    (part): part is string => Boolean(part)
  )
  return parts.length > 0 ? parts.join(' / ') : 'Proceso sin clasificar'
}

function processKey(process: OrgProcessLink) {
  return [
    process.macroprocesoId ?? process.macroproceso ?? '',
    process.procesoId ?? process.proceso ?? '',
    process.subprocesoId ?? process.subproceso ?? '',
  ].join('|')
}
