import { UserError } from './types'

/** Asks our own server for the few things a browser cannot do. */
export async function callServer(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`/api/${path}`, init).catch((e) => {
    if (e.name === 'AbortError') throw e
    throw new UserError('Our server could not be reached. Check your connection and try again.', { cause: e })
  })
  // A site hosted without the server may answer with a web page.
  if (response.ok && !/html/.test(response.headers.get('content-type') ?? '')) return response
  const body = await response.json().catch(() => null)
  throw new UserError(body?.error ?? 'This is not available right now.')
}
