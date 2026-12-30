import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'video-fps',
  name: 'Change frame rate',
  description: 'Set how many pictures are shown each second.',
  options: [
    { key: 'fps', label: 'Frames per second', type: 'number', default: 30, min: 1, max: 120 },
  ],
  plan: (o) => ({ video: { frameRate: o.fps } }),
})
