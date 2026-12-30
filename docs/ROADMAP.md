# Roadmap

Everything here is meant for version 1. Tool code lives in `src/engine/tools`.

## Still to build

**Image:** watermark, remove background (AI), upscale (AI), image to text

**PDF:** PDF to images, PDF to text, redact, sign, add text or image, highlight and draw, fill form, black and white, make scan searchable, compare two PDFs, text in Hindi and Gujarati

**Needs a server:** Word/Excel/PowerPoint to PDF, PDF to Word, web page to PDF

**App:** interface from `docs/design.html`, workflows, offline use and install, hosting

## Known limits

- Finished videos are held in memory, so results top out near 2 GB.
- Sound editing holds the whole track in memory, about 1.3 GB per stereo hour. Convert, trim and compress do not.
- Video tools need a browser with WebCodecs. Which formats can be written depends on the browser and device.
- AVI, WMV and FLV cannot be read.
- "Extract images" skips palette, masked and fax-type images.

## Before going public

- Choose a licence
- Check that the email in the commit history is one that can be public
- List third-party licences in the app
