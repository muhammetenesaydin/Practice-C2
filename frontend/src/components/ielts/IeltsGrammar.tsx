import React, { useMemo } from 'react'
import { IeltsDay } from '../../data/ieltsData'

interface IeltsGrammarProps {
  days: IeltsDay[]
}

export const IeltsGrammar: React.FC<IeltsGrammarProps> = ({ days }) => {
  const sorted = useMemo(() => [...days].sort((a, b) => b.day - a.day), [days])

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#F4F4F5]">Band 8.5–9 Dil Bilgisi Kütüphanesi</h2>
        <p className="mt-0.5 text-xs text-zinc-400">
          Her gün çalışılan ileri düzey kalıpların formülleri ve sınavda kullanılabilecek örnek cümleler.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sorted.map((d) => (
          <div
            key={d.day}
            className="rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5 transition-colors hover:border-white/[0.14]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-200">
                Gün {d.day}
              </span>
              <span className="text-[11px] text-zinc-500">{d.date}</span>
            </div>
            <h3 className="mt-2.5 text-sm font-bold text-[#F4F4F5]">{d.grammarTitle}</h3>
            <p className="mt-2 rounded-lg border border-indigo-500/20 bg-indigo-500/[0.08] px-3 py-2 font-mono text-[11px] text-indigo-300">
              {d.grammarFormula}
            </p>
            <p className="mt-3 text-xs italic leading-relaxed text-zinc-300">
              “{d.grammarExample}”
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
