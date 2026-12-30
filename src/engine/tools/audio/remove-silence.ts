import { audioTool } from '../../audioTool'
import { join, loudParts, slice } from '../../pcm'
import { UserError } from '../../types'

export default audioTool({
  id: 'remove-silence',
  name: 'Remove silence',
  description: 'Cut long pauses out of recordings and lectures.',
  options: [
    { key: 'limit', label: 'Count as silence below', type: 'number', default: -40, min: -80, max: -10, unit: 'dB' },
    { key: 'gap', label: 'Only pauses longer than', type: 'number', default: 0.6, min: 0.2, max: 30, step: 0.1, unit: 's' },
  ],
  apply(pcm, o) {
    const parts = loudParts(pcm, o.limit, o.gap)
    if (!parts.length) throw new UserError('The whole recording is silent at this setting.')
    return join(parts.map(([a, b]) => slice(pcm, a, b)))
  },
})
