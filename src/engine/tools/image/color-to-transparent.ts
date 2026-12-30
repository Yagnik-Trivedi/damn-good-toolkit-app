import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'

export default imageTool({
  id: 'color-to-transparent',
  name: 'Colour to transparent',
  description: 'Make one colour see-through, such as the white around a logo or signature.',
  options: [
    { key: 'color', label: 'Colour to remove', type: 'color', default: '#ffffff' },
    { key: 'tolerance', label: 'Tolerance', type: 'number', default: 12, min: 0, max: 100, unit: '%' },
  ],
  needsAlpha: true,
  apply(image, o) {
    const [r, g, b] = parseColor(o.color)
    const limit = (o.tolerance / 100) * 441.7 // distance from black to white
    const data = image.data.slice()
    for (let i = 0; i < data.length; i += 4) {
      const distance = Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b)
      // Fade between one and two times the limit so edges stay smooth.
      if (distance <= limit) data[i + 3] = 0
      else if (distance < limit * 2) data[i + 3] *= distance / limit - 1
    }
    return { ...image, data }
  },
})
