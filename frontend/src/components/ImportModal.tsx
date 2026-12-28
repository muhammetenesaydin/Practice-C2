import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, UploadCloud, Globe, Loader2, CheckCircle2, AlertCircle, FileVideo } from 'lucide-react'
import { JobStatus, Project } from '../types'
import { fetchProject, importMediaUrl, pollJob, uploadVideoFile } from '../lib/api'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface ImportModalProps {
  open: boolean
  uiLang: UiLang
  onClose: () => void
  onImported: (project: Project) => void
}

export const ImportModal: React.FC<ImportModalProps> = ({ open, uiLang, onClose, onImported }) => {
  const t = TRANSLATIONS[uiLang]
  const [mode, setMode] = useState<'url' | 'upload'>('url')
  const [language, setLanguage] = useState<'auto' | 'en' | 'de'>('auto')
  const [mediaUrl, setMediaUrl] = useState('')
  const [customTitle, setCustomTitle] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [job, setJob] = useState<JobStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pollRef = useRef<number | null>(null)

  const clearPoll = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  useEffect(() => {
    return () => clearPoll()
  }, [])

  const resetState = () => {
    clearPoll()
    setJob(null)
    setError(null)
    setSubmitting(false)
    setSelectedFile(null)
    setMediaUrl('')
    setCustomTitle('')
  }

  const handleClose = () => {
    if (submitting && job && job.status !== 'error' && job.status !== 'completed') return
    resetState()
    onClose()
  }

  const startPolling = (jobId: string) => {
    clearPoll()
    pollRef.current = window.setInterval(async () => {
      try {
        const status = await pollJob(jobId)
        setJob(status)
        if (status.status === 'completed' && status.project_id) {
          clearPoll()
          const proj = await fetchProject(status.project_id)
          setSubmitting(false)
          setTimeout(() => {
            onImported(proj)
            resetState()
            onClose()
          }, 400)
        } else if (status.status === 'error') {
          clearPoll()
          setSubmitting(false)
          setError(status.error || status.message || 'İşlem başarısız oldu.')
        }
      } catch (err) {
        clearPoll()
        setSubmitting(false)
        setError(err instanceof Error ? err.message : 'Sunucu bağlantısı koptu.')
      }
    }, 900)
  }

  const handleUploadSubmit = async () => {
    if (!selectedFile) return
    setError(null)
    setSubmitting(true)
    try {
      const initialJob = await uploadVideoFile(selectedFile, language)
      setJob(initialJob)
      startPolling(initialJob.job_id)
    } catch (err) {
      setSubmitting(false)
      setError(err instanceof Error ? err.message : 'Dosya yüklenemedi.')
    }
  }

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mediaUrl.trim()) return
    setError(null)
    setSubmitting(true)
    try {
      const initialJob = await importMediaUrl(mediaUrl.trim(), language, customTitle)
      setJob(initialJob)
      startPolling(initialJob.job_id)
    } catch (err) {
      setSubmitting(false)
      setError(err instanceof Error ? err.message : 'Bağlantı işlenemedi.')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) setSelectedFile(file)
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.1] bg-[#18181B] shadow-2xl shadow-black/80"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F4F5]">{t.importTitle}</h2>
                <p className="mt-0.5 text-xs text-zinc-400">{t.importSubtitle}</p>
              </div>
              <button
                onClick={handleClose}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#111114] p-1">
                <button
                  disabled={submitting}
                  onClick={() => {
                    setMode('url')
                    setError(null)
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-all ${
                    mode === 'url'
                      ? 'bg-[#222226] text-[#F4F4F5] shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {t.importTabUrl}
                </button>
                <button
                  disabled={submitting}
                  onClick={() => {
                    setMode('upload')
                    setError(null)
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-all ${
                    mode === 'upload'
                      ? 'bg-[#222226] text-[#F4F4F5] shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {t.importTabUpload}
                </button>
              </div>

              {/* Language Selector */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-zinc-400">{t.videoLang}</span>
                <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111114] p-0.5">
                  {(
                    [
                      { id: 'auto', label: t.langAuto },
                      { id: 'en', label: t.langEn },
                      { id: 'de', label: t.langDe },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => setLanguage(opt.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        language === opt.id
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-5">
              {mode === 'url' ? (
                <form onSubmit={handleUrlSubmit} className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      {t.urlLabel}
                    </label>
                    <input
                      type="url"
                      required
                      disabled={submitting}
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://www.ted.com/talks/...  veya  https://.../video.mp4"
                      className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3.5 py-2.5 text-xs text-[#F4F4F5] placeholder-zinc-500 outline-none transition-colors focus:border-indigo-500/70"
                    />
                    <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                      {t.urlHint}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-400">
                      {t.customTitleLabel}
                    </label>
                    <input
                      type="text"
                      disabled={submitting}
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder={t.customTitlePlaceholder}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3.5 py-2 text-xs text-[#F4F4F5] placeholder-zinc-600 outline-none transition-colors focus:border-indigo-500/70"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['.mp4 / .mp3', 'TED.com', 'Vimeo', 'Dailymotion', 'Podcast', 'YouTube'].map(
                      (tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-400"
                        >
                          {tag}
                        </span>
                      )
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!mediaUrl.trim() || submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#E2B35A] py-2.5 text-xs font-semibold text-[#0D0E10] transition-colors hover:bg-[#EBC273] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" />
                    )}
                    {t.fetchUrlBtn}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOver(true)
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => !submitting && fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
                      dragOver
                        ? 'border-indigo-400 bg-indigo-500/10'
                        : 'border-white/[0.15] bg-[#111114] hover:border-white/[0.25] hover:bg-[#141418]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mp4,.webm,.mov,.mkv,.m4a,.mp3,.wav"
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    />
                    {selectedFile ? (
                      <>
                        <FileVideo className="mb-2 h-8 w-8 text-indigo-400" />
                        <p className="text-xs font-medium text-[#F4F4F5]">{selectedFile.name}</p>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="mb-2 h-8 w-8 text-zinc-500" />
                        <p className="text-xs font-medium text-zinc-300">{t.dropTitle}</p>
                        <p className="mt-1 text-[11px] text-zinc-500">{t.dropSub}</p>
                      </>
                    )}
                  </div>

                  <button
                    disabled={!selectedFile || submitting}
                    onClick={handleUploadSubmit}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#E2B35A] py-2.5 text-xs font-semibold text-[#0D0E10] transition-colors hover:bg-[#EBC273] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    {t.uploadBtn}
                  </button>
                </div>
              )}

              {/* Live Job Progress */}
              {job && (
                <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#111114] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-medium text-zinc-200">
                      {job.status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : job.status === 'error' ? (
                        <AlertCircle className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                      )}
                      <span>{job.message}</span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                      {job.progress}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        job.status === 'error'
                          ? 'bg-rose-500'
                          : job.status === 'completed'
                          ? 'bg-emerald-500'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${Math.max(4, job.progress)}%` }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
