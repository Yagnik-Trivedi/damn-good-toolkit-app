import { rename } from '../../names'
import { editRoot, getAttr, readSvg, setAttr, toBytes } from '../../svg'
import type { Tool } from '../../types'

export default {
  id: 'svg-recolor',
  name: 'Recolour SVG icon',
  description: 'Paint a whole icon in one colour, or let it follow the text colour of a web page.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [
    { key: 'color', label: 'Colour', type: 'color', default: '#111111' },
    { key: 'current', label: 'Use text colour (currentColor)', type: 'boolean', default: false },
  ],
  async run([file], o) {
    const color = o.current ? 'currentColor' : o.color
    const swap = (value: string) => (/^\s*(none|transparent|inherit|url\()/i.test(value) ? value : color)
    let svg = readSvg(file)
      .replace(/(\s(?:fill|stroke|stop-color)\s*=\s*)(["'])(.*?)\2/gi, (_, key, q, v) => key + q + swap(v) + q)
      .replace(/([;{"'\s](?:fill|stroke|stop-color)\s*:\s*)([^;}"']+)/gi, (_, key, v) => key + swap(v))
    // Shapes without a fill are black by default, so set one for them to inherit.
    svg = editRoot(svg, (tag) => (getAttr(tag, 'fill') ? tag : setAttr(tag, 'fill', color)))
    return [{ name: rename(file.name, 'svg', '-recolored'), bytes: toBytes(svg) }]
  },
} satisfies Tool
