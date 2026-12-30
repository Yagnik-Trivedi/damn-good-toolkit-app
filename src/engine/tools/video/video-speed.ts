import { stretch } from '../../pcm'
import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'video-speed',
  name: 'Speed up or slow down',
  description: 'Make a timelapse or slow motion.',
  options: [
    { key: 'speed', label: 'Speed', type: 'number', default: 2, min: 0.1, max: 20, step: 0.1, unit: 'x' },
    { key: 'sound', label: 'Keep sound', type: 'boolean', default: true },
  ],
  async *frames(sink, o, { duration }) {
    // Never go above 60 frames per second: extra frames only make the file bigger.
    let next = 0
    for await (const f of sink.canvases(0, duration)) {
      const start = Math.max(0, f.timestamp) / o.speed
      if (start < next - 1e-4) continue
      const length = Math.max(f.duration / o.speed, 1 / 60)
      yield { image: f.canvas, start, duration: length }
      next = start + (f.duration / o.speed < 1 / 60 ? length : 0)
    }
  },
  sound: (pcm, o) => (o.sound ? stretch(pcm, o.speed) : null),
})
