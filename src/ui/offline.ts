// Keeps the app on the device, so it opens without internet.
import { keepSandbox } from './html'

const PAGES = ['/', '/theme.js', '/icon.svg', '/icon-192.png', '/manifest.webmanifest']
/** What the app needs to open. Big helpers, such as the HEIC reader, come with "Save all tools" or on first use. */
const needed = (path: string) => /\/(index|worker|preview)-[^/]*\.js$|\.(css|woff2)$/.test(path)

/** The app's files and their sizes, written by vite.config.ts. */
export const appFiles = async (): Promise<Record<string, number>> => (await fetch('/files.json', { cache: 'no-store' })).json()

/** Saves the files that are missing and removes those of older versions. */
export async function save(all: boolean, progress?: (fraction: number) => void, signal?: AbortSignal): Promise<void> {
  const files = await appFiles(), cache = await caches.open('app')
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname))
  for (const path of have) if (path.startsWith('/assets/') && !(path in files)) await cache.delete(path, { ignoreVary: true })
  const wanted = Object.keys(files).filter((p) => (all || needed(p)) && !have.has(p)), total = wanted.reduce((n, p) => n + files[p], 0) || 1
  let done = 0
  const queue = [...PAGES, ...wanted]
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let path; (path = queue.shift()); ) {
      const response = await fetch(path, { signal, cache: path.startsWith('/assets/') ? 'default' : 'no-cache' })
      if (!response.ok) throw new Error(`${path}: ${response.status}`)
      await cache.put(path, response)
      progress?.((done += files[path] ?? 0) / total)
    }
  }))
}

export async function startOffline(all: boolean): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  await navigator.serviceWorker.register('/sw.js')
  await save(all)
  keepSandbox()
}
