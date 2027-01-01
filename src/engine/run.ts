import { moves } from './codecs'
import { detect } from './detect'
import { extOf, shortName } from './names'
import { checkOptions } from './options'
import { getTool } from './registry'
import { type Bytes, type FileData, type OptionValues, type RunContext, UserError } from './types'

const STILL = /^(jpg|png|webp|avif|gif|bmp|tiff|ico)$/

/** Validates the request, then runs the tool. */
export async function runTool(id: string, files: FileData[], options?: OptionValues, context: RunContext = { progress() {} }): Promise<FileData[]> {
  const tool = getTool(id)
  if (!tool) throw new UserError(`Unknown tool: ${id}`)
  if (!files.length) throw new UserError('Choose at least one file.')
  if (tool.mode === 'each' && files.length > 1) throw new Error(`${id} takes one file per run`)
  for (const f of files) {
    if (!(f.blob?.size ?? f.bytes.length)) throw new UserError(`${f.name} is empty.`)
    if (!tool.accept.includes(extOf(f.name))) throw new UserError(`${tool.name} does not accept ${f.name}.`)
  }
  const out = (await tool.run(files, checkOptions(tool.options, options), context)).map((f) => (shortName(f.name) === f.name ? f : { ...f, name: shortName(f.name) }))
  const half = tool.category === 'image' ? files.find((f) => halfPhoto(f.bytes)) : undefined
  const still = tool.category === 'image' && tool.mode === 'each' && out.length === 1 && STILL.test(detect(out[0].bytes)) && moves(files[0].bytes) && !moves(out[0].bytes)
  if (still) return [{ ...out[0], note: [out[0].note, 'Only the first picture of the movement was kept. To keep it moving, save as GIF or WebP.'].filter(Boolean).join(' ') }]
  return half ? out.map((f) => ({ ...f, note: `${half.name} looks half downloaded, so its lower part may be missing. Try to get the photo again.` })) : out
}

/** A JPG whose picture starts but never ends. */
function halfPhoto(b: Bytes): boolean {
  if (b[0] !== 0xff || b[1] !== 0xd8) return false
  let i = b.length - 2
  while (i > 0 && !(b[i] === 0xff && (b[i + 1] === 0xd9 || b[i + 1] === 0xda))) i--
  return b[i + 1] === 0xda
}
