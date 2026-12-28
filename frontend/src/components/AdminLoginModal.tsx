import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Shield, Loader2, AlertCircle } from 'lucide-react'
import { loginAdmin } from '../lib/api'
import { TRANSLATIONS, UiLang } from '../lib/i18n'

interface AdminLoginModalProps {
  open: boolean
  uiLang: UiLang
  onClose: () => void
  onSuccess: (username: string) => void
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  uiLang,
  onClose,
  onSuccess,
}) => {
  const t = TRANSLATIONS[uiLang]
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await loginAdmin(username.trim(), password)
      setPassword('')
      onSuccess(data.username)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/[0.1] bg-[#18181B] shadow-2xl shadow-black/80"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#F4F4F5]">{t.adminLogin}</h2>
                  <p className="text-[11px] text-zinc-400">{t.adminModalSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.username}
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-xs text-[#F4F4F5] outline-none focus:border-indigo-500/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.password}
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-xs text-[#F4F4F5] placeholder-zinc-600 outline-none focus:border-indigo-500/70"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !password}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#E2B35A] py-2.5 text-xs font-semibold text-[#0D0E10] transition hover:bg-[#EBC273] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t.loginBtn}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
