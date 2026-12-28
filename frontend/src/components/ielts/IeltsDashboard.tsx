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
          label="Tamamlanan gün"
          value={`${doneCount} / ${state.days.length}`}
          sub="Arşivde 25–40. günler yüklü"
          icon={<Flame className="h-4 w-4 text-[#E2B35A]" />}
        />
        <KpiCard
          label="Öğrenilen kelime"
          value={`${learnedV} / ${totalV}`}
          sub={`İlerleme: %${vocabPct}`}
          icon={<Sparkles className="h-4 w-4 text-[#E2B35A]" />}
        />
        <KpiCard
          label="Quiz doğruluğu"
          value={state.quizBest !== null ? `%${state.quizBest}` : '—'}
          sub="En iyi skor (10 soru)"
          icon={<CheckCircle2 className="h-4 w-4 text-[#5EC28B]" />}
        />
        <KpiCard
          label="Kayıtlı taslak"
          value={String(state.drafts.length)}
          sub="Writing Task 1 & 2"
          icon={<FileText className="h-4 w-4 text-[#94918A]" />}
        />
      </div>

      {/* Hero + Donut Chart */}
      <div className="grid gap-5 lg:grid-cols-3">
        {latestDay && (
          <div className="flex flex-col justify-between rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-6 lg:col-span-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2B35A]/30 bg-[#E2B35A]/10 px-3 py-1 text-[11px] font-medium text-[#E2B35A]">
                <Award className="h-3.5 w-3.5" />
                {latestDay.day}. gün kilometre taşı · Son oturum
              </div>
              <h2 className="mt-4 font-['Newsreader',serif] text-2xl font-semibold tracking-tight text-[#ECEAE4] sm:text-3xl">
                {latestDay.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#94918A]">
                Odak gramer:{' '}
                <strong className="text-[#ECEAE4]">{latestDay.grammarTitle}</strong>{' '}
                (<code className="rounded bg-[#141518] px-1.5 py-0.5 font-mono text-[11px] text-[#E2B35A]">
                  {latestDay.grammarFormula}
                </code>
                )
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDay(latestDay.day)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#E2B35A] px-4 py-2 text-xs font-semibold text-[#0D0E10] transition hover:brightness-110"
              >
                <Play className="h-3.5 w-3.5" /> {latestDay.day}. günü aç
              </button>
              <button
                type="button"
                onClick={() => onJumpTab('vocab')}
                className="inline-flex items-center gap-2 rounded-xl border border-[rgba(236,234,228,0.1)] bg-[#141518] px-4 py-2 text-xs font-semibold text-[#ECEAE4] transition hover:border-[#E2B35A]/40"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#E2B35A]" /> Sesli kelime kartları
              </button>
              <button
                type="button"
                onClick={() => onJumpTab('practice')}
                className="inline-flex items-center gap-2 rounded-xl border border-[rgba(236,234,228,0.1)] bg-[#141518] px-4 py-2 text-xs font-semibold text-[#ECEAE4] transition hover:border-[#E2B35A]/40"
              >
                <Zap className="h-3.5 w-3.5 text-[#E2B35A]" /> Hızlı quiz başlat
              </button>
            </div>
          </div>
        )}

        {/* Crisp SVG Donut Chart */}
        <div className="flex flex-col justify-between rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
              Kelime hakimiyeti
            </h3>
            <span className="font-mono text-[11px] text-[#94918A]">Gün 25–40</span>
          </div>
          <div className="my-4 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(236,234,228,0.09)"
                  strokeWidth="12"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#E2B35A"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold tabular-nums text-[#ECEAE4]">
                  %{vocabPct}
                </span>
                <span className="text-[10px] text-[#94918A]">öğrenildi</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 text-[11px] text-[#94918A]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#E2B35A]" /> Öğrenildi ({learnedV})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[rgba(236,234,228,0.18)]" /> Kalan ({totalV - learnedV})
            </span>
          </div>
        </div>
      </div>

      {/* Recent Days Grid */}
      <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
              Son günlerin ilerleme özeti
            </h3>
            <p className="mt-0.5 text-xs text-[#94918A]">
              Kutucukları işaretleyerek tamamladığın oturumları takip et.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpTab('archive')}
            className="text-xs font-medium text-[#E2B35A] transition hover:brightness-110"
          >
            Tüm arşivi gör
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
                    ? 'border-[#5EC28B]/30 bg-[#5EC28B]/[0.06]'
                    : 'border-[rgba(236,234,228,0.08)] bg-[#1B1C20] hover:border-[rgba(236,234,228,0.16)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDay(d.day)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#141518] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#E2B35A]">
                      Gün {d.day}
                    </span>
                    <span className="text-[10px] text-[#94918A]">{d.date}</span>
                  </div>
                  <p className="mt-1.5 truncate text-xs font-semibold text-[#ECEAE4]">{d.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-[#94918A]">{d.grammarTitle}</p>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleDayComplete(d.day)}
                  title="Tamamlandı olarak işaretle"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    done
                      ? 'border-[#5EC28B] bg-[#5EC28B] text-[#0D0E10]'
                      : 'border-[rgba(236,234,228,0.2)] bg-transparent text-transparent hover:border-[#E2B35A]'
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
  <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-4 sm:p-5">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-[#94918A]">{label}</span>
      {icon}
    </div>
    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#ECEAE4]">{value}</p>
    <p className="mt-1 text-[11px] text-[#94918A]">{sub}</p>
  </div>
)
