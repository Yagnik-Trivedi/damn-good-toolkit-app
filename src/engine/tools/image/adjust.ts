import { imageTool } from '../../imageTool'
import { luma, mapColors } from '../../raster'

export default imageTool({
  id: 'adjust',
  name: 'Adjust light and colour',
  description: 'Change brightness, contrast, saturation and gamma.',
  options: [
    { key: 'brightness', label: 'Brightness', type: 'number', default: 0, min: -100, max: 100 },
    { key: 'contrast', label: 'Contrast', type: 'number', default: 0, min: -100, max: 100 },
    { key: 'saturation', label: 'Saturation', type: 'number', default: 0, min: -100, max: 100 },
    { key: 'gamma', label: 'Gamma', type: 'number', default: 1, min: 0.1, max: 5, step: 0.1 },
  ],
  apply(image, o) {
    const contrast = o.contrast < 0 ? 1 + o.contrast / 100 : 1 + (o.contrast / 100) * 3
    const saturation = o.saturation < 0 ? 1 + o.saturation / 100 : 1 + (o.saturation / 100) * 2
    const curve = Array.from({ length: 256 }, (_, v) => {
      const lit = (v / 255 - 0.5) * contrast + 0.5 + o.brightness / 100
      return 255 * Math.min(1, Math.max(0, lit)) ** (1 / o.gamma)
    })
    return mapColors(image, (r, g, b) => {
      const [x, y, z] = [curve[r], curve[g], curve[b]]
      const v = luma(x, y, z)
      return [v + (x - v) * saturation, v + (y - v) * saturation, v + (z - v) * saturation]
    })
  },
})
