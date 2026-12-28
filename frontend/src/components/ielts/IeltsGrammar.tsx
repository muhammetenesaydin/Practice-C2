import React, { useMemo, useState } from 'react'
import { Search, Volume2 } from 'lucide-react'
import { IeltsDay } from '../../data/ieltsData'
import { speakEnglish } from '../../lib/ieltsStorage'

interface IeltsGrammarProps {
  days: IeltsDay[]
  grammarNotes: Record<number, string>
  onSaveGrammarNote: (day: number, sentence: string) => void
}

export const IeltsGrammar: React.FC<IeltsGrammarProps> = ({
  days,
  grammarNotes,
  onSaveGrammarNote,
}) => {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...days]
      .sort((a, b) => b.day - a.day)
      .filter(
        (d) =>
          !q ||
          d.grammarTitle.toLowerCase().includes(q) ||
          d.grammarFormula.toLowerCase().includes(q) ||
          String(d.day).includes(q)
      )
  }, [days, search])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-['Newsreader',serif] text-xl font-semibold text-[#ECEAE4]">
            Band 8.5–9 Dil Bilgisi Kütüphanesi
          </h2>
          <p className="mt-0.5 text-xs text-[#94918A]">
            Her gün çalışılan ileri düzey kalıpların formülleri, örnek cümleleri ve kendi üretim alanın.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94918A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Gramer, formül veya gün ara..."
            className="w-full rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] py-2 pl-9 pr-3 text-xs text-[#ECEAE4] placeholder-[#94918A]/70 outline-none focus:border-[#E2B35A]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[rgba(236,234,228,0.1)] bg-[#141518] p-8 text-center text-xs text-[#94918A]">
          Aramanla eşleşen dil bilgisi yapısı bulunamadı.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((d) => {
            const note = grammarNotes[d.day] || ''
            return (
              <div
                key={d.day}
                className="flex flex-col justify-between rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5 transition-colors hover:border-[rgba(236,234,228,0.18)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#141518] px-2 py-0.5 font-mono text-[11px] text-[#E2B35A]">
                      Gün {d.day}
                    </span>
                    <span className="text-[11px] text-[#94918A]">{d.date}</span>
                  </div>
                  <h3 className="mt-2.5 font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
                    {d.grammarTitle}
                  </h3>
                  <p className="mt-2 rounded-lg border border-[#E2B35A]/20 bg-[#E2B35A]/[0.07] px-3 py-2 font-mono text-[11px] text-[#E2B35A]">
                    {d.grammarFormula}
                  </p>
                  <p className="mt-3 text-xs italic leading-relaxed text-[#ECEAE4]/85">
                    “{d.grammarExample}”
                  </p>
                </div>

                <div className="mt-4 border-t border-[rgba(236,234,228,0.08)] pt-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[11px] font-medium text-[#94918A]">
                      Kendi Band 9 cümleni yaz
                    </label>
                    <button
                      type="button"
                      onClick={() => speakEnglish(note.trim() || d.grammarExample)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2B35A]/25 bg-[#E2B35A]/10 px-2 py-0.5 text-[11px] text-[#E2B35A] transition hover:bg-[#E2B35A]/20"
                    >
                      <Volume2 className="h-3 w-3" /> Dinle
                    </button>
                  </div>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => onSaveGrammarNote(d.day, e.target.value)}
                    placeholder="Bu yapıyla kendi örnek cümleni yaz..."
                    className="w-full rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3 py-2 text-xs text-[#ECEAE4] placeholder-[#94918A]/60 outline-none focus:border-[#E2B35A]"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
