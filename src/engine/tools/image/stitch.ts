import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { choices, parseColor } from '../../options'
import { blank, paste } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'stitch',
  name: 'Join images',
  description: 'Join screenshots or photos into one long image.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    { key: 'direction', label: 'Direction', type: 'select', default: 'vertical', choices: choices('vertical', 'horizontal') },
    { key: 'gap', label: 'Gap', type: 'number', default: 0, min: 0, max: 500, unit: 'px' },
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
    { key: 'format', label: 'Save as', type: 'select', default: 'png', choices: choices('png', 'jpg', 'webp') },
  ],
  async run(files, o) {
    const down = o.direction === 'vertical'
    let images = await Promise.all(files.map(decode))
    // Match the smallest side so nothing is enlarged.
    const side = Math.min(...images.map((i) => (down ? i.width : i.height)))
    images = await Promise.all(images.map((i) => (down ? resize(i, side, (i.height * side) / i.width) : resize(i, (i.width * side) / i.height, side))))
    const length = images.reduce((n, i) => n + (down ? i.height : i.width) + o.gap, -o.gap)
    const out = down ? blank(side, length, [...parseColor(o.color), 255]) : blank(length, side, [...parseColor(o.color), 255])
    let at = 0
    for (const i of images) {
      paste(out, i, down ? 0 : at, down ? at : 0)
      at += (down ? i.height : i.width) + o.gap
    }
    return [{ name: `joined.${o.format}`, bytes: await encode(out, o.format, 90) }]
  },
} satisfies Tool
