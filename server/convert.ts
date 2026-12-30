// Office files and web pages become PDFs in Gotenberg, a separate container without internet access.
import type { IncomingMessage } from 'node:http'
import { LinkError } from './fetch.ts'

const MAX_UPLOAD = 50_000_000
const OFFICE = /\.(docx?|odt|rtf|xlsx?|ods|csv|pptx?|odp)$/i

export async function readBody(req: IncomingMessage): Promise<Buffer<ArrayBuffer>> {
  const tooLarge = new LinkError('That file is larger than 50 MB.', 413)
  if (Number(req.headers['content-length'] ?? 0) > MAX_UPLOAD) throw tooLarge
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    if ((size += chunk.length) > MAX_UPLOAD) throw tooLarge
    chunks.push(chunk)
  }
  if (!size) throw new LinkError('That file is empty.')
  return Buffer.concat(chunks)
}

async function convert(base: string | undefined, path: string, form: FormData, problem: string, signal: AbortSignal): Promise<Buffer> {
  if (!base) throw new LinkError('This tool is not available right now.', 503)
  const response = await fetch(`${base}/forms/${path}`, { method: 'POST', body: form, signal: AbortSignal.any([signal, AbortSignal.timeout(70_000)]) }).catch((e) => {
    if (signal.aborted) throw e
    console.error(e)
    throw new LinkError(e.name === 'TimeoutError' ? 'That took too long. Try something smaller.' : 'This tool is not available right now.', 503)
  })
  if (response.ok) return Buffer.from(await response.arrayBuffer())
  await response.body?.cancel()
  if (response.status === 503 || response.status === 429) throw new LinkError('That took too long, or the tool is busy. Try again in a minute.', 503)
  throw new LinkError(problem, 422)
}

export function officeToPdf(base: string | undefined, name: string, body: Buffer<ArrayBuffer>, signal: AbortSignal) {
  const ext = OFFICE.exec(name)?.[0].toLowerCase()
  if (!ext) throw new LinkError('That is not a Word, Excel, PowerPoint or OpenDocument file.')
  const form = new FormData()
  form.append('files', new Blob([body]), `file${ext}`) // the real name stays with the user
  return convert(base, 'libreoffice/convert', form, 'That file could not be converted. It may be damaged or have a password.', signal)
}

export function pageToPdf(base: string | undefined, link: string, signal: AbortSignal) {
  if (!URL.canParse(link) || !/^https?:$/.test(new URL(link).protocol)) throw new LinkError('That does not look like a web page link.')
  const form = new FormData()
  for (const [key, value] of Object.entries({ url: new URL(link).href, printBackground: 'true', paperWidth: '8.27', paperHeight: '11.7', waitDelay: '1s' })) form.append(key, value)
  return convert(base, 'chromium/convert/url', form, 'That page could not be opened. It may be private, missing or blocking visitors like us.', signal)
}
