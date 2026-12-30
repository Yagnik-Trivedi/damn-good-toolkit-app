import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'mute-video',
  name: 'Remove sound',
  description: 'Save the video without any sound.',
  plan: () => ({ audio: { discard: true } }),
})
