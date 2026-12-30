import { imageTool } from '../../imageTool'
import { blur } from '../../blur'

export default imageTool({
  id: 'blur',
  name: 'Blur image',
  description: 'Soften the whole image.',
  options: [
    { key: 'radius', label: 'Strength', type: 'number', default: 5, min: 1, max: 100, unit: 'px' },
  ],
  apply: (image, o) => blur(image, o.radius),
})
