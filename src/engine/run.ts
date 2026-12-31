import { extOf } from './names'
import { checkOptions } from './options'
import { getTool } from './registry'
import { type Bytes, type FileData, type OptionValues, type RunContext, UserError } from './types'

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
  const out = await tool.run(files, checkOptions(tool.options, options), context)
  const half = tool.category === 'image' ? files.find((f) => halfPhoto(f.bytes)) : undefined
  return half ? out.map((f) => ({ ...f, note: `${half.name} looks half downloaded, so its lower part may be missing. Try to get the photo again.` })) : out
}

/** A JPG whose picture starts but never ends. */
function halfPhoto(b: Bytes): boolean {
  if (b[0] !== 0xff || b[1] !== 0xd8) return false
  let i = b.length - 2
  while (i > 0 && !(b[i] === 0xff && (b[i + 1] === 0xd9 || b[i + 1] === 0xda))) i--
  return b[i + 1] === 0xda
}
