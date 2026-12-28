export interface WordItem {
  word: string
  start: number
  end: number
  probability?: number
}

export interface Sentence {
  id: string
  start: number
  end: number
  text: string
  words: WordItem[]
}

export interface Paragraph {
  id: string
  start: number
  end: number
  sentences: Sentence[]
}

export interface TypingStat {
  self_pct: number
  hints_used: number
  mistakes: number
  wpm: number
  completed_at?: string
}

export interface Project {
  id: string
  title: string
  source_type: 'upload' | 'youtube' | 'demo'
  source_url?: string | null
  media_filename?: string | null
  media_url?: string | null
  duration: number
  paragraphs: Paragraph[]
  vocab_notes: Record<string, string>
  typing_stats: Record<string, TypingStat>
  created_at: string
  updated_at: string
}

export interface JobStatus {
  job_id: string
  status: 'pending' | 'downloading' | 'extracting' | 'transcribing' | 'completed' | 'error'
  progress: number
  message: string
  project_id?: string | null
  error?: string | null
}

export type ActiveTab = 'sync' | 'typing' | 'edit'

export interface UIPreferences {
  muted: boolean
  playbackRate: number
  skipPunctuation: boolean
  autoScroll: boolean
  activeProjectId: string | null
  uiLang: 'tr' | 'en'
}
