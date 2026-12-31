import { PDFName, PDFNumber, PDFRawStream } from 'pdf-lib'
import { encode, resize } from '../../codecs'
import { rename } from '../../names'
import { findImages, plainPixels } from '../../pdfImages'
import { qpdf } from '../../qpdf'
import type { Raster, Tool } from '../../types'
import { loadPdf, savePdf } from '../../pdf'

export default {
  id: 'compress-pdf',
  name: 'Compress PDF',
  description: 'Shrink a PDF by lowering the size and quality of its photos. Text stays sharp.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'quality', label: 'Photo quality', type: 'number', default: 60, min: 10, max: 95 },
    { key: 'longest', label: 'Largest photo side', type: 'number', default: 1800, min: 200, max: 10_000, unit: 'px' },
  ],
  async run([file], o, { progress }) {
    const doc = await loadPdf(file)
    const all = [...findImages(doc)]
    for (const [i, found] of all.entries()) {
      const { ref, stream, filter, channels } = found
      progress(i / all.length)
      // Decode arrays and masks change how colours are read, so leave those images alone.
      if (!channels || ['Decode', 'Mask'].some((k) => stream.dict.has(PDFName.of(k)))) continue
      const { default: decode } = await import('@jsquash/jpeg/decode.js')
      let image: Raster | null
      try {
        image = filter === '/DCTDecode' ? ((await decode(stream.contents.slice().buffer as ArrayBuffer)) as Raster) : plainPixels(found)
      } catch {
        continue // keep an image we cannot read exactly as it is
      }
      if (!image) continue
      const k = Math.min(1, o.longest / Math.max(image.width, image.height))
      image = await resize(image, image.width * k, image.height * k)
      const jpg = await encode(image, 'jpg', o.quality)
      if (jpg.length >= stream.contents.length) continue
      const dict = stream.dict.clone(doc.context)
      const set = (key: string, value: number | PDFName) => dict.set(PDFName.of(key), typeof value === 'number' ? PDFNumber.of(value) : value)
      set('Width', image.width)
      set('Height', image.height)
      set('BitsPerComponent', 8)
      set('ColorSpace', PDFName.of('DeviceRGB'))
      set('Length', jpg.length)
      set('Filter', PDFName.of('DCTDecode'))
      dict.delete(PDFName.of('DecodeParms'))
      doc.context.assign(ref, PDFRawStream.of(dict, jpg))
    }
    const bytes = await qpdf({ name: file.name, bytes: await savePdf(doc) }, ['--object-streams=generate', '--recompress-flate', '--compression-level=9'])
    return bytes.length < file.bytes.length ? [{ name: rename(file.name, 'pdf', '-compressed'), bytes }] : [file]
  },
} satisfies Tool
