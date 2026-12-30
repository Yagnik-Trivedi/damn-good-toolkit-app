import { CanvasSink } from 'mediabunny'
import { encodeGif, type GifFrame } from '../../gif'
import { parseSpan, timeOptions, VIDEO_INPUTS } from '../../media'
import { rename } from '../../names'
import { type Raster, type Tool, UserError } from '../../types'
import { withVideo } from '../../videoTool'

export default {
  id: 'video-to-gif',
  name: 'Video to GIF',
  description: 'Turn a short part of a video into a GIF.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    ...timeOptions,
    { key: 'fps', label: 'Frames per second', type: 'number', default: 10, min: 1, max: 30 },
    { key: 'width', label: 'Largest width', type: 'number', default: 480, min: 50, max: 1200, unit: 'px' },
  ],
  run: ([file], o, { progress }) =>
    withVideo(file, async ({ track, width, height, duration }) => {
      const { start, end } = parseSpan(o as never, duration)
      const count = Math.max(1, Math.round((end - start) * o.fps))
      // ponytail: frames stay in memory until the end; encode as they arrive if longer GIFs are wanted
      if (count > 600) throw new UserError(`That would be ${count} frames. Choose a shorter part or fewer frames per second (600 at most).`)
      const k = Math.min(1, o.width / width)
      const sink = new CanvasSink(track, { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)), fit: 'fill', poolSize: 1 })
      const first = await track.getFirstTimestamp()
      const frames: GifFrame[] = []
      for await (const f of sink.canvasesAtTimestamps(Array.from({ length: count }, (_, i) => Math.max(first, start + i / o.fps)))) {
        if (!f) continue
        const canvas = f.canvas as OffscreenCanvas
        frames.push({ image: canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height) as Raster, delay: 1000 / o.fps })
        progress((frames.length / count) * 0.7)
      }
      return [{ name: rename(file.name, 'gif'), bytes: encodeGif(frames) }]
    }),
} satisfies Tool
