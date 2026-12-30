import { imageTool } from '../../imageTool'

export default imageTool({
  id: 'opacity',
  name: 'Change opacity',
  description: 'Make the whole image see-through.',
  options: [
    { key: 'opacity', label: 'Opacity', type: 'number', default: 50, min: 0, max: 100, unit: '%' },
  ],
  needsAlpha: true,
  apply(image, o) {
    const data = image.data.slice()
    for (let i = 3; i < data.length; i += 4) data[i] = (data[i] * o.opacity) / 100
    return { ...image, data }
  },
})
