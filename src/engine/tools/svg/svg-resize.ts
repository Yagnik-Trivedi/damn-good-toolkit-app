import { rename } from '../../names'
import { editRoot, getAttr, readSvg, setAttr, toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

export default {
  id: 'svg-resize',
  name: 'Resize SVG',
  description: 'Set the width and height, adding a viewBox when it is missing so it scales properly.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [{ key: 'width', label: 'Width', type: 'number', default: 512, min: 1, max: 100_000, unit: 'px' }],
  async run([file], o) {
    const svg = editRoot(readSvg(file), (tag) => {
      const box = getAttr(tag, 'viewBox') ?? `0 0 ${parseFloat(getAttr(tag, 'width') ?? '')} ${parseFloat(getAttr(tag, 'height') ?? '')}`
      const [, , w, h] = box.trim().split(/[\s,]+/).map(Number)
      if (!(w > 0 && h > 0)) throw new UserError(`${file.name} does not say how big it is.`)
      const height = String(+((o.width * h) / w).toFixed(3))
      return setAttr(setAttr(setAttr(tag, 'viewBox', box), 'width', String(o.width)), 'height', height)
    })
    return [{ name: rename(file.name, 'svg', `-${o.width}`), bytes: toBytes(svg) }]
  },
} satisfies Tool
