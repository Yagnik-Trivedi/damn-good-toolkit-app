export type Bytes = Uint8Array<ArrayBuffer>

export interface FileData {
  name: string
  bytes: Bytes
  /** Set for video and audio, which are read from disk in pieces. bytes is then empty. */
  blob?: Blob
  /** Something the person should know about this result, in plain words. */
  note?: string
}

export interface RunContext {
  /** 0 to 1 */
  progress(fraction: number): void
  /** How many files this tool was given in total, when each runs by itself. */
  batch?: number
}

/** RGBA, 8 bits per channel: the same shape as the browser's ImageData. */
export interface Raster {
  width: number
  height: number
  data: Uint8ClampedArray<ArrayBuffer>
}

/** Describes one control. The UI draws its form from these. */
export type OptionDef =
  | { key: string; label: string; type: 'number'; default: number; min: number; max: number; step?: number; unit?: string }
  | { key: string; label: string; type: 'select'; default: string; choices: { value: string; label: string }[] }
  | { key: string; label: string; type: 'text'; default: string; placeholder?: string; secret?: boolean; required?: boolean }
  | { key: string; label: string; type: 'color'; default: string }
  | { key: string; label: string; type: 'boolean'; default: boolean }

export type OptionValues = Record<string, any>

/** Everything the interface needs to know about a tool. */
export interface ToolInfo {
  id: string
  name: string
  description: string
  category: 'image' | 'svg' | 'pdf' | 'video' | 'audio'
  /** Lower-case extensions without the dot. */
  accept: string[]
  /** each: runs once per file. all: runs once with every file, in the user's order. */
  mode: 'each' | 'all'
  options: OptionDef[]
  /** Size in MB of an AI model that is downloaded on first use. */
  download?: number
  /** True if the file is sent to our server. The interface must say so before a file is chosen. */
  server?: boolean
}

export interface Tool extends ToolInfo {
  run(files: FileData[], options: OptionValues, context: RunContext): Promise<FileData[]>
}

/** An error whose message is safe and useful to show to the user. */
export class UserError extends Error {
  override name = 'UserError'
}
