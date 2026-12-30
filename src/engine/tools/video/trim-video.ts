import { parseSpan, timeOptions } from '../../media'
import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'trim-video',
  name: 'Trim video',
  description: 'Keep only the part between two times.',
  options: [
    ...timeOptions,
  ],
  plan: (o, { duration }) => ({ trim: parseSpan(o as never, duration) }),
})
