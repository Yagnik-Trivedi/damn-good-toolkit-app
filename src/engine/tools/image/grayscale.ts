import { imageTool } from '../../imageTool'
import { luma, mapColors } from '../../raster'

export default imageTool({
  id: 'grayscale',
  name: 'Black and white',
  description: 'Remove all colour.',
  apply: (image) =>
    mapColors(image, (r, g, b) => {
      const v = luma(r, g, b)
      return [v, v, v]
    }),
})
