import { reverse } from '../../pcm'
import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'reverse-video',
  name: 'Reverse video',
  description: 'Play a video backwards.',
  options: [
    { key: 'sound', label: 'Reverse the sound too', type: 'boolean', default: true },
  ],
  async *frames(sink, _o, { duration }) {
    // Work backwards one second at a time, so long videos do not fill the memory.
    for (let end = duration; end > 0; end -= 1) {
      const from = Math.max(0, end - 1)
      const batch: { image: ImageBitmap; start: number; duration: number }[] = []
      for await (const f of sink.canvases(from, end)) {
        if (f.timestamp < from - 1e-6 && from > 0) continue // belongs to the next batch
        batch.push({ image: await createImageBitmap(f.canvas), start: Math.max(0, duration - f.timestamp - f.duration), duration: f.duration })
      }
      for (const f of batch.reverse()) {
        yield f
        f.image.close()
      }
    }
  },
  sound: (pcm, o) => (o.sound ? reverse(pcm) : null),
})
