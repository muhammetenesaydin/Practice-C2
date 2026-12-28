import React, { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Keyboard, CheckCircle2 } from 'lucide-react'
import { Paragraph, Sentence, TypingStat } from '../types'
import { formatTimeShort, normalizeWordKey } from '../lib/subtitleExport'
import { WordPopover } from './WordPopover'

interface SyncTranscriptProps {
  paragraphs: Paragraph[]
  vocabNotes: Record<string, string>
  typingStats: Record<string, TypingStat>
  currentTime: number
  activeSentenceId: string | null
  autoScroll: boolean
  onToggleAutoScroll: () => void
  onSeekSentence: (sentence: Sentence) => void
  onPracticeSentence: (sentence: Sentence) => void
  onSaveVocabNote: (key: string, note: string) => void
  onDeleteVocabNote: (key: string) => void
}

interface PopoverState {
  word: string
  normalizedKey: string
  x: number
  y: number
}

export const SyncTranscript: React.FC<SyncTranscriptProps> = ({
  paragraphs,
  vocabNotes,
  typingStats,
  currentTime,
  activeSentenceId,
  autoScroll,
  onToggleAutoScroll,
  onSeekSentence,
  onPracticeSentence,
  onSaveVocabNote,
  onDeleteVocabNote,
}) => {
  const activeRef = useRef<HTMLDivElement | null>(null)
  const [popover, setPopover] = useState<PopoverState | null>(null)

  useEffect(() => {
    if (autoScroll && activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [activeSentenceId, autoScroll])

  if (paragraphs.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-zinc-500">
        Bu projede henüz transkript bulunmuyor.
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-2.5 text-xs text-zinc-400">
        <span>Cümleye tıklayarak o saniyeye atla · Kelimeye tıklayarak not ekle</span>
        <button
          onClick={onToggleAutoScroll}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            autoScroll
              ? 'border-indigo-500/35 bg-indigo-500/10 text-indigo-300'
              : 'border-white/[0.08] bg-white/[0.03] text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <ArrowDownToLine className="h-3 w-3" />
          Oto-Scroll
        </button>
      </div>

      {/* Paragraphs */}
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {paragraphs.map((para, pIdx) => (
          <div key={para.id} className="space-y-2">
            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              <span>Paragraf {pIdx + 1}</span>
              <span className="h-px flex-1 bg-white/[0.05]" />
              <span className="font-mono tabular-nums">{formatTimeShort(para.start)}</span>
            </div>

            <div className="space-y-2">
              {para.sentences.map((sent) => {
                const isActive = sent.id === activeSentenceId
                const stat = typingStats[sent.id]
                return (
                  <div
                    key={sent.id}
                    ref={isActive ? activeRef : null}
                    onClick={() => onSeekSentence(sent)}
                    className={`group relative cursor-pointer rounded-xl border px-4 py-3 transition-all duration-150 ${
                      isActive
                        ? 'border-indigo-500/40 bg-indigo-500/[0.08] shadow-sm shadow-indigo-500/10'
                        : 'border-transparent bg-white/[0.015] hover:border-white/[0.08] hover:bg-white/[0.035]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            isActive ? 'text-indigo-300' : 'text-zinc-500'
                          }`}
                        >
                          {formatTimeShort(sent.start)}
                        </span>
                        {stat && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            %{Math.round(stat.self_pct)}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onPracticeSentence(sent)
                        }}
                        className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-zinc-300 opacity-0 transition-all hover:border-indigo-500/40 hover:text-indigo-300 group-hover:opacity-100"
                      >
                        <Keyboard className="h-2.5 w-2.5" />
                        Çalış
                      </button>
                    </div>

                    <p className="text-[15px] leading-relaxed text-[#E4E4E7]">
                      {sent.words.length > 0
                        ? sent.words.map((w, wIdx) => {
                            const isWordActive =
                              isActive && currentTime >= w.start && currentTime <= w.end
                            const normKey = normalizeWordKey(w.word)
                            const note = normKey ? vocabNotes[normKey] : undefined
                            return (
                              <React.Fragment key={`${sent.id}-w-${wIdx}`}>
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (!normKey) return
                                    const rect = e.currentTarget.getBoundingClientRect()
                                    setPopover({
                                      word: w.word,
                                      normalizedKey: normKey,
                                      x: rect.left + rect.width / 2,
                                      y: rect.bottom,
                                    })
                                  }}
                                  title={note ? `${normKey}: ${note}` : 'Not eklemek için tıkla'}
                                  className={`inline-block rounded px-0.5 transition-colors ${
                                    isWordActive
                                      ? 'bg-indigo-500/35 text-white'
                                      : 'hover:bg-white/[0.08]'
                                  } ${
                                    note
                                      ? 'underline decoration-amber-400/70 decoration-dotted underline-offset-4'
                                      : ''
                                  }`}
                                >
                                  {w.word}
                                </span>{' '}
                              </React.Fragment>
                            )
                          })
                        : sent.text}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {popover && (
        <WordPopover
          word={popover.word}
          normalizedKey={popover.normalizedKey}
          initialNote={vocabNotes[popover.normalizedKey] || ''}
          position={{ x: popover.x, y: popover.y }}
          onSave={onSaveVocabNote}
          onDelete={onDeleteVocabNote}
          onClose={() => setPopover(null)}
        />
      )}
    </div>
  )
}
