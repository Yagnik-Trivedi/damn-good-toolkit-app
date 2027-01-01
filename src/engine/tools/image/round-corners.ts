import { imageTool } from '../../imageTool'
import { roundOff } from '../../raster'

export default imageTool({
  id: 'round-corners',
  name: 'Round corners',
  description: 'Give the image rounded corners or cut it into a circle.',
  options: [
    { key: 'radius', label: 'Roundness', type: 'number', default: 20, min: 1, max: 100, unit: '%' },
  ],
  needsAlpha: true,
  apply: (image, o) => roundOff(image, (Math.min(image.width, image.height) / 2) * (o.radius / 100)),
})
