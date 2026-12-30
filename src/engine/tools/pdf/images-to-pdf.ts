import { PDFDocument } from 'pdf-lib'
import { decode, encode, IMAGE_INPUTS, resize } from '../../codecs'
import { detect } from '../../detect'
import { jpegOrientation } from '../../exif'
import { rename } from '../../names'
import type { Tool } from '../../types'
import { PAGE_SIZES, pageSizeChoices, savePdf } from '../../pdf'

export default {
  id: 'images-to-pdf',
  name: 'Images to PDF',
  description: 'Put any number of images into one PDF.',
  category: 'pdf',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    { key: 'size', label: 'Page size', type: 'select', default: 'fit', choices: [{ value: 'fit', label: 'Same as image' }, ...pageSizeChoices] },
    { key: 'margin', label: 'Margin', type: 'number', default: 0, min: 0, max: 100, unit: 'pt' },
    { key: 'compress', label: 'Make the file smaller', type: 'boolean', default: false },
    { key: 'longest', label: 'Shrink images to (0 = off)', type: 'number', default: 0, min: 0, max: 10_000, unit: 'px' },
  ],
  async run(files, o) {
    const doc = await PDFDocument.create()
    for (const file of files) {
      const format = detect(file.bytes)
      let image
      if (format === 'jpg' && !o.compress && !o.longest && jpegOrientation(file.bytes) === 1) {
        await decode(file) // makes sure it is not damaged
        image = await doc.embedJpg(file.bytes) // original quality, byte for byte
      } else {
        let pixels = await decode(file)
        const k = o.longest ? Math.min(1, o.longest / Math.max(pixels.width, pixels.height)) : 1
        pixels = await resize(pixels, pixels.width * k, pixels.height * k)
        const photo = o.compress || ['jpg', 'webp', 'avif', 'heic'].includes(format)
        const seeThrough = pixels.data.some((v, i) => i % 4 === 3 && v < 255)
        image = photo && !seeThrough ? await doc.embedJpg(await encode(pixels, 'jpg', o.compress ? 60 : 95)) : await doc.embedPng(await encode(pixels, 'png'))
      }
      const m = o.margin
      // 0.75 turns 96-dpi pixels into points. 14,400 pt is the largest page PDF allows.
      const k = Math.min(0.75, (14_400 - 2 * m) / Math.max(image.width, image.height))
      let [w, h] = [image.width * k + 2 * m, image.height * k + 2 * m]
      if (o.size !== 'fit') {
        const [short, long] = PAGE_SIZES[o.size]
        ;[w, h] = image.width > image.height ? [long, short] : [short, long]
      }
      const fit = Math.min((w - 2 * m) / image.width, (h - 2 * m) / image.height)
      const [iw, ih] = [image.width * fit, image.height * fit]
      doc.addPage([w, h]).drawImage(image, { x: (w - iw) / 2, y: (h - ih) / 2, width: iw, height: ih })
    }
    return [{ name: files.length === 1 ? rename(files[0].name, 'pdf') : 'images.pdf', bytes: await savePdf(doc) }]
  },
} satisfies Tool
