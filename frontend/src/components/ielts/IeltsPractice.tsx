import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw, Shuffle, Volume2 } from 'lucide-react'
import { IeltsDay, IeltsVocabItem } from '../../data/ieltsData'
import { speakEnglish } from '../../lib/ieltsStorage'
import { soundEngine } from '../../lib/soundEngine'

interface QuizQuestion {
  word: string
  ipa: string
  correct: string
  example: string
  maskedExample: string
  options: string[]
}

interface IeltsPracticeProps {
  days: IeltsDay[]
  vocab: IeltsVocabItem[]
  learnedVocab: string[]
  onQuizFinish: (pct: number) => void
  onToast: (msg: string) => void
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function maskWordInExample(example: string, word: string): string {
  const regex = new RegExp(escapeRegExp(word), 'gi')
  if (regex.test(example)) {
    return example.replace(regex, '________')
  }
  const stem = word.split(' ')[0]
  if (stem.length >= 4) {
    const stemRegex = new RegExp(`\\b${escapeRegExp(stem)}\\w*`, 'gi')
    if (stemRegex.test(example)) {
      return example.replace(stemRegex, '________')
    }
  }
  return `${example} (________)`
}

function generateQuiz(
  vocab: IeltsVocabItem[],
  mode: 'meaning' | 'cloze',
  onlyUnlearned: boolean,
  learnedVocab: string[]
): QuizQuestion[] {
  const source = onlyUnlearned ? vocab.filter((v) => !learnedVocab.includes(v.id)) : vocab
  const pool = [...(source.length >= 4 ? source : vocab)]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, Math.min(10, pool.length)).map((item) => {
    const distractors = vocab
      .filter((x) => x.id !== item.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => (mode === 'cloze' ? x.word : x.tr))
    const correct = mode === 'cloze' ? item.word : item.tr
    const options = [correct, ...distractors].sort(() => Math.random() - 0.5)
    return {
      word: item.word,
      ipa: item.ipa,
      correct,
      example: item.example,
      maskedExample: maskWordInExample(item.example, item.word),
      options,
    }
  })
}

export const IeltsPractice: React.FC<IeltsPracticeProps> = ({
  days,
  vocab,
  learnedVocab,
  onQuizFinish,
  onToast,
}) => {
  const [quizMode, setQuizMode] = useState<'meaning' | 'cloze'>('meaning')
  const [onlyUnlearned, setOnlyUnlearned] = useState(false)

  // Quiz state
  const [quizItems, setQuizItems] = useState<QuizQuestion[]>(() =>
    generateQuiz(vocab, 'meaning', false, learnedVocab)
  )
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)

  // Speaking timer state
  const [cueIdx, setCueIdx] = useState(0)
  const [timerSeconds, setTimerSeconds] = useState(60)
  const [timerPhase, setTimerPhase] = useState<'prep' | 'talk'>('prep')
  const [timerRunning, setTimerRunning] = useState(false)
  const [prepNotes, setPrepNotes] = useState('')

  const restartQuiz = useCallback(
    (nextMode = quizMode, nextOnlyUnlearned = onlyUnlearned) => {
      setQuizItems(generateQuiz(vocab, nextMode, nextOnlyUnlearned, learnedVocab))
      setQuizIndex(0)
      setQuizScore(0)
      setSelectedOpt(null)
    },
    [learnedVocab, onlyUnlearned, quizMode, vocab]
  )

  const handleChooseOption = (idx: number) => {
    if (selectedOpt !== null) return
    const q = quizItems[quizIndex]
    const ok = q.options[idx] === q.correct
    setSelectedOpt(idx)
    if (ok) {
      setQuizScore((s) => s + 1)
      soundEngine.playTick()
    } else {
      soundEngine.playThud()
    }
  }

  const handleNextQuestion = () => {
    const nextIdx = quizIndex + 1
    setSelectedOpt(null)
    setQuizIndex(nextIdx)
    if (nextIdx >= quizItems.length) {
      const pct = Math.round((quizScore / quizItems.length) * 100)
      soundEngine.playSuccess()
      onQuizFinish(pct)
    }
  }

  // Speaking countdown effect
  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          soundEngine.playSuccess()
          onToast(
            timerPhase === 'prep'
              ? 'Hazırlık bitti — konuşmaya başla!'
              : '2 dakika tamamlandı, harika!'
          )
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [onToast, timerPhase, timerRunning])

  const startTimer = (secs: number, phase: 'prep' | 'talk') => {
    setTimerPhase(phase)
    setTimerSeconds(secs)
    setTimerRunning(true)
  }

  const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0')
  const ss = String(timerSeconds % 60).padStart(2, '0')
  const activeCue = days.length > 0 ? days[cueIdx % days.length] : null
  const cueWords = useMemo(
    () => (activeCue ? vocab.filter((v) => v.day === activeCue.day) : []),
    [activeCue, vocab]
  )
  const currentQ = quizItems[quizIndex]
  const quizDone = quizIndex >= quizItems.length && quizItems.length > 0

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Interactive Vocab Quiz */}
      <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-['Newsreader',serif] text-lg font-semibold text-[#ECEAE4]">
              Hızlı C2 Kelime Testi
            </h2>
            <p className="mt-0.5 text-xs text-[#94918A]">
              Arşivdeki kelimelerden 10 soruluk tekrar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => restartQuiz()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(236,234,228,0.1)] bg-[#141518] px-3 py-1.5 text-xs font-medium text-[#ECEAE4] hover:border-[#E2B35A]/40"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Yeni Test
          </button>
        </div>

        {/* Mode selector & unlearned filter */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-1">
            <button
              type="button"
              onClick={() => {
                setQuizMode('meaning')
                restartQuiz('meaning', onlyUnlearned)
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                quizMode === 'meaning'
                  ? 'bg-[#E2B35A] text-[#0D0E10]'
                  : 'text-[#94918A] hover:text-[#ECEAE4]'
              }`}
            >
              Anlam (EN–TR)
            </button>
            <button
              type="button"
              onClick={() => {
                setQuizMode('cloze')
                restartQuiz('cloze', onlyUnlearned)
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                quizMode === 'cloze'
                  ? 'bg-[#E2B35A] text-[#0D0E10]'
                  : 'text-[#94918A] hover:text-[#ECEAE4]'
              }`}
            >
              Bağlam (Cloze)
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#94918A]">
            <input
              type="checkbox"
              checked={onlyUnlearned}
              onChange={(e) => {
                const checked = e.target.checked
                setOnlyUnlearned(checked)
                restartQuiz(quizMode, checked)
              }}
              className="h-3.5 w-3.5 rounded accent-[#E2B35A]"
            />
            Sadece tekrar edilecekler
          </label>
        </div>

        <div className="mt-5">
          {quizItems.length === 0 ? (
            <p className="text-xs text-[#94918A]">Test için yeterli kelime yok.</p>
          ) : quizDone ? (
            <div className="rounded-xl border border-[#5EC28B]/25 bg-[#5EC28B]/[0.07] p-6 text-center">
              <p className="text-xs font-semibold text-[#5EC28B]">Test tamamlandı</p>
              <p className="mt-2 font-mono text-3xl font-bold text-[#ECEAE4]">
                {quizScore} / {quizItems.length} (%{Math.round((quizScore / quizItems.length) * 100)})
              </p>
              <p className="mt-2 text-xs text-[#94918A]">
                {quizScore / quizItems.length >= 0.8
                  ? 'C2 hedefi için harika gidiyorsun!'
                  : 'Zorlandığın kelimeleri Kelime sekmesinde Aktif Tekrar ile çalışabilirsin.'}
              </p>
              <button
                type="button"
                onClick={() => restartQuiz()}
                className="mt-4 rounded-xl bg-[#E2B35A] px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:brightness-110"
              >
                Tekrar Dene
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between font-mono text-[11px] text-[#94918A]">
                <span>
                  Soru {quizIndex + 1} / {quizItems.length}
                </span>
                <span>Skor: {quizScore}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(236,234,228,0.08)]">
                <div
                  className="h-full rounded-full bg-[#E2B35A] transition-all"
                  style={{ width: `${(quizIndex / quizItems.length) * 100}%` }}
                />
              </div>

              {quizMode === 'meaning' ? (
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-['Newsreader',serif] text-2xl font-semibold text-[#ECEAE4]">
                      {currentQ.word}
                    </p>
                    <p className="font-mono text-xs text-[#94918A]">{currentQ.ipa}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(currentQ.word)}
                    className="rounded-lg border border-[#E2B35A]/30 bg-[#E2B35A]/10 p-2 text-[#E2B35A] hover:bg-[#E2B35A]/20"
                    title="Telaffuzu Dinle"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-[rgba(236,234,228,0.08)] bg-[#141518] p-4">
                  <p className="text-[11px] text-[#94918A]">Boşluğa uygun C2 kelimeyi seç:</p>
                  <p className="mt-1.5 font-['Newsreader',serif] text-base leading-relaxed text-[#ECEAE4]">
                    “{currentQ.maskedExample}”
                  </p>
                </div>
              )}

              <div className="mt-4 space-y-2">
                {currentQ.options.map((opt, idx) => {
                  const isCorrect = opt === currentQ.correct
                  const isChosen = selectedOpt === idx
                  let cls =
                    'border-[rgba(236,234,228,0.09)] bg-[#141518] text-[#ECEAE4] hover:border-[#E2B35A]/50'
                  if (selectedOpt !== null) {
                    if (isCorrect) {
                      cls = 'border-[#5EC28B]/60 bg-[#5EC28B]/15 text-[#5EC28B] font-semibold'
                    } else if (isChosen) {
                      cls = 'border-[#E06C65]/60 bg-[#E06C65]/15 text-[#E06C65] font-semibold'
                    } else {
                      cls = 'border-[rgba(236,234,228,0.05)] bg-[#141518]/60 text-[#94918A]'
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChooseOption(idx)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${cls}`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>

              {selectedOpt !== null && (
                <div
                  className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                    currentQ.options[selectedOpt] === currentQ.correct
                      ? 'border-[#5EC28B]/30 bg-[#5EC28B]/10 text-[#5EC28B]'
                      : 'border-[#E06C65]/30 bg-[#E06C65]/10 text-[#E06C65]'
                  }`}
                >
                  <strong>
                    {currentQ.options[selectedOpt] === currentQ.correct
                      ? 'Doğru!'
                      : `Doğru cevap: ${currentQ.correct}`}
                  </strong>
                  <br />
                  <span className="italic text-[#ECEAE4]/85">“{currentQ.example}”</span>
                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="rounded-lg bg-[#E2B35A] px-3 py-1.5 text-[11px] font-semibold text-[#0D0E10] hover:brightness-110"
                    >
                      {quizIndex + 1 >= quizItems.length ? 'Sonucu gör' : 'Sonraki soru'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Speaking Cue Card Timer */}
      <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-['Newsreader',serif] text-lg font-semibold text-[#ECEAE4]">
              IELTS Speaking Part 2
            </h2>
            <p className="mt-0.5 text-xs text-[#94918A]">
              1 dk hazırlık · 2 dk kesintisiz konuşma pratiği.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCueIdx((i) => i + 1)
              setPrepNotes('')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(236,234,228,0.1)] bg-[#141518] px-3 py-1.5 text-xs font-medium text-[#ECEAE4] hover:border-[#E2B35A]/40"
          >
            <Shuffle className="h-3.5 w-3.5" /> Başka kart
          </button>
        </div>

        {activeCue && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-[#E2B35A]/20 bg-[#E2B35A]/[0.07] p-4">
              <span className="font-mono text-[11px] text-[#E2B35A]">
                Gün {activeCue.day} · {activeCue.title}
              </span>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#ECEAE4]">
                {activeCue.speakingCue}
              </p>
              <p className="mt-2 text-[11px] text-[#94918A]">
                Hedef yapı: <strong className="text-[#ECEAE4]">{activeCue.grammarTitle}</strong>
              </p>
            </div>

            {cueWords.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] text-[#94918A]">
                  Konuşmada kullanabileceğin hedef kelimeler (dinlemek için tıkla):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {cueWords.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => speakEnglish(w.word)}
                      className="inline-flex items-center gap-1 rounded-full border border-[rgba(236,234,228,0.1)] bg-[#141518] px-2.5 py-1 text-[11px] text-[#ECEAE4] transition hover:border-[#E2B35A]/40 hover:text-[#E2B35A]"
                      title={w.tr}
                    >
                      <Volume2 className="h-3 w-3 text-[#E2B35A]" />
                      {w.word}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-col items-center rounded-xl border border-[rgba(236,234,228,0.08)] bg-[#0D0E10] p-5">
          <span
            className={`text-xs font-medium ${
              timerPhase === 'prep' ? 'text-[#E2B35A]' : 'text-[#5EC28B]'
            }`}
          >
            {timerPhase === 'prep'
              ? 'Hazırlık süresi (1 dakika)'
              : 'Konuşma süresi (2 dakika)'}
          </span>
          <div className="mt-1 font-mono text-5xl font-bold tabular-nums tracking-tight text-[#ECEAE4]">
            {mm}:{ss}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => startTimer(60, 'prep')}
              className="rounded-lg bg-[#E2B35A] px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:brightness-110"
            >
              1 dk Hazırlık
            </button>
            <button
              type="button"
              onClick={() => startTimer(120, 'talk')}
              className="rounded-lg bg-[#5EC28B] px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:brightness-110"
            >
              2 dk Konuşma
            </button>
            <button
              type="button"
              onClick={() => {
                if (timerRunning) setTimerRunning(false)
                else startTimer(timerSeconds || (timerPhase === 'prep' ? 60 : 120), timerPhase)
              }}
              className="rounded-lg border border-[rgba(236,234,228,0.12)] bg-[#1B1C20] px-3.5 py-2 text-xs font-semibold text-[#ECEAE4] hover:border-[#E2B35A]/40"
            >
              {timerRunning ? 'Duraklat' : 'Başlat'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false)
                setTimerSeconds(timerPhase === 'prep' ? 60 : 120)
              }}
              className="rounded-lg border border-[rgba(236,234,228,0.08)] bg-[#141518] px-3.5 py-2 text-xs font-semibold text-[#94918A] hover:text-[#ECEAE4]"
            >
              Sıfırla
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-[11px] font-medium text-[#94918A]">
            1 dakikalık hazırlık notları
          </label>
          <textarea
            rows={3}
            value={prepNotes}
            onChange={(e) => setPrepNotes(e.target.value)}
            placeholder="Anahtar noktalar, örnek ve kullanacağın C2 ifadeleri buraya not al..."
            className="w-full resize-none rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-3 text-xs leading-relaxed text-[#ECEAE4] placeholder-[#94918A]/60 outline-none focus:border-[#E2B35A]"
          />
        </div>
      </div>
    </div>
  )
}
