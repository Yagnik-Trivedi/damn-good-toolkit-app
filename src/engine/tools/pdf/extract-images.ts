import { encode } from '../../codecs'
import { rename } from '../../names'
import { findImages, plainPixels } from '../../pdfImages'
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
    for (const found of findImages(doc)) {
      const { stream, filter } = found
      if (filter === '/DCTDecode') add(stream.contents.slice() as Bytes, 'jpg')
      else if (filter === '/JPXDecode') add(stream.contents.slice() as Bytes, 'jp2')
      else {
        const image = plainPixels(found)
        if (image) add(await encode(image, 'png'), 'png')
        else skipped++
      }
    }
    if (!out.length) throw new UserError(skipped ? `${file.name} only has images in a format that cannot be extracted yet. Try "PDF to images".` : `${file.name} has no images in it.`)
    return out
  },
} satisfies Tool
