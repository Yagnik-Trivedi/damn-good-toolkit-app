import { CanvasSink } from 'mediabunny'
import { parseSpan, timeOptions, VIDEO_INPUTS } from '../../media'
import { rename } from '../../names'
import { choices } from '../../options'
import { type FileData, type Tool, UserError } from '../../types'
import { withVideo } from '../../videoTool'

export default {
  id: 'video-frames',
  name: 'Video to frames',
  description: 'Save a video as images: every frame, or as many per second as you like.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'rate', label: 'Take', type: 'select', default: 'fps', choices: [{ value: 'fps', label: 'Images per second' }, { value: 'every', label: 'Every single frame' }, { value: 'count', label: 'A fixed number' }] },
    { key: 'fps', label: 'Images per second', type: 'number', default: 1, min: 0.01, max: 120, step: 0.01 },
    { key: 'count', label: 'Number of images', type: 'number', default: 10, min: 1, max: 10000 },
    ...timeOptions,
    { key: 'format', label: 'Save as', type: 'select', default: 'jpg', choices: choices('jpg', 'png', 'webp') },
    { key: 'width', label: 'Largest width (0 = original)', type: 'number', default: 0, min: 0, max: 8000, unit: 'px' },
  ],
  run: ([file], o, { progress }) =>
    withVideo(file, async ({ track, width, height, duration }) => {
      const { start, end } = parseSpan(o as never, duration)
      const k = o.width ? Math.min(1, o.width / width) : 1
      const sink = new CanvasSink(track, { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)), fit: 'fill', poolSize: 1 })
      const count = o.rate === 'count' ? o.count : Math.max(1, Math.ceil((end - start) * o.fps - 1e-6))
      const step = o.rate === 'count' ? (end - start) / count : 1 / o.fps
      const first = await track.getFirstTimestamp()
      const times = Array.from({ length: count }, (_, i) => Math.max(first, start + i * step))
      const frames = o.rate === 'every' ? sink.canvases(start, end) : sink.canvasesAtTimestamps(times)
      const out: FileData[] = []
      for await (const frame of frames) {
        if (!frame) continue
        const blob = await (frame.canvas as OffscreenCanvas).convertToBlob({ type: `image/${o.format === 'jpg' ? 'jpeg' : o.format}`, quality: 0.92 })
        out.push({ name: rename(file.name, o.format, `-${String(out.length + 1).padStart(5, '0')}`), bytes: new Uint8Array(await blob.arrayBuffer()) })
        progress((frame.timestamp - start) / (end - start))
      }
      if (!out.length) throw new UserError('No frames were found in that part of the video.')
      return out
    }),
} satisfies Tool
