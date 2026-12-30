import { audioTool } from '../../audioTool'
import { setChannels } from '../../pcm'

export default audioTool({
  id: 'audio-channels',
  name: 'Mono or stereo',
  description: 'Mix down to one channel, or fix sound that plays on one side only.',
  options: [
    { key: 'to', label: 'Make it', type: 'select', default: 'mono', choices: [{ value: 'mono', label: 'Mono' }, { value: 'stereo', label: 'Stereo' }, { value: 'left', label: 'Left side on both' }, { value: 'right', label: 'Right side on both' }] },
  ],
  apply(pcm, o) {
    if (o.to === 'mono') return setChannels(pcm, 1)
    if (o.to === 'stereo') return setChannels(pcm, 2)
    const side = pcm.channels[o.to === 'left' ? 0 : 1] ?? pcm.channels[0]
    return { ...pcm, channels: [side, side] }
  },
})
