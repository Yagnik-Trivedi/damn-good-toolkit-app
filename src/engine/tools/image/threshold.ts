import { imageTool } from '../../imageTool'
import { luma, mapColors } from '../../raster'

export default imageTool({
  id: 'threshold',
  name: 'Pure black and white',
  description: 'Make every pixel black or white. Good for scans and stamps.',
  options: [
    { key: 'level', label: 'Cut-off', type: 'number', default: 128, min: 0, max: 255 },
  ],
  apply: (image, o) =>
    mapColors(image, (r, g, b) => {
      const v = luma(r, g, b) >= o.level ? 255 : 0
      return [v, v, v]
    }),
})
