import { decode, encode, fitSquare, IMAGE_INPUTS } from '../../codecs'
import { encodeIco } from '../../containers'
import type { Bytes, Tool } from '../../types'

export default {
  id: 'favicon',
  name: 'Website icon set',
  description: 'Make every icon a website or web app needs from one image.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [],
  async run([file]) {
    const image = await decode(file)
    const png = async (size: number) => encode(await fitSquare(image, size), 'png')
    const small: { size: number; png: Bytes }[] = []
    for (const size of [16, 32, 48]) small.push({ size, png: await png(size) })
    const html = '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
    return [
      { name: 'favicon.ico', bytes: encodeIco(small) },
      { name: 'apple-touch-icon.png', bytes: await png(180) },
      { name: 'icon-192.png', bytes: await png(192) },
      { name: 'icon-512.png', bytes: await png(512) },
      { name: 'add-to-head.html', bytes: new TextEncoder().encode(html) },
    ]
  },
} satisfies Tool
