import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { AlignLeft, Keyboard, Pencil } from 'lucide-react'
import { ActiveTab, Paragraph, Project, Sentence, TypingStat } from './types'
import { DEMO_PROJECT } from './lib/demoData'
import { checkHealth, deleteProjectApi, fetchProjects, updateProjectApi } from './lib/api'
import { loadLocalProjects, loadPreferences, saveLocalProjects, savePreferences } from './lib/storage'
import { soundEngine } from './lib/soundEngine'
import { TopBar } from './components/TopBar'
import { ImportModal } from './components/ImportModal'
import { VideoPlayerPanel } from './components/VideoPlayerPanel'
import { SyncTranscript } from './components/SyncTranscript'
import { StrictTypingPanel } from './components/StrictTypingPanel'
import { EditNotesPanel } from './components/EditNotesPanel'

const TABS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'sync', label: 'Senkron Paragraf', icon: AlignLeft },
  { id: 'typing', label: 'Yazma Pratiği', icon: Keyboard },
  { id: 'edit', label: 'Düzenle & Notlar', icon: Pencil },
]

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), [])
  const [projects, setProjects] = useState<Project[]>([DEMO_PROJECT])
  const [activeProjectId, setActiveProjectId] = useState<string>(
    initialPrefs.activeProjectId || DEMO_PROJECT.id
  )
  const [backendOnline, setBackendOnline] = useState(false)
  const [activeTab, setActiveTab] = useState<ActiveTab>('sync')
  const [importOpen, setImportOpen] = useState(false)

  // Preferences
  const [muted, setMuted] = useState(initialPrefs.muted)
  const [playbackRate, setPlaybackRate] = useState(initialPrefs.playbackRate)
  const [skipPunctuation, setSkipPunctuation] = useState(initialPrefs.skipPunctuation)
  const [autoScroll, setAutoScroll] = useState(initialPrefs.autoScroll)

  // Playback state
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(DEMO_PROJECT.duration)
  const [isPlaying, setIsPlaying] = useState(false)
  const [loopSentence, setLoopSentence] = useState(false)
  const [selectedSentenceId, setSelectedSentenceId] = useState<string | null>(null)

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || DEMO_PROJECT,
    [projects, activeProjectId]
  )

  const allSentences = useMemo(
    () => activeProject.paragraphs.flatMap((p) => p.sentences),
    [activeProject]
  )

  // Determine currently spoken sentence from currentTime
  const spokenSentence = useMemo(() => {
    if (allSentences.length === 0) return null
    const found = allSentences.find(
      (s) => currentTime >= s.start - 0.1 && currentTime <= s.end + 0.15
    )
    return found || null
  }, [allSentences, currentTime])

  const activeSentence = useMemo(() => {
    if (selectedSentenceId) {
      const sel = allSentences.find((s) => s.id === selectedSentenceId)
      if (sel) return sel
    }
    return spokenSentence || allSentences[0] || null
  }, [allSentences, selectedSentenceId, spokenSentence])

  // Sync mute state
  useEffect(() => {
    soundEngine.setMuted(muted)
    savePreferences({ muted })
  }, [muted])

  useEffect(() => {
    savePreferences({ playbackRate })
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate
    }
  }, [playbackRate])

  useEffect(() => {
    savePreferences({ skipPunctuation })
  }, [skipPunctuation])

  useEffect(() => {
    savePreferences({ autoScroll })
  }, [autoScroll])

  useEffect(() => {
    savePreferences({ activeProjectId: activeProject.id })
    setDuration(activeProject.duration || 0)
    setCurrentTime(0)
    setIsPlaying(false)
    setSelectedSentenceId(activeProject.paragraphs[0]?.sentences[0]?.id || null)
  }, [activeProject.id])

  // Initial load from FastAPI backend (fallback to LocalStorage + DEMO)
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const online = await checkHealth()
      if (!mounted) return
      setBackendOnline(online)

      const local = loadLocalProjects()
      if (online) {
        try {
          const remote = await fetchProjects()
          if (!mounted) return
          const merged = remote.length > 0 ? [...remote, DEMO_PROJECT] : [DEMO_PROJECT]
          setProjects(merged)
          if (remote.length > 0 && !initialPrefs.activeProjectId) {
            setActiveProjectId(remote[0].id)
          }
          return
        } catch {
          // fallback below
        }
      }
      if (local.length > 0) {
        const hasDemo = local.some((p) => p.id === DEMO_PROJECT.id)
        setProjects(hasDemo ? local : [...local, DEMO_PROJECT])
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  // Simulated clock for Demo mode (when media_url is null)
  useEffect(() => {
    if (activeProject.media_url || !isPlaying) return
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.1 * playbackRate
        if (loopSentence && activeSentence && next >= activeSentence.end) {
          return activeSentence.start
        }
        if (next >= duration) {
          setIsPlaying(false)
          return duration
        }
        return next
      })
    }, 100)
    return () => window.clearInterval(interval)
  }, [activeProject.media_url, activeSentence, duration, isPlaying, loopSentence, playbackRate])

  // Loop enforcement for real HTML5 video
  const handleTimeUpdate = useCallback(
    (time: number) => {
      if (loopSentence && activeSentence && time >= activeSentence.end) {
        if (videoRef.current) {
          videoRef.current.currentTime = activeSentence.start
        }
        setCurrentTime(activeSentence.start)
        return
      }
      setCurrentTime(time)
    },
    [activeSentence, loopSentence]
  )

  const handleTogglePlay = useCallback(() => {
    if (activeProject.media_url && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {})
        setIsPlaying(true)
      } else {
        videoRef.current.pause()
        setIsPlaying(false)
      }
    } else {
      setIsPlaying((p) => !p)
    }
  }, [activeProject.media_url])

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(duration || time, time))
      setCurrentTime(clamped)
      if (activeProject.media_url && videoRef.current) {
        videoRef.current.currentTime = clamped
      }
    },
    [activeProject.media_url, duration]
  )

  const handleSeekSentence = useCallback(
    (sentence: Sentence) => {
      setSelectedSentenceId(sentence.id)
      handleSeek(sentence.start)
    },
    [handleSeek]
  )

  const handleReplaySentence = useCallback(
    (sentence: Sentence) => {
      setSelectedSentenceId(sentence.id)
      handleSeek(sentence.start)
      if (activeProject.media_url && videoRef.current) {
        videoRef.current.play().catch(() => {})
        setIsPlaying(true)
      } else {
        setIsPlaying(true)
      }
    },
    [activeProject.media_url, handleSeek]
  )

  const persistProjectChange = useCallback(
    (updated: Project) => {
      setProjects((prev) => {
        const nextList = prev.map((p) => (p.id === updated.id ? updated : p))
        saveLocalProjects(nextList)
        return nextList
      })
      if (backendOnline && updated.source_type !== 'demo') {
        updateProjectApi(updated.id, {
          title: updated.title,
          paragraphs: updated.paragraphs,
          vocab_notes: updated.vocab_notes,
          typing_stats: updated.typing_stats,
        }).catch(() => {})
      }
    },
    [backendOnline]
  )

  const handleSaveVocabNote = useCallback(
    (key: string, note: string) => {
      const updated: Project = {
        ...activeProject,
        vocab_notes: { ...activeProject.vocab_notes, [key]: note },
        updated_at: new Date().toISOString(),
      }
      persistProjectChange(updated)
    },
    [activeProject, persistProjectChange]
  )

  const handleDeleteVocabNote = useCallback(
    (key: string) => {
      const nextNotes = { ...activeProject.vocab_notes }
      delete nextNotes[key]
      const updated: Project = {
        ...activeProject,
        vocab_notes: nextNotes,
        updated_at: new Date().toISOString(),
      }
      persistProjectChange(updated)
    },
    [activeProject, persistProjectChange]
  )

  const handleUpdateParagraphs = useCallback(
    (paragraphs: Paragraph[]) => {
      const updated: Project = {
        ...activeProject,
        paragraphs,
        updated_at: new Date().toISOString(),
      }
      persistProjectChange(updated)
    },
    [activeProject, persistProjectChange]
  )

  const handleCompleteSentence = useCallback(
    (sentenceId: string, stat: TypingStat) => {
      const updated: Project = {
        ...activeProject,
        typing_stats: { ...activeProject.typing_stats, [sentenceId]: stat },
        updated_at: new Date().toISOString(),
      }
      persistProjectChange(updated)
    },
    [activeProject, persistProjectChange]
  )

  const handleImportedProject = useCallback((project: Project) => {
    setProjects((prev) => {
      const filtered = prev.filter((p) => p.id !== project.id)
      const next = [project, ...filtered]
      saveLocalProjects(next)
      return next
    })
    setActiveProjectId(project.id)
    setActiveTab('sync')
  }, [])

  const handleDeleteProject = useCallback(
    async (id: string) => {
      if (backendOnline) {
        try {
          await deleteProjectApi(id)
        } catch {
          // ignore
        }
      }
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== id)
        saveLocalProjects(next)
        if (activeProjectId === id) {
          setActiveProjectId(next[0]?.id || DEMO_PROJECT.id)
        }
        return next.length > 0 ? next : [DEMO_PROJECT]
      })
    },
    [activeProjectId, backendOnline]
  )

  return (
    <div className="ambient-glow flex h-screen flex-col overflow-hidden bg-[#09090B] text-[#F4F4F5]">
      <TopBar
        projects={projects}
        activeProject={activeProject}
        muted={muted}
        backendOnline={backendOnline}
        onSelectProject={(id) => setActiveProjectId(id)}
        onDeleteProject={handleDeleteProject}
        onLoadDemo={() => setActiveProjectId(DEMO_PROJECT.id)}
        onOpenImport={() => setImportOpen(true)}
        onToggleMute={() => setMuted((m) => !m)}
      />

      <main className="grid flex-1 overflow-hidden lg:grid-cols-[42%_58%]">
        {/* Left Panel: Video Player & Controls */}
        <VideoPlayerPanel
          project={activeProject}
          videoRef={videoRef}
          currentTime={currentTime}
          duration={duration}
          isPlaying={isPlaying}
          playbackRate={playbackRate}
          loopSentence={loopSentence}
          activeSentence={activeSentence}
          hideSubtitles={activeTab === 'typing'}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onSetPlaybackRate={setPlaybackRate}
          onToggleLoop={() => setLoopSentence((v) => !v)}
          onStartTypingActive={() => setActiveTab('typing')}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={(dur) => setDuration(dur || activeProject.duration)}
          onEnded={() => setIsPlaying(false)}
        />

        {/* Right Panel: Tabbed Workspace */}
        <section className="flex h-full flex-col overflow-hidden bg-[#0D0D10]">
          {/* Animated Tab Bar */}
          <div className="flex shrink-0 items-center gap-1 border-b border-white/[0.08] bg-[#111114]/70 px-4 pt-2">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    isActive ? 'text-[#F4F4F5]' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-indigo-500"
                    />
                  )}
                </button>
              )
            })}
          </div>

          {/* Active Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'sync' && (
              <SyncTranscript
                paragraphs={activeProject.paragraphs}
                vocabNotes={activeProject.vocab_notes}
                typingStats={activeProject.typing_stats}
                currentTime={currentTime}
                activeSentenceId={activeSentence?.id || null}
                autoScroll={autoScroll}
                onToggleAutoScroll={() => setAutoScroll((v) => !v)}
                onSeekSentence={handleSeekSentence}
                onPracticeSentence={(s) => {
                  setSelectedSentenceId(s.id)
                  handleSeek(s.start)
                  setActiveTab('typing')
                }}
                onSaveVocabNote={handleSaveVocabNote}
                onDeleteVocabNote={handleDeleteVocabNote}
              />
            )}

            {activeTab === 'typing' && (
              <StrictTypingPanel
                sentences={allSentences}
                activeSentence={activeSentence}
                skipPunctuation={skipPunctuation}
                onToggleSkipPunctuation={() => setSkipPunctuation((v) => !v)}
                onSelectSentence={handleSeekSentence}
                onReplaySentence={handleReplaySentence}
                onCompleteSentence={handleCompleteSentence}
              />
            )}

            {activeTab === 'edit' && (
              <EditNotesPanel
                project={activeProject}
                onUpdateParagraphs={handleUpdateParagraphs}
                onSaveVocabNote={handleSaveVocabNote}
                onDeleteVocabNote={handleDeleteVocabNote}
                onSeekSentence={handleSeekSentence}
              />
            )}
          </div>
        </section>
      </main>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={handleImportedProject}
      />
    </div>
  )
}
