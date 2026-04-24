import { useCallback, useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Download,
  Printer,
  Share2,
  FileText,
  Lock,
  Calendar,
  User,
  Building2,
  GitBranch,
  CheckCircle2,
  Clock,
  Network,
  Users,
  Link as LinkIcon,
  MessageSquare,
  AlertCircle,
  XCircle,
  Loader2,
  Upload,
  Save,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { StatusPill } from '@/components/ui/StatusPill'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs'
import { typeLabels, type DocumentType } from '@/data/documents'
import { formatDate, formatDateLong, cn } from '@/lib/utils'
import {
  archiveDocument,
  getDocument,
  listRelatedDocuments,
  updateDocument,
  type DocumentDetail as DocDetail,
  type DocumentListItem,
} from '@/api/documents'
import { listVersions, downloadUrl, uploadVersion, type DocumentVersionDto } from '@/api/versions'
import { listApprovals, registerDecision, type ApprovalStatus, type DocumentApprovalDto } from '@/api/approvals'
import { listAudit, type AuditEvent } from '@/api/audit'
import {
  getAreas,
  getUsers,
  getMacroprocesos,
  getProductos,
  type AreaRef,
  type UserRef,
  type MacroprocesoRef,
  type ProductoRef,
} from '@/api/meta'
import {
  getDocumentRoles,
  setDocumentRoles,
  listRoles,
  type DocumentRoleAssignment,
  type Role,
} from '@/api/admin'
import { Award, Pencil, X, Check } from 'lucide-react'
import { FilePreview } from '@/components/viewer/FilePreview'
import type { CurrentUser } from '@/api/auth'
import { useAuth } from '@/contexts/AuthContext'
import {
  canManageDocuments,
  canManageHumanCapital,
  canViewAudit,
  hasAdminAccess,
} from '@/lib/access'

export function DocumentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [doc, setDoc] = useState<DocDetail | null>(null)
  const [versions, setVersions] = useState<DocumentVersionDto[]>([])
  const [approvals, setApprovals] = useState<DocumentApprovalDto[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [editing, setEditing] = useState(false)
  const [uploadingVersion, setUploadingVersion] = useState(false)
  const [decisionApproval, setDecisionApproval] = useState<DocumentApprovalDto | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const loadDocument = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setNotFound(false)
    setActionError(null)

    const [d, v, a] = await Promise.all([
      getDocument(id).catch(() => null),
      listVersions(id).catch(() => []),
      listApprovals(id).catch(() => []),
    ])
    if (!d) setNotFound(true)
    setDoc(d)
    setVersions(v)
    setApprovals(a)
    setLoading(false)
  }, [id])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDocument()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadDocument])

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-8 py-20 text-center">
        <Loader2 className="h-6 w-6 text-ink-400 mx-auto mb-3 animate-spin" />
        <p className="text-sm text-ink-500">Cargando documento…</p>
      </div>
    )
  }

  if (notFound || !doc) {
    return (
      <div className="max-w-3xl mx-auto px-8 py-20 text-center">
        <AlertCircle className="h-8 w-8 text-ink-400 mx-auto mb-4" />
        <h2 className="text-h2 font-semibold text-ink-950 mb-2">Documento no encontrado</h2>
        <p className="text-ink-500 mb-6">El código solicitado no existe o fue dado de baja.</p>
        <Button onClick={() => navigate('/documentos')} variant="secondary">
          Volver a la biblioteca
        </Button>
      </div>
    )
  }

  const pendingApprovals = approvals.filter((a) => a.estado === 'pendiente').length
  const firstPendingApproval = approvals.find((a) => a.estado === 'pendiente') ?? null
  const mayManageDocuments = canManageDocuments(user)
  const mayViewAudit = canViewAudit(user)
  const mayManageAssignments = mayManageDocuments || canManageHumanCapital(user)
  const mayDecideApproval = Boolean(firstPendingApproval && canDecideApproval(user, firstPendingApproval))

  const archiveCurrentDocument = async () => {
    if (!window.confirm('Dar de baja este documento y marcarlo como obsoleto?')) return
    setActionError(null)
    try {
      await archiveDocument(doc.id)
      await loadDocument()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'No pudimos dar de baja el documento')
    }
  }

  const shareCurrentDocument = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      window.prompt('Copiá el enlace del documento', window.location.href)
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-8 animate-fade-in">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-sm text-ink-500">
        <Link to="/documentos" className="hover:text-ink-950 transition-colors flex items-center gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          Documentos
        </Link>
        <span className="text-ink-300">/</span>
        <span className="font-mono text-xs text-ink-600 tabular-nums">{doc.codigo}</span>
      </nav>

      {/* Header */}
      <header className="pb-8 border-b border-ink-200 mb-8">
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-sm bg-ink-100 text-ink-700 text-xs font-semibold uppercase tracking-wider">
                <FileText className="h-3 w-3" />
                {typeLabels[doc.tipo]}
              </span>
              <StatusPill status={doc.estado} />
              {doc.confidencial && (
                <span className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-sm bg-ink-950 text-paper text-xs font-semibold uppercase tracking-wider">
                  <Lock className="h-3 w-3" />
                  Confidencial
                </span>
              )}
            </div>
            <h1 className="h-display text-h1 text-ink-950 tracking-tight text-balance max-w-3xl">
              {doc.titulo}
            </h1>
            <dl className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-600">
              <MetaInline icon={Building2} label="Área" value={doc.area} />
              <MetaInline icon={User} label="Owner" value={doc.owner} />
              <MetaInline icon={GitBranch} label="Versión" value={`v${doc.version}`} mono />
              {doc.fechaVigencia && (
                <MetaInline
                  icon={Calendar}
                  label="Vigente desde"
                  value={formatDate(doc.fechaVigencia)}
                  mono
                />
              )}
            </dl>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="md" aria-label="Compartir" onClick={shareCurrentDocument}>
              <Share2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="md" aria-label="Imprimir" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
            </Button>
            {versions[0] && (
              <a
                href={downloadUrl(doc.id, versions[0].id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />}>
                  Descargar
                </Button>
              </a>
            )}
            {mayManageDocuments && (
              <Button
                variant="secondary"
                leftIcon={<Pencil className="h-4 w-4" />}
                onClick={() => setEditing(true)}
              >
                Editar
              </Button>
            )}
            {mayDecideApproval && firstPendingApproval && (
              <Button
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                onClick={() => setDecisionApproval(firstPendingApproval)}
              >
                Aprobar
              </Button>
            )}
            {mayManageDocuments && (
              <Button
                leftIcon={<Upload className="h-4 w-4" />}
                onClick={() => setUploadingVersion(true)}
              >
                Nueva versión
              </Button>
            )}
            {mayManageDocuments && doc.estado !== 'obsolete' && (
              <Button variant="ghost" size="md" aria-label="Dar de baja" onClick={archiveCurrentDocument}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        {actionError && (
          <div className="mt-5 bg-status-pending-soft border border-status-pending/20 rounded-md p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-status-pending shrink-0 mt-0.5" />
            <p className="text-sm text-red-900">{actionError}</p>
          </div>
        )}
      </header>

      <Tabs defaultValue="contenido">
        <TabsList className="mb-6">
          <TabsTrigger value="contenido">Contenido</TabsTrigger>
          <TabsTrigger value="aprobaciones" badge={pendingApprovals > 0 ? pendingApprovals : undefined}>
            Aprobaciones
          </TabsTrigger>
          <TabsTrigger value="versiones" badge={versions.length || undefined}>
            Versiones
          </TabsTrigger>
          <TabsTrigger value="vinculos">Vínculos</TabsTrigger>
          {mayViewAudit && <TabsTrigger value="auditoria">Auditoría</TabsTrigger>}
        </TabsList>

        <TabsContent value="contenido">
          <div className="grid grid-cols-[1fr_320px] gap-8">
            <div className="space-y-6">
              <FilePreview documentId={doc.id} version={versions[0] ?? null} />
              <DocumentViewer doc={doc} />
            </div>
            <MetadataPanel doc={doc} approvals={approvals} />
          </div>
        </TabsContent>

        <TabsContent value="aprobaciones">
          <ApprovalsView
            approvals={approvals}
            onDecide={setDecisionApproval}
            canDecide={(approval) => canDecideApproval(user, approval)}
          />
        </TabsContent>

        <TabsContent value="versiones">
          <VersionsView
            versions={versions}
            currentVersion={doc.version}
            documentId={doc.id}
            canManage={mayManageDocuments}
            onNewVersion={() => setUploadingVersion(true)}
          />
        </TabsContent>

        <TabsContent value="vinculos">
          <LinksView doc={doc} canManageAssignments={mayManageAssignments} />
        </TabsContent>

        {mayViewAudit && (
          <TabsContent value="auditoria">
            <AuditView doc={doc} />
          </TabsContent>
        )}
      </Tabs>

      {editing && (
        <EditDocumentModal
          doc={doc}
          onClose={() => setEditing(false)}
          onSaved={async () => {
            setEditing(false)
            await loadDocument()
          }}
        />
      )}

      {uploadingVersion && (
        <NewVersionModal
          documentId={doc.id}
          currentVersion={doc.version}
          onClose={() => setUploadingVersion(false)}
          onSaved={async () => {
            setUploadingVersion(false)
            await loadDocument()
          }}
        />
      )}

      {decisionApproval && (
        <DecisionModal
          documentId={doc.id}
          approval={decisionApproval}
          onClose={() => setDecisionApproval(null)}
          onSaved={async () => {
            setDecisionApproval(null)
            await loadDocument()
          }}
        />
      )}
    </div>
  )
}

function MetaInline({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: typeof User
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 text-ink-400" />
      <span className="text-ink-400 text-xs uppercase tracking-wider font-semibold">{label}</span>
      <span className={cn('text-ink-800', mono && 'font-mono text-xs tabular-nums')}>{value}</span>
    </div>
  )
}

/* ========== Content viewer ========== */

function DocumentViewer({ doc }: { doc: DocDetail }) {
  return (
    <article className="bg-paper-elevated border border-ink-200 rounded-md">
      <div className="border-b border-ink-100 px-8 py-3 flex items-center justify-between text-xs text-ink-500">
        <span className="font-mono tabular-nums">{doc.codigo} · v{doc.version}</span>
        <span>Vista previa</span>
      </div>

      <div className="px-12 py-14 max-w-[720px] mx-auto">
        <p className="text-xs uppercase tracking-[0.14em] text-ink-400 font-semibold mb-2">
          {typeLabels[doc.tipo]} institucional
        </p>
        <h2 className="h-display text-[40px] leading-[1.15] text-ink-950 tracking-tight mb-6 text-balance">
          {doc.titulo}
        </h2>
        {doc.observaciones ? (
          <p className="text-sm text-ink-600 italic border-l-2 border-accent-700 pl-4 mb-10">
            {doc.observaciones}
          </p>
        ) : (
          <p className="text-sm text-ink-500 italic border-l-2 border-accent-700 pl-4 mb-10">
            "Este documento establece los lineamientos, roles y controles aplicables al proceso
            descripto, en cumplimiento del marco normativo del Banco Central de la República
            Argentina y las políticas internas de la organización."
          </p>
        )}

        <Section n="1" titulo="Alcance">
          <p>
            El presente documento aplica al ámbito de {doc.area.toLowerCase()}
            {doc.proceso && (
              <>
                , específicamente al proceso de <em>{doc.proceso}</em>
              </>
            )}
            {doc.subproceso && (
              <>
                {' ('}
                {doc.subproceso}
                {')'}
              </>
            )}
            .
          </p>
        </Section>

        <Section n="2" titulo="Contenido">
          <p className="text-ink-500 italic">
            La vista formal resume la clasificación, vigencia y alcance del documento. El archivo
            original se puede inspeccionar desde la vista previa y descargar desde la acción superior.
          </p>
        </Section>

        <div className="mt-12 pt-8 border-t border-ink-100 flex items-center justify-between text-xs text-ink-400">
          <span className="font-mono tabular-nums">Documento {doc.codigo}</span>
          <span>
            Última actualización: <time>{formatDateLong(doc.ultimaModificacion)}</time>
          </span>
        </div>
      </div>
    </article>
  )
}

function Section({ n, titulo, children }: { n: string; titulo: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h3 className="flex items-baseline gap-3 mb-4">
        <span className="h-display italic text-accent-700 text-[22px] leading-none">{n}.</span>
        <span className="text-h3 font-semibold text-ink-950">{titulo}</span>
      </h3>
      <div className="prose-sm space-y-3 text-ink-700 [&_p]:leading-relaxed">{children}</div>
    </section>
  )
}

/* ========== Metadata sidebar ========== */

function MetadataPanel({
  doc,
  approvals,
}: {
  doc: DocDetail
  approvals: DocumentApprovalDto[]
}) {
  return (
    <aside className="space-y-6">
      <Panel titulo="Clasificación">
        <MetaRow label="Macroproceso" value={doc.macroproceso ?? '—'} />
        <MetaRow label="Proceso" value={doc.proceso ?? '—'} />
        <MetaRow label="Subproceso" value={doc.subproceso ?? '—'} />
        <MetaRow label="Producto" value={doc.producto ?? '—'} />
        <MetaRow label="Área" value={doc.area} />
        <MetaRow label="Criticidad" value={doc.criticidad ?? '—'} />
        <MetaRow label="Sistema" value={doc.sistemaAplicacion ?? '—'} />
        <MetaRow label="Tags" value={doc.tags ?? '—'} />
      </Panel>

      <Panel titulo="Control de vigencia">
        <MetaRow
          label="Aprobación"
          value={doc.fechaAprobacion ? formatDate(doc.fechaAprobacion) : '—'}
          mono
        />
        <MetaRow
          label="Vigencia desde"
          value={doc.fechaVigencia ? formatDate(doc.fechaVigencia) : '—'}
          mono
        />
        <MetaRow
          label="Próxima revisión"
          value={doc.proximaRevision ? formatDate(doc.proximaRevision) : '—'}
          mono
        />
        <MetaRow
          label="Vencimiento"
          value={doc.fechaVencimiento ? formatDate(doc.fechaVencimiento) : '—'}
          mono
        />
      </Panel>

      <Panel
        titulo="Workflow de aprobación"
        action={
          approvals.length === 0 ? (
            <span className="text-xs text-ink-400">sin enviar</span>
          ) : null
        }
      >
        {approvals.length === 0 ? (
          <p className="text-xs text-ink-500 italic">
            Este documento aún no fue enviado a revisión.
          </p>
        ) : (
          <ul className="space-y-3">
            {approvals.map((a) => (
              <ApprovalRow key={a.id} approval={a} />
            ))}
          </ul>
        )}
      </Panel>
    </aside>
  )
}

function Panel({
  titulo,
  action,
  children,
}: {
  titulo: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md">
      <div className="px-4 py-3 border-b border-ink-100 flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">{titulo}</h4>
        {action}
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  )
}

function MetaRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="text-xs text-ink-500 w-28 shrink-0">{label}</dt>
      <dd className={cn('text-sm text-ink-900 flex-1 text-right', mono && 'font-mono tabular-nums')}>
        {value}
      </dd>
    </div>
  )
}

function ApprovalRow({ approval }: { approval: DocumentApprovalDto }) {
  const icon =
    approval.estado === 'aprobado' ? (
      <CheckCircle2 className="h-4 w-4 text-status-approved" />
    ) : approval.estado === 'rechazado' ? (
      <XCircle className="h-4 w-4 text-status-pending" />
    ) : (
      <Clock className="h-4 w-4 text-status-review" />
    )

  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-950">{approval.area}</p>
        <p className="text-xs text-ink-500">
          {approval.usuario ?? '—'}
          {approval.fecha && (
            <>
              {' · '}
              <time className="font-mono tabular-nums">{formatDate(approval.fecha)}</time>
            </>
          )}
        </p>
      </div>
    </li>
  )
}

/* ========== Approvals full view ========== */

function ApprovalsView({
  approvals,
  onDecide,
  canDecide,
}: {
  approvals: DocumentApprovalDto[]
  onDecide: (approval: DocumentApprovalDto) => void
  canDecide: (approval: DocumentApprovalDto) => boolean
}) {
  const firstPending = approvals.find((a) => a.estado === 'pendiente' && canDecide(a))

  if (approvals.length === 0) {
    return (
      <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md p-10 text-center">
        <Clock className="h-6 w-6 text-ink-400 mx-auto mb-3" />
        <p className="text-ink-950 font-medium">Sin flujo activo</p>
        <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
          Este documento aún no fue enviado a revisión. Cuando se envíe, se listarán las áreas
          aprobadoras y sus decisiones.
        </p>
      </div>
    )
  }
  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
      <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
        <div>
          <h3 className="text-h3 font-semibold text-ink-950">Flujo de aprobación</h3>
          <p className="text-sm text-ink-500 mt-1">
            Todas las áreas deben aprobar antes de publicar
          </p>
        </div>
        {firstPending && (
          <Button onClick={() => onDecide(firstPending)}>
            Registrar decisión
          </Button>
        )}
      </div>
      <div className="divide-y divide-ink-100">
        {approvals.map((a) => (
          <div key={a.id} className="px-6 py-5 flex items-start gap-4">
            <div
              className={cn(
                'mt-1 h-8 w-8 rounded-full flex items-center justify-center shrink-0',
                a.estado === 'aprobado' && 'bg-status-approved-soft text-status-approved',
                a.estado === 'rechazado' && 'bg-status-pending-soft text-status-pending',
                a.estado === 'pendiente' && 'bg-status-review-soft text-status-review'
              )}
            >
              {a.estado === 'aprobado' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : a.estado === 'rechazado' ? (
                <XCircle className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink-950">{a.area}</p>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'text-xs font-semibold uppercase tracking-wider',
                      a.estado === 'aprobado' && 'text-status-approved',
                      a.estado === 'rechazado' && 'text-status-pending',
                      a.estado === 'pendiente' && 'text-status-review'
                    )}
                  >
                    {a.estado}
                  </span>
                  {a.estado === 'pendiente' && canDecide(a) && (
                    <Button size="sm" variant="secondary" onClick={() => onDecide(a)}>
                      Registrar
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-sm text-ink-600 mt-0.5">
                {a.usuario ?? 'Sin asignar'}
                {a.fecha && (
                  <>
                    {' · '}
                    <time className="font-mono tabular-nums">{formatDateLong(a.fecha)}</time>
                  </>
                )}
              </p>
              {a.comentario && (
                <div className="mt-3 flex gap-2 text-sm text-ink-700 border-l-2 border-ink-200 pl-3 italic">
                  <MessageSquare className="h-3.5 w-3.5 text-ink-400 shrink-0 mt-1" />
                  <p>{a.comentario}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ========== Versions ========== */

function VersionsView({
  versions,
  currentVersion,
  documentId,
  canManage,
  onNewVersion,
}: {
  versions: DocumentVersionDto[]
  currentVersion: string
  documentId: string
  canManage: boolean
  onNewVersion: () => void
}) {
  if (versions.length === 0) {
    return (
      <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md p-10 text-center">
        <GitBranch className="h-6 w-6 text-ink-400 mx-auto mb-3" />
        <p className="text-ink-950 font-medium">Sin versiones cargadas</p>
        <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
          Aún no se subió ningún archivo para este documento.
        </p>
        {canManage && (
          <Button className="mt-5" leftIcon={<Upload className="h-4 w-4" />} onClick={onNewVersion}>
            Subir version
          </Button>
        )}
      </div>
    )
  }
  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
      <div className="px-6 py-4 border-b border-ink-100 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-h3 font-semibold text-ink-950">Historial de versiones</h3>
          <p className="text-sm text-ink-500 mt-1">
            Cada versión está archivada de forma inmutable.
          </p>
        </div>
        {canManage && (
          <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />} onClick={onNewVersion}>
            Nueva version
          </Button>
        )}
      </div>
      <ol className="relative">
        {versions.map((v, i) => {
          const isCurrent = v.version === currentVersion
          return (
            <li
              key={v.id}
              className={cn(
                'relative px-6 py-5 flex items-start gap-4',
                i !== versions.length - 1 && 'border-b border-ink-100'
              )}
            >
              <div className="relative pt-1">
                <div
                  className={cn(
                    'h-3 w-3 rounded-full border-2',
                    isCurrent
                      ? 'bg-accent-700 border-accent-700'
                      : 'bg-paper-elevated border-ink-300'
                  )}
                />
                {i !== versions.length - 1 && (
                  <div className="absolute left-1/2 top-4 w-px h-[calc(100%+12px)] bg-ink-200 -translate-x-1/2" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-3 mb-1">
                  <span className="font-mono text-sm font-semibold text-ink-950 tabular-nums">
                    v{v.version}
                  </span>
                  {isCurrent && (
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent-700 bg-accent-100 px-2 py-0.5 rounded">
                      Vigente
                    </span>
                  )}
                  <time className="text-xs text-ink-500 font-mono tabular-nums">
                    {formatDateLong(v.fechaCreacion)}
                  </time>
                </div>
                {v.comentario && (
                  <p className="text-sm text-ink-700 mb-1">{v.comentario}</p>
                )}
                <p className="text-xs text-ink-500">por {v.creadoPor ?? 'sistema'}</p>
                {v.ocrProcesadoEn && (
                  <p className="text-xs text-ink-500 mt-1 font-mono tabular-nums">
                    OCR {v.ocrEngine ?? 'procesado'} · {v.textoExtraidoCaracteres ?? 0} caracteres
                  </p>
                )}
              </div>
              {v.urlArchivo && (
                <a
                  href={downloadUrl(documentId, v.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="ghost" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />}>
                    Descargar
                  </Button>
                </a>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ========== Links ========== */

function LinksView({ doc, canManageAssignments }: { doc: DocDetail; canManageAssignments: boolean }) {
  const [assignments, setAssignments] = useState<DocumentRoleAssignment[]>([])
  const [allRoles, setAllRoles] = useState<Role[]>([])
  const [related, setRelated] = useState<DocumentListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)

  const reload = useCallback(async () => {
    try {
      const [a, r, rel] = await Promise.all([
        getDocumentRoles(doc.id),
        listRoles(),
        listRelatedDocuments(doc.id).catch(() => []),
      ])
      setAssignments(a)
      setAllRoles(r)
      setRelated(rel)
    } finally {
      setLoading(false)
    }
  }, [doc.id])

  useEffect(() => { void reload() }, [reload])

  return (
    <div className="grid grid-cols-[2fr_1fr_1fr] gap-4">
      <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent-700" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Funciones que deben leer este documento
            </h4>
          </div>
          {canManageAssignments && (
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-900"
            >
              <Pencil className="h-3 w-3" />
              Editar
            </button>
          )}
        </div>
        {loading ? (
          <div className="py-6 text-center">
            <Loader2 className="h-4 w-4 text-ink-400 mx-auto animate-spin" />
          </div>
        ) : assignments.length === 0 ? (
          <p className="text-xs text-ink-500 italic">
            Sin funciones vinculadas. Asigná funciones para que este documento aparezca en la
            capacitación obligatoria de sus usuarios.
          </p>
        ) : (
          <ul className="space-y-2">
            {assignments.map((a) => {
              const role = allRoles.find((r) => r.id === a.roleId)
              return (
                <li
                  key={a.roleId}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded bg-ink-50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Award className="h-3.5 w-3.5 text-accent-700 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-950 truncate">
                        {role?.nombre ?? '(rol eliminado)'}
                      </p>
                      {role?.areaNombre && (
                        <p className="text-xs text-ink-500 flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {role.areaNombre}
                        </p>
                      )}
                    </div>
                  </div>
                  {a.obligatorio && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider bg-accent-100 text-accent-900 px-2 py-0.5 rounded">
                      Obligatorio
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
        <div className="flex items-center gap-2 mb-3">
          <Network className="h-4 w-4 text-accent-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Procesos</h4>
        </div>
        <div className="space-y-2 text-xs">
          <ProcessCrumb label="Macroproceso" value={doc.macroproceso} />
          <ProcessCrumb label="Proceso" value={doc.proceso} />
          <ProcessCrumb label="Subproceso" value={doc.subproceso} />
          <Link
            to="/procesos"
            className="inline-flex items-center gap-1.5 text-accent-700 font-semibold hover:text-accent-900 mt-2"
          >
            Abrir mapa de procesos
            <ArrowLeft className="h-3 w-3 rotate-180" />
          </Link>
        </div>
      </div>

      <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
        <div className="flex items-center gap-2 mb-3">
          <LinkIcon className="h-4 w-4 text-accent-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Documentos relacionados</h4>
        </div>
        {related.length === 0 ? (
          <p className="text-xs text-ink-500 italic">Sin coincidencias por proceso, producto o tags.</p>
        ) : (
          <ul className="space-y-2">
            {related.map((item) => (
              <li key={item.id}>
                <Link to={`/documentos/${item.id}`} className="block rounded bg-ink-50 px-3 py-2 hover:bg-ink-100 transition-colors">
                  <p className="font-mono text-[11px] text-ink-500 tabular-nums">{item.codigo}</p>
                  <p className="text-xs font-medium text-ink-950 line-clamp-2 mt-0.5">{item.titulo}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && canManageAssignments && (
        <EditRolesModal
          documentId={doc.id}
          allRoles={allRoles}
          currentAssignments={assignments}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            reload()
          }}
        />
      )}
    </div>
  )
}

function ProcessCrumb({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">{label}</p>
      <p className="text-sm text-ink-900 mt-0.5">{value ?? '—'}</p>
    </div>
  )
}

function EditRolesModal({
  documentId,
  allRoles,
  currentAssignments,
  onClose,
  onSaved,
}: {
  documentId: string
  allRoles: Role[]
  currentAssignments: DocumentRoleAssignment[]
  onClose: () => void
  onSaved: () => void
}) {
  const [selected, setSelected] = useState<Map<string, boolean>>(
    new Map(currentAssignments.map((a) => [a.roleId, a.obligatorio]))
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (roleId: string) => {
    const next = new Map(selected)
    if (next.has(roleId)) next.delete(roleId)
    else next.set(roleId, true)
    setSelected(next)
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const assignments = Array.from(selected.entries()).map(([roleId, obligatorio]) => ({
        roleId,
        obligatorio,
      }))
      await setDocumentRoles(documentId, assignments)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error guardando')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
      <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-lg animate-slide-up max-h-[90vh] flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
          <div>
            <h2 className="text-h3 font-semibold text-ink-950">Vincular funciones</h2>
            <p className="text-xs text-ink-500 mt-0.5">
              Los usuarios de las funciones seleccionadas verán este documento en su plan de
              capacitación.
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 shrink-0"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-6 overflow-y-auto flex-1">
          <div className="border border-ink-200 rounded-md divide-y divide-ink-100">
            {allRoles.map((r) => {
              const isSelected = selected.has(r.id)
              return (
                <label
                  key={r.id}
                  className={cn(
                    'flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors',
                    isSelected ? 'bg-accent-50' : 'hover:bg-ink-50'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(r.id)}
                    className="sr-only peer"
                  />
                  <span
                    className={cn(
                      'h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                      isSelected
                        ? 'bg-accent-700 border-accent-700'
                        : 'bg-paper-elevated border-ink-300'
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        'text-sm',
                        isSelected ? 'text-ink-950 font-medium' : 'text-ink-800'
                      )}
                    >
                      {r.nombre}
                    </p>
                    {r.descripcion && (
                      <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">{r.descripcion}</p>
                    )}
                    {r.areaNombre && (
                      <p className="text-xs text-ink-400 mt-0.5">{r.areaNombre}</p>
                    )}
                  </div>
                  <span className="text-xs text-ink-400 font-mono tabular-nums shrink-0">
                    {r.userCount} {r.userCount === 1 ? 'usuario' : 'usuarios'}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
        <footer className="px-6 py-4 border-t border-ink-100 flex items-center justify-between">
          {error ? (
            <p className="flex items-center gap-1.5 text-xs text-status-pending">
              <AlertCircle className="h-3.5 w-3.5" />
              {error}
            </p>
          ) : (
            <p className="text-xs text-ink-500">
              <span className="font-mono tabular-nums text-ink-950 font-semibold">
                {selected.size}
              </span>{' '}
              {selected.size === 1 ? 'función seleccionada' : 'funciones seleccionadas'}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button size="sm" onClick={save} loading={saving}>
              Guardar vínculos
            </Button>
          </div>
        </footer>
      </div>
    </div>
  )
}

/* ========== Document actions ========== */

function NewVersionModal({
  documentId,
  currentVersion,
  onClose,
  onSaved,
}: {
  documentId: string
  currentVersion: string
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [file, setFile] = useState<File | null>(null)
  const [version, setVersion] = useState(nextVersion(currentVersion))
  const [comentario, setComentario] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!file || !version.trim()) return
    setSaving(true)
    setError(null)
    try {
      await uploadVersion(documentId, file, version.trim(), comentario.trim() || undefined)
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos subir la version')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
      <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-lg animate-slide-up">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
          <div>
            <h2 className="text-h3 font-semibold text-ink-950">Nueva version</h2>
            <p className="text-xs text-ink-500 mt-0.5">Subi un archivo para el historial documental.</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-6 space-y-4">
          <FormField label="Archivo" required>
            <Input
              type="file"
              accept=".doc,.docx,.pdf,.ppt,.pptx,.vsdx,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </FormField>
          <FormField label="Version" required htmlFor="version">
            <Input id="version" value={version} onChange={(e) => setVersion(e.target.value)} className="font-mono" />
          </FormField>
          <FormField label="Comentario">
            <Textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={3} />
          </FormField>
          {error && <p className="text-sm text-status-pending">{error}</p>}
        </div>
        <footer className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={save} loading={saving} disabled={!file || !version.trim()} leftIcon={<Upload className="h-4 w-4" />}>
            Subir
          </Button>
        </footer>
      </div>
    </div>
  )
}

function DecisionModal({
  documentId,
  approval,
  onClose,
  onSaved,
}: {
  documentId: string
  approval: DocumentApprovalDto
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [decision, setDecision] = useState<Exclude<ApprovalStatus, 'pendiente'>>('aprobado')
  const [comentario, setComentario] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (decision === 'rechazado' && !comentario.trim()) return
    setSaving(true)
    setError(null)
    try {
      await registerDecision(documentId, approval.id, decision, comentario.trim() || undefined)
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos registrar la decision')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
      <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-md animate-slide-up">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
          <div>
            <h2 className="text-h3 font-semibold text-ink-950">Registrar decision</h2>
            <p className="text-xs text-ink-500 mt-0.5">{approval.area}</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-6 space-y-4">
          <FormField label="Decision">
            <Select value={decision} onChange={(e) => setDecision(e.target.value as Exclude<ApprovalStatus, 'pendiente'>)}>
              <option value="aprobado">Aprobar</option>
              <option value="rechazado">Rechazar</option>
            </Select>
          </FormField>
          <FormField label="Comentario" required={decision === 'rechazado'}>
            <Textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={4} />
          </FormField>
          {error && <p className="text-sm text-status-pending">{error}</p>}
        </div>
        <footer className="px-6 py-4 border-t border-ink-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button
            onClick={save}
            loading={saving}
            disabled={decision === 'rechazado' && !comentario.trim()}
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
          >
            Guardar
          </Button>
        </footer>
      </div>
    </div>
  )
}

interface EditDocumentForm {
  codigo: string
  titulo: string
  tipo: DocumentType
  areaId: string
  ownerId: string
  macroprocesoId: string
  procesoId: string
  subprocesoId: string
  productoId: string
  criticidad: string
  tags: string
  urlFuente: string
  sistemaAplicacion: string
  confidencial: boolean
  fechaVigencia: string
  proximaRevision: string
  fechaVencimiento: string
  observaciones: string
}

function EditDocumentModal({
  doc,
  onClose,
  onSaved,
}: {
  doc: DocDetail
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [areas, setAreas] = useState<AreaRef[]>([])
  const [users, setUsers] = useState<UserRef[]>([])
  const [macros, setMacros] = useState<MacroprocesoRef[]>([])
  const [productos, setProductos] = useState<ProductoRef[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<EditDocumentForm>({
    codigo: doc.codigo,
    titulo: doc.titulo,
    tipo: doc.tipo,
    areaId: doc.areaId,
    ownerId: doc.ownerId,
    macroprocesoId: doc.macroprocesoId ?? '',
    procesoId: doc.procesoId ?? '',
    subprocesoId: doc.subprocesoId ?? '',
    productoId: doc.productoId ?? '',
    criticidad: doc.criticidad ?? '',
    tags: doc.tags ?? '',
    urlFuente: doc.urlFuente ?? '',
    sistemaAplicacion: doc.sistemaAplicacion ?? '',
    confidencial: doc.confidencial,
    fechaVigencia: toDateInput(doc.fechaVigencia),
    proximaRevision: toDateInput(doc.proximaRevision),
    fechaVencimiento: toDateInput(doc.fechaVencimiento),
    observaciones: doc.observaciones ?? '',
  })

  useEffect(() => {
    Promise.all([getAreas(), getUsers(), getMacroprocesos(), getProductos()])
      .then(([a, u, m, p]) => {
        setAreas(a)
        setUsers(u)
        setMacros(m)
        setProductos(p)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'No pudimos cargar datos maestros'))
  }, [])

  const update = <K extends keyof EditDocumentForm>(key: K, value: EditDocumentForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const selectedMacro = macros.find((m) => m.id === form.macroprocesoId)
  const selectedProceso = selectedMacro?.procesos.find((p) => p.id === form.procesoId)

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateDocument(doc.id, {
        codigo: form.codigo,
        titulo: form.titulo,
        tipo: form.tipo,
        areaId: form.areaId,
        ownerId: form.ownerId,
        macroprocesoId: form.macroprocesoId || null,
        procesoId: form.procesoId || null,
        subprocesoId: form.subprocesoId || null,
        productoId: form.productoId || null,
        confidencial: form.confidencial,
        criticidad: form.criticidad || null,
        tags: form.tags || null,
        urlFuente: form.urlFuente || null,
        sistemaAplicacion: form.sistemaAplicacion || null,
        fechaVigencia: form.fechaVigencia || null,
        proximaRevision: form.proximaRevision || null,
        fechaVencimiento: form.fechaVencimiento || null,
        observaciones: form.observaciones || null,
      })
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar los cambios')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/50 animate-fade-in">
      <div className="bg-paper-elevated rounded-md shadow-lg w-full max-w-3xl animate-slide-up max-h-[90vh] flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ink-100">
          <div>
            <h2 className="text-h3 font-semibold text-ink-950">Editar metadata</h2>
            <p className="text-xs text-ink-500 mt-0.5">{doc.codigo}</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded text-ink-500 hover:bg-ink-100 shrink-0" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-6 overflow-y-auto grid grid-cols-2 gap-x-5 gap-y-4">
          <FormField label="Codigo" required htmlFor="edit-codigo">
            <Input id="edit-codigo" value={form.codigo} onChange={(e) => update('codigo', e.target.value.toUpperCase())} className="font-mono" />
          </FormField>
          <FormField label="Tipo" required htmlFor="edit-tipo">
            <Select id="edit-tipo" value={form.tipo} onChange={(e) => update('tipo', e.target.value as DocumentType)}>
              {(Object.keys(typeLabels) as DocumentType[]).map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}
            </Select>
          </FormField>
          <FormField label="Titulo" required className="col-span-2" htmlFor="edit-titulo">
            <Input id="edit-titulo" value={form.titulo} onChange={(e) => update('titulo', e.target.value)} />
          </FormField>
          <FormField label="Area" required htmlFor="edit-area">
            <Select id="edit-area" value={form.areaId} onChange={(e) => update('areaId', e.target.value)}>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Owner" required htmlFor="edit-owner">
            <Select id="edit-owner" value={form.ownerId} onChange={(e) => update('ownerId', e.target.value)}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Macroproceso" htmlFor="edit-macro">
            <Select
              id="edit-macro"
              value={form.macroprocesoId}
              onChange={(e) => {
                update('macroprocesoId', e.target.value)
                update('procesoId', '')
                update('subprocesoId', '')
              }}
            >
              <option value="">-</option>
              {macros.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Proceso" htmlFor="edit-proceso">
            <Select id="edit-proceso" value={form.procesoId} disabled={!selectedMacro} onChange={(e) => update('procesoId', e.target.value)}>
              <option value="">-</option>
              {selectedMacro?.procesos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Subproceso" htmlFor="edit-sub">
            <Select id="edit-sub" value={form.subprocesoId} disabled={!selectedProceso} onChange={(e) => update('subprocesoId', e.target.value)}>
              <option value="">-</option>
              {selectedProceso?.subprocesos.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Producto / servicio" htmlFor="edit-producto">
            <Select id="edit-producto" value={form.productoId} onChange={(e) => update('productoId', e.target.value)}>
              <option value="">-</option>
              {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Select>
          </FormField>
          <FormField label="Criticidad" htmlFor="edit-criticidad">
            <Select id="edit-criticidad" value={form.criticidad} onChange={(e) => update('criticidad', e.target.value)}>
              <option value="">-</option>
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
            </Select>
          </FormField>
          <FormField label="Sistema / aplicacion" htmlFor="edit-sistema">
            <Input id="edit-sistema" value={form.sistemaAplicacion} onChange={(e) => update('sistemaAplicacion', e.target.value)} />
          </FormField>
          <FormField label="URL fuente" htmlFor="edit-url">
            <Input id="edit-url" value={form.urlFuente} onChange={(e) => update('urlFuente', e.target.value)} />
          </FormField>
          <FormField label="Vigencia" htmlFor="edit-vigencia">
            <Input id="edit-vigencia" type="date" value={form.fechaVigencia} onChange={(e) => update('fechaVigencia', e.target.value)} />
          </FormField>
          <FormField label="Proxima revision" htmlFor="edit-revision">
            <Input id="edit-revision" type="date" value={form.proximaRevision} onChange={(e) => update('proximaRevision', e.target.value)} />
          </FormField>
          <FormField label="Vencimiento" htmlFor="edit-vencimiento">
            <Input id="edit-vencimiento" type="date" value={form.fechaVencimiento} onChange={(e) => update('fechaVencimiento', e.target.value)} />
          </FormField>
          <FormField label="Tags" className="col-span-2" htmlFor="edit-tags">
            <Input id="edit-tags" value={form.tags} onChange={(e) => update('tags', e.target.value)} />
          </FormField>
          <FormField label="Observaciones" className="col-span-2">
            <Textarea value={form.observaciones} onChange={(e) => update('observaciones', e.target.value)} rows={3} />
          </FormField>
          <label className="col-span-2 flex items-center gap-2 text-sm text-ink-800">
            <input type="checkbox" checked={form.confidencial} onChange={(e) => update('confidencial', e.target.checked)} />
            Confidencial
          </label>
        </div>
        <footer className="px-6 py-4 border-t border-ink-100 flex items-center justify-between">
          {error ? <p className="text-sm text-status-pending">{error}</p> : <span />}
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button onClick={save} loading={saving} leftIcon={<Save className="h-4 w-4" />}>Guardar</Button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function toDateInput(value: string | null | undefined) {
  return value ? value.slice(0, 10) : ''
}

function nextVersion(version: string) {
  const [major, minor] = version.split('.').map((part) => Number.parseInt(part, 10))
  if (Number.isFinite(major) && Number.isFinite(minor)) return `${major}.${minor + 1}`
  if (Number.isFinite(major)) return `${major}.1`
  return '1.0'
}

function canDecideApproval(user: CurrentUser | null, approval: DocumentApprovalDto) {
  if (!user) return false
  if (hasAdminAccess(user)) return true
  return Boolean(user.area && normalizeAccessText(user.area) === normalizeAccessText(approval.area))
}

function normalizeAccessText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/* ========== Audit ========== */

function AuditView({ doc }: { doc: DocDetail }) {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listAudit({ documentId: doc.id, limit: 100 })
      .then(setEvents)
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }, [doc.id])

  return (
    <div className="bg-paper-elevated border border-ink-200 rounded-md overflow-hidden">
      <div className="px-6 py-4 border-b border-ink-100">
        <h3 className="text-h3 font-semibold text-ink-950">Bitácora de auditoría</h3>
        <p className="text-sm text-ink-500 mt-1">
          Registro append-only. Exportable para auditorías BCRA.
        </p>
      </div>
      {loading ? (
        <div className="px-6 py-8 text-center">
          <Loader2 className="h-5 w-5 text-ink-400 mx-auto animate-spin" />
        </div>
      ) : events.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-ink-500">Sin eventos registrados.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50">
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500 w-40">Fecha</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500 w-40">Usuario</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500 w-32">Tipo</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500">Acción</th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-500">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-ink-100 last:border-0">
                <td className="px-6 py-3">
                  <time className="font-mono text-xs text-ink-700 tabular-nums">
                    {formatDate(e.fecha)}
                  </time>
                </td>
                <td className="px-4 py-3 text-ink-800">{e.actor}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex px-2 py-0.5 rounded bg-ink-100 text-[10px] font-semibold uppercase tracking-wider text-ink-600">
                    {e.category}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink-950">{e.action}</td>
                <td className="px-6 py-3 text-ink-600">{e.detail ?? doc.codigo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
