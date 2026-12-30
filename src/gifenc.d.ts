declare module 'gifenc' {
  export function GIFEncoder(): {
    writeFrame(index: Uint8Array, width: number, height: number, options: Record<string, unknown>): void
    finish(): void
    bytes(): Uint8Array
  }
  export function quantize(rgba: Uint8ClampedArray, colors: number, options?: Record<string, unknown>): number[][]
  export function applyPalette(rgba: Uint8ClampedArray, palette: number[][], format?: string): Uint8Array
}
declare module 'imagetracerjs' {
  const tracer: { imagedataToSVG(image: { width: number; height: number; data: Uint8ClampedArray }, options?: Record<string, unknown>): string }
  export default tracer
}
