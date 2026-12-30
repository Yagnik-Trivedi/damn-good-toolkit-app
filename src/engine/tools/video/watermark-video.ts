import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'watermark-video',
  name: 'Watermark video',
  description: 'Write your name or handle on a video.',
  options: [
    { key: 'text', label: 'Text', type: 'text', default: '', placeholder: '@yourname', required: true },
    { key: 'position', label: 'Position', type: 'select', default: 'bottom-right', choices: ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1).replace('-', ' ') })) },
    { key: 'size', label: 'Size', type: 'number', default: 5, min: 1, max: 30, unit: '%' },
    { key: 'opacity', label: 'Opacity', type: 'number', default: 70, min: 5, max: 100, unit: '%' },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffffff' },
  ],
  async *frames(sink, o, { width, height }) {
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')!
    const size = (Math.min(width, height) * o.size) / 100
    ctx.font = `600 ${size}px system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    const [w, m] = [ctx.measureText(o.text).width, size]
    const x = o.position === 'center' ? (width - w) / 2 : o.position.endsWith('right') ? width - w - m : m
    const y = o.position === 'center' ? height / 2 : o.position.startsWith('top') ? m : height - m
    for await (const f of sink.canvases()) {
      ctx.shadowColor = 'transparent'
      ctx.globalAlpha = 1
      ctx.drawImage(f.canvas, 0, 0, width, height)
      ctx.globalAlpha = o.opacity / 100
      ctx.shadowColor = '#0008' // keeps light text readable on light video
      ctx.shadowBlur = size / 6
      ctx.fillStyle = o.color
      ctx.fillText(o.text, x, y)
      yield { image: canvas, start: Math.max(0, f.timestamp), duration: f.duration }
    }
  },
  sound: (pcm) => pcm,
})
