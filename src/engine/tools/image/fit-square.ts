import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { blank, paste } from '../../raster'

export default imageTool({
  id: 'fit-square',
  name: 'Fit into a square',
  description: 'Add space so the whole image fits a square, without cropping.',
  options: [
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
  ],
  apply(image, o) {
    const size = Math.max(image.width, image.height)
    return paste(blank(size, size, [...parseColor(o.color), 255]), image, (size - image.width) >> 1, (size - image.height) >> 1)
  },
})
