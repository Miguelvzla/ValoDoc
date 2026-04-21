import { useEffect, useState } from 'react'
import {
  FileText,
  FileX,
  Download as DownloadIcon,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import {
  detectPreviewKind,
  downloadUrl,
  inlineUrl,
  type DocumentVersionDto,
} from '@/api/versions'

interface FilePreviewProps {
  documentId: string
  version: DocumentVersionDto | null
  className?: string
}

/**
 * Preview inline del archivo cuando es posible (PDF / imagen / texto).
 * Para formatos Office o desconocidos muestra un placeholder con opción a descargar.
 */
export function FilePreview({ documentId, version, className }: FilePreviewProps) {
  if (!version) {
    return (
      <EmptyPlaceholder
        icon={FileX}
        title="Sin archivo cargado"
        message="Este documento aún no tiene una versión con archivo asociado."
      />
    )
  }

  const fileName = version.urlArchivo ?? ''
  const kind = detectPreviewKind(fileName)
  const iframeUrl = inlineUrl(documentId, version.id)
  const dlUrl = downloadUrl(documentId, version.id)

  return (
    <div className={cn('bg-paper-elevated border border-ink-200 rounded-md overflow-hidden', className)}>
      {kind === 'pdf' && <PdfPreview src={iframeUrl} dlUrl={dlUrl} />}
      {kind === 'image' && <ImagePreview src={iframeUrl} dlUrl={dlUrl} />}
      {kind === 'text' && <TextPreview src={iframeUrl} dlUrl={dlUrl} />}
      {(kind === 'office' || kind === 'unknown') && (
        <OfficePlaceholder kind={kind} dlUrl={dlUrl} fileName={fileName} />
      )}
    </div>
  )
}

function PdfPreview({ src, dlUrl }: { src: string; dlUrl: string }) {
  return (
    <div className="relative">
      <iframe
        src={src}
        className="w-full h-[75vh] border-0 bg-ink-100"
        title="Vista previa del documento PDF"
      />
      <PreviewToolbar dlUrl={dlUrl} src={src} />
    </div>
  )
}

function ImagePreview({ src, dlUrl }: { src: string; dlUrl: string }) {
  return (
    <div className="relative">
      <div className="bg-ink-950 flex items-center justify-center min-h-[60vh] p-8">
        <img src={src} alt="Preview" className="max-w-full max-h-[75vh] object-contain" />
      </div>
      <PreviewToolbar dlUrl={dlUrl} src={src} />
    </div>
  )
}

function TextPreview({ src, dlUrl }: { src: string; dlUrl: string }) {
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
        return r.text()
      })
      .then((t) => setText(t.slice(0, 200_000))) // cap 200 KB
      .catch((e) => setError(e.message))
  }, [src])

  return (
    <div className="relative">
      <div className="min-h-[40vh] max-h-[75vh] overflow-auto p-6">
        {error ? (
          <p className="text-sm text-status-pending">Error al cargar: {error}</p>
        ) : text === null ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-5 w-5 animate-spin text-ink-400" />
          </div>
        ) : (
          <pre className="text-sm text-ink-900 font-mono whitespace-pre-wrap leading-relaxed">
            {text}
          </pre>
        )}
      </div>
      <PreviewToolbar dlUrl={dlUrl} src={src} />
    </div>
  )
}

function OfficePlaceholder({
  kind,
  dlUrl,
  fileName,
}: {
  kind: 'office' | 'unknown'
  dlUrl: string
  fileName: string
}) {
  const ext = fileName.split('.').pop()?.toUpperCase() ?? '—'
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center p-10 text-center">
      <span className="inline-flex h-14 w-14 rounded-md bg-ink-100 text-ink-500 items-center justify-center mb-4">
        <FileText className="h-6 w-6" />
      </span>
      <p className="text-ink-950 font-semibold mb-1">
        {kind === 'office'
          ? `Formato ${ext} — vista previa no disponible`
          : 'Formato no soportado para preview'}
      </p>
      <p className="text-sm text-ink-500 max-w-sm mb-6">
        {kind === 'office'
          ? 'Los formatos Office / Visio requieren un viewer especializado. Descargá el archivo para abrirlo en la aplicación correspondiente.'
          : 'Este tipo de archivo no puede previsualizarse inline.'}
      </p>
      <a href={dlUrl} target="_blank" rel="noopener noreferrer">
        <Button leftIcon={<DownloadIcon className="h-4 w-4" />}>Descargar</Button>
      </a>
    </div>
  )
}

function PreviewToolbar({ dlUrl, src }: { dlUrl: string; src: string }) {
  return (
    <div className="absolute top-3 right-3 flex items-center gap-1 bg-paper-elevated/95 backdrop-blur-sm border border-ink-200 rounded-md shadow-sm p-1">
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abrir en pestaña nueva"
        className="h-7 w-7 flex items-center justify-center rounded text-ink-600 hover:bg-ink-100 hover:text-ink-950 transition-colors"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <a
        href={dlUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Descargar"
        className="h-7 w-7 flex items-center justify-center rounded text-ink-600 hover:bg-ink-100 hover:text-ink-950 transition-colors"
      >
        <DownloadIcon className="h-3.5 w-3.5" />
      </a>
    </div>
  )
}

function EmptyPlaceholder({
  icon: Icon,
  title,
  message,
}: {
  icon: typeof FileX
  title: string
  message: string
}) {
  return (
    <div className="bg-paper-elevated border border-dashed border-ink-200 rounded-md min-h-[40vh] flex flex-col items-center justify-center p-10 text-center">
      <Icon className="h-8 w-8 text-ink-300 mb-3" />
      <p className="text-ink-950 font-medium mb-1">{title}</p>
      <p className="text-sm text-ink-500 max-w-sm">{message}</p>
    </div>
  )
}
