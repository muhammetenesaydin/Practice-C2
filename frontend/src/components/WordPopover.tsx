import React, { useState, useEffect, useRef } from 'react'
import { Check, Trash2, X } from 'lucide-react'

interface WordPopoverProps {
  word: string
  normalizedKey: string
  initialNote: string
  position: { x: number; y: number }
  onSave: (key: string, note: string) => void
  onDelete: (key: string) => void
  onClose: () => void
}

export const WordPopover: React.FC<WordPopoverProps> = ({
  word,
  normalizedKey,
  initialNote,
  position,
  onSave,
  onDelete,
  onClose,
}) => {
  const [note, setNote] = useState(initialNote)
  const inputRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEsc)
    }
  }, [onClose])

  const left = Math.min(Math.max(12, position.x - 130), window.innerWidth - 280)
  const top = Math.min(Math.max(12, position.y + 10), window.innerHeight - 160)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = note.trim()
    if (trimmed) {
      onSave(normalizedKey, trimmed)
    } else if (initialNote) {
      onDelete(normalizedKey)
    }
    onClose()
  }

  return (
    <div
      ref={popoverRef}
      style={{ left, top }}
      className="fixed z-50 w-64 rounded-xl border border-white/[0.14] bg-[#18181B] p-3 shadow-2xl shadow-black/75"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="truncate font-mono text-xs font-semibold text-amber-300">
          {word}
        </span>
        <button
          onClick={onClose}
          className="rounded p-0.5 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          ref={inputRef}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Türkçe anlam / not ekle..."
          className="w-full rounded-lg border border-white/[0.1] bg-[#111114] px-2.5 py-1.5 text-xs text-[#F4F4F5] placeholder-zinc-500 outline-none focus:border-amber-400/60"
        />
        <div className="flex items-center justify-between">
          {initialNote ? (
            <button
              type="button"
              onClick={() => {
                onDelete(normalizedKey)
                onClose()
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-rose-400 transition-colors hover:bg-rose-500/10"
            >
              <Trash2 className="h-3 w-3" />
              Sil
            </button>
          ) : (
            <span className="text-[10px] text-zinc-500">Enter ile kaydet</span>
          )}
          <button
            type="submit"
            className="flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-300 transition-colors hover:bg-amber-500/30"
          >
            <Check className="h-3 w-3" />
            Kaydet
          </button>
        </div>
      </form>
    </div>
  )
}
