export const extOf = (name: string) => /\.([^./\\]+)$/.exec(name)?.[1].toLowerCase() ?? ''

export const stemOf = (name: string) => name.replace(/^.*[/\\]/, '').replace(/\.[^.]+$/, '')

/** photo.png + ("webp", "-small") -> photo-small.webp */
export const rename = (name: string, ext: string, suffix = '') => `${stemOf(name)}${suffix}.${ext}`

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
