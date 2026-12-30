import { audioTool } from '../../audioTool'
import { reverse } from '../../pcm'

export default audioTool({
  id: 'reverse-audio',
  name: 'Reverse sound',
  description: 'Play it backwards.',
  apply: (pcm) => reverse(pcm),
})
