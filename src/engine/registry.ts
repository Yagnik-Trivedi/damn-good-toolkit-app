import type { Tool } from './types'

// Every file in tools/ registers itself by existing.
const modules = import.meta.glob<{ default: Tool }>('./tools/*/*.ts', { eager: true })

export const tools: Tool[] = Object.values(modules).map((m) => m.default)

export const getTool = (id: string) => tools.find((t) => t.id === id)
