import { imageTool } from '../../imageTool'
import { mapColors } from '../../raster'

export default imageTool({
  id: 'invert',
  name: 'Invert colours',
  description: 'Turn the image into its negative.',
  apply: (image) => mapColors(image, (r, g, b) => [255 - r, 255 - g, 255 - b]),
})
