import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'resize-video',
  name: 'Resize video',
  description: 'Make a video 1080p, 720p or any other height.',
  options: [
    { key: 'height', label: 'Height', type: 'select', default: '720', choices: ['2160', '1440', '1080', '720', '480', '360', '240'].map((v) => ({ value: v, label: `${v}p` })) },
  ],
  plan(o, { width, height }) {
    // "720p" describes the short side, so phone videos keep their shape too.
    const k = Number(o.height) / Math.min(width, height)
    const even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2)
    return { video: { width: even(width), height: even(height), fit: 'fill' } }
  },
})
