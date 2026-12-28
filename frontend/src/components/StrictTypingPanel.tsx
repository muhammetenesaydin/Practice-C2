import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Volume2,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react'
import { Sentence, TypingStat } from '../types'
import { soundEngine } from '../lib/soundEngine'
import { formatTimeShort } from '../lib/subtitleExport'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface StrictTypingPanelProps {
  sentences: Sentence[]
  activeSentence: Sentence | null
  uiLang: UiLang
  skipPunctuation: boolean
  onToggleSkipPunctuation: () => void
  onSelectSentence: (sentence: Sentence) => void
  onAdvanceSentence?: (sentence: Sentence) => void
  onReplaySentence: (sentence: Sentence) => void
  onCompleteSentence: (sentenceId: string, stat: TypingStat) => void
}

type CharStatus = 'untyped' | 'correct' | 'hint'

function isPunctuation(ch: string): boolean {
  return /[.,!?;:'"()\-—–]/.test(ch)
}

function normalizeChar(ch: string): string {
  // Preserve English I->i and German Ä->ä, Ö->ö, Ü->ü without Turkish I/ı mismatch
  return ch.toLocaleLowerCase('de-DE')
}

export const StrictTypingPanel: React.FC<StrictTypingPanelProps> = ({
  sentences,
  activeSentence,
  uiLang,
  skipPunctuation,
  onToggleSkipPunctuation,
  onSelectSentence,
  onAdvanceSentence,
  onReplaySentence,
  onCompleteSentence,
}) => {
  const t = TRANSLATIONS[uiLang]
  const targetText = activeSentence?.text.trim() ?? ''
  const [cursor, setCursor] = useState(0)
  const [statuses, setStatuses] = useState<CharStatus[]>([])
  const [shakeKey, setShakeKey] = useState(0)
  const [isErrorFlash, setIsErrorFlash] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [completedStat, setCompletedStat] = useState<TypingStat | null>(null)
  const [lastStat, setLastStat] = useState<TypingStat | null>(null)
  const [zenMode, setZenMode] = useState(false)
  const [revealText, setRevealText] = useState(false)

  const longPressTimerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)
  const autoAdvanceTimerRef = useRef<number | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const activeIdx = activeSentence
    ? sentences.findIndex((s) => s.id === activeSentence.id)
    : -1

  const resetSentence = useCallback(() => {
    const initial: CharStatus[] = Array(targetText.length).fill('untyped')
    let startIdx = 0
    if (skipPunctuation) {
      while (startIdx < targetText.length && isPunctuation(targetText[startIdx])) {
        initial[startIdx] = 'correct'
        startIdx++
      }
    }
    setStatuses(initial)
    setCursor(startIdx)
    setMistakes(0)
    setHintsUsed(0)
    setStartedAt(null)
    setCompletedStat(null)
    setIsErrorFlash(false)
  }, [skipPunctuation, targetText])

  useEffect(() => {
    resetSentence()
    return () => {
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current)
        autoAdvanceTimerRef.current = null
      }
    }
  }, [activeSentence?.id, resetSentence])

  // Auto-skip leading/next punctuation if enabled
  const advancePastPunctuation = useCallback(
    (startIdx: number, currentStatuses: CharStatus[]): { nextIdx: number; nextStatuses: CharStatus[] } => {
      if (!skipPunctuation) return { nextIdx: startIdx, nextStatuses: currentStatuses }
      let idx = startIdx
      const copy = [...currentStatuses]
      while (idx < targetText.length && isPunctuation(targetText[idx])) {
        copy[idx] = 'correct'
        idx++
      }
      return { nextIdx: idx, nextStatuses: copy }
    },
    [skipPunctuation, targetText]
  )

  const finalizeIfDone = useCallback(
    (nextCursor: number, nextStatuses: CharStatus[], nextHints: number, nextMistakes: number) => {
      if (nextCursor >= targetText.length && targetText.length > 0 && activeSentence) {
        const selfTyped = nextStatuses.filter((s) => s === 'correct').length
        const total = targetText.length
        const selfPct = Math.round((selfTyped / total) * 100)
        const elapsedMin = startedAt ? Math.max(0.05, (Date.now() - startedAt) / 60000) : 0.1
        const words = targetText.split(/\s+/).filter(Boolean).length
        const wpm = Math.round(words / elapsedMin)
        const stat: TypingStat = {
          self_pct: selfPct,
          hints_used: nextHints,
          mistakes: nextMistakes,
          wpm,
          completed_at: new Date().toISOString(),
        }
        setLastStat(stat)
        soundEngine.playSuccess()
        onCompleteSentence(activeSentence.id, stat)

        const hasNext = activeIdx >= 0 && activeIdx < sentences.length - 1
        if (hasNext) {
          if (autoAdvanceTimerRef.current) {
            window.clearTimeout(autoAdvanceTimerRef.current)
          }
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            const advance = onAdvanceSentence || onSelectSentence
            advance(sentences[activeIdx + 1])
          }, 350)
        } else {
          setCompletedStat(stat)
        }
      }
    },
    [activeIdx, activeSentence, onAdvanceSentence, onCompleteSentence, onSelectSentence, sentences, startedAt, targetText]
  )

  const triggerError = useCallback(() => {
    soundEngine.playThud()
    setMistakes((m) => m + 1)
    setIsErrorFlash(true)
    setShakeKey((k) => k + 1)
    window.setTimeout(() => setIsErrorFlash(false), 240)
  }, [])

  const revealHintChar = useCallback(() => {
    if (completedStat || cursor >= targetText.length) return
    if (!startedAt) setStartedAt(Date.now())

    const copy = [...statuses]
    copy[cursor] = 'hint'
    const rawNext = cursor + 1
    const { nextIdx, nextStatuses } = advancePastPunctuation(rawNext, copy)
    const nextHints = hintsUsed + 1

    setStatuses(nextStatuses)
    setCursor(nextIdx)
    setHintsUsed(nextHints)
    soundEngine.playChime()
    finalizeIfDone(nextIdx, nextStatuses, nextHints, mistakes)
  }, [
    advancePastPunctuation,
    completedStat,
    cursor,
    finalizeIfDone,
    hintsUsed,
    mistakes,
    startedAt,
    statuses,
    targetText.length,
  ])

  const revealHintWord = useCallback(() => {
    if (completedStat || cursor >= targetText.length) return
    if (!startedAt) setStartedAt(Date.now())

    const copy = [...statuses]
    let idx = cursor
    let added = 0

    // If standing on a space, reveal the space first
    if (targetText[idx] === ' ') {
      copy[idx] = 'hint'
      idx++
      added++
    }
    while (idx < targetText.length && targetText[idx] !== ' ') {
      copy[idx] = 'hint'
      idx++
      added++
    }
    const { nextIdx, nextStatuses } = advancePastPunctuation(idx, copy)
    const nextHints = hintsUsed + added

    setStatuses(nextStatuses)
    setCursor(nextIdx)
    setHintsUsed(nextHints)
    soundEngine.playChime()
    finalizeIfDone(nextIdx, nextStatuses, nextHints, mistakes)
  }, [
    advancePastPunctuation,
    completedStat,
    cursor,
    finalizeIfDone,
    hintsUsed,
    mistakes,
    startedAt,
    statuses,
    targetText,
  ])

  // Global keyboard listener while typing panel is mounted
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault()
        if (activeSentence) onReplaySentence(activeSentence)
        return
      }

      if (e.key === 'Escape') {
        e.preventDefault()
        resetSentence()
        return
      }

      // Hint shortcuts: Tab / Shift+Tab / Right Control
      if (e.key === 'Tab') {
        e.preventDefault()
        if (e.shiftKey) revealHintWord()
        else revealHintChar()
        return
      }
      if (e.code === 'ControlRight') {
        e.preventDefault()
        revealHintChar()
        return
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (completedStat || cursor >= targetText.length) return
      if (e.key.length !== 1) return

      e.preventDefault()
      if (!startedAt) setStartedAt(Date.now())

      const expected = targetText[cursor]
      if (normalizeChar(e.key) === normalizeChar(expected)) {
        const copy = [...statuses]
        copy[cursor] = 'correct'
        const rawNext = cursor + 1
        const { nextIdx, nextStatuses } = advancePastPunctuation(rawNext, copy)

        setStatuses(nextStatuses)
        setCursor(nextIdx)
        soundEngine.playTick()
        finalizeIfDone(nextIdx, nextStatuses, hintsUsed, mistakes)
      } else {
        // STRICT MODE: block character & do not advance cursor
        triggerError()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    activeSentence,
    advancePastPunctuation,
    completedStat,
    cursor,
    finalizeIfDone,
    hintsUsed,
    mistakes,
    onReplaySentence,
    resetSentence,
    revealHintChar,
    revealHintWord,
    startedAt,
    statuses,
    targetText,
    triggerError,
  ])

  const handlePrev = () => {
    if (activeIdx > 0) onSelectSentence(sentences[activeIdx - 1])
  }

  const handleNext = () => {
    if (activeIdx >= 0 && activeIdx < sentences.length - 1) {
      onSelectSentence(sentences[activeIdx + 1])
    }
  }

  const progressPct =
    targetText.length > 0 ? Math.round((cursor / targetText.length) * 100) : 0

  if (!activeSentence) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-zinc-500">
        Yazma pratiği yapmak için bir cümle seçin.
      </div>
    )
  }

  const containerClass = zenMode
    ? 'fixed inset-0 z-40 flex flex-col bg-[#09090B] ambient-glow'
    : 'flex h-full flex-col'

  return (
    <div ref={stageRef} className={containerClass}>
      {/* Top Minimal Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            disabled={activeIdx <= 0}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-zinc-300 transition-colors hover:bg-[#222226] disabled:opacity-35"
            title="Önceki Cümle"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-xs tabular-nums text-zinc-400">
            {t.sentenceLabel} <span className="text-[#F4F4F5]">{activeIdx + 1}</span> / {sentences.length}
          </span>
          <button
            onClick={handleNext}
            disabled={activeIdx >= sentences.length - 1}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-zinc-300 transition-colors hover:bg-[#222226] disabled:opacity-35"
            title="Sonraki Cümle"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-1 hidden font-mono text-[11px] tabular-nums text-zinc-500 sm:inline">
            {formatTimeShort(activeSentence.start)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setRevealText((v) => !v)}
            title={revealText ? 'Harfleri _ ile gizle' : 'Cümlenin tüm harflerini göster'}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              revealText
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                : 'border-white/[0.08] bg-[#18181B] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {revealText ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {revealText ? t.hideText : t.showText}
          </button>

          <button
            onClick={onToggleSkipPunctuation}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              skipPunctuation
                ? 'border-indigo-500/35 bg-indigo-500/10 text-indigo-300'
                : 'border-white/[0.08] bg-[#18181B] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.skipPunct}
          </button>

          <button
            onClick={() => onReplaySentence(activeSentence)}
            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-[#222226]"
            title="Ctrl + Space"
          >
            <Volume2 className="h-3 w-3 text-indigo-400" />
            {t.listen}
          </button>

          <button
            onClick={() => setZenMode((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-zinc-400 transition-colors hover:text-zinc-200"
            title={zenMode ? 'Odak Modundan Çık' : 'Tam Ekran Odak Modu'}
          >
            {zenMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Monkeytype-caliber Typing Stage */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-2xl">
          {/* Thin Progress Bar */}
          <div className="mb-6 flex items-center gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500">
              {progressPct}%
            </span>
          </div>

          {/* Character Grid grouped by words so lines never break mid-word */}
          <div className="flex flex-wrap items-baseline gap-y-2.5 select-none rounded-2xl border border-white/[0.08] bg-[#111114]/90 p-7 font-mono text-xl leading-none tracking-wide shadow-xl shadow-black/30 sm:p-9 sm:text-2xl">
            {(() => {
              const tokens: { isSpace: boolean; chars: { ch: string; idx: number }[] }[] = []
              let i = 0
              while (i < targetText.length) {
                if (targetText[i] === ' ') {
                  tokens.push({ isSpace: true, chars: [{ ch: ' ', idx: i }] })
                  i++
                } else {
                  const chars: { ch: string; idx: number }[] = []
                  while (i < targetText.length && targetText[i] !== ' ') {
                    chars.push({ ch: targetText[i], idx: i })
                    i++
                  }
                  tokens.push({ isSpace: false, chars })
                }
              }

              return tokens.map((tok, tIdx) => {
                if (tok.isSpace) {
                  const { idx } = tok.chars[0]
                  const status = statuses[idx] || 'untyped'
                  const isCurrent = idx === cursor && !completedStat
                  return (
                    <span
                      key={isCurrent ? `sp-${idx}-${shakeKey}` : `sp-${idx}`}
                      className={`relative inline-block w-[0.7em] h-[1.15em] text-center align-baseline transition-colors duration-75 ${
                        isCurrent
                          ? isErrorFlash
                            ? 'rounded bg-rose-500/25 ring-1 ring-rose-400/70 animate-key-shake'
                            : 'rounded bg-indigo-500/20 ring-1 ring-indigo-400/60'
                          : status === 'hint'
                          ? 'rounded bg-amber-500/15'
                          : ''
                      }`}
                    >
                      {'\u00A0'}
                      {isCurrent && (
                        <span className="animate-caret absolute -bottom-1 left-0.5 right-0.5 h-[2px] rounded-full bg-indigo-400" />
                      )}
                    </span>
                  )
                }

                return (
                  <span key={`w-${tIdx}`} className="inline-flex items-baseline whitespace-nowrap">
                    {tok.chars.map(({ ch, idx }) => {
                      const status = statuses[idx] || 'untyped'
                      const isCurrent = idx === cursor && !completedStat
                      const isTypedOrHint = status === 'correct' || status === 'hint'
                      const displayChar = isTypedOrHint || revealText ? ch : '_'

                      let cls = 'text-zinc-600'
                      if (status === 'correct') cls = 'text-emerald-400'
                      else if (status === 'hint') cls = 'rounded bg-amber-500/15 text-amber-400'
                      else if (isCurrent) {
                        cls = isErrorFlash
                          ? 'rounded bg-rose-500/25 text-rose-300 ring-1 ring-rose-400/70'
                          : 'rounded bg-indigo-500/20 text-[#F4F4F5] ring-1 ring-indigo-400/60'
                      }

                      return (
                        <span
                          key={isCurrent ? `cur-${idx}-${shakeKey}` : `ch-${idx}`}
                          className={`relative inline-block min-w-[0.62em] px-[1px] py-[2px] text-center transition-colors duration-75 ${cls} ${
                            isCurrent && isErrorFlash ? 'animate-key-shake' : ''
                          }`}
                        >
                          {displayChar}
                          {isCurrent && (
                            <span className="animate-caret absolute -bottom-1 left-0 right-0 h-[2px] rounded-full bg-indigo-400" />
                          )}
                        </span>
                      )
                    })}
                  </span>
                )
              })
            })()}
          </div>

          {/* Action Row: Hint & Reset */}
          {!completedStat ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-zinc-500">
                <span>
                  {t.errors}: <span className={mistakes > 0 ? 'text-rose-400' : 'text-zinc-300'}>{mistakes}</span>
                </span>
                <span>
                  {t.hint}: <span className={hintsUsed > 0 ? 'text-amber-400' : 'text-zinc-300'}>{hintsUsed}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={resetSentence}
                  className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#222226]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.reset}
                </button>
                <button
                  onClick={revealHintWord}
                  title="Shift + Tab"
                  className="flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 active:scale-[0.98]"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {t.wordHint}
                </button>
                <button
                  onMouseDown={() => {
                    longPressTriggeredRef.current = false
                    longPressTimerRef.current = window.setTimeout(() => {
                      longPressTriggeredRef.current = true
                      revealHintWord()
                    }, 380)
                  }}
                  onMouseUp={() => {
                    if (longPressTimerRef.current) {
                      window.clearTimeout(longPressTimerRef.current)
                      longPressTimerRef.current = null
                    }
                    if (!longPressTriggeredRef.current) {
                      revealHintChar()
                    }
                  }}
                  onMouseLeave={() => {
                    if (longPressTimerRef.current) {
                      window.clearTimeout(longPressTimerRef.current)
                      longPressTimerRef.current = null
                    }
                  }}
                  onDoubleClick={revealHintWord}
                  title="Click / Tab: 1 char · Long press / Shift+Tab: 1 word"
                  className="flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/25 active:scale-[0.98]"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {t.hintTab}
                </button>
              </div>
            </div>
          ) : (
            /* Completion Summary Card */
            <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Cümle Tamamlandı!
                  </div>
                  <p className="mt-1 text-xs text-zinc-300">
                    <span className="font-mono font-semibold text-emerald-400">
                      %{completedStat.self_pct}
                    </span>{' '}
                    kendi yazdın /{' '}
                    <span className="font-mono font-semibold text-amber-400">
                      {completedStat.hints_used}
                    </span>{' '}
                    karakter Hint kullanıldı
                  </p>
                  <div className="mt-2 flex items-center gap-4 font-mono text-[11px] tabular-nums text-zinc-400">
                    <span>{completedStat.wpm} WPM</span>
                    <span>{completedStat.mistakes} engellenen hata</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={resetSentence}
                    className="flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tekrar Et
                  </button>
                  {activeIdx < sentences.length - 1 && (
                    <button
                      onClick={handleNext}
                      className="flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Sonraki Cümle
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Legend */}
          {!completedStat && lastStat && (
            <div className="mt-4 flex items-center justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-1 text-[11px] text-zinc-300">
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                <span>
                  Önceki cümle:{' '}
                  <span className="font-mono font-semibold text-emerald-400">
                    %{lastStat.self_pct}
                  </span>{' '}
                  kendi yazdın /{' '}
                  <span className="font-mono font-semibold text-amber-400">
                    {lastStat.hints_used}
                  </span>{' '}
                  Hint · <span className="font-mono text-zinc-400">{lastStat.wpm} WPM</span>
                </span>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> {t.legendCorrect}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> {t.legendHint}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> {t.legendError}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
