export class GameAudio {
  private ctx: AudioContext | null = null
  muted = false

  setMuted(muted: boolean): void {
    this.muted = muted
  }

  private ensure(): AudioContext | null {
    if (this.muted) return null
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      this.ctx = new Ctor()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain = 0.05, slide = 0): void {
    const ctx = this.ensure()
    if (!ctx) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur)
    amp.gain.setValueAtTime(gain, ctx.currentTime)
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
    osc.connect(amp)
    amp.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + dur)
  }

  shoot(): void { this.tone(620, 0.06, 'square', 0.03, -180) }
  hit(): void { this.tone(240, 0.05, 'triangle', 0.035, -80) }
  boom(): void { this.tone(90, 0.18, 'sawtooth', 0.05, -40) }
  freeze(): void { this.tone(880, 0.16, 'sine', 0.04, 220) }
  shock(): void { this.tone(420, 0.12, 'square', 0.04, 300) }
  level(): void { this.tone(520, 0.18, 'triangle', 0.05, 260) }
  place(): void { this.tone(340, 0.1, 'triangle', 0.04, 80) }
  win(): void { this.tone(480, 0.28, 'sine', 0.05, 240) }
  lose(): void { this.tone(180, 0.3, 'sawtooth', 0.05, -80) }
  ui(): void { this.tone(500, 0.05, 'sine', 0.03) }
}
