import React, { useMemo } from 'react'
import {
  Flame,
  Sparkles,
  CheckCircle2,
  FileText,
  Award,
  Play,
  Volume2,
  Zap,
  Check,
} from 'lucide-react'
import { IeltsDay, IeltsState, IeltsTab } from '../../data/ieltsData'

interface IeltsDashboardProps {
  state: IeltsState
  onJumpTab: (tab: IeltsTab) => void
  onOpenDay: (dayNum: number) => void
  onToggleDayComplete: (dayNum: number) => void
}

export const IeltsDashboard: React.FC<IeltsDashboardProps> = ({
  state,
  onJumpTab,
  onOpenDay,
  onToggleDayComplete,
}) => {
  const sortedDays = useMemo(() => [...state.days].sort((a, b) => b.day - a.day), [state.days])
  const latestDay: IeltsDay | undefined = sortedDays[0]
  const recentDays = sortedDays.slice(0, 6)

  const doneCount = state.completedDays.filter((d) => state.days.some((x) => x.day === d)).length
  const totalV = state.vocab.length
  const learnedV = state.learnedVocab.length
  const vocabPct = totalV ? Math.round((learnedV / totalV) * 100) : 0

  // SVG Donut calculation
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (vocabPct / 100) * circumference

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Tamamlanan Gün"
          value={`${doneCount} / ${state.days.length}`}
          sub="Arşivde 25–40. günler yüklü"
          icon={<Flame className="h-4 w-4 text-amber-400" />}
        />
        <KpiCard
          label="Öğrenilen Kelime"
          value={`${learnedV} / ${totalV}`}
          sub={`İlerleme: %${vocabPct}`}
          icon={<Sparkles className="h-4 w-4 text-indigo-400" />}
        />
        <KpiCard
          label="Quiz Doğruluğu"
          value={state.quizBest !== null ? `%${state.quizBest}` : '—'}
          sub="En iyi skor (10 soru)"
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        />
        <KpiCard
          label="Kayıtlı Taslak"
          value={String(state.drafts.length)}
          sub="Writing Task 1 & 2"
          icon={<FileText className="h-4 w-4 text-sky-400" />}
        />
      </div>

      {/* Hero + Donut Chart */}
      <div className="grid gap-5 lg:grid-cols-3">
        {latestDay && (
          <div className="flex flex-col justify-between rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-[#16162A] via-[#12121D] to-[#111114] p-6 shadow-xl shadow-black/30 lg:col-span-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold text-indigo-200">
                <Award className="h-3.5 w-3.5" />
                {latestDay.day}. Gün Kilometre Taşı • Son Oturum
              </div>
              <h2 className="mt-4 text-xl font-bold tracking-tight text-[#F4F4F5] sm:text-2xl">
                {latestDay.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                Odak gramer:{' '}
                <strong className="text-zinc-200">{latestDay.grammarTitle}</strong>{' '}
                (<code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-indigo-300">
                  {latestDay.grammarFormula}
                </code>
                )
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDay(latestDay.day)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:bg-indigo-400"
              >
                <Play className="h-3.5 w-3.5" /> {latestDay.day}. Günü Aç
              </button>
              <button
                type="button"
                onClick={() => onJumpTab('vocab')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-300" /> Sesli Kelime Kartları
              </button>
              <button
                type="button"
                onClick={() => onJumpTab('practice')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
              >
                <Zap className="h-3.5 w-3.5 text-amber-300" /> Hızlı Quiz Başlat
              </button>
            </div>
          </div>
        )}

        {/* Crisp SVG Donut Chart */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F4F4F5]">Kelime Hakimiyeti</h3>
            <span className="font-mono text-[11px] text-zinc-500">Gün 25–40</span>
          </div>
          <div className="my-4 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-[#F4F4F5]">
                  %{vocabPct}
                </span>
                <span className="text-[10px] text-zinc-500">öğrenildi</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" /> Öğrenildi ({learnedV})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/15" /> Kalan ({totalV - learnedV})
            </span>
          </div>
        </div>
      </div>

      {/* Recent Days Grid */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114]/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F4F4F5]">Son Günlerin İlerleme Özeti</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Kutucukları işaretleyerek tamamladığın oturumları takip et.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpTab('archive')}
            className="text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            Tüm arşivi gör →
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recentDays.map((d) => {
            const done = state.completedDays.includes(d.day)
            return (
              <div
                key={d.day}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  done
                    ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                    : 'border-white/[0.07] bg-[#18181B]/70 hover:border-white/[0.14]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDay(d.day)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-200">
                      Gün {d.day}
                    </span>
                    <span className="text-[10px] text-zinc-500">{d.date}</span>
                  </div>
                  <p className="mt-1.5 truncate text-xs font-semibold text-[#F4F4F5]">{d.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-400">{d.grammarTitle}</p>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleDayComplete(d.day)}
                  title="Tamamlandı olarak işaretle"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    done
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-white/[0.18] bg-transparent text-transparent hover:border-indigo-400'
                  }`}
                >
                  <Check className="h-3 w-3" />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const KpiCard: React.FC<{
  label: string
  value: string
  sub: string
  icon: React.ReactNode
}> = ({ label, value, sub, icon }) => (
  <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-4 sm:p-5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      {icon}
    </div>
    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F4F4F5]">{value}</p>
    <p className="mt-1 text-[11px] text-zinc-500">{sub}</p>
  </div>
)
