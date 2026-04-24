import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  ScanLine,
  Sparkles,
  FileText,
  X,
  Check,
  Users,
  Lock,
  Calendar,
  Info,
  GripVertical,
  ShieldCheck,
  AlertCircle,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { cn, formatDate } from '@/lib/utils'
import { typeLabels, type DocumentType } from '@/data/documents'
import { createDocument } from '@/api/documents'
import { uploadVersion } from '@/api/versions'
import { submitForReview } from '@/api/approvals'
import { generateDraft } from '@/api/ai'
import { extractOcr } from '@/api/ocr'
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

type Method = 'upload' | 'scan' | 'ai'
type FlowType = 'default' | 'custom'

interface FormState {
  method: Method | null
  file: File | null
  tipo: DocumentType | ''
  codigo: string
  titulo: string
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
  aiObjetivo: string
  flow: FlowType
  areasAprobadoras: string[]
}

export function NewDocument() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [createdDocId, setCreatedDocId] = useState<string | null>(null)
  const [initialVersionUploaded, setInitialVersionUploaded] = useState(false)
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  const [areas, setAreas] = useState<AreaRef[]>([])
  const [users, setUsers] = useState<UserRef[]>([])
  const [macros, setMacros] = useState<MacroprocesoRef[]>([])
  const [productos, setProductos] = useState<ProductoRef[]>([])

  useEffect(() => {
    Promise.all([getAreas(), getUsers(), getMacroprocesos(), getProductos()])
      .then(([a, u, m, p]) => {
        setAreas(a)
        setUsers(u)
        setMacros(m)
        setProductos(p)
      })
      .catch((e) => {
        setSubmitError(e instanceof Error ? e.message : 'No pudimos cargar los datos maestros')
      })
  }, [])

  const defaultApproverAreaIds = useMemo(() => {
    const pick = (name: string) => areas.find((a) => a.nombre === name)?.id
    return [pick('Legales'), pick('Cumplimiento'), pick('Auditoría Interna')].filter(Boolean) as string[]
  }, [areas])

  const [form, setForm] = useState<FormState>({
    method: null,
    file: null,
    tipo: '',
    codigo: '',
    titulo: '',
    areaId: '',
    ownerId: '',
    macroprocesoId: '',
    procesoId: '',
    subprocesoId: '',
    productoId: '',
    criticidad: '',
    tags: '',
    urlFuente: '',
    sistemaAplicacion: '',
    confidencial: false,
    fechaVigencia: '',
    proximaRevision: '',
    fechaVencimiento: '',
    observaciones: '',
    aiObjetivo: '',
    flow: 'default',
    areasAprobadoras: [],
  })

  // Sync default approvers when areas load and flow is default
  useEffect(() => {
    if (form.flow === 'default' && defaultApproverAreaIds.length && form.areasAprobadoras.length === 0) {
      const timer = window.setTimeout(() => {
        setForm((prev) => ({ ...prev, areasAprobadoras: defaultApproverAreaIds }))
      }, 0)
      return () => window.clearTimeout(timer)
    }
  }, [defaultApproverAreaIds, form.flow, form.areasAprobadoras.length])

  const update = <K extends keyof FormState>(key: K, val: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const selectedMacro = macros.find((m) => m.id === form.macroprocesoId)
  const selectedProceso = selectedMacro?.procesos.find((p) => p.id === form.procesoId)

  const canContinue = (() => {
    if (step === 0) {
      if (!form.method) return false
      if (form.method === 'upload' || form.method === 'scan') return !!form.file
      return !!form.aiObjetivo.trim()
    }
    if (step === 1) return !!form.tipo && !!form.codigo && !!form.titulo && !!form.areaId && !!form.ownerId
    return form.areasAprobadoras.length > 0
  })()

  const submit = async () => {
    if (!form.tipo || !form.areaId || !form.ownerId) return
    setSubmitting(true)
    setSubmitError(null)
    let documentId = createdDocId
    try {
      if (!documentId) {
        const created = await createDocument({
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
        documentId = created.id
        setCreatedDocId(created.id)
      }

      if (!initialVersionUploaded) {
        if ((form.method === 'upload' || form.method === 'scan') && form.file) {
          const uploaded = await uploadVersion(
            documentId,
            form.file,
            '1.0',
            form.method === 'scan' ? 'Primera carga con OCR' : 'Primera carga'
          )
          if (form.method === 'scan') {
            await extractOcr(documentId, uploaded.id)
          }
        } else if (form.method === 'ai') {
          const objetivo = [
            form.aiObjetivo.trim(),
            form.titulo.trim(),
            form.observaciones.trim(),
          ].filter(Boolean).join('\n\n')
          const draft = await generateDraft(typeLabels[form.tipo], objetivo)
          const file = new File(
            [draft.draft],
            `${safeFileName(form.codigo || 'documento')}-borrador.md`,
            { type: 'text/markdown' }
          )
          await uploadVersion(documentId, file, '1.0', draft.isMock ? 'Borrador IA mock' : 'Borrador generado con IA')
        }
        setInitialVersionUploaded(true)
      }

      if (form.areasAprobadoras.length > 0 && !reviewSubmitted) {
        await submitForReview(documentId, form.areasAprobadoras, form.flow === 'custom')
        setReviewSubmitted(true)
      }

      navigate(`/documentos/${documentId}`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al crear el documento'
      const partial = documentId
        ? ' El documento base ya fue creado; podes volver a intentar completar la carga o abrirlo desde la biblioteca.'
        : ''
      setSubmitError(`${msg}${partial}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-8 py-8 animate-fade-in">
      <nav className="mb-4">
        <Link
          to="/documentos"
          className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-950 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Documentos
        </Link>
      </nav>

      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-700 mb-2">
          Nuevo documento
        </p>
        <h1 className="h-display text-h1 text-ink-950 tracking-tight">
          {step === 0 && 'Empecemos por el origen.'}
          {step === 1 && 'Clasificación y metadata.'}
          {step === 2 && 'Flujo de aprobación.'}
        </h1>
        <p className="text-sm text-ink-500 mt-2 max-w-2xl">
          {step === 0 && 'Elegí cómo vas a cargar el documento. Podés subir un archivo ya redactado, escanear con OCR o generar un borrador con IA.'}
          {step === 1 && 'Identificación, pertenencia al mapa de procesos y control de vigencia. Todo lo necesario para que el documento sea buscable y auditable.'}
          {step === 2 && 'Definí qué áreas deben aprobar antes de publicar.'}
        </p>
      </header>

      <StepIndicator current={step} />

      <div className="mt-8">
        {step === 0 && <StepMethod form={form} update={update} />}
        {step === 1 && (
          <StepMetadata
            form={form}
            update={update}
            areas={areas}
            users={users}
            macros={macros}
            productos={productos}
            selectedMacro={selectedMacro}
            selectedProceso={selectedProceso}
          />
        )}
        {step === 2 && (
          <StepApprovers
            form={form}
            update={update}
            areas={areas}
            users={users}
            defaultApproverAreaIds={defaultApproverAreaIds}
          />
        )}
      </div>

      {submitError && (
        <div className="mt-6 bg-status-pending-soft border border-status-pending/20 rounded-md p-4 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-status-pending shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-900">No pudimos crear el documento</p>
            <p className="text-xs text-red-900/70 mt-1 font-mono">{submitError}</p>
          </div>
        </div>
      )}

      <div className="mt-10 pt-6 border-t border-ink-200 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => (step === 0 ? navigate('/documentos') : setStep(step - 1))}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          disabled={submitting}
        >
          {step === 0 ? 'Cancelar' : 'Anterior'}
        </Button>

        <div className="flex items-center gap-3">
          <p className="text-xs text-ink-500">
            Paso <span className="font-mono tabular-nums text-ink-950 font-semibold">{step + 1}</span> de 3
          </p>
          {step < 2 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canContinue}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Continuar
            </Button>
          ) : (
            <Button
              onClick={submit}
              disabled={!canContinue || submitting}
              loading={submitting}
              leftIcon={<Check className="h-4 w-4" />}
            >
              {form.method === 'upload' || form.method === 'scan' || form.method === 'ai'
                ? 'Crear y enviar a revisión'
                : 'Crear documento'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ========== Step indicator ========== */

function StepIndicator({ current }: { current: number }) {
  const steps = [
    { label: 'Origen', desc: 'Archivo o método de carga' },
    { label: 'Metadata', desc: 'Clasificación y vigencia' },
    { label: 'Aprobación', desc: 'Flujo y áreas' },
  ]
  return (
    <ol className="flex items-stretch">
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'pending'
        return (
          <li key={s.label} className="flex-1 flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold font-mono tabular-nums transition-colors',
                  state === 'done' && 'bg-accent-700 text-white',
                  state === 'active' && 'bg-ink-950 text-white ring-4 ring-accent-100',
                  state === 'pending' && 'bg-ink-100 text-ink-500'
                )}
              >
                {state === 'done' ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              {i < steps.length - 1 && (
                <div className={cn('w-px flex-1 min-h-6 mt-2', i < current ? 'bg-accent-700' : 'bg-ink-200')} />
              )}
            </div>
            <div className="pb-6 pt-0.5 flex-1">
              <p
                className={cn(
                  'text-sm font-semibold',
                  state === 'pending' ? 'text-ink-500' : 'text-ink-950'
                )}
              >
                {s.label}
              </p>
              <p className="text-xs text-ink-500 mt-0.5">{s.desc}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ========== Step 0 ========== */

function StepMethod({
  form,
  update,
}: {
  form: FormState
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void
}) {
  const methods: { id: Method; label: string; desc: string; icon: LucideIcon; tag?: string }[] = [
    { id: 'upload', label: 'Subir archivo existente', desc: 'Word, PDF o imagen ya redactada por un autor o área.', icon: Upload },
    { id: 'scan', label: 'Escanear con OCR', desc: 'Documentos físicos o escaneos que se transforman a texto editable.', icon: ScanLine, tag: 'Tesseract/PdfPig' },
    { id: 'ai', label: 'Generar con IA', desc: 'Partí de una plantilla y unas notas. El asistente arma el borrador.', icon: Sparkles, tag: 'Ollama' },
  ]

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-8">
        {methods.map((m) => (
          <button
            key={m.id}
            onClick={() => update('method', m.id)}
            className={cn(
              'relative text-left p-5 rounded-md border transition-all group',
              form.method === m.id
                ? 'border-accent-700 bg-accent-50 shadow-sm'
                : 'border-ink-200 bg-paper-elevated hover:border-ink-300 hover:bg-ink-50'
            )}
          >
            {m.tag && (
              <span className="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-wider text-ink-400 font-mono">
                {m.tag}
              </span>
            )}
            <span
              className={cn(
                'inline-flex h-10 w-10 rounded-md items-center justify-center mb-4 transition-colors',
                form.method === m.id
                  ? 'bg-accent-700 text-white'
                  : 'bg-ink-100 text-ink-700 group-hover:bg-ink-200'
              )}
            >
              <m.icon className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold text-ink-950 mb-1">{m.label}</p>
            <p className="text-xs text-ink-500 leading-relaxed">{m.desc}</p>
            {form.method === m.id && (
              <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-accent-700 text-white flex items-center justify-center">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>
        ))}
      </div>

      {form.method === 'upload' && <DropZone file={form.file} onChange={(f) => update('file', f)} />}
      {form.method === 'scan' && (
        <div className="space-y-4">
          <DropZone file={form.file} onChange={(f) => update('file', f)} />
          <InfoCard
            title="OCR al crear la primera versión"
            text="El archivo se sube como versión 1.0 y luego se procesa con el motor OCR configurado. Soportado: PDF, TIFF, PNG, JPG. Máx. 50 MB."
          />
        </div>
      )}
      {form.method === 'ai' && (
        <div className="bg-paper-elevated border border-ink-200 rounded-md p-5">
          <FormField label="Objetivo del borrador" required hint="Indicá alcance, destinatarios, controles y pasos esperados.">
            <Textarea
              value={form.aiObjetivo}
              onChange={(e) => update('aiObjetivo', e.target.value)}
              rows={5}
              placeholder="Ej: procedimiento para alta de cuentas sueldo, con validaciones de Legales, Cumplimiento y Operaciones..."
            />
          </FormField>
          <InfoCard
            title="Borrador versionado"
            text="Al finalizar, ValoDoc genera un archivo Markdown como versión 1.0 usando el servicio IA configurado."
          />
        </div>
      )}
    </div>
  )
}

function DropZone({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const handleFiles = (files: FileList | null) => {
    if (files && files[0]) onChange(files[0])
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  if (file) {
    return (
      <div className="bg-paper-elevated border border-ink-200 rounded-md p-4 flex items-center gap-4">
        <span className="h-12 w-12 rounded bg-accent-100 text-accent-700 flex items-center justify-center shrink-0">
          <FileText className="h-5 w-5" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-ink-950 line-clamp-1">{file.name}</p>
          <p className="text-xs text-ink-500 mt-0.5 font-mono tabular-nums">
            {(file.size / 1024).toFixed(1)} KB · {file.type || 'desconocido'}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onChange(null)} aria-label="Quitar archivo">
          <X className="h-4 w-4" />
        </Button>
      </div>
    )
  }

  return (
    <div
      onDrop={onDrop}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onClick={() => ref.current?.click()}
      className={cn(
        'border-2 border-dashed rounded-md p-10 text-center transition-all cursor-pointer',
        dragOver ? 'border-accent-700 bg-accent-50' : 'border-ink-200 bg-paper-elevated hover:border-ink-300 hover:bg-ink-50'
      )}
    >
      <input
        ref={ref}
        type="file"
        className="sr-only"
        accept=".doc,.docx,.pdf,.ppt,.pptx,.vsdx,.png,.jpg,.jpeg,.txt"
        onChange={(e: ChangeEvent<HTMLInputElement>) => handleFiles(e.target.files)}
      />
      <Upload className="h-6 w-6 text-ink-400 mx-auto mb-3" />
      <p className="text-sm font-medium text-ink-950">
        Arrastrá un archivo aquí o <span className="text-accent-700">seleccionálo</span>
      </p>
      <p className="text-xs text-ink-500 mt-1">
        Word, PDF, PowerPoint, Visio o imágenes. Máx. 50 MB.
      </p>
    </div>
  )
}

function InfoCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="bg-accent-50 border border-accent-100 rounded-md p-4 flex gap-3">
      <Info className="h-4 w-4 text-accent-700 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-accent-900 mb-1">{title}</p>
        <p className="text-xs text-accent-900/80 leading-relaxed">{text}</p>
      </div>
    </div>
  )
}

/* ========== Step 1 ========== */

function StepMetadata({
  form,
  update,
  areas,
  users,
  macros,
  productos,
  selectedMacro,
  selectedProceso,
}: {
  form: FormState
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void
  areas: AreaRef[]
  users: UserRef[]
  macros: MacroprocesoRef[]
  productos: ProductoRef[]
  selectedMacro: MacroprocesoRef | undefined
  selectedProceso: MacroprocesoRef['procesos'][number] | undefined
}) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-5">
      <FormField label="Tipo de documento" required htmlFor="tipo">
        <Select id="tipo" value={form.tipo} onChange={(e) => update('tipo', e.target.value as DocumentType)}>
          <option value="" disabled>Elegir…</option>
          {(Object.keys(typeLabels) as DocumentType[]).map((t) => (
            <option key={t} value={t}>{typeLabels[t]}</option>
          ))}
        </Select>
      </FormField>

      <FormField label="Código" required hint="Formato: TIPO-ÁREA-NNN (ej: PRO-CRED-001)" htmlFor="codigo">
        <Input
          id="codigo"
          value={form.codigo}
          onChange={(e) => update('codigo', e.target.value.toUpperCase())}
          placeholder="PRO-CRED-001"
          className="font-mono"
        />
      </FormField>

      <FormField label="Título" required className="col-span-2" htmlFor="titulo">
        <Input
          id="titulo"
          value={form.titulo}
          onChange={(e) => update('titulo', e.target.value)}
          placeholder="Ej: Otorgamiento de préstamos personales"
        />
      </FormField>

      <FormField label="Área responsable" required htmlFor="area">
        <Select id="area" value={form.areaId} onChange={(e) => update('areaId', e.target.value)}>
          <option value="" disabled>Elegir área…</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </Select>
      </FormField>

      <FormField label="Owner" required hint="Responsable del contenido" htmlFor="owner">
        <Select id="owner" value={form.ownerId} onChange={(e) => update('ownerId', e.target.value)}>
          <option value="" disabled>Elegir usuario…</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
        </Select>
      </FormField>

      <div className="col-span-2 pt-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3">
          Pertenencia al mapa de procesos
        </h3>
      </div>

      <FormField label="Macroproceso" htmlFor="macro">
        <Select
          id="macro"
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

      <FormField label="Proceso" htmlFor="proceso">
        <Select
          id="proceso"
          value={form.procesoId}
          onChange={(e) => {
            update('procesoId', e.target.value)
            update('subprocesoId', '')
          }}
          disabled={!selectedMacro}
        >
          <option value="">—</option>
          {selectedMacro?.procesos.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </Select>
      </FormField>

      <FormField label="Subproceso" className="col-span-2" htmlFor="sub">
        <Select
          id="sub"
          value={form.subprocesoId}
          onChange={(e) => update('subprocesoId', e.target.value)}
          disabled={!selectedProceso}
        >
          <option value="">—</option>
          {selectedProceso?.subprocesos.map((s) => (
            <option key={s.id} value={s.id}>{s.nombre}</option>
          ))}
        </Select>
      </FormField>

      <FormField label="Producto / servicio" htmlFor="producto">
        <Select
          id="producto"
          value={form.productoId}
          onChange={(e) => update('productoId', e.target.value)}
        >
          <option value="">—</option>
          {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </Select>
      </FormField>

      <FormField label="Sistema / aplicacion" htmlFor="sistema">
        <Input
          id="sistema"
          value={form.sistemaAplicacion}
          onChange={(e) => update('sistemaAplicacion', e.target.value)}
          placeholder="Core bancario, CRM, AML..."
        />
      </FormField>

      <div className="col-span-2 pt-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3">
          Control de vigencia y clasificación
        </h3>
      </div>

      <FormField label="Criticidad" htmlFor="criticidad">
        <Select id="criticidad" value={form.criticidad} onChange={(e) => update('criticidad', e.target.value)}>
          <option value="">-</option>
          <option value="alta">Alta</option>
          <option value="media">Media</option>
          <option value="baja">Baja</option>
        </Select>
      </FormField>

      <FormField label="URL fuente" htmlFor="urlFuente">
        <Input
          id="urlFuente"
          value={form.urlFuente}
          onChange={(e) => update('urlFuente', e.target.value)}
          placeholder="SharePoint, carpeta o sistema origen"
        />
      </FormField>

      <FormField label="Fecha de vigencia" htmlFor="fv">
        <Input
          id="fv"
          type="date"
          value={form.fechaVigencia}
          onChange={(e) => update('fechaVigencia', e.target.value)}
          leftIcon={<Calendar className="h-4 w-4" />}
        />
      </FormField>

      <FormField label="Próxima revisión" hint="Por defecto, 12 meses después de la vigencia." htmlFor="fr">
        <Input
          id="fr"
          type="date"
          value={form.proximaRevision}
          onChange={(e) => update('proximaRevision', e.target.value)}
          leftIcon={<Calendar className="h-4 w-4" />}
        />
      </FormField>

      <FormField label="Fecha de vencimiento" htmlFor="fven">
        <Input
          id="fven"
          type="date"
          value={form.fechaVencimiento}
          onChange={(e) => update('fechaVencimiento', e.target.value)}
          leftIcon={<Calendar className="h-4 w-4" />}
        />
      </FormField>

      <FormField label="Tags" className="col-span-2" htmlFor="tags">
        <Input
          id="tags"
          value={form.tags}
          onChange={(e) => update('tags', e.target.value)}
          placeholder="credito, BCRA, onboarding..."
        />
      </FormField>

      <FormField label="Observaciones" className="col-span-2">
        <Textarea
          value={form.observaciones}
          onChange={(e) => update('observaciones', e.target.value)}
          placeholder="Contexto o comentario interno (opcional)"
          rows={3}
        />
      </FormField>

      <div className="col-span-2 bg-ink-50 border border-ink-100 rounded-md p-4 flex items-start gap-3">
        <label className="flex items-center gap-2 cursor-pointer select-none group">
          <input
            type="checkbox"
            checked={form.confidencial}
            onChange={(e) => update('confidencial', e.target.checked)}
            className="sr-only peer"
          />
          <span
            className={cn(
              'h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0',
              form.confidencial ? 'bg-ink-950 border-ink-950' : 'bg-paper-elevated border-ink-300 group-hover:border-ink-500'
            )}
          >
            {form.confidencial && <Check className="h-3 w-3 text-white" />}
          </span>
          <div>
            <p className="text-sm font-medium text-ink-950 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Marcar como confidencial
            </p>
            <p className="text-xs text-ink-500 mt-0.5">
              Solo usuarios con el rol correspondiente podrán visualizarlo.
            </p>
          </div>
        </label>
      </div>
    </div>
  )
}

/* ========== Step 2 ========== */

function StepApprovers({
  form,
  update,
  areas,
  users,
  defaultApproverAreaIds,
}: {
  form: FormState
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void
  areas: AreaRef[]
  users: UserRef[]
  defaultApproverAreaIds: string[]
}) {
  const toggleArea = (areaId: string) => {
    update(
      'areasAprobadoras',
      form.areasAprobadoras.includes(areaId)
        ? form.areasAprobadoras.filter((a) => a !== areaId)
        : [...form.areasAprobadoras, areaId]
    )
  }

  const tipoLabel = form.tipo ? typeLabels[form.tipo] : '—'
  const areaName = areas.find((a) => a.id === form.areaId)?.nombre ?? '—'
  const ownerName = users.find((u) => u.id === form.ownerId)?.nombre ?? '—'

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3">
          Tipo de flujo
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <FlowOption
            active={form.flow === 'default'}
            onClick={() => {
              update('flow', 'default')
              update('areasAprobadoras', defaultApproverAreaIds)
            }}
            title="Flujo institucional estándar"
            desc="Legales, Cumplimiento y Auditoría Interna aprueban en paralelo."
            icon={ShieldCheck}
          />
          <FlowOption
            active={form.flow === 'custom'}
            onClick={() => update('flow', 'custom')}
            title="Flujo personalizado"
            desc="Definí vos qué áreas revisan y en qué orden."
            icon={Users}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Áreas aprobadoras
            </h3>
            <p className="text-xs text-ink-500 mt-0.5">
              {form.flow === 'default'
                ? 'Flujo estándar — las 3 áreas aprueban en paralelo.'
                : 'Ordená las áreas según la secuencia deseada.'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-ink-600 font-semibold">
            {form.areasAprobadoras.length} seleccionadas
          </span>
        </div>

        <div className="bg-paper-elevated border border-ink-200 rounded-md divide-y divide-ink-100">
          {areas.map((area) => {
            const selected = form.areasAprobadoras.includes(area.id)
            const order = form.areasAprobadoras.indexOf(area.id) + 1
            return (
              <div
                key={area.id}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 transition-colors',
                  selected ? 'bg-accent-50' : 'hover:bg-ink-50'
                )}
              >
                {form.flow === 'custom' && selected && (
                  <GripVertical className="h-4 w-4 text-ink-300 cursor-grab" />
                )}
                {form.flow === 'custom' && selected && (
                  <span className="text-xs font-mono tabular-nums text-accent-700 font-semibold w-5">
                    {order}.
                  </span>
                )}
                <label className="flex items-center gap-3 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleArea(area.id)}
                    className="sr-only peer"
                  />
                  <span
                    className={cn(
                      'h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0',
                      selected ? 'bg-accent-700 border-accent-700' : 'bg-paper-elevated border-ink-300'
                    )}
                  >
                    {selected && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <span className={cn('text-sm', selected ? 'text-ink-950 font-medium' : 'text-ink-700')}>
                    {area.nombre}
                  </span>
                </label>
              </div>
            )
          })}
        </div>
      </div>

      <div className="bg-ink-950 text-paper rounded-md p-6 relative overflow-hidden">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-500 mb-4">
          Resumen previo al envío
        </p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <Summary label="Tipo" value={tipoLabel} />
          <Summary label="Código" value={form.codigo || '—'} mono />
          <Summary label="Título" value={form.titulo || '—'} span />
          <Summary label="Área" value={areaName} />
          <Summary label="Owner" value={ownerName} />
          <Summary label="Vigencia" value={form.fechaVigencia ? formatDate(form.fechaVigencia) : '—'} mono />
          <Summary label="Aprobadores" value={`${form.areasAprobadoras.length} áreas`} />
          <Summary label="Confidencial" value={form.confidencial ? 'Sí' : 'No'} />
          <Summary label="Flujo" value={form.flow === 'default' ? 'Institucional estándar' : 'Personalizado'} />
          <Summary label="Archivo" value={form.file ? form.file.name : '—'} span />
        </div>
      </div>
    </div>
  )
}

function FlowOption({
  active,
  onClick,
  title,
  desc,
  icon: Icon,
}: {
  active: boolean
  onClick: () => void
  title: string
  desc: string
  icon: LucideIcon
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'text-left p-5 rounded-md border transition-all',
        active ? 'border-accent-700 bg-accent-50' : 'border-ink-200 bg-paper-elevated hover:border-ink-300'
      )}
    >
      <span
        className={cn(
          'inline-flex h-9 w-9 rounded-md items-center justify-center mb-3',
          active ? 'bg-accent-700 text-white' : 'bg-ink-100 text-ink-700'
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="text-sm font-semibold text-ink-950 mb-1">{title}</p>
      <p className="text-xs text-ink-500">{desc}</p>
    </button>
  )
}

function Summary({ label, value, mono, span }: { label: string; value: string; mono?: boolean; span?: boolean }) {
  return (
    <div className={cn(span && 'col-span-2')}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">{label}</p>
      <p className={cn('text-paper mt-1', mono && 'font-mono text-sm tabular-nums')}>{value}</p>
    </div>
  )
}

function safeFileName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'documento'
}
