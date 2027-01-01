import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { choices, parseColor } from '../../options'
import { blank, crop, paste } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'collage',
  name: 'Photo collage',
  description: 'Arrange any number of photos in one neat picture, without empty spaces.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    {
      key: 'layout', label: 'Layout', type: 'select', default: 'fill',
      choices: [{ value: 'fill', label: 'Fill the frame, no empty spaces' }, { value: 'whole', label: 'Show whole photos, nothing cut off' }, { value: 'squares', label: 'Equal squares' }],
    },
    { key: 'columns', label: 'Photos in a row (0 = automatic)', type: 'number', default: 0, min: 0, max: 20 },
    { key: 'cell', label: 'Photo size', type: 'number', default: 500, min: 20, max: 2000, unit: 'px' },
    { key: 'gap', label: 'Gap', type: 'number', default: 12, min: 0, max: 200, unit: 'px' },
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
    { key: 'format', label: 'Save as', type: 'select', default: 'jpg', choices: choices('jpg', 'png', 'webp') },
  ],
  async run(files, { layout, columns, cell, gap, color, format }) {
    const n = files.length
    const cols = Math.min(n, columns || Math.ceil(Math.sqrt(n)))
    const rows = Math.ceil(n / cols)
    const inside = cols * (cell + gap) - gap
    const boxes: [x: number, y: number, width: number, height: number][] = []
    let y = gap
    if (layout === 'squares') {
      for (let i = 0; i < n; i++) boxes.push([gap + (i % cols) * (cell + gap), gap + Math.floor(i / cols) * (cell + gap), cell, cell])
      y += rows * (cell + gap)
    } else {
      // Every row fills the whole width. Photos are shared out evenly, so a row has at most one more than another.
      const shapes: number[] = []
      if (layout === 'whole') for (const file of files) { const { width, height } = await decode(file); shapes.push(width / height) }
      for (let r = 0; r < rows; r++) {
        const from = Math.floor((n * r) / rows)
        const row = Array.from({ length: Math.floor((n * (r + 1)) / rows) - from }, (_, i) => shapes[from + i] ?? 1)
        const total = row.reduce((a, b) => a + b, 0)
        const space = inside - gap * (row.length - 1)
        const height = layout === 'whole' ? Math.max(1, Math.round(space / total)) : cell
        let done = 0
        row.forEach((shape, i) => {
          const x = Math.round((space * done) / total)
          done += shape
          boxes.push([gap + x + i * gap, y, Math.max(1, Math.round((space * done) / total) - x), height])
        })
        y += height + gap
      }
    }
    const out = blank(inside + gap * 2, y, [...parseColor(color), 255])
    // One at a time, so memory use does not grow with the number of photos.
    for (const [i, file] of files.entries()) {
      const [left, top, w, h] = boxes[i]
      const image = await decode(file)
      const k = Math.max(w / image.width, h / image.height)
      const fit = await resize(image, Math.max(w, image.width * k), Math.max(h, image.height * k))
      paste(out, crop(fit, (fit.width - w) >> 1, (fit.height - h) >> 1, w, h), left, top)
    }
    return [{ name: `collage.${format}`, bytes: await encode(out, format, 90) }]
  },
} satisfies Tool
