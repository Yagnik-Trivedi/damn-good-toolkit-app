# Damn Good Toolkit

Image, SVG and PDF tools that run on your own device. No file-count limits, no account, no watermarks.

> In development. The engine comes first, then the interface.

## Develop

Needs Node 22 or newer.

```
npm install
npm test
npm run typecheck
npm run test:browser   # checks in real Chrome
npm run server         # only for "Save from a link"
```

## How it fits together

- `src/engine/tools/<category>/<id>.ts`: one file per tool. Adding a file registers the tool.
- `src/engine/run.ts`: checks the files and options, then runs a tool.
- `src/engine/client.ts`: what the interface calls. Runs jobs in background workers.
- `test/<id>.test.ts`: one test file per tool.
