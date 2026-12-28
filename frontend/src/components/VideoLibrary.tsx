import React, { useMemo, useState } from 'react'
import { Play, Search, Sparkles, Youtube, Upload, Trash2, Plus } from 'lucide-react'
import { Project } from '../types'
import { resolveMediaUrl } from '../lib/api'
import { formatTimeShort } from '../lib/subtitleExport'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface VideoLibraryProps {
  projects: Project[]
  activeProjectId: string
  uiLang: UiLang
  isAdmin: boolean
  onSelectVideo: (id: string) => void
  onDeleteVideo: (id: string) => void
  onOpenImport: () => void
}

type FilterType = 'all' | 'youtube' | 'upload' | 'demo'

export const VideoLibrary: React.FC<VideoLibraryProps> = ({
  projects,
  activeProjectId,
  uiLang,
  isAdmin,
  onSelectVideo,
  onDeleteVideo,
  onOpenImport,
}) => {
  const t = TRANSLATIONS[uiLang]
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects.filter((p) => {
      if (filter !== 'all' && p.source_type !== filter) return false
      if (q && !p.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [filter, projects, search])

  const getBadge = (type: Project['source_type']) => {
    if (type === 'youtube') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
          <Youtube className="h-3 w-3" /> YouTube
        </span>
      )
    }
    if (type === 'demo') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
          <Sparkles className="h-3 w-3" /> Demo
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
        <Upload className="h-3 w-3" /> {t.filterUploaded}
      </span>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#09090B] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {/* YouTube-style Filter Chips + Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: t.filterAll },
                { id: 'youtube', label: 'YouTube' },
                { id: 'upload', label: t.filterUploaded },
                { id: 'demo', label: 'Demo' },
              ] as { id: FilterType; label: string }[]
            ).map((chip) => {
              const active = filter === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilter(chip.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#F4F4F5] text-[#09090B]'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#27272A]'
                  }`}
                >
                  {chip.label}
                </button>
              )
            })}
            <span className="ml-2 font-mono text-[11px] tabular-nums text-zinc-500">
              {filtered.length} {t.videosCount}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchVideos}
                className="w-full rounded-xl border border-white/[0.1] bg-[#18181B] py-2 pl-9 pr-3 text-xs text-[#F4F4F5] placeholder-zinc-500 outline-none transition focus:border-indigo-500/70"
              />
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenImport}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.addVideo}</span>
              </button>
            )}
          </div>
        </div>

        {/* Video Card Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#111114]/60 py-16 text-center text-sm text-zinc-500">
            {t.noMatchingVideos}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => {
              const mediaUrl = resolveMediaUrl(p.media_url)
              const isSelected = p.id === activeProjectId
              const totalSentences = p.paragraphs.reduce(
                (acc, para) => acc + para.sentences.length,
                0
              )
              const doneSentences = Object.keys(p.typing_stats || {}).length
              const pct =
                totalSentences > 0
                  ? Math.min(100, Math.round((doneSentences / totalSentences) * 100))
                  : 0
              const dateLabel = p.created_at
                ? new Date(p.created_at).toLocaleDateString(uiLang === 'tr' ? 'tr-TR' : 'en-US')
                : ''

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectVideo(p.id)}
                  className="group flex cursor-pointer flex-col gap-2.5"
                >
                  {/* 16:9 Thumbnail */}
                  <div
                    className={`relative aspect-video w-full overflow-hidden rounded-xl border bg-[#111114] transition-all duration-200 group-hover:rounded-lg ${
                      isSelected
                        ? 'border-indigo-500/60 ring-1 ring-indigo-500/30'
                        : 'border-white/[0.08] group-hover:border-white/[0.2]'
                    }`}
                  >
                    {mediaUrl ? (
                      <video
                        src={`${mediaUrl}#t=2`}
                        preload="metadata"
                        muted
                        playsInline
                        className="pointer-events-none h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#191930] via-[#101018] to-[#1D1530] p-4 text-center">
                        <Sparkles className="mb-2 h-7 w-7 text-indigo-400" />
                        <span className="text-[11px] font-medium text-indigo-200">
                          {t.demoBadge}
                        </span>
                      </div>
                    )}

                    {/* Hover Play Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/35">
                      <div className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-indigo-500/95 text-white opacity-0 shadow-lg transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                        <Play className="ml-0.5 h-5 w-5" />
                      </div>
                    </div>

                    {/* Duration Pill */}
                    {p.duration > 0 && (
                      <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white backdrop-blur-sm">
                        {formatTimeShort(p.duration)}
                      </span>
                    )}

                    {/* Typing Progress Bar */}
                    {pct > 0 && (
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                        <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#F4F4F5] transition-colors group-hover:text-indigo-200">
                        {p.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                        {getBadge(p.source_type)}
                        {dateLabel && <span>{dateLabel}</span>}
                        {pct > 0 && (
                          <span className="font-mono text-emerald-400">%{pct}</span>
                        )}
                      </div>
                    </div>

                    {isAdmin && p.source_type !== 'demo' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDeleteVideo(p.id)
                        }}
                        title={t.deleteProject}
                        className="shrink-0 rounded-lg p-1.5 text-zinc-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
