import { imageTool } from '../../imageTool'
import { blur } from '../../blur'

export default imageTool({
  id: 'sharpen',
  name: 'Sharpen image',
  description: 'Make edges crisper.',
  options: [
    { key: 'amount', label: 'Amount', type: 'number', default: 60, min: 1, max: 300, unit: '%' },
    { key: 'radius', label: 'Radius', type: 'number', default: 1, min: 1, max: 10, unit: 'px' },
  ],
  apply(image, o) {
    const soft = blur(image, o.radius).data
    const data = image.data.map((v, i) => (i % 4 === 3 ? v : v + ((v - soft[i]) * o.amount) / 100))
    return { ...image, data }
  },
})
