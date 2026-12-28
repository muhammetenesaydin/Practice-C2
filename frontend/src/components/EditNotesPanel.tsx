import React, { useEffect, useRef, useState } from 'react'
import { Download, Pencil, Check, X, Trash2, Search, BookOpen, RefreshCw, Loader2, Shield } from 'lucide-react'
import { JobStatus, Paragraph, Project, Sentence } from '../types'
import { exportToSRT, exportToVTT, formatTimeShort } from '../lib/subtitleExport'
import { fetchProject, pollJob, retranscribeProject } from '../lib/api'

interface EditNotesPanelProps {
  project: Project
  isAdmin: boolean
  onOpenLogin: () => void
  onUpdateParagraphs: (paragraphs: Paragraph[]) => void
  onSaveVocabNote: (key: string, note: string) => void
  onDeleteVocabNote: (key: string) => void
  onSeekSentence: (sentence: Sentence) => void
  onProjectRefreshed?: (project: Project) => void
}

export const EditNotesPanel: React.FC<EditNotesPanelProps> = ({
  project,
  isAdmin,
  onOpenLogin,
  onUpdateParagraphs,
  onSaveVocabNote,
  onDeleteVocabNote,
  onSeekSentence,
  onProjectRefreshed,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [newWord, setNewWord] = useState('')
  const [newMeaning, setNewMeaning] = useState('')
  const [retransJob, setRetransJob] = useState<JobStatus | null>(null)
  const [retransError, setRetransError] = useState<string | null>(null)
  const pollRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current)
    }
  }, [])

  const handleRetranscribe = async () => {
    if (!project.media_url) return
    setRetransError(null)
    try {
      const initial = await retranscribeProject(project.id)
      setRetransJob(initial)
      if (pollRef.current !== null) window.clearInterval(pollRef.current)
      pollRef.current = window.setInterval(async () => {
        try {
          const st = await pollJob(initial.job_id)
          setRetransJob(st)
          if (st.status === 'completed') {
            if (pollRef.current !== null) window.clearInterval(pollRef.current)
            pollRef.current = null
            const updated = await fetchProject(project.id)
            onProjectRefreshed?.(updated)
          } else if (st.status === 'error') {
            if (pollRef.current !== null) window.clearInterval(pollRef.current)
            pollRef.current = null
            setRetransError(st.error || st.message)
          }
        } catch (err) {
          if (pollRef.current !== null) window.clearInterval(pollRef.current)
          pollRef.current = null
          setRetransError(err instanceof Error ? err.message : 'Durum alınamadı.')
        }
      }, 1000)
    } catch (err) {
      setRetransError(err instanceof Error ? err.message : 'İşlem başlatılamadı.')
    }
  }

  const isRetranscribing =
    retransJob !== null && retransJob.status !== 'completed' && retransJob.status !== 'error'

  const sentences = project.paragraphs.flatMap((p) => p.sentences)
  const vocabEntries = Object.entries(project.vocab_notes).filter(([k, v]) => {
    const q = searchQuery.trim().toLocaleLowerCase('en-US')
    if (!q) return true
    return k.includes(q) || v.toLocaleLowerCase('tr-TR').includes(q)
  })

  const startEdit = (sent: Sentence) => {
    setEditingId(sent.id)
    setEditText(sent.text)
  }

  const saveEdit = (sent: Sentence) => {
    const trimmed = editText.trim()
    if (!trimmed) return

    const tokens = trimmed.split(/\s+/)
    const dur = Math.max(0.2, sent.end - sent.start)
    const step = dur / Math.max(1, tokens.length)
    const updatedWords = tokens.map((word, idx) => ({
      word,
      start: Number((sent.start + idx * step).toFixed(2)),
      end: Number((sent.start + (idx + 1) * step).toFixed(2)),
      probability: 1,
    }))

    const updatedParagraphs = project.paragraphs.map((p) => ({
      ...p,
      sentences: p.sentences.map((s) =>
        s.id === sent.id ? { ...s, text: trimmed, words: updatedWords } : s
      ),
    }))
    onUpdateParagraphs(updatedParagraphs)
    setEditingId(null)
  }

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault()
    const key = newWord.trim().toLocaleLowerCase('en-US')
    const val = newMeaning.trim()
    if (!key || !val) return
    onSaveVocabNote(key, val)
    setNewWord('')
    setNewMeaning('')
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 py-5 space-y-6">
      {/* Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-4">
        <div>
          <h3 className="text-xs font-semibold text-[#F4F4F5]">Altyazı Dışa Aktar</h3>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Düzenlenmiş transkripti .SRT veya .VTT formatında indir
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && project.media_url && (
            <button
              onClick={handleRetranscribe}
              disabled={isRetranscribing}
              title="Videoyu 90 sn'lik parçalara bölerek PTS senkronlu ve small.en modeliyle yeniden çıkar"
              className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRetranscribing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Yeniden Çıkar
            </button>
          )}
          <button
            onClick={() => exportToSRT(project)}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-indigo-500/40 hover:text-indigo-300"
          >
            <Download className="h-3.5 w-3.5" />
            .SRT
          </button>
          <button
            onClick={() => exportToVTT(project)}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-indigo-500/40 hover:text-indigo-300"
          >
            <Download className="h-3.5 w-3.5" />
            .VTT
          </button>
        </div>
        {(retransJob || retransError) && (
          <div className="w-full pt-2">
            {retransJob && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-zinc-300">
                  <span>{retransJob.message}</span>
                  <span className="font-mono tabular-nums text-zinc-400">{retransJob.progress}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      retransJob.status === 'error'
                        ? 'bg-rose-500'
                        : retransJob.status === 'completed'
                        ? 'bg-emerald-500'
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${Math.max(4, retransJob.progress)}%` }}
                  />
                </div>
              </div>
            )}
            {retransError && (
              <p className="mt-1 text-[11px] text-rose-400">{retransError}</p>
            )}
          </div>
        )}
      </div>

      {/* Vocabulary Notes Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F5]">
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            Kelime Notları ({Object.keys(project.vocab_notes).length})
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ara..."
              className="w-36 rounded-lg border border-white/[0.08] bg-[#111114] py-1 pl-7 pr-2 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-amber-400/50"
            />
          </div>
        </div>

        {/* Quick add form */}
        <form onSubmit={handleAddWord} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
          <input
            type="text"
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="İngilizce kelime"
            className="rounded-lg border border-white/[0.08] bg-[#111114] px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-amber-400/50"
          />
          <input
            type="text"
            value={newMeaning}
            onChange={(e) => setNewMeaning(e.target.value)}
            placeholder="Türkçe anlamı"
            className="rounded-lg border border-white/[0.08] bg-[#111114] px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-amber-400/50"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/30"
          >
            Ekle
          </button>
        </form>

        <div className="max-h-48 space-y-1.5 overflow-y-auto">
          {vocabEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] py-4 text-center text-xs text-zinc-500">
              Henüz kelime notu yok.
            </div>
          ) : (
            vocabEntries.map(([word, meaning]) => (
              <div
                key={word}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#18181B]/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono font-medium text-amber-300">{word}</span>
                  <span className="mx-2 text-zinc-600">—</span>
                  <span className="text-zinc-300">{meaning}</span>
                </div>
                <button
                  onClick={() => onDeleteVocabNote(word)}
                  className="shrink-0 rounded p-1 text-zinc-500 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Inline Sentence Editor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F5]">
            <Pencil className="h-3.5 w-3.5 text-indigo-400" />
            Transkript Düzenle ({sentences.length} cümle)
          </div>
          {!isAdmin && (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:border-indigo-500/40 hover:text-indigo-300"
            >
              <Shield className="h-3 w-3" />
              Düzenlemek için Admin Girişi
            </button>
          )}
        </div>

        <div className="space-y-2">
          {sentences.map((sent) => {
            const isEditing = editingId === sent.id
            return (
              <div
                key={sent.id}
                className="rounded-xl border border-white/[0.07] bg-[#18181B]/45 p-3"
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <button
                    onClick={() => onSeekSentence(sent)}
                    className="font-mono text-[10px] tabular-nums text-indigo-300 hover:underline"
                  >
                    {formatTimeShort(sent.start)} — {formatTimeShort(sent.end)}
                  </button>
                  {isAdmin && !isEditing && (
                    <button
                      onClick={() => startEdit(sent)}
                      className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
                    >
                      <Pencil className="h-3 w-3" />
                      Düzenle
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-indigo-500/40 bg-[#111114] p-2 text-xs text-[#F4F4F5] outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => setEditingId(null)}
                        className="flex items-center gap-1 rounded-md border border-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-400 hover:text-zinc-200"
                      >
                        <X className="h-3 w-3" />
                        İptal
                      </button>
                      <button
                        onClick={() => saveEdit(sent)}
                        className="flex items-center gap-1 rounded-md bg-indigo-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-400"
                      >
                        <Check className="h-3 w-3" />
                        Kaydet
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-zinc-300">{sent.text}</p>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
