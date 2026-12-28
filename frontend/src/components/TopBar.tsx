import React, { useState, useRef, useEffect } from 'react'
import {
  ChevronDown,
  Plus,
  Volume2,
  VolumeX,
  Trash2,
  Keyboard,
  Film,
  Sparkles,
  Youtube,
  Upload,
  GraduationCap,
  Shield,
  LogOut,
} from 'lucide-react'
import { Project } from '../types'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface TopBarProps {
  workspace: 'video' | 'ielts'
  onChangeWorkspace: (ws: 'video' | 'ielts') => void
  uiLang: UiLang
  onToggleLang: () => void
  projects: Project[]
  activeProject: Project | null
  muted: boolean
  backendOnline: boolean
  isAdmin: boolean
  adminUsername: string | null
  onOpenLogin: () => void
  onLogout: () => void
  onSelectProject: (id: string) => void
  onDeleteProject: (id: string) => void
  onLoadDemo: () => void
  onOpenImport: () => void
  onToggleMute: () => void
}

export const TopBar: React.FC<TopBarProps> = ({
  workspace,
  onChangeWorkspace,
  uiLang,
  onToggleLang,
  projects,
  activeProject,
  muted,
  backendOnline,
  isAdmin,
  adminUsername,
  onOpenLogin,
  onLogout,
  onSelectProject,
  onDeleteProject,
  onLoadDemo,
  onOpenImport,
  onToggleMute,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const shortcutsRef = useRef<HTMLDivElement>(null)
  const t = TRANSLATIONS[uiLang]

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
      if (shortcutsRef.current && !shortcutsRef.current.contains(e.target as Node)) {
        setShortcutsOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const getSourceIcon = (type: Project['source_type']) => {
    if (type === 'youtube') return <Youtube className="h-3.5 w-3.5 text-rose-400" />
    if (type === 'demo') return <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
    return <Upload className="h-3.5 w-3.5 text-emerald-400" />
  }

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#111114]/90 px-4 backdrop-blur-md">
      {/* Left: Brand & Project Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => onChangeWorkspace('video')}
          className="flex items-center gap-2 shrink-0 rounded-lg transition-opacity hover:opacity-85"
          title={t.backToLibrary}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-inner shadow-white/20">
            <Film className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#F4F4F5]">
            Cadence
          </span>
        </button>

        <div className="h-4 w-px bg-white/[0.1]" />

        {/* Workspace Switcher */}
        <div className="flex shrink-0 items-center rounded-lg border border-white/[0.08] bg-[#18181B] p-0.5">
          <button
            type="button"
            onClick={() => onChangeWorkspace('video')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              workspace === 'video'
                ? 'bg-[#27272A] text-[#F4F4F5] shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Film className="h-3 w-3" />
            <span className="hidden sm:inline">{t.wsVideo}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeWorkspace('ielts')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              workspace === 'ielts'
                ? 'bg-indigo-500/20 text-indigo-200 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.wsIelts}</span>
          </button>
        </div>

        {/* Project Selector (video workspace only) */}
        {workspace === 'video' && (
          <div className="relative min-w-0" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex max-w-[260px] sm:max-w-[340px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1.5 text-left text-xs font-medium text-[#E4E4E7] transition-colors hover:border-white/[0.15] hover:bg-[#222226]"
          >
            {activeProject ? getSourceIcon(activeProject.source_type) : <Film className="h-3.5 w-3.5 text-zinc-500" />}
            <span className="truncate">
              {activeProject ? activeProject.title : 'Proje Seçin'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          </button>

          {menuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-80 overflow-hidden rounded-xl border border-white/[0.1] bg-[#18181B] shadow-2xl shadow-black/60">
              <div className="border-b border-white/[0.08] px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Projeler ({projects.length})
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5">
                {projects.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-zinc-500">
                    Henüz proje yok.
                  </div>
                ) : (
                  projects.map((p) => {
                    const isActive = activeProject?.id === p.id
                    return (
                      <div
                        key={p.id}
                        className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          isActive
                            ? 'bg-indigo-500/15 text-indigo-200'
                            : 'text-zinc-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <button
                          onClick={() => {
                            onSelectProject(p.id)
                            setMenuOpen(false)
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          {getSourceIcon(p.source_type)}
                          <span className="truncate font-medium">{p.title}</span>
                        </button>
                        {isAdmin && p.source_type !== 'demo' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              onDeleteProject(p.id)
                            }}
                            title="Projeyi Sil"
                            className="rounded p-1 text-zinc-500 opacity-0 transition-all hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
              <div className="border-t border-white/[0.08] p-1.5">
                <button
                  onClick={() => {
                    onLoadDemo()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/10"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Örnek Demo Projeyi Aç
                </button>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Backend Status Dot */}
        {workspace === 'video' && (
        <div
          title={
            backendOnline
              ? 'FastAPI Backend Bağlı (faster-whisper + yt-dlp)'
              : 'Çevrimdışı / Demo Modu (LocalStorage)'
          }
          className="hidden md:flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-zinc-400"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          {backendOnline ? 'API Bağlı' : 'Demo Modu'}
        </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Shortcuts Info */}
        {workspace === 'video' && (
        <div className="relative" ref={shortcutsRef}>
          <button
            onClick={() => setShortcutsOpen((v) => !v)}
            title="Klavye Kısayolları"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-zinc-400 transition-colors hover:border-white/[0.15] hover:text-zinc-200"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
          {shortcutsOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-white/[0.1] bg-[#18181B] p-3 shadow-2xl shadow-black/60">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Yazma Pratiği Kısayolları
              </div>
              <div className="space-y-1.5 text-xs">
                <ShortcutRow keys="Tab / Sağ Ctrl" label="1 Harf Hint" />
                <ShortcutRow keys="Shift + Tab" label="1 Kelime Hint" />
                <ShortcutRow keys="Ctrl + Space" label="Cümleyi Tekrar Dinle" />
                <ShortcutRow keys="Esc" label="Cümleyi Sıfırla" />
              </div>
            </div>
          )}
        </div>
        )}

        {/* Sound Mute Toggle */}
        <button
          onClick={onToggleMute}
          title={muted ? 'Klavye Seslerini Aç' : 'Klavye Seslerini Kapat'}
          className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
            muted
              ? 'border-white/[0.08] bg-[#18181B] text-zinc-500 hover:text-zinc-300'
              : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20'
          }`}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{muted ? 'Sessiz' : 'Ses'}</span>
        </button>

        {/* Language Toggle TR / EN */}
        <button
          onClick={onToggleLang}
          title={uiLang === 'tr' ? 'Switch UI to English' : 'Arayüzü Türkçeye çevir'}
          className="flex h-8 items-center rounded-lg border border-white/[0.08] bg-[#18181B] px-2 font-mono text-[11px] font-semibold text-zinc-300 transition-colors hover:border-white/[0.15] hover:text-white"
        >
          {uiLang === 'tr' ? 'TR / en' : 'tr / EN'}
        </button>

        {/* Admin Login / Logout */}
        {isAdmin ? (
          <button
            onClick={onLogout}
            title={`Admin (${adminUsername || 'admin'}) — Logout`}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
          >
            <Shield className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.adminBadge}</span>
            <LogOut className="h-3 w-3 opacity-80" />
          </button>
        ) : (
          <button
            onClick={onOpenLogin}
            title={t.adminLogin}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/[0.15] hover:text-zinc-200"
          >
            <Shield className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.adminLogin}</span>
          </button>
        )}

        {/* Add Video CTA (Admin only) */}
        {workspace === 'video' && isAdmin && (
        <button
          onClick={onOpenImport}
          className="flex h-8 items-center gap-1.5 rounded-lg bg-indigo-500 px-3 text-xs font-medium text-white shadow-sm shadow-indigo-500/25 transition-all hover:bg-indigo-400 active:scale-[0.98]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.addVideo}</span>
        </button>
        )}
      </div>
    </header>
  )
}

const ShortcutRow: React.FC<{ keys: string; label: string }> = ({ keys, label }) => (
  <div className="flex items-center justify-between">
    <span className="text-zinc-400">{label}</span>
    <kbd className="rounded border border-white/[0.12] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
      {keys}
    </kbd>
  </div>
)
