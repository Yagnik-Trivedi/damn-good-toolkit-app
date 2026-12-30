import { imageTool } from '../../imageTool'
import { toCanvas } from '../../media'
import type { Raster } from '../../types'

export default imageTool({
  id: 'watermark-image',
  name: 'Watermark image',
  description: 'Write your name on photos, once in a corner or repeated all over.',
  options: [
    { key: 'text', label: 'Text', type: 'text', default: '', placeholder: '© Your name', required: true },
    {
      key: 'position', label: 'Position', type: 'select', default: 'bottom-right',
      choices: ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center', 'repeat'].map((v) => ({ value: v, label: v === 'repeat' ? 'All over' : v[0].toUpperCase() + v.slice(1).replace('-', ' ') })),
    },
    { key: 'size', label: 'Size', type: 'number', default: 5, min: 1, max: 40, unit: '%' },
    { key: 'opacity', label: 'Opacity', type: 'number', default: 60, min: 5, max: 100, unit: '%' },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffffff' },
  ],
  apply(image, o) {
    const { width, height } = image
    const canvas = toCanvas(image)
    const ctx = canvas.getContext('2d')!
    const size = Math.max(4, (Math.min(width, height) * o.size) / 100)
    ctx.font = `600 ${size}px system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    ctx.globalAlpha = o.opacity / 100
    ctx.fillStyle = o.color
    ctx.shadowColor = '#0008' // keeps light text readable on light photos
    ctx.shadowBlur = size / 6
    const w = ctx.measureText(o.text).width
    if (o.position === 'repeat') {
      ctx.rotate(-Math.PI / 6)
      const reach = width + height
      for (let y = -reach, row = 0; y < reach; y += size * 4, row++)
        for (let x = -reach + (row % 2) * (w / 2 + size); x < reach; x += w + size * 2) ctx.fillText(o.text, x, y)
    } else {
      const [cx, m] = [o.position === 'center', size]
      ctx.fillText(o.text, cx ? (width - w) / 2 : o.position.endsWith('right') ? width - w - m : m, cx ? height / 2 : o.position.startsWith('top') ? m : height - m)
    }
    return ctx.getImageData(0, 0, width, height) as Raster
  },
})
