import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { flatten } from '../../raster'

export default imageTool({
  id: 'fill-background',
  name: 'Fill transparent background',
  description: 'Put a solid colour behind a transparent image.',
  options: [
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
  ],
  apply: (image, o) => flatten(image, parseColor(o.color)),
})
