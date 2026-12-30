import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { choices, parseColor } from '../../options'
import { blank, crop, paste } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'collage',
  name: 'Photo collage',
  description: 'Arrange any number of photos in a neat grid.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    { key: 'columns', label: 'Columns (0 = automatic)', type: 'number', default: 0, min: 0, max: 20 },
    { key: 'cell', label: 'Photo size', type: 'number', default: 500, min: 20, max: 2000, unit: 'px' },
    { key: 'gap', label: 'Gap', type: 'number', default: 12, min: 0, max: 200, unit: 'px' },
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
    { key: 'format', label: 'Save as', type: 'select', default: 'jpg', choices: choices('jpg', 'png', 'webp') },
  ],
  async run(files, { columns, cell, gap, color, format }) {
    const cols = Math.min(files.length, columns || Math.ceil(Math.sqrt(files.length)))
    const rows = Math.ceil(files.length / cols)
    const out = blank(cols * (cell + gap) + gap, rows * (cell + gap) + gap, [...parseColor(color), 255])
    // One at a time, so memory use does not grow with the number of photos.
    for (const [n, file] of files.entries()) {
      const image = await decode(file)
      const k = cell / Math.min(image.width, image.height)
      const fit = await resize(image, Math.max(cell, image.width * k), Math.max(cell, image.height * k))
      const tile = crop(fit, (fit.width - cell) >> 1, (fit.height - cell) >> 1, cell, cell)
      paste(out, tile, gap + (n % cols) * (cell + gap), gap + Math.floor(n / cols) * (cell + gap))
    }
    return [{ name: `collage.${format}`, bytes: await encode(out, format, 90) }]
  },
} satisfies Tool
