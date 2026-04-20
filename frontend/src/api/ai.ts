import { api } from './client'

export interface Citation {
  id: string
  codigo: string
  titulo: string
}

export interface ChatResponse {
  answer: string
  sources: Citation[]
  isMock: boolean
}

export interface SummarizeResponse {
  summary: string
  isMock: boolean
}

export interface DraftResponse {
  draft: string
  isMock: boolean
}

export async function chat(question: string) {
  return api<ChatResponse>('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ question }),
  })
}

export async function summarize(documentId: string) {
  return api<SummarizeResponse>(`/api/ai/summarize/${documentId}`, { method: 'POST' })
}

export async function generateDraft(tipo: string, objetivo: string) {
  return api<DraftResponse>('/api/ai/draft', {
    method: 'POST',
    body: JSON.stringify({ tipo, objetivo }),
  })
}
