import type { Media } from '../../server/media'
import { UserError } from './types'

export type { Media }

async function ask(path: string, url: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(`/api/${path}?url=${encodeURIComponent(url)}`, { signal })
  if (response.ok) return response
  const body = await response.json().catch(() => null)
  throw new UserError(body?.error ?? 'Links are not available right now.')
}

/** Lists what can be saved from a link. People often paste links without https. */
export const findMedia = async (link: string, signal?: AbortSignal): Promise<Media[]> =>
  (await ask('find', /^[a-z]+:/i.test(link.trim()) ? link.trim() : `https://${link.trim()}`, signal)).json()

/** Downloads one result as a File, ready to save or hand to any tool. */
export async function saveMedia({ url, type }: Media, signal?: AbortSignal): Promise<File> {
  const blob = await (await ask('file', url, signal)).blob()
  const last = decodeURIComponent(new URL(url).pathname.split('/').pop() || type).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
  const mime = blob.type.split(';')[0]
  const ext = { 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'video/quicktime': 'mov' }[mime] ?? mime.split('/')[1]?.replace(/^x-/, '')
  return new File([blob], /\.\w{2,5}$/.test(last) ? last : `${last}.${ext}`, { type: mime })
}
