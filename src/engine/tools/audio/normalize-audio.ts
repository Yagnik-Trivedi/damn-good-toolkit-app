import { audioTool } from '../../audioTool'
import { gain } from '../../pcm'

export default audioTool({
  id: 'normalize-audio',
  name: 'Even out loudness',
  description: 'Bring quiet recordings up to a comfortable level.',
  options: [
    { key: 'target', label: 'Average level', type: 'number', default: -16, min: -40, max: -6, unit: 'dB' },
  ],
  apply(pcm, o) {
    // Ignore silence, so pauses do not make speech too loud.
    let [sum, count] = [0, 0]
    for (const c of pcm.channels) for (const v of c) if (Math.abs(v) > 0.003) [sum, count] = [sum + v * v, count + 1]
    return count ? gain(pcm, 10 ** (o.target / 20) / Math.sqrt(sum / count)) : pcm
  },
})
