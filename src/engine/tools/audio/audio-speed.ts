import { audioTool } from '../../audioTool'
import { resample, stretch } from '../../pcm'

export default audioTool({
  id: 'audio-speed',
  name: 'Change speed',
  description: 'Play faster or slower, keeping the voice natural or shifting its pitch.',
  options: [
    { key: 'speed', label: 'Speed', type: 'number', default: 1.5, min: 0.25, max: 4, step: 0.05, unit: 'x' },
    { key: 'keepPitch', label: 'Keep the voice natural', type: 'boolean', default: true },
  ],
  apply: (pcm, o) => (o.keepPitch ? stretch(pcm, o.speed) : resample(pcm, pcm.sampleRate, o.speed)),
})
