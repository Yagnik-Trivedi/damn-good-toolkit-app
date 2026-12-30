import { imageTool } from '../../imageTool'
import { choices } from '../../options'
import { crop } from '../../raster'

export default imageTool({
  id: 'crop-ratio',
  name: 'Crop to shape',
  description: 'Crop to a square, 16:9, story or other fixed shape.',
  options: [
    { key: 'ratio', label: 'Shape', type: 'select', default: '1:1', choices: choices('1:1', '4:3', '3:4', '3:2', '2:3', '16:9', '9:16', '4:5') },
  ],
  apply(image, o) {
    const [a, b] = o.ratio.split(':').map(Number)
    const w = Math.max(1, Math.min(image.width, Math.round((image.height * a) / b)))
    const h = Math.max(1, Math.min(image.height, Math.round((image.width * b) / a)))
    return crop(image, (image.width - w) >> 1, (image.height - h) >> 1, w, h)
  },
})
