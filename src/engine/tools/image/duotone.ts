import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { luma, mapColors } from '../../raster'

export default imageTool({
  id: 'duotone',
  name: 'Two-colour effect',
  description: 'Map dark areas to one colour and light areas to another.',
  options: [
    { key: 'dark', label: 'Dark colour', type: 'color', default: '#1b1464' },
    { key: 'light', label: 'Light colour', type: 'color', default: '#ffd966' },
  ],
  apply(image, o) {
    const dark = parseColor(o.dark)
    const light = parseColor(o.light)
    return mapColors(image, (r, g, b) => {
      const k = luma(r, g, b) / 255
      return [0, 1, 2].map((c) => dark[c] + (light[c] - dark[c]) * k) as [number, number, number]
    })
  },
})
