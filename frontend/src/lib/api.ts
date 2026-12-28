import { JobStatus, Paragraph, Project, TypingStat } from '../types'

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
  const trimmed = raw.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  return `https://${trimmed}`
}

export const API_BASE = resolveApiBase()
if (typeof window !== 'undefined') {
  console.info('[Cadence] API_BASE =', API_BASE || '(relative / local proxy)')
}

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${API_BASE}${url}`
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    return res.ok
  } catch {
    return false
  }
}

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/api/projects`)
  if (!res.ok) throw new Error('Projeler alınamadı.')
  return res.json()
}

export async function fetchProject(id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/${id}`)
  if (!res.ok) throw new Error('Proje bulunamadı.')
  return res.json()
}

export async function uploadVideoFile(file: File, language = 'auto'): Promise<JobStatus> {
  const form = new FormData()
  form.append('file', file)
  form.append('language', language)
  const res = await fetch(`${API_BASE}/api/projects/upload`, {
    method: 'POST',
    body: form,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Yükleme başarısız.' }))
    throw new Error(err.detail || 'Yükleme başarısız.')
  }
  return res.json()
}

export async function importYouTubeUrl(url: string, language = 'auto'): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/api/projects/youtube`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, language }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'YouTube bağlantısı işlenemedi.' }))
    throw new Error(err.detail || 'YouTube bağlantısı işlenemedi.')
  }
  return res.json()
}

export async function pollJob(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`)
  if (!res.ok) throw new Error('İş durumu alınamadı.')
  return res.json()
}

export async function updateProjectApi(
  id: string,
  payload: {
    title?: string
    paragraphs?: Paragraph[]
    vocab_notes?: Record<string, string>
    typing_stats?: Record<string, TypingStat>
  }
): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Proje güncellenemedi.')
  return res.json()
}

export async function retranscribeProject(id: string, language = 'auto'): Promise<JobStatus> {
  const res = await fetch(
    `${API_BASE}/api/projects/${id}/retranscribe?language=${encodeURIComponent(language)}`,
    { method: 'POST' }
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Yeniden transkripsiyon başlatılamadı.' }))
    throw new Error(err.detail || 'Yeniden transkripsiyon başlatılamadı.')
  }
  return res.json()
}

export async function deleteProjectApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Proje silinemedi.')
}

export async function fetchIeltsState<T>(): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ielts`)
    if (!res.ok) return null
    const data = await res.json()
    return (data?.state ?? null) as T | null
  } catch {
    return null
  }
}

export async function saveIeltsStateApi<T>(state: T): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/ielts`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    })
  } catch {
    // ignore offline / network errors; LocalStorage still holds state
  }
}
