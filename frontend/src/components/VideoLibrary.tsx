import React, { useMemo, useState } from 'react'
import { Play, Search, Trash2, Plus, Film } from 'lucide-react'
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

  const showHero = !search.trim() && filter === 'all' && filtered.length > 0
  const featured = showHero ? filtered[0] : null
  const gridItems = showHero ? filtered.slice(1) : filtered

  const sourceLabel = (type: Project['source_type']) => {
    if (type === 'youtube') return 'YouTube'
    if (type === 'demo') return 'Demo'
    return t.filterUploaded
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0D0E10] px-5 py-7 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-[1360px] space-y-8">
        {/* Featured Screening Hero */}
        {featured && (
          <section
            onClick={() => onSelectVideo(featured.id)}
            className="group grid cursor-pointer gap-6 border-b border-[rgba(236,234,228,0.09)] pb-8 lg:grid-cols-[58%_1fr] lg:items-end lg:gap-10"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-[rgba(236,234,228,0.12)] bg-[#141518]">
              {resolveMediaUrl(featured.media_url) ? (
                <video
                  src={`${resolveMediaUrl(featured.media_url)}#t=2`}
                  preload="metadata"
                  muted
                  playsInline
                  className="pointer-events-none h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#141518] text-[#94918A]">
                  <Film className="mb-2 h-8 w-8 stroke-[1.5]" />
                  <span className="text-xs">{t.demoBadge}</span>
                </div>
              )}
              {featured.duration > 0 && (
                <span className="absolute bottom-3 right-3 rounded bg-[#0D0E10]/85 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#ECEAE4]">
                  {formatTimeShort(featured.duration)}
                </span>
              )}
            </div>

            <div className="flex flex-col items-start justify-end space-y-4">
              <div className="flex items-center gap-3 text-xs text-[#94918A]">
                <span>{sourceLabel(featured.source_type)}</span>
                {featured.duration > 0 && (
                  <span className="font-mono tabular-nums">{formatTimeShort(featured.duration)}</span>
                )}
              </div>

              <h1 className="max-w-xl font-display text-3xl font-medium leading-[1.15] tracking-tight text-[#ECEAE4] sm:text-4xl">
                {featured.title}
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-[#94918A]">
                {uiLang === 'tr'
                  ? 'Sahneyi dinleyerek satır satır yaz. Altyazılar yazma pratiği boyunca gizli kalır.'
                  : 'Listen and type the scene line by line. Subtitles stay hidden while you practice.'}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectVideo(featured.id)
                }}
                className="mt-1 inline-flex items-center gap-2 rounded-md bg-[#E2B35A] px-5 py-2.5 text-sm font-semibold text-[#0D0E10] transition-colors hover:bg-[#EBC273]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{uiLang === 'tr' ? 'Pratiğe başla' : 'Start practice'}</span>
              </button>
            </div>
          </section>
        )}

        {/* Filter Bar & Search */}
        <div className="flex flex-wrap items-center justify-between gap-4">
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
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#ECEAE4] text-[#0D0E10]'
                      : 'border border-[rgba(236,234,228,0.09)] bg-[#141518] text-[#94918A] hover:text-[#ECEAE4]'
                  }`}
                >
                  {chip.label}
                </button>
              )
            })}
            <span className="ml-2 font-mono text-xs tabular-nums text-[#94918A]">
              {filtered.length} {t.videosCount}
            </span>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94918A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchVideos}
                className="w-full rounded-md border border-[rgba(236,234,228,0.12)] bg-[#141518] py-2 pl-9 pr-3 text-xs text-[#ECEAE4] placeholder-[#94918A] outline-none transition focus:border-[#E2B35A]"
              />
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#E2B35A] px-3.5 py-2 text-xs font-semibold text-[#0D0E10] transition hover:bg-[#EBC273]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.addVideo}</span>
              </button>
            )}
          </div>
        </div>

        {/* Cinema Frame Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-md border border-dashed border-[rgba(236,234,228,0.12)] bg-[#141518] py-16 text-center text-sm text-[#94918A]">
            {t.noMatchingVideos}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {gridItems.map((p) => {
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
                  <div
                    className={`relative aspect-video w-full overflow-hidden rounded-md border bg-[#141518] transition-colors ${
                      isSelected
                        ? 'border-[#E2B35A]/70'
                        : 'border-[rgba(236,234,228,0.09)] group-hover:border-[rgba(236,234,228,0.28)]'
                    }`}
                  >
                    {mediaUrl ? (
                      <video
                        src={`${mediaUrl}#t=2`}
                        preload="metadata"
                        muted
                        playsInline
                        className="pointer-events-none h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#141518] text-[#94918A]">
                        <Film className="mb-1.5 h-6 w-6 stroke-[1.5]" />
                        <span className="text-[11px]">{t.demoBadge}</span>
                      </div>
                    )}

                    {/* Duration */}
                    {p.duration > 0 && (
                      <span className="absolute bottom-2 right-2 rounded bg-[#0D0E10]/85 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#ECEAE4]">
                        {formatTimeShort(p.duration)}
                      </span>
                    )}

                    {/* Thin gold progress rule */}
                    {pct > 0 && (
                      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#ECEAE4]/15">
                        <div className="h-full bg-[#E2B35A]" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h3 className="line-clamp-2 text-[14px] font-medium leading-snug text-[#ECEAE4] transition-colors group-hover:text-[#E2B35A]">
                        {p.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#94918A]">
                        <span>{sourceLabel(p.source_type)}</span>
                        {dateLabel && <span>{dateLabel}</span>}
                        {pct > 0 && (
                          <span className="font-mono text-[#5EC28B]">%{pct}</span>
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
                        className="shrink-0 rounded p-1.5 text-[#94918A] opacity-0 transition hover:bg-[#E06C65]/15 hover:text-[#E06C65] group-hover:opacity-100"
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
