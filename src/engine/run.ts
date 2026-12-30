import { extOf } from './names'
import { checkOptions } from './options'
import { getTool } from './registry'
import { type FileData, type OptionValues, type RunContext, UserError } from './types'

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
  return tool.run(files, checkOptions(tool.options, options), context)
}
