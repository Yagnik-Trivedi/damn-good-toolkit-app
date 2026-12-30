import type { Media } from '../../server/media'
import { callServer } from './server'

export type { Media }

/** People often paste links without https. */
const address = (link: string) => encodeURIComponent(/^[a-z]+:/i.test(link.trim()) ? link.trim() : `https://${link.trim()}`)

/** Lists what can be saved from a link. */
export const findMedia = async (link: string, signal?: AbortSignal): Promise<Media[]> => (await callServer(`find?url=${address(link)}`, { signal })).json()

/** Saves a web page as a PDF. The link goes to our server, which opens the page as a visitor who is not signed in. */
export async function webPageToPdf(link: string, signal?: AbortSignal): Promise<File> {
  const blob = await (await callServer(`page?url=${address(link)}`, { signal })).blob()
  return new File([blob], `${new URL(decodeURIComponent(address(link))).hostname}.pdf`, { type: 'application/pdf' })
}

/** Downloads one result as a File, ready to save or hand to any tool. */
export async function saveMedia({ url, type }: Media, signal?: AbortSignal): Promise<File> {
  const blob = await (await callServer(`file?url=${encodeURIComponent(url)}`, { signal })).blob()
  const last = decodeURIComponent(new URL(url).pathname.split('/').pop() || type).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
  const mime = blob.type.split(';')[0]
  const ext = { 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'video/quicktime': 'mov' }[mime] ?? mime.split('/')[1]?.replace(/^x-/, '')
  return new File([blob], /\.\w{2,5}$/.test(last) ? last : `${last}.${ext}`, { type: mime })
}
