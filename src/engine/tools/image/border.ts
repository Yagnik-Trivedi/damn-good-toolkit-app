import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { blank, paste } from '../../raster'

export default imageTool({
  id: 'border',
  name: 'Add border',
  description: 'Add a solid frame around the image.',
  options: [
    { key: 'size', label: 'Thickness', type: 'number', default: 20, min: 1, max: 2000, unit: 'px' },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffffff' },
  ],
  apply: (image, o) => paste(blank(image.width + o.size * 2, image.height + o.size * 2, [...parseColor(o.color), 255]), image, o.size, o.size),
})
