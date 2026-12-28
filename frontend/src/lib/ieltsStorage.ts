import { IeltsState, INITIAL_DAYS, INITIAL_VOCAB } from '../data/ieltsData'

const IELTS_STORAGE_KEY = 'ielts_c2_studio_state_v1'

export function loadIeltsState(): IeltsState {
  const defaults: IeltsState = {
    days: INITIAL_DAYS,
    vocab: INITIAL_VOCAB,
    completedDays: [40],
    learnedVocab: [],
    drafts: [],
    checklistDone: {},
    grammarNotes: {},
    quizBest: null,
  }
  try {
    const raw = localStorage.getItem(IELTS_STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return defaults
    return {
      days: Array.isArray(parsed.days) && parsed.days.length ? parsed.days : INITIAL_DAYS,
      vocab: Array.isArray(parsed.vocab) && parsed.vocab.length ? parsed.vocab : INITIAL_VOCAB,
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      learnedVocab: Array.isArray(parsed.learnedVocab) ? parsed.learnedVocab : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      checklistDone: parsed.checklistDone || {},
      grammarNotes: parsed.grammarNotes && typeof parsed.grammarNotes === 'object' ? parsed.grammarNotes : {},
      quizBest: typeof parsed.quizBest === 'number' ? parsed.quizBest : null,
    }
  } catch {
    return defaults
  }
}

export function saveIeltsState(state: IeltsState): void {
  try {
    localStorage.setItem(IELTS_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage quota errors
  }
}

export function speakEnglish(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false
  }
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-GB'
    u.rate = 0.92
    const voices = window.speechSynthesis.getVoices()
    const preferred =
      voices.find((v) => v.lang === 'en-GB') || voices.find((v) => v.lang.startsWith('en'))
    if (preferred) u.voice = preferred
    window.speechSynthesis.speak(u)
    return true
  } catch {
    return false
  }
}
