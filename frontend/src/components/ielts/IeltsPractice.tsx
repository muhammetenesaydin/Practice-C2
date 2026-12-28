import React, { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Shuffle, Volume2 } from 'lucide-react'
import { IeltsDay, IeltsVocabItem } from '../../data/ieltsData'
import { speakEnglish } from '../../lib/ieltsStorage'
import { soundEngine } from '../../lib/soundEngine'

interface QuizQuestion {
  word: string
  ipa: string
  correct: string
  example: string
  options: string[]
}

interface IeltsPracticeProps {
  days: IeltsDay[]
  vocab: IeltsVocabItem[]
  onQuizFinish: (pct: number) => void
  onToast: (msg: string) => void
}

function generateQuiz(vocab: IeltsVocabItem[]): QuizQuestion[] {
  const pool = [...vocab]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, Math.min(10, pool.length)).map((item) => {
    const distractors = pool
      .filter((x) => x.id !== item.id)
      .slice(0, 3)
      .map((x) => x.tr)
    const options = [item.tr, ...distractors].sort(() => Math.random() - 0.5)
    return {
      word: item.word,
      ipa: item.ipa,
      correct: item.tr,
      example: item.example,
      options,
    }
  })
}

export const IeltsPractice: React.FC<IeltsPracticeProps> = ({
  days,
  vocab,
  onQuizFinish,
  onToast,
}) => {
  // Quiz state
  const [quizItems, setQuizItems] = useState<QuizQuestion[]>(() => generateQuiz(vocab))
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)

  // Speaking timer state
  const [cueIdx, setCueIdx] = useState(0)
  const [timerSeconds, setTimerSeconds] = useState(60)
  const [timerPhase, setTimerPhase] = useState<'prep' | 'talk'>('prep')
  const [timerRunning, setTimerRunning] = useState(false)

  const restartQuiz = useCallback(() => {
    setQuizItems(generateQuiz(vocab))
    setQuizIndex(0)
    setQuizScore(0)
    setSelectedOpt(null)
  }, [vocab])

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
  const currentQ = quizItems[quizIndex]
  const quizDone = quizIndex >= quizItems.length && quizItems.length > 0

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Interactive Vocab Quiz */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#F4F4F5]">Hızlı C2 Kelime Testi</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Arşivdeki kelimelerden 10 soruluk karışık tekrar.
            </p>
          </div>
          <button
            type="button"
            onClick={restartQuiz}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.06]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Yeni Test
          </button>
        </div>

        <div className="mt-5">
          {quizItems.length === 0 ? (
            <p className="text-xs text-zinc-500">Test için yeterli kelime yok.</p>
          ) : quizDone ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-6 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Test Tamamlandı
              </p>
              <p className="mt-2 font-mono text-3xl font-bold text-[#F4F4F5]">
                {quizScore} / {quizItems.length} (%{Math.round((quizScore / quizItems.length) * 100)})
              </p>
              <p className="mt-2 text-xs text-zinc-400">
                {quizScore / quizItems.length >= 0.8
                  ? 'C2 hedefi için harika gidiyorsun!'
                  : 'Zorlandığın kelimeleri Kelime sekmesinde sesli tekrar edebilirsin.'}
              </p>
              <button
                type="button"
                onClick={restartQuiz}
                className="mt-4 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
              >
                Tekrar Dene
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                <span>
                  Soru {quizIndex + 1} / {quizItems.length}
                </span>
                <span>Skor: {quizScore}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${(quizIndex / quizItems.length) * 100}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xl font-bold text-[#F4F4F5]">{currentQ.word}</p>
                  <p className="font-mono text-xs text-zinc-500">{currentQ.ipa}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentQ.word)}
                  className="rounded-lg border border-indigo-500/25 bg-indigo-500/10 p-2 text-indigo-300 hover:bg-indigo-500/20"
                  title="Telaffuzu Dinle"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {currentQ.options.map((opt, idx) => {
                  const isCorrect = opt === currentQ.correct
                  const isChosen = selectedOpt === idx
                  let cls =
                    'border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-indigo-500/40 hover:bg-indigo-500/[0.08]'
                  if (selectedOpt !== null) {
                    if (isCorrect) {
                      cls = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 font-semibold'
                    } else if (isChosen) {
                      cls = 'border-rose-500/60 bg-rose-500/15 text-rose-200 font-semibold'
                    } else {
                      cls = 'border-white/[0.05] bg-[#111114]/60 text-zinc-500'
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
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/25 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <strong>
                    {currentQ.options[selectedOpt] === currentQ.correct
                      ? 'Doğru!'
                      : `Doğru cevap: ${currentQ.correct}`}
                  </strong>
                  <br />
                  <span className="italic opacity-90">“{currentQ.example}”</span>
                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25"
                    >
                      {quizIndex + 1 >= quizItems.length ? 'Sonucu Gör' : 'Sonraki →'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Speaking Cue Card Timer */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#F4F4F5]">
              IELTS Speaking Part 2 Zamanlayıcı
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              1 dk hazırlık • 2 dk kesintisiz konuşma pratiği.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCueIdx((i) => i + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.06]"
          >
            <Shuffle className="h-3.5 w-3.5" /> Başka Kart
          </button>
        </div>

        {activeCue && (
          <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.08] p-4">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Gün {activeCue.day} • {activeCue.title}
            </span>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#F4F4F5]">
              {activeCue.speakingCue}
            </p>
            <p className="mt-2 text-[11px] text-zinc-400">
              Hedef yapı: <strong className="text-zinc-200">{activeCue.grammarTitle}</strong>
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col items-center rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
            {timerPhase === 'prep'
              ? 'Hazırlık Süresi (1 Dakika)'
              : 'Konuşma Süresi (2 Dakika)'}
          </span>
          <div className="mt-1.5 font-mono text-5xl font-bold tabular-nums tracking-tight text-[#F4F4F5]">
            {mm}:{ss}
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => startTimer(60, 'prep')}
              className="rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
            >
              1 dk Hazırlık
            </button>
            <button
              type="button"
              onClick={() => startTimer(120, 'talk')}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              2 dk Konuşma
            </button>
            <button
              type="button"
              onClick={() => {
                if (timerRunning) setTimerRunning(false)
                else startTimer(timerSeconds || (timerPhase === 'prep' ? 60 : 120), timerPhase)
              }}
              className="rounded-lg border border-white/[0.12] bg-white/[0.08] px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-white/[0.15]"
            >
              {timerRunning ? 'Duraklat' : 'Başlat'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false)
                setTimerSeconds(timerPhase === 'prep' ? 60 : 120)
              }}
              className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/[0.1]"
            >
              Sıfırla
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
