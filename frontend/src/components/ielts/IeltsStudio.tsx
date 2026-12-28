import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  Layers,
  Timer,
  PenTool,
  Plus,
} from 'lucide-react'
import { IeltsDay, IeltsState, IeltsTab, WritingDraft } from '../../data/ieltsData'
import { loadIeltsState, saveIeltsState } from '../../lib/ieltsStorage'
import { fetchIeltsState, saveIeltsStateApi } from '../../lib/api'
import { IeltsDashboard } from './IeltsDashboard'
import { AddDayModal, DayDetailModal, IeltsArchive } from './IeltsArchive'
import { IeltsVocab } from './IeltsVocab'
import { IeltsGrammar } from './IeltsGrammar'
import { IeltsPractice } from './IeltsPractice'
import { IeltsWriting } from './IeltsWriting'

const IELTS_TABS: { id: IeltsTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
  { id: 'archive', label: 'Günlük Arşiv', icon: CalendarCheck },
  { id: 'vocab', label: 'Kelime & Telaffuz', icon: BookOpen },
  { id: 'grammar', label: 'Gramer', icon: Layers },
  { id: 'practice', label: 'Quiz & Speaking', icon: Timer },
  { id: 'writing', label: 'Writing Atölyesi', icon: PenTool },
]

export const IeltsStudio: React.FC = () => {
  const [state, setState] = useState<IeltsState>(() => loadIeltsState())
  const [activeTab, setActiveTab] = useState<IeltsTab>('dashboard')
  const [modalDayNum, setModalDayNum] = useState<number | null>(null)
  const [addDayOpen, setAddDayOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const hydratedRef = useRef(false)
  const syncTimerRef = useRef<number | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400)
  }, [])

  // Hydrate IELTS state from backend DB on mount
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const remote = await fetchIeltsState<IeltsState>()
      if (!mounted) return
      if (remote && Array.isArray(remote.days) && remote.days.length > 0) {
        setState(remote)
        saveIeltsState(remote)
      }
      hydratedRef.current = true
    })()
    return () => {
      mounted = false
    }
  }, [])

  // Persist to LocalStorage immediately & debounce sync to backend DB
  useEffect(() => {
    saveIeltsState(state)
    if (!hydratedRef.current) return
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current)
    syncTimerRef.current = window.setTimeout(() => {
      saveIeltsStateApi(state)
    }, 800)
  }, [state])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current)
    }
  }, [])

  const toggleDayComplete = useCallback(
    (dayNum: number) => {
      setState((prev) => {
        const exists = prev.completedDays.includes(dayNum)
        const nextCompleted = exists
          ? prev.completedDays.filter((x) => x !== dayNum)
          : [...prev.completedDays, dayNum]
        showToast(
          exists
            ? `Gün ${dayNum} tamamlanmadı olarak işaretlendi.`
            : `Harika! Gün ${dayNum} tamamlandı.`
        )
        return { ...prev, completedDays: nextCompleted }
      })
    },
    [showToast]
  )

  const toggleLearnedVocab = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.learnedVocab.includes(id)
      const next = exists
        ? prev.learnedVocab.filter((x) => x !== id)
        : [...prev.learnedVocab, id]
      return { ...prev, learnedVocab: next }
    })
  }, [])

  const handleQuizFinish = useCallback((pct: number) => {
    setState((prev) => {
      if (prev.quizBest === null || pct > prev.quizBest) {
        return { ...prev, quizBest: pct }
      }
      return prev
    })
  }, [])

  const handleSaveDraft = useCallback((draft: WritingDraft) => {
    setState((prev) => ({ ...prev, drafts: [draft, ...prev.drafts] }))
  }, [])

  const handleDeleteDraft = useCallback(
    (id: number) => {
      setState((prev) => ({ ...prev, drafts: prev.drafts.filter((d) => d.id !== id) }))
      showToast('Taslak silindi.')
    },
    [showToast]
  )

  const handleToggleChecklist = useCallback((idx: number, checked: boolean) => {
    setState((prev) => ({
      ...prev,
      checklistDone: { ...prev.checklistDone, [idx]: checked },
    }))
  }, [])

  const handleSaveGrammarNote = useCallback((day: number, sentence: string) => {
    setState((prev) => ({
      ...prev,
      grammarNotes: { ...(prev.grammarNotes || {}), [day]: sentence },
    }))
  }, [])

  const handleAddDay = useCallback(
    (payload: {
      day: number
      title: string
      grammarTitle: string
      wordsRaw: string
      note: string
    }) => {
      const newEntry: IeltsDay = {
        day: payload.day,
        title: payload.title,
        date: new Date().toLocaleDateString('tr-TR'),
        grammarTitle: payload.grammarTitle,
        grammarFormula: 'Kendi gramer notun',
        grammarExample: payload.note,
        reading: payload.note,
        listening: 'Kendi dinleme pratiği notun',
        speakingCue: `${payload.title} hakkında 2 dakika kesintisiz konuş.`,
        writingTask: payload.note,
      }

      const newVocab = payload.wordsRaw
        ? payload.wordsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((w, idx) => ({
              id: `v_custom_${Date.now()}_${idx}`,
              day: payload.day,
              word: w,
              pos: 'custom',
              ipa: '/—/',
              trStress: 'eklenen kelime',
              tr: 'Anlamını tekrar ederken not al',
              example: `${payload.title} oturumundan eklendi.`,
            }))
        : []

      setState((prev) => ({
        ...prev,
        days: [newEntry, ...prev.days.filter((d) => d.day !== payload.day)],
        vocab: [...newVocab, ...prev.vocab],
      }))
      showToast(`Gün ${payload.day} arşive eklendi!`)
    },
    [showToast]
  )

  const modalDay =
    modalDayNum !== null ? state.days.find((d) => d.day === modalDayNum) || null : null
  const nextDayNum = state.days.reduce((m, d) => Math.max(m, d.day), 40) + 1

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0D0E10]">
      {/* Sub-header navigation */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[rgba(236,234,228,0.09)] bg-[#141518] px-4 py-2 sm:px-6">
        <nav className="flex items-center gap-1 overflow-x-auto" aria-label="IELTS Studio Menü">
          {IELTS_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive ? 'text-[#F4F4F5]' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="ieltsTabIndicator"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-[#E2B35A]"
                  />
                )}
              </button>
            )
          })}
        </nav>

        <button
          type="button"
          onClick={() => setAddDayOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2B35A]/30 bg-[#E2B35A]/10 px-3 py-1.5 text-xs font-semibold text-[#E2B35A] transition hover:bg-[#E2B35A]/20"
        >
          <Plus className="h-3.5 w-3.5" />
          Yeni gün / not ekle
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {activeTab === 'dashboard' && (
            <IeltsDashboard
              state={state}
              onJumpTab={setActiveTab}
              onOpenDay={(dayNum) => setModalDayNum(dayNum)}
              onToggleDayComplete={toggleDayComplete}
            />
          )}

          {activeTab === 'archive' && (
            <IeltsArchive
              days={state.days}
              completedDays={state.completedDays}
              onOpenDay={(dayNum) => setModalDayNum(dayNum)}
              onToggleDayComplete={toggleDayComplete}
            />
          )}

          {activeTab === 'vocab' && (
            <IeltsVocab
              vocab={state.vocab}
              learnedVocab={state.learnedVocab}
              onToggleLearned={toggleLearnedVocab}
              onToast={showToast}
            />
          )}

          {activeTab === 'grammar' && (
            <IeltsGrammar
              days={state.days}
              grammarNotes={state.grammarNotes || {}}
              onSaveGrammarNote={handleSaveGrammarNote}
            />
          )}

          {activeTab === 'practice' && (
            <IeltsPractice
              days={state.days}
              vocab={state.vocab}
              learnedVocab={state.learnedVocab}
              onQuizFinish={handleQuizFinish}
              onToast={showToast}
            />
          )}

          {activeTab === 'writing' && (
            <IeltsWriting
              days={state.days}
              vocab={state.vocab}
              drafts={state.drafts}
              checklistDone={state.checklistDone}
              onSaveDraft={handleSaveDraft}
              onDeleteDraft={handleDeleteDraft}
              onToggleChecklist={handleToggleChecklist}
              onToast={showToast}
            />
          )}
        </div>
      </div>

      <DayDetailModal
        day={modalDay}
        completed={modalDay ? state.completedDays.includes(modalDay.day) : false}
        onClose={() => setModalDayNum(null)}
        onToggleComplete={toggleDayComplete}
      />

      <AddDayModal
        open={addDayOpen}
        nextDayNum={nextDayNum}
        onClose={() => setAddDayOpen(false)}
        onSubmit={handleAddDay}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-white/[0.12] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-[#F4F4F5] shadow-2xl shadow-black/70">
          {toast}
        </div>
      )}
    </div>
  )
}
