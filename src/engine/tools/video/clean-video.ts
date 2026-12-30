import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'clean-video',
  name: 'Remove hidden data',
  description: 'Delete location, device, dates and other details from a video. Picture and sound are not touched.',
  plan: () => ({ tags: {} }),
})
