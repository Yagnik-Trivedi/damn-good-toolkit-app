import { gain } from '../../pcm'
import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'video-volume',
  name: 'Change video volume',
  description: 'Make a video louder or quieter.',
  options: [
    { key: 'volume', label: 'Volume', type: 'number', default: 150, min: 0, max: 500, unit: '%' },
  ],
  async *frames(sink) {
    for await (const f of sink.canvases()) yield { image: f.canvas, start: Math.max(0, f.timestamp), duration: f.duration }
  },
  sound: (pcm, o) => gain(pcm, o.volume / 100),
})
