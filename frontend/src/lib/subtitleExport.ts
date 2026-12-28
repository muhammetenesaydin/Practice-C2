import { Project, Sentence } from '../types'

function pad(n: number, len = 2): string {
  return String(Math.floor(n)).padStart(len, '0')
}

export function formatTimeShort(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${pad(m)}:${pad(rem)}`
}

function formatSubtitleTime(seconds: number, sep: ',' | '.'): string {
  const clamped = Math.max(0, seconds)
  const hrs = Math.floor(clamped / 3600)
  const mins = Math.floor((clamped % 3600) / 60)
  const secs = Math.floor(clamped % 60)
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000)
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}${sep}${pad(ms, 3)}`
}

function flattenSentences(project: Project): Sentence[] {
  return project.paragraphs.flatMap((p) => p.sentences)
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function safeName(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') || 'transcript'
}

export function exportToSRT(project: Project) {
  const sentences = flattenSentences(project)
  const body = sentences
    .map((s, idx) => {
      return `${idx + 1}\n${formatSubtitleTime(s.start, ',')} --> ${formatSubtitleTime(s.end, ',')}\n${s.text.trim()}`
    })
    .join('\n\n')
  triggerDownload(`${safeName(project.title)}.srt`, body + '\n', 'text/plain;charset=utf-8')
}

export function exportToVTT(project: Project) {
  const sentences = flattenSentences(project)
  const body = sentences
    .map((s) => {
      return `${formatSubtitleTime(s.start, '.')} --> ${formatSubtitleTime(s.end, '.')}\n${s.text.trim()}`
    })
    .join('\n\n')
  triggerDownload(`${safeName(project.title)}.vtt`, `WEBVTT\n\n${body}\n`, 'text/vtt;charset=utf-8')
}

export function normalizeWordKey(word: string): string {
  return word.toLocaleLowerCase('de-DE').replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
}
