# Add-on: video and audio

Use this only if you already started the design with the earlier prompt. Copy everything below the line into the same chat.

---

Two more families join the toolkit: **Video** and **Audio**. Keep the visual direction you already have and extend it to five families.

**Video**
- *Everyday:* Convert video, Compress video, Trim, Resize, Crop, Rotate and flip
- *Pictures:* Video to frames, Video to GIF, GIF to video, Images to video, Save one frame
- *Sound:* Extract audio, Remove sound, Replace or add sound, Change volume
- *Change:* Speed up or slow down, Reverse, Join videos, Split video, Watermark, Adjust light and colour, Change frame rate, Remove hidden data

**Audio**
- *Everyday:* Convert audio, Compress audio, Trim, Join, Split
- *Change:* Volume, Even out loudness, Fade in and out, Speed, Reverse, Mono or stereo, Remove silence
- *Extra:* Record voice, Waveform image, Edit song details

New workspace, **Timeline** (trim, cut, split, video to frames, video to GIF): player with a thumbnail strip, or a waveform for audio. Drag start and end handles, step one frame at a time, and type exact times. For frames, show live how many images the chosen rate will create, such as "5 per second x 12 s = 60 images".

Changes to the handover rules:
- `category` can now also be `'video'` or `'audio'`.
- Fully define two more tools in `TOOLS`: `video-frames` and `trim-audio`.
- `mockEngine.run` also accepts `onProgress(fraction, jobIndex)`, from 0 to 1 within one file, because one long video can take minutes. Show it on that file's row.
- Dropping a video should suggest Compress, Trim, Video to frames and Extract audio.

Two later additions:

**Save from a link** (its own page, `#/link`, and a paste target on the home page)
- Paste a link to a file or web page. Show what was found as a grid grouped into images, video, audio and PDF, with tick boxes, Select all, Save selected, and "Open in a tool".
- States: looking, found, nothing found, site does not allow it, link not valid.
- This uses our server to fetch the public file, so say so. Add one calm line: "Save only what you own or have permission to use."
- Do not show logos of YouTube, Instagram or other platforms, or suggest that they work.
- Mock it with `mockLink.find(url)`, which resolves to `[{ url, type: 'image' | 'video' | 'audio' | 'pdf' }]`, and `mockLink.save(item)`, which resolves to a `File`.

**Remove watermark or object** exists for both images and videos. Use the area picker, plus a choice between erasing everything in the area and only one colour, with an eyedropper. Add the line: "For pictures and videos you own."
