import { videoTool } from '../../videoTool'

export default videoTool({
  id: 'crop-video',
  name: 'Crop video',
  description: 'Keep only part of the picture.',
  options: [
    { key: 'x', label: 'Left', type: 'number', default: 0, min: 0, max: 95, unit: '%' },
    { key: 'y', label: 'Top', type: 'number', default: 0, min: 0, max: 95, unit: '%' },
    { key: 'width', label: 'Width', type: 'number', default: 100, min: 5, max: 100, unit: '%' },
    { key: 'height', label: 'Height', type: 'number', default: 100, min: 5, max: 100, unit: '%' },
  ],
  plan(o, { width: w, height: h }) {
    const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2)
    const left = Math.round((w * o.x) / 100)
    const top = Math.round((h * o.y) / 100)
    return { video: { crop: { left, top, width: even(Math.min(w - left, (w * o.width) / 100)), height: even(Math.min(h - top, (h * o.height) / 100)) } } }
  },
})
