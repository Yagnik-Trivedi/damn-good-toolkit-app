import { loadPcm } from '../src/engine/audioTool'
import { type Pcm, writePcm } from '../src/engine/media'
import { runTool } from '../src/engine/run'
import type { FileData, OptionValues } from '../src/engine/types'

/** A steady note. */
export function tone(seconds: number, hz = 440, volume = 0.5, channels = 1, sampleRate = 16_000): Pcm {
  const data = Float32Array.from({ length: Math.round(seconds * sampleRate) }, (_, i) => volume * Math.sin((2 * Math.PI * hz * i) / sampleRate))
  return { channels: Array.from({ length: channels }, () => data), sampleRate }
}

export const wav = async (pcm: Pcm, name = 'a.wav'): Promise<FileData> => ({ name, bytes: await writePcm(pcm, 'wav') })

/** Runs an audio tool and reads the result back. */
export const listen = async (id: string, pcm: Pcm, options?: OptionValues) => loadPcm((await runTool(id, [await wav(pcm)], options))[0])

/** Loudest sample between two times. */
export const level = (pcm: Pcm, from: number, to: number, channel = 0) =>
  pcm.channels[channel].slice(Math.round(from * pcm.sampleRate), Math.round(to * pcm.sampleRate)).reduce((m, v) => Math.max(m, Math.abs(v)), 0)

/** Counts wave cycles per second. */
export function pitch({ channels: [c], sampleRate }: Pcm): number {
  let crossings = 0
  for (let i = 1; i < c.length; i++) if (c[i - 1] < 0 && c[i] >= 0) crossings++
  return (crossings * sampleRate) / c.length
}
