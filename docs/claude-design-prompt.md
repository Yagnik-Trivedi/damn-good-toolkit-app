# Prompt for Claude Design

Copy everything below the line, and attach `design-inspiration.md` from this folder.

---

Design the complete frontend for **Damn Good Toolkit**: a free website, installable as an app, with every image, SVG, PDF, video and audio tool people normally hunt for across ten ad-filled sites.

The processing engine is already being built separately. You are designing the interface. A developer will connect your HTML to the engine, so follow the "Handover rules" closely.

## What makes it different

1. **No file-count limits.** Drop 5 files or 500.
2. **Private.** Files are processed on the user's own device and are not uploaded.
3. **Everything in one place**, and every tool works the same way. Learn one, know them all.
4. No account, no watermark on results, no waiting queue.

## Who uses it

- A student on a cheap Android phone turning 40 photos of notes into one PDF under 5 MB
- Someone filling in a government form that demands a "JPG under 200 KB"
- A small-shop owner converting 300 product photos to WebP
- A developer who needs a favicon set or a cleaned-up SVG
- An office worker merging, signing and protecting PDFs
- A creator trimming a clip, pulling out its frames, or saving its sound as MP3

Many are not technical and many are on phones. The first screen must make sense in three seconds. Design for a 360 px wide phone and a 1440 px desktop with equal care.

## Look and feel

The name is cheeky and confident. The product should feel like a well-made physical tool: quick, solid, a little playful, never corporate.

The attached design inspiration describes a recommended direction, a tiny print shop, with full motion guidance. Use it unless you have a clearly stronger idea. Choose one distinctive visual direction and commit to it. Before you build, write 3-4 sentences on the direction, typefaces, colours and the single most memorable visual idea.

Please avoid what makes sites look generated:
- purple/blue gradients, glowing blobs, glass cards, emoji as icons
- a centred headline above three identical feature cards
- a grid of 110 identical rounded cards as the whole homepage
- fake numbers, testimonials, company logos or star ratings

Colour can help people tell the five families apart (Image, SVG, PDF, Video, Audio), but never rely on colour alone. Design light and dark themes properly rather than simply inverting one.

Motion should explain what is happening: files landing, results arriving, pages reordering. Keep everyday motion under 250 ms, allow up to 500 ms for the few special moments in the inspiration file, and respect `prefers-reduced-motion`.

Copy is short, plain and human. Buttons say what they do: "Compress 24 images", not "Submit".

## Screens

### 1. Home
- The hero **is** a working drop area: drop, paste, choose files, or choose a folder.
- After files are dropped, suggest the tools that suit them. 12 JPGs → Compress, Convert, Images to PDF, Resize, Collage. 2 PDFs → Merge, Compress. A video → Compress, Trim, Video to frames, Extract audio. This is the signature interaction, so make it excellent.
- Search with instant results (`/` or `Ctrl K`). It should understand intent: "make smaller", "jpg to pdf", "remove location", "200kb".
- All tools, grouped by family and purpose, easy to scan. Popular tools get more weight than rare ones.
- Recently used and favourite tools for returning visitors.
- A short, honest explanation of how files stay on the device.

### 2. Tool page (one layout used by every tool)
Design all of these states:

1. **Empty:** what the tool does, drop area, accepted file types
2. **Files added:** list or thumbnail grid with name, size, remove, add more, clear all. Must stay usable with 500 files.
3. **Options:** controls generated from data (see "Tool data"). Sensible defaults mean people can press the main button immediately.
4. **Working:** overall progress such as "38 of 120", per-file status, Cancel. Results appear as they finish.
5. **Done:** Download all (ZIP), download one, before → after size and percentage saved, "Use these results in another tool", start again
6. **Partly failed:** one bad file never stops the rest. Show which failed, why in plain words, and Retry. Successful files stay downloadable.
7. **Wrong file type:** say what is accepted and suggest a tool that fits
8. **Very large job:** (long videos especially) a calm warning that the device may run short of memory, with "Continue anyway"

On phones the main action stays reachable at the bottom, and options open as a sheet.

### 3. Special workspaces
These replace the plain options panel where direct manipulation is better:

- **Area picker** (crop, hide area): drag and resize a rectangle over the image, with number inputs as an alternative
- **Before/after comparison** (compress, adjust, blur and similar): draggable slider, zoom, live file size
- **Page organiser** (reorder, rotate, delete, extract, split): page thumbnails, multi-select, drag to reorder, plus move buttons for keyboard and touch. Must cope with 300 pages.
- **Ordered file list** (merge PDFs, images to PDF, GIF, join images): drag to reorder, sort by name or date, reverse
- **Page canvas** (sign, add text, highlight, redact): place, move and resize items on a page; draw, type or upload a signature
- **Timeline** (trim, cut, split, video to frames, video to GIF): player with a thumbnail strip, or a waveform for audio. Drag start and end handles, step one frame at a time, and type exact times. For frames, show live how many images the chosen rate will create, such as "5 per second × 12 s = 60 images".
- **Workflow builder:** chain steps such as Resize → Watermark → WebP → ZIP, save as a preset, run on many files

### 4. Smaller screens
- Settings: theme, language, default quality, clear saved data
- About and privacy, in plain language
- Install-as-app prompt, offline notice, not-found page

## Tools

**Image**
- *Everyday:* Convert image, Compress image, Resize image, Crop image, Crop to shape, Rotate, Flip, Straighten or tilt
- *Clean up:* Remove hidden photo data, Hide part of an image, Trim empty edges, Colour to transparent, Fill transparent background, Remove background (AI), Upscale (AI)
- *Look:* Adjust light and colour, Black and white, Pure black and white, Sepia, Invert, Two-colour effect, Posterize, Vignette, Blur, Sharpen, Change opacity
- *Frame:* Add border, Round corners, Fit into a square, Watermark, Remove watermark or object
- *Combine:* Photo collage, Join images, Images to GIF, GIF to images
- *Handy:* Passport photo, Website icon set, Colour palette, Remove duplicate photos, Bulk rename, Image to text

**SVG**
- SVG to image, Image to SVG, Compress SVG, Make SVG safe, Recolour SVG icon, Resize SVG, SVG to code

**PDF**
- *Convert:* Images to PDF, PDF to images, Extract images, PDF to text, Text to PDF, Word/Excel/PowerPoint to PDF\*, PDF to Word\*, Web page to PDF\*
- *Organise:* Merge, Split, Organise pages, Extract pages, Delete pages, Rotate pages, Insert blank pages, Several pages per sheet
- *Edit:* Page numbers, Header and footer, Watermark, Crop margins, Change page size, Add text or image, Highlight and draw, Fill form, Sign
- *Protect:* Add password, Remove password, Redact, Edit or clear document details
- *Improve:* Compress PDF, Repair, Flatten, Black and white, Make scan searchable, Compare two PDFs

**Video**
- *Everyday:* Convert video, Compress video, Trim, Resize, Crop, Rotate and flip
- *Pictures:* Video to frames, Video to GIF, GIF to video, Images to video, Save one frame
- *Sound:* Extract audio, Remove sound, Replace or add sound, Change volume
- *Change:* Speed up or slow down, Reverse, Join videos, Split video, Watermark, Remove watermark, Adjust light and colour, Change frame rate, Remove hidden data

**Audio**
- *Everyday:* Convert audio, Compress audio, Trim, Join, Split
- *Change:* Volume, Even out loudness, Fade in and out, Speed, Reverse, Mono or stereo, Remove silence
- *Extra:* Record voice, Waveform image, Edit song details

**Save from a link** (its own page, `#/link`, and a paste target on the home page)
- Paste a link to a file or web page. Show what was found as a grid grouped into images, video, audio and PDF, with tick boxes, Select all, Save selected, and "Open in a tool".
- States: looking, found, nothing found, site does not allow it, link not valid.
- This uses our server to fetch the public file, so say so. Add one calm line: "Save only what you own or have permission to use."
- Do not show logos of YouTube, Instagram or other platforms, or suggest that they work.
- Mock it with `mockLink.find(url)`, which resolves to `[{ url, type: 'image' | 'video' | 'audio' | 'pdf' }]`, and `mockLink.save(item)`, which resolves to a `File`.

**Remove watermark or object** exists for both images and videos. Use the area picker, plus a choice between erasing everything in the area and only one colour, with an eyedropper. Add the line: "For pictures and videos you own."

\* These need a server. Mark them clearly **before** a file is chosen: "This tool uploads your file. It is deleted after conversion." Everywhere else, show that the file stays on the device. AI tools download a model on first use, so show its size and progress.

## Tool data

Every tool is described by an object like this. **The options form must be generated from `options`**, not written by hand for each tool:

```js
{
  id: 'compress',
  name: 'Compress image',
  description: 'Make images smaller by quality, or to fit under a file size.',
  category: 'image',            // 'image' | 'svg' | 'pdf' | 'video' | 'audio'
  accept: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic'],
  mode: 'each',                 // 'each' = one result per file, 'all' = files combined, order matters
  options: [
    { key: 'quality', label: 'Quality', type: 'number', default: 70, min: 1, max: 100 },
    { key: 'target', label: 'Target size (0 = off)', type: 'number', default: 0, min: 0, max: 100000, unit: 'KB' },
    { key: 'format', label: 'Save as', type: 'select', default: 'same',
      choices: [{ value: 'same', label: 'Same as original' }, { value: 'webp', label: 'WebP (smaller)' }] }
  ]
}
```

There are exactly five option types. Design a polished control for each:
- `number`: `min`, `max`, optional `step` and `unit`. Slider plus input for small ranges, input only for large ones.
- `select`: `choices`. Segmented buttons for 2-4 choices, dropdown for more.
- `text`: optional `placeholder`, `required`, and `secret` (password with show/hide)
- `color`: swatch plus HEX input
- `boolean`: switch

## Handover rules

- Deliver **one self-contained HTML file** with CSS and plain JavaScript inside. No framework, no build step, no CSS library. Web fonts must have good system fallbacks.
- Put all colours, spacing, radii, type sizes and motion in CSS custom properties, with both themes defined there.
- Keep the tool list in one `const TOOLS = [...]` array using the shape above. Fully define at least these ten so every layout is demonstrated: `convert`, `compress`, `crop`, `collage`, `svg-recolor`, `images-to-pdf`, `merge-pdf`, `organise-pdf`, `video-frames`, `trim-audio`. The rest may have empty `options`.
- Put every fake behaviour in a single `mockEngine` object with exactly this function, so it can be swapped for the real engine:

```js
// Resolves when finished. onResult fires once per completed job.
mockEngine.run(toolId, files, options, {
  onProgress(fraction, jobIndex) {},        // 0 to 1 within one file, for long video jobs
  signal,                                   // AbortSignal, for Cancel
  onResult(result, done, total) {}          // result = { input: File[], output: [{ name, bytes }], error?: string }
})
```

- Have the mock take realistic time and fail about 1 file in 15, so the progress and error states can be seen.
- Use hash routes: `#/`, `#/tool/compress`, `#/workflows`, `#/link`, `#/settings`, `#/about`.
- Use real semantic elements: `button`, `label`, `dialog`, `input`. Add `data-part="dropzone"`, `"file-list"`, `"options"`, `"run"`, `"progress"`, `"results"` to those regions.
- Insert file names and other user text with `textContent`, never `innerHTML`.
- Use inline SVG icons in one consistent style, defined once and reused.

## Accessibility and performance

- WCAG 2.2 AA contrast in both themes, with visible focus on everything interactive
- Fully usable by keyboard. Every drag action has a button alternative.
- Touch targets of at least 44 px
- Announce progress and errors to screen readers without reading out all 500 files
- Render long lists in pieces so 500 files stay smooth on a mid-range phone
- Layout must survive long file names, 200% zoom, and longer Hindi and Gujarati text

## Before you finish, check

- Home, one tool page through all eight states, and each special workspace can be reached by clicking around
- Everything works at 360 px, 768 px and 1440 px, in light and dark
- Adding a new object to `TOOLS` produces a complete, working tool page with no other changes
- Nothing claims "unlimited file size". The honest claim is no limit on the **number** of files.
