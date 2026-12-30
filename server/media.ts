import { type FetchOptions, LinkError, open } from './fetch.ts'

export type MediaType = 'image' | 'video' | 'audio' | 'pdf'
export interface Media {
  url: string
  type: MediaType
}

const BY_EXT: Record<string, MediaType> = Object.fromEntries([
  ...['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg', 'bmp', 'tif', 'tiff', 'heic'].map((e) => [e, 'image']),
  ...['mp4', 'm4v', 'mov', 'webm', 'mkv'].map((e) => [e, 'video']),
  ...['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac'].map((e) => [e, 'audio']),
  ['pdf', 'pdf'],
])
const byExt = (url: URL) => BY_EXT[/\.(\w+)$/.exec(url.pathname)?.[1].toLowerCase() ?? '']

export function typeOf(contentType: string | undefined, url: URL): MediaType | undefined {
  const mime = (contentType ?? '').split(';')[0].trim().toLowerCase()
  if (mime === 'application/pdf') return 'pdf'
  const kind = /^(image|video|audio)\/(?!.*mpegurl)/.exec(mime)?.[1] as MediaType | undefined
  // Many servers label files vaguely, so trust the name only in that case.
  return kind ?? (['', 'application/octet-stream', 'binary/octet-stream'].includes(mime) ? byExt(url) : undefined)
}

const decodeEntities = (s: string) => s.replace(/&(amp|quot|#39|#x27|lt|gt);/gi, (_, n) => ({ amp: '&', quot: '"', '#39': "'", '#x27': "'", lt: '<', gt: '>' })[n.toLowerCase() as string]!)

/** Lists media that a page openly links to or shows. It does not run the page or work around players. */
export function findInHtml(html: string, page: URL): Media[] {
  const found = new Map<string, MediaType>()
  let base = page
  const add = (value: string | undefined, type?: MediaType) => {
    const text = decodeEntities(value ?? '').trim()
    if (!text || !URL.canParse(text, base)) return
    const url = new URL(text, base)
    const kind = byExt(url) ?? type
    if (/^https?:$/.test(url.protocol) && kind && found.size < 300 && !found.has(url.href)) found.set(url.href, kind)
  }
  for (const [tag, name] of html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>/gi, '').matchAll(/<(base|meta|img|source|video|audio|a)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attr = (key: string) => {
      const m = new RegExp(`\\s${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)
      return m?.[1] ?? m?.[2] ?? m?.[3]
    }
    const biggest = attr('srcset')?.split(/,\s+/).map((s) => s.trim().split(/\s+/)).sort((a, b) => parseFloat(b[1] ?? '1') - parseFloat(a[1] ?? '1'))[0][0]
    switch (name.toLowerCase()) {
      case 'base':
        if (URL.canParse(attr('href') ?? '', page)) base = new URL(attr('href')!, page)
        break
      case 'meta': {
        const kind = /^(?:og|twitter):(image|video|audio)(?::(?:secure_)?url|:src)?$/i.exec(attr('property') ?? attr('name') ?? '')?.[1].toLowerCase() as MediaType
        // A video "link" is usually a player page, so only accept real files.
        if (kind) add(attr('content'), kind === 'image' ? 'image' : undefined)
        break
      }
      case 'img':
        add(biggest ?? attr('src') ?? attr('data-src'), 'image')
        break
      case 'source':
        add(biggest, 'image')
        add(attr('src'), /^(video|audio)/.exec(attr('type') ?? '')?.[0] as MediaType)
        break
      case 'video':
      case 'audio':
        add(attr('src'), name.toLowerCase() as MediaType)
        add(attr('poster'), 'image')
        break
      case 'a':
        add(attr('href'))
    }
  }
  return [...found].map(([url, type]) => ({ url, type }))
}

/** A direct file link returns itself. A web page returns the media on it. */
export async function findMedia(link: string, options: FetchOptions = {}): Promise<Media[]> {
  const { url, response } = await open(link, options)
  const type = typeOf(response.headers['content-type'], url)
  if (type) {
    response.destroy()
    return [{ url: url.href, type }]
  }
  if (!/html/.test(response.headers['content-type'] ?? '')) {
    response.destroy()
    throw new LinkError('That link is not an image, sound, video, PDF or web page.')
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of response) {
    chunks.push(chunk)
    if ((size += chunk.length) > 3_000_000) break // the rest of a huge page is not worth waiting for
  }
  const media = findInHtml(Buffer.concat(chunks).toString('utf8'), url)
  if (!media.length) throw new LinkError('No files to save were found on that page. Sites with their own player usually do not allow downloads.', 404)
  return media
}
