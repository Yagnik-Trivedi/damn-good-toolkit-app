import { decode, IMAGE_INPUTS, resize } from '../../codecs'
import { rename } from '../../names'
import { languageOption, withReader } from '../../ocr'
import { flatten } from '../../raster'
import { toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

export default {
  id: 'image-to-text',
  name: 'Image to text',
  description: 'Read the words in a photo, screenshot or scan. Works in 20 languages.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'each',
  options: [
    languageOption,
  ],
  async run([file], o, { progress }) {
    let image = await decode(file)
    // Small text reads much better when enlarged first.
    const k = Math.min(3, 1600 / Math.max(image.width, image.height))
    if (k > 1) image = await resize(image, image.width * k, image.height * k)
    const { text } = await withReader(o.language, progress, (read) => read(flatten(image), 150))
    if (!text) throw new UserError(`No words were found in ${file.name}. Check the language, or try a sharper picture.`)
    return [{ name: rename(file.name, 'txt'), bytes: toBytes(text + '\n') }]
  },
} satisfies Tool
