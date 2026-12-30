import { erase, eraseOptions } from '../../erase'
import { plain } from '../../raster'
import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'erase-video-mark',
  name: 'Remove watermark from video',
  description: 'Erase a logo or date stamp that stays in one place in your own videos.',
  options: eraseOptions,
  async *frames(sink, o) {
    for await (const f of sink.canvases()) {
      const canvas = f.canvas as OffscreenCanvas
      const ctx = canvas.getContext('2d')!
      const clean = erase(plain(ctx.getImageData(0, 0, canvas.width, canvas.height)), o)
      ctx.putImageData(new ImageData(clean.data, clean.width, clean.height), 0, 0)
      yield { image: canvas, start: Math.max(0, f.timestamp), duration: f.duration }
    }
  },
  sound: (pcm) => pcm,
})
