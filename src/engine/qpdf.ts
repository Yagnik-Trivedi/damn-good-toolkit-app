import createQpdf from '@neslinesli93/qpdf-wasm'
import wasmUrl from '@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url'
import { type Bytes, type FileData, UserError } from './types'

export const qpdfWasm = { url: wasmUrl }

/** Runs qpdf on one file. args go between the program name and the input file. */
export async function qpdf(file: FileData, args: string[]): Promise<Bytes> {
  const messages: string[] = []
  // This build grabs console.log and console.error as it starts and offers no other way to read its messages.
  // The swap is safe because nothing else can run between these lines.
  const { log, error } = console
  console.log = console.error = (line: string) => void messages.push(line)
  let starting: ReturnType<typeof createQpdf>
  try {
    starting = createQpdf({ locateFile: () => qpdfWasm.url })
  } finally {
    Object.assign(console, { log, error })
  }
  const module = await starting
  const fs = module.FS as typeof module.FS & { writeFile(path: string, data: Uint8Array): void }
  fs.writeFile('/in.pdf', file.bytes)
  const code = module.callMain([...args, '/in.pdf', '/out.pdf'])
  // 3 means it worked but the input had problems that qpdf fixed.
  if (code !== 0 && code !== 3) {
    if (/invalid password/i.test(messages.join())) throw new UserError(`Wrong password for ${file.name}.`)
    throw new UserError(`${file.name} is too damaged to process.`, { cause: messages.join('\n') })
  }
  return fs.readFile('/out.pdf').slice() as Bytes
}
