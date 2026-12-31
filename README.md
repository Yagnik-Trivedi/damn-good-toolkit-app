# Damn Good Toolkit

Image, SVG, PDF, video and audio tools that run on your own device. No file-count limits, no account, no watermarks.

> In development. Version 1 is built but not launched. See `docs/NEXT.md` for what is left.

## Develop

Needs Node 22 or newer.

```
npm install
npm run dev            # the app
npm test
npm run typecheck
npm run test:browser   # checks in real Chrome
npm run build && npm run test:ui   # uses the finished interface in real Chrome
npm run server         # links, web pages and Office files
```

## How it fits together

- `src/engine/tools/<category>/<id>.ts`: one file per tool. Adding a file registers the tool.
- `src/engine/run.ts`: checks the files and options, then runs a tool.
- `src/engine/client.ts`: what the interface calls. Runs jobs in background workers.
- `src/ui/catalog.ts`: order, icons and search words of the tools. A new tool needs a line here.
- `src/ui/find.ts`: finds tools from a description. Add missed sentences to `test/find.test.ts`.
- `src/ui/html.ts` and `public/sandbox.html`: turn pasted HTML code into pictures, in a frame that cannot reach the app or the internet.
- `src/ui/offline.ts` and `public/sw.js`: open the app without internet.
- `src/ui/plan.ts`: turns what was marked on screen into engine options.
- `src/ui/app.js`, `style.css`: the interface.
- `test/<id>.test.ts`: one test file per tool.
