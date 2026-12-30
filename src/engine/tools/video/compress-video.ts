import { Quality } from 'mediabunny'
import { convertMedia, VIDEO_INPUTS } from '../../media'
import { extOf, rename } from '../../names'
import { type Tool, UserError } from '../../types'
import { videoExt, videoFormat, withVideo } from '../../videoTool'

export default {
  id: 'compress-video',
  name: 'Compress video',
  description: 'Make a video smaller by quality, or to fit under a file size.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'quality', label: 'Quality', type: 'select', default: 'medium', choices: [{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low (smallest)' }] },
    { key: 'target', label: 'Target size (0 = off)', type: 'number', default: 0, min: 0, max: 4000, step: 0.5, unit: 'MB' },
    { key: 'height', label: 'Largest size', type: 'select', default: '1080', choices: ['2160', '1080', '720', '480', '360'].map((v) => ({ value: v, label: `${v}p` })) },
    videoFormat,
  ],
  async run([file], o, context) {
    const format = videoExt(file, o.format)
    const original = file.blob?.size ?? file.bytes.length
    const { width, height, duration } = await withVideo(file, async (v) => v)
    const k = Math.min(1, Number(o.height) / Math.min(width, height))
    const even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2)
    const limit = o.target * 1e6
    // Leave 6% for the file's own structure, and give sound a fair share of small budgets.
    let total = limit ? (limit * 8 * 0.94) / duration : 0
    for (let attempt = 0; ; attempt++) {
      const sound = limit ? Math.min(96_000, total * 0.25) : 96_000
      if (limit && total < 40_000) throw new UserError(`${file.name} is too long to fit in ${o.target} MB. Trim it or choose a larger size.`)
      const bytes = await convertMedia(file, format, context, {
        video: { width: even(width), height: even(height), fit: 'fill', forceTranscode: true, quality: new Quality(limit ? { bitrate: Math.round(total - sound) } : o.quality) },
        audio: { quality: new Quality({ bitrate: Math.round(sound) }) },
      })
      // Encoders treat the limit as a hint, so measure and try again when they overshoot.
      if (limit && bytes.length > limit && attempt < 3) {
        total *= (limit / bytes.length) * 0.95
        continue
      }
      if (limit && bytes.length > limit) throw new UserError(`${file.name} could not be made that small. Try a lower size such as 360p.`)
      if (bytes.length >= original && extOf(file.name) === format) return [{ name: file.name, bytes: file.blob ? new Uint8Array(await file.blob.arrayBuffer()) : file.bytes }]
      return [{ name: rename(file.name, format, '-compressed'), bytes }]
    }
  },
} satisfies Tool
