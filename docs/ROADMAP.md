# Roadmap

Everything here is meant for version 1. Tool code lives in `src/engine/tools`.

Everything planned is built. What is left is in `docs/NEXT.md`.

## Decided against

- **Downloading from YouTube, Instagram, Netflix and similar.** It breaks their terms, can mean bypassing copy protection, and puts the whole site at risk of being taken down. "Save from a link" handles files a page shares openly.

## Known limits

- HTML code runs without internet, so anything from other websites is left out. Its PDFs are pictures of the page. Videos, frames and custom elements inside the code are not drawn. Code that never stops can freeze the tab.
- The eraser blends surrounding colours. It is good on text and plain backgrounds, and soft on detailed ones.
- "Save from a link" needs the server in `server/`, does not run page scripts, and stops at 500 MB per file.

- Finished videos are held in memory, so results top out near 2 GB.
- Sound editing holds the whole track in memory, about 1.3 GB per stereo hour. Convert, trim and compress do not.
- Video tools need a browser with WebCodecs. Which formats can be written depends on the browser and device.
- AVI, WMV and FLV cannot be read.
- "Extract images" skips palette, masked and fax-type images.

## Before going public

- Choose a licence
- Check that the email in the commit history is one that can be public
- Add terms of use and a contact address for copyright complaints
- Use the host's rate limiting for `/api`
