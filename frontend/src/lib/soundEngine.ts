/**
 * Web Audio API synthesized mechanical keyboard & feedback sounds.
 * Zero external audio files required.
 */
class SoundEngine {
  private ctx: AudioContext | null = null
  private muted = false

  private ensureContext(): AudioContext | null {
    if (this.muted) return null
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public setMuted(muted: boolean) {
    this.muted = muted
  }

  public isMuted(): boolean {
    return this.muted
  }

  /** Soft, short mechanical tick/click on correct keystroke */
  public playTick() {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    // Subtle body resonance
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520 + Math.random() * 60, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.032)

    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.04)

    // Tiny filtered click transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.012)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(2200, now)
    filter.Q.setValueAtTime(1.4, now)

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.055, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015)

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(now)
  }

  /** Muted low-frequency thud on blocked wrong keystroke */
  public playThud() {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(135, now)
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.09)

    gain.gain.setValueAtTime(0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.1)
  }

  /** Soft crystalline chime on hint reveal */
  public playChime() {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(784, now) // G5
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.09) // C6

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.065, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.24)
  }

  /** Warm subtle chord when finishing a sentence */
  public playSuccess() {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const freqs = [523.25, 659.25, 783.99] // C5, E5, G5

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, now + idx * 0.055)

      gain.gain.setValueAtTime(0.001, now + idx * 0.055)
      gain.gain.linearRampToValueAtTime(0.05, now + idx * 0.055 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.36)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.055)
      osc.stop(now + idx * 0.055 + 0.38)
    })
  }
}

export const soundEngine = new SoundEngine()
