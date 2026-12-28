import { JobStatus, Paragraph, Project, TypingStat } from '../types'

const ADMIN_TOKEN_KEY = 'cadence_admin_token_v1'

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

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token)
    else localStorage.removeItem(ADMIN_TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

function authHeaders(): Record<string, string> {
  const token = getAdminToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${API_BASE}${url}`
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ token: string; username: string; is_admin: boolean }> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Giriş başarısız.' }))
    throw new Error(err.detail || 'Kullanıcı adı veya şifre hatalı.')
  }
  const data = await res.json()
  if (data.token) setAdminToken(data.token)
  return data
}

export async function checkAdminSession(): Promise<{
  is_admin: boolean
  username: string | null
}> {
  const token = getAdminToken()
  if (!token) return { is_admin: false, username: null }
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: authHeaders(),
    })
    if (!res.ok) return { is_admin: false, username: null }
    const data = await res.json()
    if (!data.is_admin) setAdminToken(null)
    return { is_admin: !!data.is_admin, username: data.username || null }
  } catch {
    return { is_admin: false, username: null }
  }
}

export function logoutAdmin(): void {
  setAdminToken(null)
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    return res.ok
  } catch {
    return false
  }
}

export async function fetchProjects(light = false): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/api/projects${light ? '?light=true' : ''}`)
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
    headers: authHeaders(),
    body: form,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Yükleme başarısız.' }))
    throw new Error(err.detail || 'Yükleme başarısız.')
  }
  return res.json()
}

export async function importMediaUrl(
  url: string,
  language = 'auto',
  title?: string
): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/api/projects/url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ url, language, title: title?.trim() || undefined }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Video bağlantısı işlenemedi.' }))
    throw new Error(err.detail || 'Video bağlantısı işlenemedi.')
  }
  return res.json()
}

export async function importYouTubeUrl(url: string, language = 'auto'): Promise<JobStatus> {
  return importMediaUrl(url, language)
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
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Proje güncellenemedi.' }))
    throw new Error(err.detail || 'Proje güncellenemedi.')
  }
  return res.json()
}

export async function retranscribeProject(id: string, language = 'auto'): Promise<JobStatus> {
  const res = await fetch(
    `${API_BASE}/api/projects/${id}/retranscribe?language=${encodeURIComponent(language)}`,
    { method: 'POST', headers: authHeaders() }
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Yeniden transkripsiyon başlatılamadı.' }))
    throw new Error(err.detail || 'Yeniden transkripsiyon başlatılamadı.')
  }
  return res.json()
}

export async function deleteProjectApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Proje silinemedi.' }))
    throw new Error(err.detail || 'Proje silinemedi.')
  }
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
