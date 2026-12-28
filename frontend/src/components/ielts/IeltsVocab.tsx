import React, { useMemo, useState } from 'react'
import { Volume2, Check, BookmarkPlus } from 'lucide-react'
import { IeltsVocabItem } from '../../data/ieltsData'
import { speakEnglish } from '../../lib/ieltsStorage'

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
  const [dayFilter, setDayFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlearned' | 'learned'>('all')
  const [search, setSearch] = useState('')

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

  const handleSpeak = (word: string) => {
    const ok = speakEnglish(word)
    if (!ok) onToast('Tarayıcın sesli okuma özelliğini desteklemiyor.')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#F4F4F5]">C2 Kelime & Telaffuz Kartları</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            İngilizce telaffuzu duymak için <span className="font-semibold text-indigo-300">Dinle</span> butonuna bas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value)}
            className="rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500"
          >
            <option value="all">Tüm Günler</option>
            {dayOptions.map((d) => (
              <option key={d} value={String(d)}>
                Gün {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unlearned' | 'learned')}
            className="rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500"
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
            className="w-40 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs text-[#F4F4F5] placeholder-zinc-500 outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="text-[11px] text-zinc-500">
        {filtered.length} kelime / ifade gösteriliyor
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#111114]/60 p-8 text-center text-xs text-zinc-500">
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
                    ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                    : 'border-white/[0.08] bg-[#18181B]/70 hover:border-white/[0.15]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                      Gün {v.day} • {v.pos}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSpeak(v.word)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2 py-1 text-[10px] font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                    >
                      <Volume2 className="h-3 w-3" /> Dinle
                    </button>
                  </div>

                  <h3 className="mt-2.5 text-base font-bold text-[#F4F4F5]">{v.word}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {v.ipa} <span className="font-sans text-zinc-400">• {v.trStress}</span>
                  </p>
                  <p className="mt-2 text-xs font-medium text-amber-300">{v.tr}</p>
                  <p className="mt-2 text-[11px] italic leading-relaxed text-zinc-400">
                    “{v.example}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleLearned(v.id)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    learned
                      ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                      : 'border border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {learned ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                  {learned ? 'Öğrendim' : 'Öğrendim Olarak İşaretle'}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
