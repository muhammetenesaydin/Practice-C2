import React, { useState } from 'react'
import { Save, Trash2 } from 'lucide-react'
import { WRITING_CHECKLIST, WritingDraft } from '../../data/ieltsData'

interface IeltsWritingProps {
  drafts: WritingDraft[]
  checklistDone: Record<number, boolean>
  onSaveDraft: (draft: WritingDraft) => void
  onDeleteDraft: (id: number) => void
  onToggleChecklist: (idx: number, checked: boolean) => void
  onToast: (msg: string) => void
}

export const IeltsWriting: React.FC<IeltsWritingProps> = ({
  drafts,
  checklistDone,
  onSaveDraft,
  onDeleteDraft,
  onToggleChecklist,
  onToast,
}) => {
  const [taskType, setTaskType] = useState('Task 2 (Hedef: 250+ kelime)')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0
  const targetMin = taskType.startsWith('Task 1') ? 150 : 250
  const meetsTarget = wordCount >= targetMin

  const handleSave = () => {
    const trimmed = body.trim()
    if (!trimmed) {
      onToast('Kaydetmek için önce bir metin yaz.')
      return
    }
    const draft: WritingDraft = {
      id: Date.now(),
      title: title.trim() || `Taslak #${drafts.length + 1}`,
      type: taskType,
      words: wordCount,
      body: trimmed,
      date: new Date().toLocaleDateString('tr-TR'),
    }
    onSaveDraft(draft)
    onToast('Writing taslağın kaydedildi!')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Editor & Saved Drafts */}
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#F4F4F5]">
                Writing Task 1 & Task 2 Atölyesi
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Kelime sayacını takip ederek taslağını yaz, tarayıcıda sakla.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                className="rounded-lg border border-white/[0.1] bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-indigo-500"
              >
                <option value="Task 2 (Hedef: 250+ kelime)">Task 2 (250+ kelime)</option>
                <option value="Task 1 (Hedef: 150+ kelime)">Task 1 (150+ kelime)</option>
              </select>
              <span
                className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums ${
                  meetsTarget
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-white/[0.06] text-zinc-300'
                }`}
              >
                {wordCount} kelime
              </span>
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık veya gün notu (ör. Gün 40 — Peer Review Essay)"
            className="mt-4 w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3.5 py-2.5 text-xs font-medium text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500/70"
          />

          <textarea
            rows={11}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="IELTS taslağını buraya yaz..."
            className="mt-3 w-full resize-y rounded-xl border border-white/[0.1] bg-[#111114] p-3.5 text-sm leading-relaxed text-[#E4E4E7] placeholder-zinc-600 outline-none focus:border-indigo-500/70"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-zinc-500">
              Taslakların tarayıcı hafızasında güvenle saklanır.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTitle('')
                  setBody('')
                }}
                className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
              >
                <Save className="h-3.5 w-3.5" /> Taslağı Kaydet
              </button>
            </div>
          </div>
        </div>

        {/* Saved Drafts */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114]/80 p-5">
          <h3 className="text-sm font-semibold text-[#F4F4F5]">
            Kayıtlı Taslaklarım ({drafts.length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {drafts.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Henüz kayıtlı taslak yok. İlk Writing metnini yazıp kaydedebilirsin.
              </p>
            ) : (
              drafts.map((dr) => (
                <div
                  key={dr.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#18181B]/70 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F4F4F5]">{dr.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                      {dr.type} • {dr.words} kelime • {dr.date}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{dr.body}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(dr.title)
                        setBody(dr.body)
                        setTaskType(dr.type)
                        onToast('Taslak editöre yüklendi.')
                      }}
                      className="rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-500/20"
                    >
                      Aç
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(dr.id)}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5 text-zinc-400 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                      title="Taslağı Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Checklist */}
      <div className="h-fit rounded-2xl border border-white/[0.08] bg-[#18181B]/70 p-5">
        <h3 className="text-sm font-semibold text-[#F4F4F5]">Band 8.5–9 Kontrol Listesi</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Göndermeden önce her paragrafı hızlıca denetle:
        </p>
        <div className="mt-4 space-y-2.5">
          {WRITING_CHECKLIST.map((item, idx) => {
            const checked = !!checklistDone[idx]
            return (
              <label
                key={idx}
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#111114] p-3 text-xs leading-relaxed transition hover:border-white/[0.12]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onToggleChecklist(idx, e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-white/20 bg-transparent accent-indigo-500"
                />
                <span className={checked ? 'text-zinc-500 line-through' : 'text-zinc-300'}>
                  {item}
                </span>
              </label>
            )
          })}
        </div>
      </div>
    </div>
  )
}
