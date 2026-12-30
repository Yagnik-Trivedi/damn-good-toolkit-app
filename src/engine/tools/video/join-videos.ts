import { CanvasSink } from 'mediabunny'
import { openMedia, type Pcm, readPcm, renderVideo, VIDEO_INPUTS, VIDEO_OUTPUTS, videoTrack } from '../../media'
import { join } from '../../pcm'
import type { Tool } from '../../types'
import { withVideo } from '../../videoTool'

export default {
  id: 'join-videos',
  name: 'Join videos',
  description: 'Put clips one after another. Different sizes are fitted to the first clip.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'all',
  options: [
    { key: 'format', label: 'Save as', type: 'select', default: 'mp4', choices: VIDEO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run(files, o, { progress }) {
    const clips = await Promise.all(files.map((f) => withVideo(f, async ({ input, width, height, duration }) => ({ width, height, duration, pcm: await readPcm(input) }))))
    const total = clips.reduce((n, c) => n + c.duration, 0)
    async function* frames() {
      let offset = 0
      for (const [i, file] of files.entries()) {
        using input = await openMedia(file)
        for await (const f of new CanvasSink(await videoTrack(input, file.name), { poolSize: 2 }).canvases()) {
          yield { image: f.canvas, start: offset + Math.max(0, f.timestamp), duration: f.duration }
          progress((offset + f.timestamp) / total)
        }
        offset += clips[i].duration
      }
    }
    // Each sound is cut or padded to its own clip, so later clips stay in sync.
    const fit = (pcm: Pcm | null, seconds: number): Pcm => {
      const rate = pcm?.sampleRate ?? 48_000
      return { sampleRate: rate, channels: (pcm?.channels ?? [new Float32Array()]).map((c) => {
        const out = new Float32Array(Math.round(seconds * rate))
        out.set(c.subarray(0, out.length))
        return out
      }) }
    }
    const pcm = clips.some((c) => c.pcm) ? join(clips.map((c) => fit(c.pcm, c.duration))) : null
    return [{ name: `joined.${o.format}`, bytes: await renderVideo(o.format, clips[0], frames(), pcm) }]
  },
} satisfies Tool
