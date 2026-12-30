import { imageTool } from '../../imageTool'
import { crop } from '../../raster'

export default imageTool({
  id: 'trim',
  name: 'Trim empty edges',
  description: 'Remove plain borders around the image.',
  options: [
    { key: 'tolerance', label: 'Tolerance', type: 'number', default: 5, min: 0, max: 50, unit: '%' },
  ],
  apply(image, o) {
    const { width: w, height: h, data } = image
    const limit = o.tolerance * 2.55
    // The top-left pixel decides what counts as empty.
    const filled = (x: number, y: number) => [0, 1, 2, 3].some((c) => Math.abs(data[(y * w + x) * 4 + c] - data[c]) > limit)
    let [left, top, right, bottom] = [w, h, -1, -1]
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (filled(x, y)) {
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = y
        }
    return right < 0 ? image : crop(image, left, top, right - left + 1, bottom - top + 1)
  },
})
