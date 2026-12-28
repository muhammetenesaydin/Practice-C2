import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Volume2, Check, BookmarkPlus, RotateCw, LayoutGrid, Layers } from 'lucide-react'
import { IeltsVocabItem } from '../../data/ieltsData'
import { speakEnglish } from '../../lib/ieltsStorage'
import { soundEngine } from '../../lib/soundEngine'

interface IeltsVocabProps {
  vocab: IeltsVocabItem[]
  learnedVocab: string[]
  onToggleLearned: (id: string) => void
  onToast: (msg: string) => void
}

export const IeltsVocab: React.FC<IeltsVocabProps> = ({
  vocab,
  learnedVocab,
  onToggleLearned,
  onToast,
}) => {
  const [mode, setMode] = useState<'grid' | 'flashcard'>('grid')
  const [dayFilter, setDayFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlearned' | 'learned'>('all')
  const [search, setSearch] = useState('')

  // Flashcard session state
  const [deckIndex, setDeckIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [sessionDone, setSessionDone] = useState(0)
  const [requeueIds, setRequeueIds] = useState<string[]>([])

  const dayOptions = useMemo(
    () => Array.from(new Set(vocab.map((v) => v.day))).sort((a, b) => b - a),
    [vocab]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return vocab.filter((v) => {
      if (dayFilter !== 'all' && String(v.day) !== dayFilter) return false
      const isLearned = learnedVocab.includes(v.id)
      if (statusFilter === 'learned' && !isLearned) return false
      if (statusFilter === 'unlearned' && isLearned) return false
      if (q && !v.word.toLowerCase().includes(q) && !v.tr.toLowerCase().includes(q)) return false
      return true
    })
  }, [dayFilter, learnedVocab, search, statusFilter, vocab])

  const reviewQueue = useMemo(() => {
    const base = vocab.filter((v) => {
      if (dayFilter !== 'all' && String(v.day) !== dayFilter) return false
      return !learnedVocab.includes(v.id)
    })
    const extras = requeueIds
      .map((id) => vocab.find((v) => v.id === id))
      .filter((v): v is IeltsVocabItem => Boolean(v))
    // Keep base first, then any cards explicitly requeued in this session
    const seen = new Set(base.map((v) => v.id))
    const merged = [...base]
    for (const item of extras) {
      if (!seen.has(item.id)) {
        merged.push(item)
        seen.add(item.id)
      }
    }
    return merged
  }, [dayFilter, learnedVocab, requeueIds, vocab])

  const activeCard = reviewQueue.length > 0 ? reviewQueue[deckIndex % reviewQueue.length] : null

  const handleSpeak = useCallback(
    (word: string) => {
      const ok = speakEnglish(word)
      if (!ok) onToast('Tarayıcın sesli okuma özelliğini desteklemiyor.')
    },
    [onToast]
  )

  const handleFlashcardAskAgain = useCallback(() => {
    if (!activeCard) return
    soundEngine.playThud()
    setFlipped(false)
    setRequeueIds((prev) => [...prev, activeCard.id])
    setDeckIndex((idx) => (idx + 1) % Math.max(1, reviewQueue.length))
  }, [activeCard, reviewQueue.length])

  const handleFlashcardLearned = useCallback(() => {
    if (!activeCard) return
    soundEngine.playSuccess()
    setFlipped(false)
    setSessionDone((n) => n + 1)
    setRequeueIds((prev) => prev.filter((id) => id !== activeCard.id))
    if (!learnedVocab.includes(activeCard.id)) {
      onToggleLearned(activeCard.id)
    }
  }, [activeCard, learnedVocab, onToggleLearned])

  // Space to flip in flashcard mode
  useEffect(() => {
    if (mode !== 'flashcard') return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.code === 'Space') {
        e.preventDefault()
        setFlipped((f) => !f)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode])

  const totalUnlearnedInScope = reviewQueue.length + sessionDone
  const sessionPct = totalUnlearnedInScope
    ? Math.min(100, Math.round((sessionDone / totalUnlearnedInScope) * 100))
    : 100

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-['Newsreader',serif] text-xl font-semibold text-[#ECEAE4]">
            C2 Kelime & Telaffuz Kartları
          </h2>
          <p className="mt-0.5 text-xs text-[#94918A]">
            İngilizce telaffuzu duymak için <span className="font-medium text-[#E2B35A]">Dinle</span> butonuna bas veya Aktif Tekrar oturumunu başlat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Toggle */}
          <div className="inline-flex rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-1">
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                mode === 'grid'
                  ? 'bg-[#E2B35A] text-[#0D0E10]'
                  : 'text-[#94918A] hover:text-[#ECEAE4]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kartlar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('flashcard')
                setFlipped(false)
                setDeckIndex(0)
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                mode === 'flashcard'
                  ? 'bg-[#E2B35A] text-[#0D0E10]'
                  : 'text-[#94918A] hover:text-[#ECEAE4]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Aktif Tekrar
            </button>
          </div>

          <select
            value={dayFilter}
            onChange={(e) => {
              setDayFilter(e.target.value)
              setDeckIndex(0)
              setFlipped(false)
            }}
            className="rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3 py-1.5 text-xs text-[#ECEAE4] outline-none focus:border-[#E2B35A]"
          >
            <option value="all">Tüm Günler</option>
            {dayOptions.map((d) => (
              <option key={d} value={String(d)}>
                Gün {d}
              </option>
            ))}
          </select>

          {mode === 'grid' && (
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unlearned' | 'learned')}
                className="rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3 py-1.5 text-xs text-[#ECEAE4] outline-none focus:border-[#E2B35A]"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="unlearned">Tekrar Edilecekler</option>
                <option value="learned">Öğrendiklerim</option>
              </select>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Kelime ara..."
                className="w-40 rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3 py-1.5 text-xs text-[#ECEAE4] placeholder-[#94918A]/70 outline-none focus:border-[#E2B35A]"
              />
            </>
          )}
        </div>
      </div>

      {mode === 'flashcard' ? (
        <div className="mx-auto max-w-xl space-y-4">
          <div className="flex items-center justify-between text-xs text-[#94918A]">
            <span>Oturum ilerlemesi: {sessionDone} kelime öğrenildi</span>
            <span className="font-mono">{reviewQueue.length} kelime kaldı</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(236,234,228,0.08)]">
            <div
              className="h-full rounded-full bg-[#E2B35A] transition-all duration-300"
              style={{ width: `${sessionPct}%` }}
            />
          </div>

          {!activeCard ? (
            <div className="rounded-2xl border border-[#5EC28B]/30 bg-[#1B1C20] p-10 text-center">
              <p className="font-['Newsreader',serif] text-xl font-semibold text-[#ECEAE4]">
                Bu aralıktaki tüm kelimeler tamamlandı
              </p>
              <p className="mt-2 text-xs text-[#94918A]">
                Başka bir gün seçebilir veya kart görünümünden kelimeleri gözden geçirebilirsin.
              </p>
              <button
                type="button"
                onClick={() => setMode('grid')}
                className="mt-5 rounded-xl bg-[#E2B35A] px-4 py-2 text-xs font-semibold text-[#0D0E10] transition hover:brightness-110"
              >
                Kartlara Dön
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-[260px] w-full flex-col justify-between rounded-2xl border border-[rgba(236,234,228,0.1)] bg-[#1B1C20] p-7 text-left transition hover:border-[#E2B35A]/40"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[11px] text-[#94918A]">
                    Gün {activeCard.day} · {activeCard.pos}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#94918A]">
                    <RotateCw className="h-3 w-3" />
                    {flipped ? 'Ön yüze dön' : 'Çevirmek için tıkla veya Boşluk'}
                  </span>
                </div>

                {!flipped ? (
                  <div className="my-8 text-center">
                    <p className="font-['Newsreader',serif] text-3xl font-semibold text-[#ECEAE4] sm:text-4xl">
                      {activeCard.word}
                    </p>
                    <p className="mt-3 font-mono text-sm text-[#94918A]">
                      {activeCard.ipa} <span className="font-sans">· {activeCard.trStress}</span>
                    </p>
                  </div>
                ) : (
                  <div className="my-6 space-y-3 text-center">
                    <p className="text-sm font-medium text-[#94918A]">{activeCard.word}</p>
                    <p className="font-['Newsreader',serif] text-2xl font-semibold text-[#E2B35A]">
                      {activeCard.tr}
                    </p>
                    <p className="mx-auto max-w-md text-xs italic leading-relaxed text-[#ECEAE4]/85">
                      “{activeCard.example}”
                    </p>
                  </div>
                )}

                <div className="flex justify-center">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSpeak(activeCard.word)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation()
                        handleSpeak(activeCard.word)
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2B35A]/30 bg-[#E2B35A]/10 px-3 py-1.5 text-xs font-medium text-[#E2B35A] transition hover:bg-[#E2B35A]/20"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Dinle (en-GB)
                  </span>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleFlashcardAskAgain}
                  className="rounded-xl border border-[rgba(236,234,228,0.1)] bg-[#141518] px-4 py-3 text-xs font-semibold text-[#ECEAE4] transition hover:border-[#E06C65]/50 hover:text-[#E06C65]"
                >
                  Tekrar Sor
                </button>
                <button
                  type="button"
                  onClick={handleFlashcardLearned}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5EC28B] px-4 py-3 text-xs font-semibold text-[#0D0E10] transition hover:brightness-110"
                >
                  <Check className="h-3.5 w-3.5" />
                  Öğrendim
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="text-[11px] text-[#94918A]">
            {filtered.length} kelime veya ifade gösteriliyor
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[rgba(236,234,228,0.1)] bg-[#141518] p-8 text-center text-xs text-[#94918A]">
              Seçilen filtreye uygun kelime yok.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((v) => {
                const learned = learnedVocab.includes(v.id)
                return (
                  <div
                    key={v.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                      learned
                        ? 'border-[#5EC28B]/30 bg-[#5EC28B]/[0.05]'
                        : 'border-[rgba(236,234,228,0.09)] bg-[#1B1C20] hover:border-[rgba(236,234,228,0.18)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#94918A]">
                          Gün {v.day} · {v.pos}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSpeak(v.word)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2B35A]/30 bg-[#E2B35A]/10 px-2 py-1 text-[11px] font-medium text-[#E2B35A] transition hover:bg-[#E2B35A]/20"
                        >
                          <Volume2 className="h-3 w-3" /> Dinle
                        </button>
                      </div>

                      <h3 className="mt-2.5 font-['Newsreader',serif] text-lg font-semibold text-[#ECEAE4]">
                        {v.word}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-[#94918A]">
                        {v.ipa} <span className="font-sans">· {v.trStress}</span>
                      </p>
                      <p className="mt-2 text-xs font-medium text-[#E2B35A]">{v.tr}</p>
                      <p className="mt-2 text-[11px] italic leading-relaxed text-[#94918A]">
                        “{v.example}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLearned(v.id)}
                      className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        learned
                          ? 'bg-[#5EC28B] text-[#0D0E10] hover:brightness-110'
                          : 'border border-[rgba(236,234,228,0.1)] bg-[#141518] text-[#ECEAE4] hover:border-[#E2B35A]/40'
                      }`}
                    >
                      {learned ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                      {learned ? 'Öğrendim' : 'Öğrendim olarak işaretle'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
