import { imageTool } from '../../imageTool'
import { crop } from '../../raster'

export default imageTool({
  id: 'crop',
  name: 'Crop image',
  description: 'Keep only part of the image.',
  options: [
    { key: 'x', label: 'Left', type: 'number', default: 0, min: 0, max: 100, unit: '%' },
    { key: 'y', label: 'Top', type: 'number', default: 0, min: 0, max: 100, unit: '%' },
    { key: 'width', label: 'Width', type: 'number', default: 100, min: 1, max: 100, unit: '%' },
    { key: 'height', label: 'Height', type: 'number', default: 100, min: 1, max: 100, unit: '%' },
  ],
  apply(image, o) {
    const x = Math.min(image.width - 1, Math.round((image.width * o.x) / 100))
    const y = Math.min(image.height - 1, Math.round((image.height * o.y) / 100))
    const w = Math.max(1, Math.min(image.width - x, Math.round((image.width * o.width) / 100)))
    const h = Math.max(1, Math.min(image.height - y, Math.round((image.height * o.height) / 100)))
    return crop(image, x, y, w, h)
  },
})
