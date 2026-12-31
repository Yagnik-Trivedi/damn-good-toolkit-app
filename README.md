# Damn Good Toolkit

More than 120 image, SVG, PDF, video and audio tools that run on your own computer. No account, no watermarks, no limit on the number of files.

Describe what you need, such as "my photo must be under 200 kb", and it opens the right tool. Your files are not sent to anyone.

## Use it

Install [Node](https://nodejs.org) 22.18 or newer, then run this in the project folder:

```
npm install
npm start
```

Open http://localhost:8787. The first start downloads about 50 MB of AI helpers. In Settings you can install it as an app.

Two tools, Office to PDF and web page to PDF, need a converter that runs in [Docker](https://www.docker.com). To have those too, use this instead:

```
docker compose up --build
```

Only your own computer can connect to it. If you want to put it on the internet, read `server/index.ts` first.

## Develop

```
npm install
npm run models         # AI helpers, once
npm run dev            # the app, updating as you edit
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

## Licence

[MIT](LICENSE). The libraries, fonts and AI models inside keep their own licences, listed in `dist/licences.txt` after a build.
