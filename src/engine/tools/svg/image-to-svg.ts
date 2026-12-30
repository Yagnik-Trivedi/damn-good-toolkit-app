import tracer from 'imagetracerjs'
import { decode, IMAGE_INPUTS, resize } from '../../codecs'
import { rename } from '../../names'
import { toBytes } from '../../svg'
import type { Tool } from '../../types'

export default {
  id: 'image-to-svg',
  name: 'Image to SVG',
  description: 'Trace a logo, icon or drawing into scalable shapes. Photos become stylised.',
  category: 'svg',
  accept: IMAGE_INPUTS.filter((f) => f !== 'svg'),
  mode: 'each',
  options: [
    { key: 'colors', label: 'Colours', type: 'number', default: 8, min: 2, max: 64 },
    { key: 'smooth', label: 'Smoothness', type: 'number', default: 1, min: 0.1, max: 10, step: 0.1 },
    { key: 'speckles', label: 'Ignore specks smaller than', type: 'number', default: 8, min: 0, max: 200, unit: 'px' },
    { key: 'detail', label: 'Tracing size', type: 'number', default: 800, min: 50, max: 2000, unit: 'px' },
  ],
  async run([file], o) {
    const image = await decode(file)
    const k = Math.min(1, o.detail / Math.max(image.width, image.height))
    const small = await resize(image, image.width * k, image.height * k)
    const svg = tracer.imagedataToSVG(small, {
      numberofcolors: o.colors, ltres: o.smooth, qtres: o.smooth, pathomit: o.speckles, colorsampling: 2, viewbox: true, desc: false,
    })
    return [{ name: rename(file.name, 'svg'), bytes: toBytes(svg) }]
  },
} satisfies Tool
