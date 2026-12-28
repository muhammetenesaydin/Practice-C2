import React, { useMemo, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Repeat,
  Keyboard,
  Sparkles,
  Subtitles,
  ArrowLeft,
} from 'lucide-react'
import { Project, Sentence } from '../types'
import { formatTimeShort } from '../lib/subtitleExport'
import { resolveMediaUrl } from '../lib/api'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface VideoPlayerPanelProps {
  project: Project
  projects?: Project[]
  uiLang?: UiLang
  videoRef: React.RefObject<HTMLVideoElement>
  currentTime: number
  duration: number
  isPlaying: boolean
  playbackRate: number
  loopSentence: boolean
  activeSentence: Sentence | null
  hideSubtitles?: boolean
  hasPrevSentence: boolean
  hasNextSentence: boolean
  onBackToLibrary?: () => void
  onSelectVideo?: (id: string) => void
  onTogglePlay: () => void
  onSeek: (time: number) => void
  onSeekRelative: (delta: number) => void
  onPrevSentence: () => void
  onNextSentence: () => void
  onRestartSentence: () => void
  onSetPlaybackRate: (rate: number) => void
  onToggleLoop: () => void
  onStartTypingActive: () => void
  onTimeUpdate: (time: number) => void
  onLoadedMetadata: (dur: number) => void
  onEnded: () => void
}

const RATES = [0.5, 0.75, 1, 1.25, 1.5]

export const VideoPlayerPanel: React.FC<VideoPlayerPanelProps> = ({
  project,
  projects = [],
  uiLang = 'tr',
  videoRef,
  currentTime,
  duration,
  isPlaying,
  playbackRate,
  loopSentence,
  activeSentence,
  hideSubtitles = false,
  hasPrevSentence,
  hasNextSentence,
  onBackToLibrary,
  onSelectVideo,
  onTogglePlay,
  onSeek,
  onSeekRelative,
  onPrevSentence,
  onNextSentence,
  onRestartSentence,
  onSetPlaybackRate,
  onToggleLoop,
  onStartTypingActive,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
}) => {
  const t = TRANSLATIONS[uiLang]
  const [showCaptions, setShowCaptions] = useState(false)
  const sentences = useMemo(
    () => project.paragraphs.flatMap((p) => p.sentences),
    [project.paragraphs]
  )
  const otherVideos = useMemo(
    () => projects.filter((p) => p.id !== project.id),
    [projects, project.id]
  )

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onSeek(ratio * duration)
  }

  return (
    <aside className="flex flex-col gap-4 border-b border-white/[0.08] bg-[#111114]/60 p-4 lg:h-full lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-5">
      {/* Back to Library + Title */}
      {onBackToLibrary && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToLibrary}</span>
          </button>
          <span className="truncate text-xs font-medium text-zinc-400">{project.title}</span>
        </div>
      )}

      {/* Video / Simulated Demo Stage */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0E] shadow-xl shadow-black/40">
        {project.media_url ? (
          <video
            ref={videoRef}
            src={resolveMediaUrl(project.media_url) || undefined}
            className="h-full w-full object-contain"
            onClick={onTogglePlay}
            onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => onLoadedMetadata(e.currentTarget.duration)}
            onEnded={onEnded}
            playsInline
          />
        ) : (
          <div
            onClick={onTogglePlay}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center bg-gradient-to-br from-[#111118] via-[#0C0C10] to-[#13121E] px-6 text-center"
          >
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300">
              <Sparkles className="h-3 w-3" />
              İnteraktif Demo Modu
            </div>
            <p className="max-w-md text-sm font-medium leading-relaxed text-[#E4E4E7] sm:text-base">
              {hideSubtitles
                ? 'Yazma pratiği aktif — dinleyerek boşlukları doldurun.'
                : activeSentence
                ? activeSentence.text
                : 'Oynat tuşuna basarak senkron akışı veya yazma pratiğini test edin.'}
            </p>
            <p className="mt-3 text-[11px] text-zinc-500">
              Kendi videonuzu eklemek için sağ üstteki “+ Video Ekle” butonunu kullanın
            </p>
          </div>
        )}

        {/* Optional Subtitle Overlay (hidden by default & always hidden during typing practice) */}
        {showCaptions && !hideSubtitles && project.media_url && activeSentence && (
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
            <div className="max-w-[92%] rounded-lg bg-black/70 px-3 py-1.5 text-center text-xs font-medium text-[#F4F4F5] backdrop-blur-md">
              {activeSentence.text}
            </div>
          </div>
        )}
      </div>

      {/* Custom Controls Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/90 p-3.5">
        {/* Interactive Timeline with sentence markers */}
        <div
          onClick={handleBarClick}
          className="group relative flex h-5 cursor-pointer items-center"
        >
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08] transition-all group-hover:h-2">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-indigo-500"
              style={{ width: `${progressPct}%` }}
            />
            {duration > 0 &&
              sentences.map((s) => (
                <div
                  key={s.id}
                  className="absolute inset-y-0 w-px bg-white/25"
                  style={{ left: `${(s.start / duration) * 100}%` }}
                />
              ))}
          </div>
          <div
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full bg-[#F4F4F5] shadow-md transition-transform group-hover:scale-110"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Transport Controls */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              onClick={onPrevSentence}
              disabled={!hasPrevSentence}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
              title="Önceki Cümle"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onSeekRelative(-5)}
              className="flex h-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 font-mono text-[10px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.08]"
              title="5 sn geri (cümleyi değiştirmez)"
            >
              -5s
            </button>
            <button
              onClick={onTogglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-sm shadow-indigo-500/30 transition-all hover:bg-indigo-400 active:scale-95"
              title={isPlaying ? 'Duraklat' : 'Oynat'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              onClick={() => onSeekRelative(5)}
              className="flex h-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 font-mono text-[10px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.08]"
              title="5 sn ileri (cümleyi değiştirmez)"
            >
              +5s
            </button>
            <button
              onClick={onNextSentence}
              disabled={!hasNextSentence}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
              title="Sonraki Cümle"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onRestartSentence}
              disabled={!activeSentence}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-500/10 text-indigo-300 transition-colors hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-35"
              title="Cümleyi Yeniden Başlat"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <span className="ml-2 font-mono text-xs tabular-nums text-zinc-400">
              <span className="text-[#F4F4F5]">{formatTimeShort(currentTime)}</span> /{' '}
              {formatTimeShort(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* CC Toggle */}
            <button
              onClick={() => setShowCaptions((v) => !v)}
              disabled={hideSubtitles}
              title={
                hideSubtitles
                  ? 'Yazma pratiği sırasında altyazı kapalıdır'
                  : showCaptions
                  ? 'Video içi altyazıyı gizle'
                  : 'Video içi altyazıyı göster'
              }
              className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                showCaptions && !hideSubtitles
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span>CC</span>
            </button>

            {/* Loop Sentence */}
            <button
              onClick={onToggleLoop}
              title="Aktif Cümleyi Döngüye Al (Loop)"
              className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                loopSentence
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                  : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Loop</span>
            </button>

            {/* Playback Speed */}
            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#111114] p-0.5">
              {RATES.map((r) => (
                <button
                  key={r}
                  onClick={() => onSetPlaybackRate(r)}
                  className={`rounded-md px-1.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                    playbackRate === r
                      ? 'bg-[#222226] text-[#F4F4F5]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Sentence Summary Card */}
      {activeSentence && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#18181B]/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] tabular-nums text-indigo-300">
              {formatTimeShort(activeSentence.start)} — {formatTimeShort(activeSentence.end)}
            </span>
            {!hideSubtitles && (
              <button
                onClick={onStartTypingActive}
                className="flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300 transition-colors hover:bg-indigo-500/20"
              >
                <Keyboard className="h-3 w-3" />
                Bu Cümleyi Çalış
              </button>
            )}
          </div>
          {hideSubtitles ? (
            <p className="text-xs text-zinc-500">
              {t.subsHiddenNote}
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-[#E4E4E7]">{activeSentence.text}</p>
          )}
        </div>
      )}

      {/* Up Next (YouTube-style quick switcher) */}
      {otherVideos.length > 0 && onSelectVideo && (
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {t.upNext}
          </div>
          <div className="space-y-2">
            {otherVideos.map((v) => {
              const thumbUrl = resolveMediaUrl(v.media_url)
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVideo(v.id)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-[#18181B]/50 p-2 text-left transition-colors hover:border-white/[0.14] hover:bg-[#18181B]"
                >
                  <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-[#0B0B0E]">
                    {thumbUrl ? (
                      <video
                        src={`${thumbUrl}#t=2`}
                        preload="metadata"
                        muted
                        playsInline
                        className="pointer-events-none h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#191930] to-[#1D1530]">
                        <Sparkles className="h-4 w-4 text-indigo-400" />
                      </div>
                    )}
                    {v.duration > 0 && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 font-mono text-[9px] font-semibold tabular-nums text-white">
                        {formatTimeShort(v.duration)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-medium text-[#E4E4E7] transition-colors group-hover:text-indigo-200">
                      {v.title}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-500">
                      {v.source_type}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </aside>
  )
}
