import { audioTool } from '../../audioTool'
import { mapChannels } from '../../pcm'

export default audioTool({
  id: 'fade-audio',
  name: 'Fade in and out',
  description: 'Start and finish smoothly.',
  options: [
    { key: 'fadeIn', label: 'Fade in', type: 'number', default: 2, min: 0, max: 60, step: 0.1, unit: 's' },
    { key: 'fadeOut', label: 'Fade out', type: 'number', default: 2, min: 0, max: 60, step: 0.1, unit: 's' },
  ],
  apply(pcm, o) {
    const [a, b] = [o.fadeIn * pcm.sampleRate, o.fadeOut * pcm.sampleRate]
    return mapChannels(pcm, (c) => c.map((v, i) => v * Math.min(1, a ? i / a : 1, b ? (c.length - 1 - i) / b : 1)))
  },
})
