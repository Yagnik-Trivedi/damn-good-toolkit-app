// What differs in the installed apps. Web views on Android cannot download files, so there we save them ourselves.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const ANDROID = Capacitor.isNativePlatform()
/** Already installed, and its files are on the device. */
export const INSTALLED = ANDROID || navigator.userAgent.includes('Electron')

const Work = registerPlugin<{ show(o: { title: string; text: string; percent: number }): Promise<void>; hide(): Promise<void> }>('Work')
/** Tells Android that a job is running, so it goes on when the app is not on the screen. null when it is done. */
export function working(title: string | null, text = '', share = 0) {
  if (!ANDROID) return
  void (title === null ? Work.hide() : Work.show({ title, text, percent: Math.round(share * 100) })).catch(() => {}) // work goes on without it
}

const FOLDER = 'Damn Good Toolkit'
const PIECE = 3 * 1024 * 1024 // a multiple of 3, so the base64 pieces fit together

const base64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '')
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

/** Saves in Documents, in pieces, because a long video does not fit in one message. */
export async function saveNative(name: string, blob: Blob): Promise<{ name: string; share(): Promise<unknown> }> {
  await Filesystem.requestPermissions() // only old versions of Android ask
  const directory = Directory.Documents, at = (n: string) => ({ path: `${FOLDER}/${n}`, directory })
  let saved = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
  // Never write over an earlier result.
  for (let i = 2; await Filesystem.stat(at(saved)).then(() => true, () => false); i++) saved = name.replace(/(\.[^.]+)?$/, ` (${i})$1`)
  const { uri } = await Filesystem.writeFile({ ...at(saved), data: '', recursive: true })
  try {
    for (let i = 0; i < blob.size; i += PIECE) await Filesystem.appendFile({ ...at(saved), data: await base64(blob.slice(i, i + PIECE)) })
  } catch (e) {
    await Filesystem.deleteFile(at(saved)).catch(() => {})
    throw e
  }
  return { name: saved, share: () => Share.share({ files: [uri] }).catch(() => {}) }
}
