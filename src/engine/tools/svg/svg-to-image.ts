import { encode } from '../../codecs'
import { rename } from '../../names'
import { choices } from '../../options'
import { rasterizeSvg } from '../../resvg'
import { readSvg } from '../../svg'
import type { Tool } from '../../types'

export default {
  id: 'svg-to-image',
  name: 'SVG to image',
  description: 'Save an SVG as PNG, JPG, WebP or AVIF at any size, always sharp.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [
    { key: 'format', label: 'Save as', type: 'select', default: 'png', choices: choices('png', 'jpg', 'webp', 'avif') },
    { key: 'width', label: 'Width', type: 'number', default: 1024, min: 1, max: 10_000, unit: 'px' },
  ],
  async run([file], o) {
    readSvg(file)
    return [{ name: rename(file.name, o.format), bytes: await encode(await rasterizeSvg(file.bytes, o.width), o.format, 92) }]
  },
} satisfies Tool
