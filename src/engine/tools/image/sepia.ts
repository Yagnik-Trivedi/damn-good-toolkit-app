import { imageTool } from '../../imageTool'
import { mapColors } from '../../raster'

export default imageTool({
  id: 'sepia',
  name: 'Sepia',
  description: 'Give the image a warm, old-photo look.',
  options: [
    { key: 'strength', label: 'Strength', type: 'number', default: 100, min: 0, max: 100, unit: '%' },
  ],
  apply(image, o) {
    const k = o.strength / 100
    return mapColors(image, (r, g, b) => [
      r + k * (0.393 * r + 0.769 * g + 0.189 * b - r),
      g + k * (0.349 * r + 0.686 * g + 0.168 * b - g),
      b + k * (0.272 * r + 0.534 * g + 0.131 * b - b),
    ])
  },
})
