import { optimize } from 'svgo/browser'
import { rename } from '../../names'
import { readSvg, toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

export default {
  id: 'svg-minify',
  name: 'Compress SVG',
  description: 'Remove editor leftovers and shorten paths without changing how it looks.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [
    { key: 'precision', label: 'Decimal places', type: 'number', default: 3, min: 0, max: 8 },
    { key: 'pretty', label: 'Keep it readable', type: 'boolean', default: false },
  ],
  async run([file], o) {
    const svg = readSvg(file)
    try {
      const { data } = optimize(svg, { multipass: true, floatPrecision: o.precision, js2svg: { pretty: o.pretty } })
      return [{ name: rename(file.name, 'svg', '-min'), bytes: toBytes(data) }]
    } catch (e) {
      throw new UserError(`${file.name} is not valid SVG.`, { cause: e })
    }
  },
} satisfies Tool
