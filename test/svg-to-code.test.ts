import { transformWithOxc } from 'vite'
import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { str, text } from './helpers'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path style="mix-blend-mode:screen" stroke-width="2" stroke="#f00" d="M0 0h9v3"/></svg>'

it('makes a React component that compiles', async () => {
  const [out] = await runTool('svg-to-code', [text('24-arrow left.svg', svg)])
  const code = str(out.bytes)
  expect(out.name).toBe('Icon24ArrowLeft.jsx')
  expect(code).toContain('strokeWidth="2"')
  expect(code).toContain('mixBlendMode: "screen"')
  expect(code).toContain('{...props}>')
  await transformWithOxc(code, 'a.jsx')
})

it('makes css that decodes back to the drawing', async () => {
  const [out] = await runTool('svg-to-code', [text('Arrow.svg', svg)], { target: 'css' })
  const url = /url\("data:image\/svg\+xml,(.*)"\)/.exec(str(out.bytes))![1]
  expect(url).not.toMatch(/[#<>]/)
  expect(decodeURIComponent(url)).toContain("<svg xmlns='http://www.w3.org/2000/svg'")
})
