import { detect } from './detect'
import { type Bytes, type FileData, UserError } from './types'

export function readSvg(file: FileData): string {
  if (detect(file.bytes) !== 'svg') throw new UserError(`${file.name} is not an SVG file.`)
  return new TextDecoder().decode(file.bytes)
}

export const toBytes = (s: string) => new TextEncoder().encode(s) as Bytes

/** Edits only the opening <svg> tag. */
export const editRoot = (svg: string, fn: (tag: string) => string) => svg.replace(/<svg\b(?:"[^"]*"|'[^']*'|[^>"'])*>/i, fn)

export const getAttr = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)?.slice(1).find((v) => v !== undefined)

export function setAttr(tag: string, name: string, value: string): string {
  const clean = tag.replace(new RegExp(`\\s${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'i'), '')
  return clean.replace(/\s*(\/?)>$/, (_, slash) => ` ${name}="${value}"${slash}>`)
}
