import { audioTool } from '../../audioTool'
import { gain } from '../../pcm'

export default audioTool({
  id: 'audio-volume',
  name: 'Change volume',
  description: 'Make sound louder or quieter.',
  options: [
    { key: 'volume', label: 'Volume', type: 'number', default: 150, min: 0, max: 500, unit: '%' },
  ],
  apply: (pcm, o) => gain(pcm, o.volume / 100),
})
