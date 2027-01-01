export const extOf = (name: string) => /\.([^./\\]+)$/.exec(name)?.[1].toLowerCase() ?? ''

export const stemOf = (name: string) => name.replace(/^.*[/\\]/, '').replace(/\.[^.]+$/, '')

/** photo.png + ("webp", "-small") -> photo-small.webp */
export const rename = (name: string, ext: string, suffix = '') => `${stemOf(name)}${suffix}.${ext}`

/** Devices refuse names over 255 bytes. Letters outside English take several, so this cuts the middle and keeps the numbering at the end. */
export function shortName(name: string): string {
  const size = (s: string) => new TextEncoder().encode(s).length
  if (size(name) <= 200) return name
  const letters = [...name], end = letters.splice(-30).join('')
  while (letters.length && size(letters.join('') + end) > 190) letters.pop()
  return `${letters.join('')}…${end}`
}

/** Makes names unique, ignoring case, so files never overwrite each other in a ZIP. */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>()
  return names.map((name) => {
    const ext = extOf(name)
    let candidate = name
    for (let i = 2; used.has(candidate.toLowerCase()); i++) candidate = `${stemOf(name)} (${i})${ext && `.${ext}`}`
    used.add(candidate.toLowerCase())
    return candidate
  })
}
