import React, { useEffect, useMemo, useState } from 'react'
import { Save, Trash2, Play, Pause, RotateCcw } from 'lucide-react'
import { IeltsDay, IeltsVocabItem, WRITING_CHECKLIST, WritingDraft } from '../../data/ieltsData'

interface IeltsWritingProps {
  days: IeltsDay[]
  vocab: IeltsVocabItem[]
  drafts: WritingDraft[]
  checklistDone: Record<number, boolean>
  onSaveDraft: (draft: WritingDraft) => void
  onDeleteDraft: (id: number) => void
  onToggleChecklist: (idx: number, checked: boolean) => void
  onToast: (msg: string) => void
}

const ADVANCED_LINKERS = [
  'albeit',
  'thereby',
  'insofar as',
  'irrespective of',
  'not only',
  'imperative that',
  'arguably',
  'admittedly',
  'nevertheless',
  'notwithstanding',
  'consequently',
  'conversely',
  'furthermore',
]

export const IeltsWriting: React.FC<IeltsWritingProps> = ({
  days,
  vocab,
  drafts,
  checklistDone,
  onSaveDraft,
  onDeleteDraft,
  onToggleChecklist,
  onToast,
}) => {
  const [taskType, setTaskType] = useState('Task 2 (Hedef: 250+ kelime)')
  const [selectedDayNum, setSelectedDayNum] = useState<string>('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  // Exam timer (40 min Task 2 / 20 min Task 1)
  const isTask1 = taskType.startsWith('Task 1')
  const defaultSeconds = isTask1 ? 20 * 60 : 40 * 60
  const [examSeconds, setExamSeconds] = useState(defaultSeconds)
  const [examRunning, setExamRunning] = useState(false)

  useEffect(() => {
    if (!examRunning) return
    const id = window.setInterval(() => {
      setExamSeconds((prev) => {
        if (prev <= 1) {
          setExamRunning(false)
          onToast('Sınav süresi doldu!')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [examRunning, onToast])

  const sortedDays = useMemo(() => [...days].sort((a, b) => b.day - a.day), [days])
  const loadedDay = useMemo(
    () => (selectedDayNum ? days.find((d) => String(d.day) === selectedDayNum) || null : null),
    [days, selectedDayNum]
  )

  const handleLoadDayPrompt = (val: string) => {
    setSelectedDayNum(val)
    const found = days.find((d) => String(d.day) === val)
    if (!found) return
    const looksTask1 = found.writingTask.toLowerCase().startsWith('task 1')
    const nextType = looksTask1 ? 'Task 1 (Hedef: 150+ kelime)' : 'Task 2 (Hedef: 250+ kelime)'
    setTaskType(nextType)
    setTitle(`Gün ${found.day} — ${found.title}`)
    setExamRunning(false)
    setExamSeconds(looksTask1 ? 20 * 60 : 40 * 60)
  }

  // Live Band 9 analyzer
  const trimmed = body.trim()
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0
  const targetMin = isTask1 ? 150 : 250
  const meetsTarget = wordCount >= targetMin
  const progressPct = Math.min(100, Math.round((wordCount / targetMin) * 100))

  const paragraphCount = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0
  const sentenceCount = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim()).length : 0
  const avgWordsPerSentence = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0

  const lowerBody = trimmed.toLowerCase()
  const matchedVocab = useMemo(() => {
    if (!lowerBody) return []
    const hits: string[] = []
    for (const v of vocab) {
      const needle = v.word.toLowerCase()
      if (needle.length >= 4 && lowerBody.includes(needle) && !hits.includes(v.word)) {
        hits.push(v.word)
      }
    }
    return hits
  }, [lowerBody, vocab])

  const matchedLinkers = useMemo(() => {
    if (!lowerBody) return []
    return ADVANCED_LINKERS.filter((l) => lowerBody.includes(l))
  }, [lowerBody])

  const handleSave = () => {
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

  const mm = String(Math.floor(examSeconds / 60)).padStart(2, '0')
  const ss = String(examSeconds % 60).padStart(2, '0')

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Editor & Saved Drafts */}
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-['Newsreader',serif] text-lg font-semibold text-[#ECEAE4]">
                Writing Task 1 & Task 2 Atölyesi
              </h2>
              <p className="mt-0.5 text-xs text-[#94918A]">
                Canlı kelime sayacı, sınav zamanlayıcısı ve Band 9 analiz.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={taskType}
                onChange={(e) => {
                  const val = e.target.value
                  setTaskType(val)
                  setExamRunning(false)
                  setExamSeconds(val.startsWith('Task 1') ? 20 * 60 : 40 * 60)
                }}
                className="rounded-lg border border-[rgba(236,234,228,0.09)] bg-[#141518] px-2.5 py-1.5 text-xs font-medium text-[#ECEAE4] outline-none focus:border-[#E2B35A]"
              >
                <option value="Task 2 (Hedef: 250+ kelime)">Task 2 (250+ kelime)</option>
                <option value="Task 1 (Hedef: 150+ kelime)">Task 1 (150+ kelime)</option>
              </select>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(236,234,228,0.09)] bg-[#141518] px-2.5 py-1 font-mono text-xs tabular-nums text-[#E2B35A]">
                <span>{mm}:{ss}</span>
                <button
                  type="button"
                  onClick={() => setExamRunning((r) => !r)}
                  className="rounded p-0.5 text-[#ECEAE4] hover:text-[#E2B35A]"
                  title={examRunning ? 'Duraklat' : 'Başlat'}
                >
                  {examRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExamRunning(false)
                    setExamSeconds(defaultSeconds)
                  }}
                  className="rounded p-0.5 text-[#94918A] hover:text-[#ECEAE4]"
                  title="Sıfırla"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Load prompt from day */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <select
              value={selectedDayNum}
              onChange={(e) => handleLoadDayPrompt(e.target.value)}
              className="rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3 py-2 text-xs text-[#ECEAE4] outline-none focus:border-[#E2B35A]"
            >
              <option value="">Günden görev yükle...</option>
              {sortedDays.map((d) => (
                <option key={d.day} value={String(d.day)}>
                  Gün {d.day}: {d.title}
                </option>
              ))}
            </select>
          </div>

          {loadedDay && (
            <div className="mt-3 rounded-xl border border-[#E2B35A]/20 bg-[#E2B35A]/[0.07] p-3.5 text-xs leading-relaxed text-[#ECEAE4]">
              <span className="font-mono text-[11px] text-[#E2B35A]">
                Gün {loadedDay.day} görevi
              </span>
              <p className="mt-1">{loadedDay.writingTask}</p>
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık veya gün notu (ör. Gün 40 — Peer Review Essay)"
            className="mt-3 w-full rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] px-3.5 py-2.5 text-xs font-medium text-[#ECEAE4] placeholder-[#94918A]/60 outline-none focus:border-[#E2B35A]"
          />

          <textarea
            rows={11}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="IELTS taslağını buraya yaz..."
            className="mt-3 w-full resize-y rounded-xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-3.5 text-sm leading-relaxed text-[#ECEAE4] placeholder-[#94918A]/60 outline-none focus:border-[#E2B35A]"
          />

          {/* Word count bar */}
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className={meetsTarget ? 'font-semibold text-[#5EC28B]' : 'text-[#94918A]'}>
                {wordCount} / {targetMin} kelime ({meetsTarget ? 'hedef tamam' : 'hedefe devam'})
              </span>
              <span className="font-mono text-[#94918A]">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(236,234,228,0.08)]">
              <div
                className={`h-full rounded-full transition-all ${
                  meetsTarget ? 'bg-[#5EC28B]' : 'bg-[#E2B35A]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[#94918A]">
              Taslakların tarayıcıda ve bulut veritabanında saklanır.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTitle('')
                  setBody('')
                }}
                className="rounded-xl border border-[rgba(236,234,228,0.1)] px-4 py-2 text-xs font-semibold text-[#94918A] hover:text-[#ECEAE4]"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E2B35A] px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:brightness-110"
              >
                <Save className="h-3.5 w-3.5" /> Taslağı kaydet
              </button>
            </div>
          </div>
        </div>

        {/* Saved Drafts */}
        <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#141518] p-5">
          <h3 className="font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
            Kayıtlı Taslaklarım ({drafts.length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {drafts.length === 0 ? (
              <p className="text-xs text-[#94918A]">
                Henüz kayıtlı taslak yok. İlk Writing metnini yazıp kaydedebilirsin.
              </p>
            ) : (
              drafts.map((dr) => (
                <div
                  key={dr.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(236,234,228,0.07)] bg-[#1B1C20] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#ECEAE4]">{dr.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#94918A]">
                      {dr.type} · {dr.words} kelime · {dr.date}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[#94918A]">{dr.body}</p>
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
                      className="rounded-lg border border-[#E2B35A]/30 bg-[#E2B35A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E2B35A] hover:bg-[#E2B35A]/20"
                    >
                      Aç
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(dr.id)}
                      className="rounded-lg border border-[rgba(236,234,228,0.08)] bg-[#141518] p-1.5 text-[#94918A] hover:border-[#E06C65]/40 hover:text-[#E06C65]"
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

      {/* Sidebar: Live Analyzer + Checklist */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5">
          <h3 className="font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
            Canlı Band 9 Analizi
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#141518] p-2.5">
              <p className="font-mono text-base font-bold text-[#ECEAE4]">{paragraphCount}</p>
              <p className="text-[10px] text-[#94918A]">Paragraf</p>
            </div>
            <div className="rounded-xl bg-[#141518] p-2.5">
              <p className="font-mono text-base font-bold text-[#ECEAE4]">{sentenceCount}</p>
              <p className="text-[10px] text-[#94918A]">Cümle</p>
            </div>
            <div className="rounded-xl bg-[#141518] p-2.5">
              <p className="font-mono text-base font-bold text-[#ECEAE4]">{avgWordsPerSentence}</p>
              <p className="text-[10px] text-[#94918A]">Ort. kelime</p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-medium text-[#94918A]">
              Yakalanan C2 kelimeler ({matchedVocab.length})
            </p>
            {matchedVocab.length === 0 ? (
              <p className="mt-1 text-[11px] text-[#94918A]/70">
                Metinde arşivdeki C2 kelimeler kullanıldığında burada görünür.
              </p>
            ) : (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {matchedVocab.map((w) => (
                  <span
                    key={w}
                    className="rounded-full bg-[#5EC28B]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#5EC28B]"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-medium text-[#94918A]">
              Gelişmiş bağlaçlar ({matchedLinkers.length})
            </p>
            {matchedLinkers.length === 0 ? (
              <p className="mt-1 text-[11px] text-[#94918A]/70">
                Örn: albeit, thereby, insofar as, arguably, admittedly...
              </p>
            ) : (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {matchedLinkers.map((l) => (
                  <span
                    key={l}
                    className="rounded-full bg-[#E2B35A]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#E2B35A]"
                  >
                    {l}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[rgba(236,234,228,0.09)] bg-[#1B1C20] p-5">
          <h3 className="font-['Newsreader',serif] text-base font-semibold text-[#ECEAE4]">
            Band 8.5–9 Kontrol Listesi
          </h3>
          <p className="mt-1 text-xs text-[#94918A]">
            Göndermeden önce her paragrafı hızlıca denetle:
          </p>
          <div className="mt-4 space-y-2.5">
            {WRITING_CHECKLIST.map((item, idx) => {
              const checked = !!checklistDone[idx]
              return (
                <label
                  key={idx}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[rgba(236,234,228,0.07)] bg-[#141518] p-3 text-xs leading-relaxed transition hover:border-[rgba(236,234,228,0.16)]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onToggleChecklist(idx, e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 rounded accent-[#E2B35A]"
                  />
                  <span className={checked ? 'text-[#94918A] line-through' : 'text-[#ECEAE4]'}>
                    {item}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
