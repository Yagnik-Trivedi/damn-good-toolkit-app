import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { str, text } from './helpers'

it('removes everything that can run or call out, and keeps the drawing', async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="evil()">
    <script>evil()</script><a href="javascript:evil()"><text>hi</text></a><image xlink:href="https://evil.test/x.png"/>
    <foreignObject><b>evil</b></foreignObject><set attributeName="href" to="javascript:evil()"/>
    <style>@import "https://evil.test/a.css"; .a{fill:url(https://evil.test/b)} .b{fill:url(#g)}</style>
    <use href="#keep"/><rect id="keep" fill="url(#g)" style="fill:url('//evil.test/c')"/></svg>`
  const out = str((await runTool('svg-clean', [text('a.svg', svg)]))[0].bytes)
  expect(out).not.toMatch(/evil|script|onload/i)
  for (const kept of ['<text>hi</text>', 'href="#keep"', 'fill="url(#g)"', '.b{fill:url(#g)}']) expect(out).toContain(kept)
})
