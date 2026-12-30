import { imageTool } from '../../imageTool'

export default imageTool({
  id: 'round-corners',
  name: 'Round corners',
  description: 'Give the image rounded corners or cut it into a circle.',
  options: [
    { key: 'radius', label: 'Roundness', type: 'number', default: 20, min: 1, max: 100, unit: '%' },
  ],
  needsAlpha: true,
  apply(image, o) {
    const { width: w, height: h } = image
    const r = (Math.min(w, h) / 2) * (o.radius / 100)
    const data = image.data.slice()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = Math.max(r - x - 0.5, x + 0.5 - (w - r), 0)
        const dy = Math.max(r - y - 0.5, y + 0.5 - (h - r), 0)
        if (dx && dy) data[(y * w + x) * 4 + 3] *= Math.min(1, Math.max(0, r - Math.hypot(dx, dy) + 0.5))
      }
    return { ...image, data }
  },
})
