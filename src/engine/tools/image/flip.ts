import { imageTool } from '../../imageTool'
import { choices } from '../../options'
import { remap } from '../../raster'

export default imageTool({
  id: 'flip',
  name: 'Flip image',
  description: 'Mirror the image sideways or upside down.',
  options: [
    { key: 'direction', label: 'Direction', type: 'select', default: 'horizontal', choices: choices('horizontal', 'vertical') },
  ],
  apply(image, o) {
    const { width: w, height: h } = image
    return remap(image, w, h, o.direction === 'horizontal' ? (x, y) => [w - 1 - x, y] : (x, y) => [x, h - 1 - y])
  },
})
