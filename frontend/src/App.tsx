import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { AlignLeft, Keyboard, Pencil } from 'lucide-react'
import { ActiveTab, Paragraph, Project, Sentence, TypingStat } from './types'
import { DEMO_PROJECT } from './lib/demoData'
import {
  checkAdminSession,
  deleteProjectApi,
  fetchProject,
  fetchProjects,
  logoutAdmin,
  updateProjectApi,
} from './lib/api'
import { loadLocalProjects, loadPreferences, saveLocalProjects, savePreferences } from './lib/storage'
import { soundEngine } from './lib/soundEngine'
import { TopBar } from './components/TopBar'
import { ImportModal } from './components/ImportModal'
import { AdminLoginModal } from './components/AdminLoginModal'
import { VideoPlayerPanel } from './components/VideoPlayerPanel'
import { VideoLibrary } from './components/VideoLibrary'
import { SyncTranscript } from './components/SyncTranscript'
import { StrictTypingPanel } from './components/StrictTypingPanel'
import { EditNotesPanel } from './components/EditNotesPanel'
import { IeltsStudio } from './components/ielts/IeltsStudio'
import { TRANSLATIONS, UiLang } from './lib/i18n'

const TABS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'sync', label: 'Senkron Paragraf', icon: AlignLeft },
  { id: 'typing', label: 'Yazma Pratiği', icon: Keyboard },
  { id: 'edit', label: 'Düzenle & Notlar', icon: Pencil },
]

function findSentenceAtTime(sentences: Sentence[], time: number): Sentence | null {
  if (sentences.length === 0) return null
  const exact = sentences.find((s) => time >= s.start - 0.1 && time <= s.end + 0.15)
  if (exact) return exact
  // If in a silence gap between sentences, snap to the upcoming sentence
  const upcoming = sentences.find((s) => s.end >= time)
  return upcoming || sentences[sentences.length - 1]
}

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), [])
  const [projects, setProjects] = useState<Project[]>([DEMO_PROJECT])
  const [activeProjectId, setActiveProjectId] = useState<string>(
    initialPrefs.activeProjectId || DEMO_PROJECT.id
  )
  const [backendOnline, setBackendOnline] = useState(false)
  const [activeTab, setActiveTab] = useState<ActiveTab>('typing')
  const [videoView, setVideoView] = useState<'home' | 'watch'>('home')
  const [uiLang, setUiLang] = useState<UiLang>(initialPrefs.uiLang || 'tr')
  const t = TRANSLATIONS[uiLang]
  const tabs: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'typing', label: t.tabTyping, icon: Keyboard },
    { id: 'sync', label: t.tabSync, icon: AlignLeft },
    { id: 'edit', label: t.tabEdit, icon: Pencil },
  ]
  const [workspace, setWorkspace] = useState<'video' | 'ielts'>('video')
  const [importOpen, setImportOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminUsername, setAdminUsername] = useState<string | null>(null)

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

  // Keep selected sentence synced with video playback unless loop is locked or user is typing
  useEffect(() => {
    if (
      activeTab !== 'typing' &&
      !loopSentence &&
      spokenSentence &&
      spokenSentence.id !== selectedSentenceId
    ) {
      setSelectedSentenceId(spokenSentence.id)
    }
  }, [activeTab, loopSentence, selectedSentenceId, spokenSentence])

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
    savePreferences({ uiLang })
  }, [uiLang])

  useEffect(() => {
    savePreferences({ activeProjectId: activeProject.id })
    setDuration(activeProject.duration || 0)
    setCurrentTime(0)
    setIsPlaying(false)
    setSelectedSentenceId(activeProject.paragraphs[0]?.sentences[0]?.id || null)
  }, [activeProject.id])

  // Verify existing admin token on mount
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const session = await checkAdminSession()
      if (!mounted) return
      setIsAdmin(session.is_admin)
      setAdminUsername(session.username)
    })()
    return () => {
      mounted = false
    }
  }, [])

  // Instant cache-first load + lightweight remote list + on-demand active project hydration
  useEffect(() => {
    let mounted = true
    let retryTimer: number | null = null
    let attempts = 0
    const maxAttempts = 5

    // Show cached projects immediately (0ms) while fetching from backend
    const local = loadLocalProjects()
    if (local.length > 0) {
      const hasDemo = local.some((p) => p.id === DEMO_PROJECT.id)
      setProjects(hasDemo ? local : [...local, DEMO_PROJECT])
    }

    const loadInitial = async () => {
      attempts += 1
      try {
        const remoteLight = await fetchProjects(true)
        if (!mounted) return
        setBackendOnline(true)

        const targetId =
          remoteLight.length > 0 &&
          (!initialPrefs.activeProjectId || initialPrefs.activeProjectId === DEMO_PROJECT.id)
            ? remoteLight[0].id
            : activeProjectId

        setProjects((prev) => {
          const prevMap = new Map(prev.map((p) => [p.id, p]))
          const merged = remoteLight.map((rp) => {
            const cached = prevMap.get(rp.id)
            return cached && cached.paragraphs.length > 0 ? { ...rp, ...cached } : rp
          })
          return remoteLight.length > 0 ? [...merged, DEMO_PROJECT] : [DEMO_PROJECT]
        })

        if (targetId && targetId !== DEMO_PROJECT.id) {
          setActiveProjectId(targetId)
          try {
            const full = await fetchProject(targetId)
            if (!mounted) return
            setProjects((prev) => {
              const next = prev.map((p) => (p.id === full.id ? full : p))
              saveLocalProjects(next)
              return next
            })
          } catch {
            // keep cached or light entry
          }
        }
      } catch {
        if (!mounted) return
        setBackendOnline(false)
        if (attempts < maxAttempts) {
          retryTimer = window.setTimeout(loadInitial, 5000)
        }
      }
    }

    loadInitial()
    return () => {
      mounted = false
      if (retryTimer !== null) window.clearTimeout(retryTimer)
    }
  }, [])

  // Hydrate full transcript on demand when switching to a lightweight project
  useEffect(() => {
    if (!backendOnline || !activeProjectId || activeProjectId === DEMO_PROJECT.id) return
    const current = projects.find((p) => p.id === activeProjectId)
    if (!current || current.paragraphs.length > 0) return
    let mounted = true
    ;(async () => {
      try {
        const full = await fetchProject(activeProjectId)
        if (!mounted) return
        setProjects((prev) => {
          const next = prev.map((p) => (p.id === full.id ? full : p))
          saveLocalProjects(next)
          return next
        })
      } catch {
        // ignore transient error
      }
    })()
    return () => {
      mounted = false
    }
  }, [activeProjectId, backendOnline])

  // Simulated clock for Demo mode (when media_url is null)
  useEffect(() => {
    if (activeProject.media_url || !isPlaying) return
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.1 * playbackRate
        if (activeSentence && next >= activeSentence.end) {
          if (loopSentence) {
            return activeSentence.start
          }
          if (activeTab === 'typing') {
            setIsPlaying(false)
            return activeSentence.end
          }
        }
        if (next >= duration) {
          setIsPlaying(false)
          return duration
        }
        return next
      })
    }, 100)
    return () => window.clearInterval(interval)
  }, [activeProject.media_url, activeSentence, activeTab, duration, isPlaying, loopSentence, playbackRate])

  // Loop & typing-gate enforcement for real HTML5 video
  const handleTimeUpdate = useCallback(
    (time: number) => {
      if (activeSentence && time >= activeSentence.end) {
        if (loopSentence) {
          if (videoRef.current) {
            videoRef.current.currentTime = activeSentence.start
          }
          setCurrentTime(activeSentence.start)
          return
        }
        if (activeTab === 'typing') {
          if (videoRef.current && !videoRef.current.paused) {
            videoRef.current.pause()
            videoRef.current.currentTime = activeSentence.end
          }
          setIsPlaying(false)
          setCurrentTime(activeSentence.end)
          return
        }
      }
      setCurrentTime(time)
    },
    [activeSentence, activeTab, loopSentence]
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
    (time: number, syncSentence = true) => {
      const clamped = Math.max(0, Math.min(duration || time, time))
      setCurrentTime(clamped)
      if (activeProject.media_url && videoRef.current) {
        videoRef.current.currentTime = clamped
      }
      if (syncSentence) {
        const matched = findSentenceAtTime(allSentences, clamped)
        if (matched) {
          setSelectedSentenceId(matched.id)
        }
      }
    },
    [activeProject.media_url, allSentences, duration]
  )

  const handleSeekRelative = useCallback(
    (delta: number) => {
      handleSeek(currentTime + delta, false)
    },
    [currentTime, handleSeek]
  )

  const activeSentenceIdx = activeSentence
    ? allSentences.findIndex((s) => s.id === activeSentence.id)
    : -1

  const handleSeekSentence = useCallback(
    (sentence: Sentence) => {
      setSelectedSentenceId(sentence.id)
      handleSeek(sentence.start, false)
    },
    [handleSeek]
  )

  const handleReplaySentence = useCallback(
    (sentence: Sentence) => {
      setSelectedSentenceId(sentence.id)
      handleSeek(sentence.start, false)
      if (activeProject.media_url && videoRef.current) {
        videoRef.current.play().catch(() => {})
        setIsPlaying(true)
      } else {
        setIsPlaying(true)
      }
    },
    [activeProject.media_url, handleSeek]
  )

  const handlePrevSentence = useCallback(() => {
    if (activeSentenceIdx > 0) {
      handleSeekSentence(allSentences[activeSentenceIdx - 1])
    }
  }, [activeSentenceIdx, allSentences, handleSeekSentence])

  const handleNextSentence = useCallback(() => {
    if (activeSentenceIdx >= 0 && activeSentenceIdx < allSentences.length - 1) {
      handleSeekSentence(allSentences[activeSentenceIdx + 1])
    }
  }, [activeSentenceIdx, allSentences, handleSeekSentence])

  const handleRestartSentence = useCallback(() => {
    if (activeSentence) {
      handleReplaySentence(activeSentence)
    }
  }, [activeSentence, handleReplaySentence])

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
    <div className="flex h-screen flex-col overflow-hidden bg-[#0D0E10] text-[#ECEAE4]">
      <TopBar
        workspace={workspace}
        onChangeWorkspace={(ws) => {
          setWorkspace(ws)
          if (ws === 'video') setVideoView('home')
        }}
        uiLang={uiLang}
        onToggleLang={() => setUiLang((l) => (l === 'tr' ? 'en' : 'tr'))}
        projects={projects}
        activeProject={activeProject}
        muted={muted}
        backendOnline={backendOnline}
        isAdmin={isAdmin}
        adminUsername={adminUsername}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={() => {
          logoutAdmin()
          setIsAdmin(false)
          setAdminUsername(null)
        }}
        onSelectProject={(id) => {
          setActiveProjectId(id)
          setVideoView('watch')
          setActiveTab('typing')
        }}
        onDeleteProject={handleDeleteProject}
        onLoadDemo={() => {
          setActiveProjectId(DEMO_PROJECT.id)
          setVideoView('watch')
          setActiveTab('typing')
        }}
        onOpenImport={() => setImportOpen(true)}
        onToggleMute={() => setMuted((m) => !m)}
      />

      {workspace === 'ielts' ? (
        <main className="flex-1 overflow-hidden">
          <IeltsStudio />
        </main>
      ) : videoView === 'home' ? (
        <main className="flex-1 overflow-hidden">
          <VideoLibrary
            projects={projects}
            activeProjectId={activeProject.id}
            uiLang={uiLang}
            isAdmin={isAdmin}
            onSelectVideo={(id) => {
              setActiveProjectId(id)
              setVideoView('watch')
              setActiveTab('typing')
            }}
            onDeleteVideo={handleDeleteProject}
            onOpenImport={() => setImportOpen(true)}
          />
        </main>
      ) : (
      <main className="flex flex-1 flex-col overflow-y-auto bg-[#0D0E10]">
        {/* Full-Width Cinema Theater Stage on Top */}
        <VideoPlayerPanel
          project={activeProject}
          projects={projects}
          uiLang={uiLang}
          videoRef={videoRef}
          currentTime={currentTime}
          duration={duration}
          isPlaying={isPlaying}
          playbackRate={playbackRate}
          loopSentence={loopSentence}
          activeSentence={activeSentence}
          hideSubtitles={activeTab === 'typing'}
          hasPrevSentence={activeSentenceIdx > 0}
          hasNextSentence={activeSentenceIdx >= 0 && activeSentenceIdx < allSentences.length - 1}
          onBackToLibrary={() => setVideoView('home')}
          onSelectVideo={(id) => {
            setActiveProjectId(id)
            setActiveTab('typing')
          }}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onSeekRelative={handleSeekRelative}
          onPrevSentence={handlePrevSentence}
          onNextSentence={handleNextSentence}
          onRestartSentence={handleRestartSentence}
          onSetPlaybackRate={setPlaybackRate}
          onToggleLoop={() => setLoopSentence((v) => !v)}
          onStartTypingActive={() => setActiveTab('typing')}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={(dur) => setDuration(dur || activeProject.duration)}
          onEnded={() => setIsPlaying(false)}
        />

        {/* Tabbed Workspace Directly Below the Video */}
        <section className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col bg-[#0D0E10] px-4 pb-8 pt-2 lg:px-6">
          {/* Animated Tab Bar */}
          <div className="flex shrink-0 items-center gap-1 border-b border-[rgba(236,234,228,0.09)]">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 rounded-t-md px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    isActive ? 'text-[#ECEAE4]' : 'text-[#94918A] hover:text-[#ECEAE4]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E2B35A]"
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
                uiLang={uiLang}
                skipPunctuation={skipPunctuation}
                onToggleSkipPunctuation={() => setSkipPunctuation((v) => !v)}
                onSelectSentence={handleSeekSentence}
                onAdvanceSentence={handleReplaySentence}
                onReplaySentence={handleReplaySentence}
                onCompleteSentence={handleCompleteSentence}
              />
            )}

            {activeTab === 'edit' && (
              <EditNotesPanel
                project={activeProject}
                isAdmin={isAdmin}
                onOpenLogin={() => setLoginOpen(true)}
                onUpdateParagraphs={handleUpdateParagraphs}
                onSaveVocabNote={handleSaveVocabNote}
                onDeleteVocabNote={handleDeleteVocabNote}
                onSeekSentence={handleSeekSentence}
                onProjectRefreshed={(updated) => {
                  setProjects((prev) => {
                    const nextList = prev.map((p) => (p.id === updated.id ? updated : p))
                    saveLocalProjects(nextList)
                    return nextList
                  })
                }}
              />
            )}
          </div>
        </section>
      </main>
      )}

      <ImportModal
        open={importOpen}
        uiLang={uiLang}
        onClose={() => setImportOpen(false)}
        onImported={handleImportedProject}
      />

      <AdminLoginModal
        open={loginOpen}
        uiLang={uiLang}
        onClose={() => setLoginOpen(false)}
        onSuccess={(username) => {
          setIsAdmin(true)
          setAdminUsername(username)
        }}
      />
    </div>
  )
}
