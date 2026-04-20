export type DocumentStatus = 'draft' | 'pending' | 'review' | 'approved' | 'obsolete'
export type DocumentType = 'procedimiento' | 'politica' | 'norma' | 'manual' | 'instructivo' | 'diagrama'

export interface ValoDocument {
  id: string
  codigo: string
  titulo: string
  tipo: DocumentType
  area: string
  owner: string
  macroproceso: string
  proceso: string
  subproceso: string
  version: string
  estado: DocumentStatus
  confidencial: boolean
  fechaAprobacion: string | null
  fechaVigencia: string | null
  proximaRevision: string | null
  ultimaModificacion: string
}

export const mockDocuments: ValoDocument[] = [
  {
    id: '1',
    codigo: 'PRO-CRED-001',
    titulo: 'Otorgamiento de préstamos personales',
    tipo: 'procedimiento',
    area: 'Riesgo de Crédito',
    owner: 'M. Fernández',
    macroproceso: 'Crédito',
    proceso: 'Originación',
    subproceso: 'Evaluación crediticia',
    version: '3.2',
    estado: 'approved',
    confidencial: false,
    fechaAprobacion: '2026-01-15',
    fechaVigencia: '2026-01-15',
    proximaRevision: '2027-01-15',
    ultimaModificacion: '2026-01-15',
  },
  {
    id: '2',
    codigo: 'POL-COMP-014',
    titulo: 'Política de prevención de lavado de activos',
    tipo: 'politica',
    area: 'Cumplimiento',
    owner: 'J. Álvarez',
    macroproceso: 'Cumplimiento Normativo',
    proceso: 'PLA/FT',
    subproceso: 'Monitoreo de operaciones',
    version: '5.0',
    estado: 'review',
    confidencial: true,
    fechaAprobacion: '2025-06-20',
    fechaVigencia: '2025-06-20',
    proximaRevision: '2026-06-20',
    ultimaModificacion: '2026-04-12',
  },
  {
    id: '3',
    codigo: 'NOR-OP-102',
    titulo: 'Norma operativa de apertura de cuentas',
    tipo: 'norma',
    area: 'Operaciones',
    owner: 'C. Romero',
    macroproceso: 'Operaciones Bancarias',
    proceso: 'Cuentas',
    subproceso: 'Alta de clientes',
    version: '2.1',
    estado: 'pending',
    confidencial: false,
    fechaAprobacion: null,
    fechaVigencia: null,
    proximaRevision: null,
    ultimaModificacion: '2026-04-18',
  },
  {
    id: '4',
    codigo: 'MAN-TEC-045',
    titulo: 'Manual de uso del core bancario',
    tipo: 'manual',
    area: 'Tecnología',
    owner: 'L. Pereyra',
    macroproceso: 'Tecnología',
    proceso: 'Core Bancario',
    subproceso: 'Operación diaria',
    version: '7.3',
    estado: 'approved',
    confidencial: false,
    fechaAprobacion: '2025-11-30',
    fechaVigencia: '2025-11-30',
    proximaRevision: '2026-11-30',
    ultimaModificacion: '2025-11-30',
  },
  {
    id: '5',
    codigo: 'INS-RH-029',
    titulo: 'Instructivo de onboarding de colaboradores',
    tipo: 'instructivo',
    area: 'Capital Humano',
    owner: 'S. Martínez',
    macroproceso: 'Gestión de Personas',
    proceso: 'Incorporación',
    subproceso: 'Primera semana',
    version: '4.0',
    estado: 'approved',
    confidencial: false,
    fechaAprobacion: '2026-02-28',
    fechaVigencia: '2026-02-28',
    proximaRevision: '2027-02-28',
    ultimaModificacion: '2026-02-28',
  },
  {
    id: '6',
    codigo: 'DIA-OP-007',
    titulo: 'Diagrama de flujo — Acreditación de sueldos',
    tipo: 'diagrama',
    area: 'Operaciones',
    owner: 'C. Romero',
    macroproceso: 'Operaciones Bancarias',
    proceso: 'Pagos',
    subproceso: 'Acreditaciones masivas',
    version: '1.5',
    estado: 'obsolete',
    confidencial: false,
    fechaAprobacion: '2023-05-10',
    fechaVigencia: '2023-05-10',
    proximaRevision: '2024-05-10',
    ultimaModificacion: '2024-06-01',
  },
  {
    id: '7',
    codigo: 'PRO-TES-033',
    titulo: 'Procedimiento de conciliación diaria de tesorería',
    tipo: 'procedimiento',
    area: 'Tesorería',
    owner: 'D. López',
    macroproceso: 'Finanzas',
    proceso: 'Tesorería',
    subproceso: 'Cierre diario',
    version: '2.4',
    estado: 'review',
    confidencial: true,
    fechaAprobacion: '2025-09-15',
    fechaVigencia: '2025-09-15',
    proximaRevision: '2026-09-15',
    ultimaModificacion: '2026-04-10',
  },
  {
    id: '8',
    codigo: 'POL-SEG-008',
    titulo: 'Política de seguridad de la información',
    tipo: 'politica',
    area: 'Seguridad',
    owner: 'R. Giménez',
    macroproceso: 'Ciberseguridad',
    proceso: 'Gobierno de Seguridad',
    subproceso: 'Políticas y normas',
    version: '6.1',
    estado: 'approved',
    confidencial: true,
    fechaAprobacion: '2026-03-05',
    fechaVigencia: '2026-03-05',
    proximaRevision: '2027-03-05',
    ultimaModificacion: '2026-03-05',
  },
]

export const statusLabels: Record<DocumentStatus, string> = {
  draft: 'Borrador',
  pending: 'Pendiente',
  review: 'En revisión',
  approved: 'Vigente',
  obsolete: 'Obsoleto',
}

export interface DocumentVersion {
  version: string
  fecha: string
  autor: string
  comentario: string
  estado: DocumentStatus
}

export interface DocumentApproval {
  area: string
  responsable: string
  estado: 'pendiente' | 'aprobado' | 'rechazado'
  fecha: string | null
  comentario: string | null
}

export function getVersionsFor(_doc: ValoDocument): DocumentVersion[] {
  return [
    {
      version: '3.2',
      fecha: '2026-01-15',
      autor: 'M. Fernández',
      comentario: 'Se incorporan nuevos criterios de scoring según circular BCRA A-7894',
      estado: 'approved',
    },
    {
      version: '3.1',
      fecha: '2025-08-22',
      autor: 'M. Fernández',
      comentario: 'Revisión anual — actualización de límites de aprobación por nivel',
      estado: 'approved',
    },
    {
      version: '3.0',
      fecha: '2024-11-10',
      autor: 'C. Romero',
      comentario: 'Rediseño completo del flujo de evaluación crediticia',
      estado: 'approved',
    },
    {
      version: '2.8',
      fecha: '2024-03-05',
      autor: 'M. Fernández',
      comentario: 'Corrección de referencias a sistema core previo',
      estado: 'obsolete',
    },
  ]
}

export function getApprovalsFor(doc: ValoDocument): DocumentApproval[] {
  if (doc.estado === 'pending' || doc.estado === 'review') {
    return [
      {
        area: 'Legales',
        responsable: 'S. Gómez',
        estado: 'aprobado',
        fecha: '2026-04-16',
        comentario: 'Revisado. Conforme al marco normativo vigente.',
      },
      {
        area: 'Cumplimiento',
        responsable: 'J. Álvarez',
        estado: 'aprobado',
        fecha: '2026-04-17',
        comentario: null,
      },
      {
        area: 'Riesgo de Crédito',
        responsable: 'P. Martínez',
        estado: 'pendiente',
        fecha: null,
        comentario: null,
      },
      {
        area: 'Auditoría Interna',
        responsable: 'R. Suárez',
        estado: 'pendiente',
        fecha: null,
        comentario: null,
      },
    ]
  }
  return [
    {
      area: 'Legales',
      responsable: 'S. Gómez',
      estado: 'aprobado',
      fecha: '2026-01-10',
      comentario: null,
    },
    {
      area: 'Cumplimiento',
      responsable: 'J. Álvarez',
      estado: 'aprobado',
      fecha: '2026-01-12',
      comentario: null,
    },
    {
      area: 'Riesgo de Crédito',
      responsable: 'P. Martínez',
      estado: 'aprobado',
      fecha: '2026-01-14',
      comentario: 'Alineado con política de riesgo crediticio Q1 2026.',
    },
    {
      area: 'Auditoría Interna',
      responsable: 'R. Suárez',
      estado: 'aprobado',
      fecha: '2026-01-15',
      comentario: null,
    },
  ]
}

export const typeLabels: Record<DocumentType, string> = {
  procedimiento: 'Procedimiento',
  politica: 'Política',
  norma: 'Norma',
  manual: 'Manual',
  instructivo: 'Instructivo',
  diagrama: 'Diagrama',
}
