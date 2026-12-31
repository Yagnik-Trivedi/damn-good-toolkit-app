# Where we stopped (31 Dec 2026)

The engine, the server and the interface work together. `npm run test:ui` uses the built app in Chrome.

Everything planned for version 1 is built.

## Next: launch on 16 January 2027

Version 1.0.0 is the public one. The next version waits until the launch, and the download page says so. Until then, collect bugs in `BUGS.md` and fix them.

1. Build the Android app and test bugs 28 and 29 on Android: the app opens, works and saves files, but cannot contact other websites. The Windows app with the latest changes passed its test.
2. Fix bug 27: a moving GIF turned into WebP keeps only its first frame.
3. Use the app every day on a real phone. So far, only a virtual one was used for the new version.
4. Scan the installers with an antivirus program. No scan has worked yet.
5. Launch: raise the version (the tag `v1.0.1` is already used by a private draft with older code), push the new tag, copy the files to a release in the download repository, then remove the yellow message and change the version, sizes and links on the download page.

## Still to test

This is an open source app that people run on their own computer. There is no hosted version.

- Test the two Docker tools: Office to PDF and web page to PDF.
- Try the Mac and Linux apps on real computers.

`npm run build` lists third-party licences in `dist/licences.txt`, linked from About.

## Could come later

- Replies from an AI model in the search box. Needs a paid key.
- A fluent speaker should check the Hindi and Gujarati words in `src/ui/find.ts`.

## Not checked yet

Office files, web page to PDF and saving a real link from the interface (they need the containers or the internet), recording, installing as an app, HTML code in Safari and Firefox, Gujarati and Hindi text recognition, other browsers, phones, HEIC, very large videos.
