import { imageTool } from '../../imageTool'

export default imageTool({
  id: 'vignette',
  name: 'Vignette',
  description: 'Darken the corners to draw attention to the middle.',
  options: [
    { key: 'strength', label: 'Strength', type: 'number', default: 50, min: 1, max: 100, unit: '%' },
  ],
  apply(image, o) {
    const { width: w, height: h } = image
    const data = image.data.slice()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5) * Math.SQRT2 // 0 in the middle, 1 in a corner
        const k = 1 - (o.strength / 100) * d ** 3
        for (let c = 0; c < 3; c++) data[(y * w + x) * 4 + c] *= k
      }
    return { ...image, data }
  },
})
