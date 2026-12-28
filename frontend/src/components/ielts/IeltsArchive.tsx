import React, { useMemo, useState } from 'react'
import { Search, CheckCircle2, Circle, X } from 'lucide-react'
import { IeltsDay } from '../../data/ieltsData'

interface IeltsArchiveProps {
  days: IeltsDay[]
  completedDays: number[]
  onOpenDay: (dayNum: number) => void
  onToggleDayComplete: (dayNum: number) => void
}

export const IeltsArchive: React.FC<IeltsArchiveProps> = ({
  days,
  completedDays,
  onOpenDay,
  onToggleDayComplete,
}) => {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...days]
      .sort((a, b) => b.day - a.day)
      .filter(
        (d) =>
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.grammarTitle.toLowerCase().includes(q) ||
          String(d.day).includes(q)
      )
  }, [days, search])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-['Newsreader',serif] text-xl font-semibold text-[#ECEAE4]">
            Günlük IELTS Arşivi
          </h2>
          <p className="mt-0.5 text-xs text-[#94918A]">
            25–40. gün konularını incele, tamamlandı işaretle ve yeni günler ekle.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94918A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Konu, gramer veya gün ara..."
            className="w-full rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] py-2 pl-9 pr-3 text-xs text-[#ECEAE4] placeholder-[#94918A]/70 outline-none focus:border-[#E2B35A]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[rgba(236,234,228,0.1)] bg-[#141518] p-8 text-center text-xs text-[#94918A]">
          Aramanla eşleşen gün bulunamadı.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((d) => {
            const done = completedDays.includes(d.day)
            return (
              <div
                key={d.day}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  done
                    ? 'border-[#5EC28B]/30 bg-[#1B1C20]'
                    : 'border-[rgba(236,234,228,0.09)] bg-[#1B1C20] hover:border-[rgba(236,234,228,0.18)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E2B35A]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#E2B35A]">
                      Gün {d.day}
                    </span>
                    <span className="text-[11px] text-[#94918A]">{d.date}</span>
                  </div>
                  <h3 className="mt-2.5 font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
                    {d.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#E2B35A]">{d.grammarTitle}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#94918A]">
                    {d.writingTask}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[rgba(236,234,228,0.08)] pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenDay(d.day)}
                    className="text-xs font-semibold text-[#ECEAE4] transition-colors hover:text-[#E2B35A]"
                  >
                    Detayları gör
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDayComplete(d.day)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      done
                        ? 'bg-[#5EC28B]/15 text-[#5EC28B]'
                        : 'bg-[#141518] text-[#94918A] hover:text-[#ECEAE4]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" />
                    )}
                    {done ? 'Tamamlandı' : 'İşaretle'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export const DayDetailModal: React.FC<{
  day: IeltsDay | null
  completed: boolean
  onClose: () => void
  onToggleComplete: (dayNum: number) => void
}> = ({ day, completed, onClose, onToggleComplete }) => {
  if (!day) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#18181B] p-6 shadow-2xl shadow-black/80">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-300">
              Gün {day.day} • {day.date}
            </span>
            <h3 className="mt-2 text-lg font-bold text-[#F4F4F5]">{day.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div className="rounded-xl border border-white/[0.07] bg-[#111114] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
              Dil Bilgisi Odağı
            </p>
            <p className="mt-1 text-sm font-semibold text-[#F4F4F5]">{day.grammarTitle}</p>
            <p className="mt-1 font-mono text-[11px] text-indigo-300">{day.grammarFormula}</p>
            <p className="mt-2 italic leading-relaxed text-zinc-300">“{day.grammarExample}”</p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Reading & Listening
            </p>
            <p className="text-zinc-300">
              <strong className="text-[#F4F4F5]">Reading:</strong> {day.reading}
            </p>
            <p className="text-zinc-300">
              <strong className="text-[#F4F4F5]">Listening:</strong> {day.listening}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Speaking Part 2 Cue Card
            </p>
            <p className="mt-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.08] p-3 leading-relaxed text-zinc-200">
              {day.speakingCue}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Writing Görevi
            </p>
            <p className="mt-1 leading-relaxed text-zinc-300">{day.writingTask}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onToggleComplete(day.day)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${
              completed
                ? 'bg-zinc-600 hover:bg-zinc-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {completed ? 'Tamamlanmadı Yap' : 'Günü Tamamlandı İşaretle'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/[0.05]"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  )
}

export const AddDayModal: React.FC<{
  open: boolean
  nextDayNum: number
  onClose: () => void
  onSubmit: (payload: {
    day: number
    title: string
    grammarTitle: string
    wordsRaw: string
    note: string
  }) => void
}> = ({ open, nextDayNum, onClose, onSubmit }) => {
  const [dayNum, setDayNum] = useState(nextDayNum)
  const [title, setTitle] = useState('')
  const [grammarTitle, setGrammarTitle] = useState('')
  const [wordsRaw, setWordsRaw] = useState('')
  const [note, setNote] = useState('')

  React.useEffect(() => {
    if (open) setDayNum(nextDayNum)
  }, [open, nextDayNum])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !grammarTitle.trim()) return
    onSubmit({
      day: Number(dayNum) || nextDayNum,
      title: title.trim(),
      grammarTitle: grammarTitle.trim(),
      wordsRaw: wordsRaw.trim(),
      note: note.trim() || 'Özel kullanıcı notu.',
    })
    setTitle('')
    setGrammarTitle('')
    setWordsRaw('')
    setNote('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#18181B] p-6 shadow-2xl shadow-black/80">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#F4F4F5]">Yeni Gün veya Kelime Ekle</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block font-medium text-zinc-400">Gün No</label>
              <input
                type="number"
                min={1}
                required
                value={dayNum}
                onChange={(e) => setDayNum(Number(e.target.value))}
                className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 font-mono text-[#F4F4F5] outline-none focus:border-indigo-500"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block font-medium text-zinc-400">Konu Başlığı</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ör. Renewable Grids & Energy Storage"
                className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-zinc-400">Gramer Yapısı</label>
            <input
              type="text"
              required
              value={grammarTitle}
              onChange={(e) => setGrammarTitle(e.target.value)}
              placeholder="ör. Emphatic Inversion (Rarely do...)"
              className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-zinc-400">
              Öne Çıkan Kelimeler (virgülle ayır)
            </label>
            <input
              type="text"
              value={wordsRaw}
              onChange={(e) => setWordsRaw(e.target.value)}
              placeholder="ör. intermittent, gridlock, bolster"
              className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-zinc-400">
              Kısa Not / Writing Görevi
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Bugünün özeti veya sınav görevi notun..."
              className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/[0.1] px-4 py-2 font-semibold text-zinc-300 hover:bg-white/[0.05]"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-500 px-4 py-2 font-semibold text-white hover:bg-indigo-400"
            >
              Arşive Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
