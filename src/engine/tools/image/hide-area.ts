import { imageTool } from '../../imageTool'
import { blank, paste } from '../../raster'

export default imageTool({
  id: 'hide-area',
  name: 'Hide part of an image',
  description: 'Cover a face, number plate or private text. The original pixels are removed.',
  options: [
    { key: 'style', label: 'Cover with', type: 'select', default: 'solid', choices: [{ value: 'solid', label: 'Solid black (safest)' }, { value: 'pixels', label: 'Large pixels' }] },
    { key: 'x', label: 'Left', type: 'number', default: 25, min: 0, max: 100, unit: '%' },
    { key: 'y', label: 'Top', type: 'number', default: 25, min: 0, max: 100, unit: '%' },
    { key: 'width', label: 'Width', type: 'number', default: 50, min: 1, max: 100, unit: '%' },
    { key: 'height', label: 'Height', type: 'number', default: 50, min: 1, max: 100, unit: '%' },
  ],
  apply(image, o) {
    const { width: W, height: H } = image
    const x0 = Math.floor((W * o.x) / 100)
    const y0 = Math.floor((H * o.y) / 100)
    const x1 = Math.min(W, Math.ceil((W * (o.x + o.width)) / 100))
    const y1 = Math.min(H, Math.ceil((H * (o.y + o.height)) / 100))
    if (x1 <= x0 || y1 <= y0) return image
    if (o.style === 'solid') return paste({ ...image, data: image.data.slice() }, blank(x1 - x0, y1 - y0, [0, 0, 0, 255]), x0, y0)
    const size = Math.max(8, Math.ceil(Math.max(x1 - x0, y1 - y0) / 8))
    const data = image.data.slice()
    for (let by = y0; by < y1; by += size)
      for (let bx = x0; bx < x1; bx += size) {
        const sum = [0, 0, 0, 0]
        let n = 0
        const each = (fn: (i: number) => void) => {
          for (let y = by; y < Math.min(by + size, y1); y++) for (let x = bx; x < Math.min(bx + size, x1); x++) fn((y * W + x) * 4)
        }
        each((i) => (n++, sum.forEach((_, c) => (sum[c] += image.data[i + c]))))
        each((i) => sum.forEach((v, c) => (data[i + c] = v / n)))
      }
    return { ...image, data }
  },
})
