import { imageTool } from '../../imageTool'
import { remap } from '../../raster'

export default imageTool({
  id: 'rotate',
  name: 'Rotate image',
  description: 'Turn the image by 90, 180 or 270 degrees.',
  options: [
    { key: 'angle', label: 'Turn', type: 'select', default: '90', choices: [{ value: '90', label: 'Right' }, { value: '270', label: 'Left' }, { value: '180', label: 'Upside down' }] },
  ],
  apply(image, o) {
    const { width: w, height: h } = image
    if (o.angle === '180') return remap(image, w, h, (x, y) => [w - 1 - x, h - 1 - y])
    return remap(image, h, w, o.angle === '90' ? (x, y) => [y, h - 1 - x] : (x, y) => [w - 1 - y, x])
  },
})
