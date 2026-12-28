import { Project, UIPreferences } from '../types'

const PREFS_KEY = 'cadence_prefs_v1'
const LOCAL_PROJECTS_KEY = 'cadence_projects_v1'

const DEFAULT_PREFS: UIPreferences = {
  muted: false,
  playbackRate: 1,
  skipPunctuation: false,
  autoScroll: true,
  activeProjectId: null,
  uiLang: 'tr',
}

export function loadPreferences(): UIPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePreferences(prefs: Partial<UIPreferences>) {
  try {
    const current = loadPreferences()
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...current, ...prefs }))
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalProjects(): Project[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

export function saveLocalProjects(projects: Project[]) {
  try {
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projects))
  } catch {
    // ignore
  }
}
