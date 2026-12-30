import { decodePDFRawStream, PDFName } from 'pdf-lib'
import { encode } from '../../codecs'
import { rename } from '../../names'
import { findImages } from '../../pdfImages'
import { blank } from '../../raster'
import { type Bytes, type FileData, type Tool, UserError } from '../../types'
import { loadPdf } from '../../pdf'

export default {
  id: 'extract-images',
  name: 'Extract images from PDF',
  description: 'Save the pictures inside a PDF at their original quality.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [],
  async run([file]) {
    const doc = await loadPdf(file)
    const out: FileData[] = []
    let skipped = 0
    const add = (bytes: Bytes, ext: string) => out.push({ name: rename(file.name, ext, `-image-${out.length + 1}`), bytes })
    for (const { stream, width, height, filter, channels } of findImages(doc)) {
      if (filter === '/DCTDecode') add(stream.contents.slice() as Bytes, 'jpg')
      else if (filter === '/JPXDecode') add(stream.contents.slice() as Bytes, 'jp2')
      else {
        const raw = filter === '/FlateDecode' && channels && !stream.dict.has(PDFName.of('DecodeParms')) ? decodePDFRawStream(stream).decode() : undefined
        // ponytail: plain 8-bit pictures only; palettes, masks and fax scans are counted as skipped
        if (raw?.length !== width * height * channels || !raw.length) {
          skipped++
          continue
        }
        const image = blank(width, height, [0, 0, 0, 255])
        for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) image.data[i * 4 + c] = raw[i * channels + (channels === 3 ? c : 0)]
        add(await encode(image, 'png'), 'png')
      }
    }
    if (!out.length) throw new UserError(skipped ? `${file.name} only has images in a format that cannot be extracted yet. Try "PDF to images".` : `${file.name} has no images in it.`)
    return out
  },
} satisfies Tool
