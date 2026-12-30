import { imageTool } from '../../imageTool'
import { mapColors } from '../../raster'

export default imageTool({
  id: 'posterize',
  name: 'Posterize',
  description: 'Reduce the image to a few flat colours.',
  options: [
    { key: 'levels', label: 'Levels per channel', type: 'number', default: 4, min: 2, max: 16 },
  ],
  apply(image, o) {
    const step = 255 / (o.levels - 1)
    const snap = (v: number) => Math.round(v / step) * step
    return mapColors(image, (r, g, b) => [snap(r), snap(g), snap(b)])
  },
})
