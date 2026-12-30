import type { Pcm } from './media'
import { UserError } from './types'

type Channel = Float32Array<ArrayBuffer>

export const mapChannels = (pcm: Pcm, fn: (c: Channel) => Channel): Pcm => ({ ...pcm, channels: pcm.channels.map(fn) })

export const peak = (pcm: Pcm) => pcm.channels.reduce((max, c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), max), 0)

export const slice = (pcm: Pcm, start: number, end: number) => mapChannels(pcm, (c) => c.slice(Math.round(start * pcm.sampleRate), Math.round(end * pcm.sampleRate)))

export const reverse = (pcm: Pcm) => mapChannels(pcm, (c) => c.slice().reverse())

/** Louder or quieter. Anything pushed past full volume is rounded off gently instead of crackling. */
export function gain(pcm: Pcm, factor: number): Pcm {
  const soft = (v: number) => (Math.abs(v) <= 0.9 ? v : Math.sign(v) * (0.9 + 0.1 * Math.tanh((Math.abs(v) - 0.9) / 0.1)))
  return mapChannels(pcm, (c) => (factor <= 1 ? c.map((v) => v * factor) : c.map((v) => soft(v * factor))))
}

/** ponytail: straight-line interpolation, fine for speech and music at normal rates; use a windowed filter for studio quality */
export function resample(pcm: Pcm, sampleRate: number, speed = 1): Pcm {
  const step = (pcm.sampleRate * speed) / sampleRate
  if (step === 1) return pcm
  const channels = pcm.channels.map((c) => {
    const out = new Float32Array(Math.floor(c.length / step))
    for (let i = 0; i < out.length; i++) {
      const at = i * step
      const n = Math.floor(at)
      out[i] = c[n] + ((c[n + 1] ?? c[n]) - c[n]) * (at - n)
    }
    return out
  })
  return { channels, sampleRate }
}

export function setChannels(pcm: Pcm, count: number): Pcm {
  if (pcm.channels.length === count) return pcm
  const mono = pcm.channels.length === 1 ? pcm.channels[0] : pcm.channels[0].map((_, i) => pcm.channels.reduce((sum, c) => sum + c[i], 0) / pcm.channels.length)
  return { ...pcm, channels: Array.from({ length: count }, () => mono) }
}

export function join(parts: Pcm[], gap = 0): Pcm {
  if (!parts.length) throw new UserError('There is no sound to join.')
  const sampleRate = Math.max(...parts.map((p) => p.sampleRate))
  const count = Math.min(2, Math.max(...parts.map((p) => p.channels.length)))
  const ready = parts.map((p) => resample(setChannels(p, count), sampleRate))
  const space = Math.round(gap * sampleRate)
  const total = ready.reduce((n, p) => n + p.channels[0].length + space, -space)
  const channels = Array.from({ length: count }, (_, c) => {
    const out = new Float32Array(total)
    let at = 0
    for (const p of ready) {
      out.set(p.channels[c], at)
      at += p.channels[c].length + space
    }
    return out
  })
  return { channels, sampleRate }
}

/** Changes speed without changing pitch, by overlapping short pieces where the waves line up best. */
export function stretch(pcm: Pcm, speed: number): Pcm {
  if (speed === 1) return pcm
  const size = Math.round(pcm.sampleRate * 0.046) & ~1
  const hop = size / 2
  const seek = Math.round(pcm.sampleRate * 0.012)
  const mono = setChannels(pcm, 1).channels[0]
  const length = Math.floor(mono.length / speed)
  const channels = pcm.channels.map(() => new Float32Array(length + size))
  const fade = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
  let from = 0
  for (let out = 0; out < length; out += hop) {
    if (out) {
      const ideal = Math.round(out * speed)
      const natural = from + hop // what would follow the last piece without a cut
      let best = -Infinity
      for (let shift = -seek; shift <= seek; shift += 4) {
        const at = ideal + shift
        if (at < 0) continue
        let score = 0
        for (let i = 0; i < hop; i += 4) score += (mono[at + i] || 0) * (mono[natural + i] || 0)
        if (score > best) {
          best = score
          from = at
        }
      }
    }
    pcm.channels.forEach((c, n) => {
      for (let i = 0; i < size; i++) channels[n][out + i] += (c[from + i] || 0) * (out === 0 && i < hop ? 1 : fade[i])
    })
  }
  return { ...pcm, channels: channels.map((c) => c.slice(0, length)) }
}

/** Parts louder than the limit, as [start, end] in seconds. Quiet gaps shorter than minGap are kept. */
export function loudParts(pcm: Pcm, limitDb: number, minGap: number, padding = 0.08): [number, number][] {
  const block = Math.round(pcm.sampleRate * 0.02)
  const limit = 10 ** (limitDb / 20)
  const end = pcm.channels[0].length / pcm.sampleRate
  const parts: [number, number][] = []
  for (let i = 0; i < pcm.channels[0].length; i += block) {
    if (!pcm.channels.some((c) => c.subarray(i, i + block).some((v) => Math.abs(v) > limit))) continue
    const [a, b] = [Math.max(0, i / pcm.sampleRate - padding), Math.min(end, (i + block) / pcm.sampleRate + padding)]
    const last = parts.at(-1)
    if (last && a - last[1] < minGap - 2 * padding) last[1] = b
    else parts.push([a, b])
  }
  return parts
}
