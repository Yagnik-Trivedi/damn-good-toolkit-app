# Bugs found on 31 December 2026

Found by running every tool on real files (photos up to 53 megapixels, 100 files at once, a 250 MB video, PDFs, songs), by checking each result with other software, and by using the app on a phone. Tick a line only when a test shows it is fixed.

## Must fix

- [x] 1. **Phone: the status bar covers the top of the app.** The clock and battery sit on the title and buttons. Every screen, on newer Android.
- [x] 2. **Phone: the menu opens empty.** Workflows, Settings and About cannot be reached. Also on the website version on phones.
- [x] 3. **Phone: the three top buttons are squashed.** 26 px wide instead of 44, and 2 px on the smallest phones or with large system text.
- [x] 4. **Work stops when the app goes to the background,** and stays stuck, for example at 40%. Android pauses it. Now it keeps working, with a notification that shows the time left. Tested on a virtual Android phone with the screen off.
- [x] 5. **Upscaling is far too slow.** 6 seconds to start and 2 seconds per small piece on one core. Of 100 pictures, none were ready after 35 seconds.
- [x] 6. **Upscaling refuses large photos,** such as 8192 x 6144.
- [x] 7. **The Back button throws away a running job** without asking.
- [x] 8. **CMYK photos are called "damaged".** One such photo also stops a whole collage, GIF or slideshow.
- [x] 9. **Animated GIFs lose their movement without a word** in Compress, Resize, Crop and every other image tool: 161 frames become 1.
- [x] 10. **Editing song details re-encodes the song.** The file doubles in size and loses quality. Only the title should change.

## Should fix

- [x] 11. **No time left is shown** while working, and the waiting screen is dull.
- [x] 12. **Results do not say what changed** in everyday words.
- [x] 13. The Back button with Options open leaves the page instead of closing Options.
- [x] 14. Phone held sideways: the picture in Crop and similar tools is out of view.
- [x] 15. Result screen on phones: the page briefly gets wider than the screen, so "Start again" is cut off.
- [x] 16. Compress PDF skips photos that are not stored as JPG, so many scans hardly shrink.
- [x] 17. Repair PDF gives up when the end of the file is missing, although the pages are still there.
- [x] 18. Changing only the volume of a video, or adding music, re-encodes the picture too. Slow, and loses quality.
- [x] 19. GIFs made from video have blotchy colours.
- [x] 20. In the installed apps, AI tools say they "download a helper", but it is already inside the app.

## Small

- [x] 21. Passport photos do not store their print size, so a printer may scale them.
- [x] 22. A half-downloaded photo is accepted without a warning, with its lower part missing.
- [x] 23. Office to PDF and web page to PDF are listed in the computer apps, but do not work there without a separate converter.

## Known limits, not bugs

- Handwriting cannot be read as text.
- A finished job cannot be faster than the device: removing the background takes 1 to 2 seconds per photo on a laptop, and longer on a phone.
- Remove background can leave bits of a reflection or glow.
- PDF to Word keeps the text, not the pictures or tables. The tool says so.
- AI upscaling is slow: about 31 seconds for a 900 x 1600 photo on a laptop, and probably longer on a phone. The automatic choice uses a quick method for photos of that size and larger.
- A very large photo may come out less than 2 times larger on a phone, because the phone cannot hold more. The app says so.
- GIFs made from video are about 20% larger than in version 1.0.0, because their colours are better.
- Some phone brands stop apps in the background more strictly than Android itself does.

## Found from your photo

- [x] 24. **Scrolling over a slider changed it.** A finger on the quality slider while scrolling set it to 1, and in Settings that was kept for every tool. The upscaled photo then came out as three flat greys. Saving the same photo at quality 1 gives 99.6% the same picture.

## Found while checking the fixes

- [x] 25. The first new AI upscaling wiped out fine detail, such as the carving on a wall. The lost detail is now added back.
- [x] 26. Making a GIF from a video became 3 times slower. Fixed: 1.6 seconds for a 4 second clip.
- [x] 27. **A moving GIF turned into WebP kept only its first frame,** without a word. Moving WebP pictures also lost their movement in every picture tool. Now both keep moving, and the result says so when a format such as JPG cannot move.

## Safety check

- [x] 28. The Android app had no rule about which addresses it may contact. The computer app did. Now both do. Tested on a virtual phone: sending data to other websites is refused.
- [x] 29. Android could copy the app's settings to the owner's online backup, although we say everything stays on the device. This is now switched off.
- [x] 30. A hostile website could have reached the computer app's small server by pretending to be this computer. It could only have fetched public files with it.
- [x] 31. Three outdated packages could freeze the SVG tool on a hostile file.
- [x] 32. Upscale used the slow AI on every frame of a moving GIF, even with Quick chosen. A very long one is now refused with a clear message.

## Rough test on 1 January 2027

Every tool on the device got 75 broken, strange or extreme files, and its own settings at their lowest, highest and oddest values: 4,331 runs. Random tapping through the screens, 2,209 moves at five screen sizes, found nothing.

- [x] 33. **Add password failed when the password started with "-" or "@",** and said the PDF was damaged.
- [x] 34. Add password accepted passwords over 127 letters, which then did not open the file again.
- [x] 35. **Blur and Sharpen took about 30 seconds on a 50 megapixel photo** and needed 1.6 GB of memory. Now 5 and 7 seconds.
- [x] 36. Very long file names could not be saved. Names in Hindi or Gujarati reach the limit after about 85 letters.
- [x] 37. A half-downloaded video only said "Something went wrong".
- [x] 38. An empty recording only said "Something went wrong" in Convert, Compress and Song details.
- [x] 39. An SVG that claims to be gigantic crashed the drawing code.
- [x] 40. TIFF pictures in print colours (CMYK) were called damaged.
- [x] 41. Extract images and Compress PDF skipped pictures that are stored the way PNG stores them, which many programs do, or without any compression.
- [x] 42. Joining very fine recordings (96,000 samples a second) into an MP3 failed.
- [x] 43. Making a small GIF from a video was slower than it had to be.
- [x] 44. Some messages were too technical or repeated everything that was typed.

## Found while finishing the live preview (1 January 2027)

- [x] 45. On a phone, the settings were hidden behind an Options button, and most tools did not show the result before the button was pressed. Now the settings are open under a preview that stays in view.
- [x] 46. The collage left empty spaces when the last row was not full. Rows now fill the whole width.
- [x] 47. A border of a fixed number of pixels was invisible on large photos. Its size is now a share of the photo.
- [x] 48. Previews stood still for 5 to 8 seconds when the app was in the background.
- [x] 49. The blurred border took 13 seconds on a 50 megapixel photo. Now 6.
- [x] 50. The preview of a PDF with a password only said "No preview for this file". Now it says what to do.
- [x] 51. Modern phones held sideways got the laptop layout: the day and night button was cut off and the settings had almost no room. The top bar was also too wide in windows of 861 to 930 pixels.

## Not tested yet

iPhone, Safari, Firefox, Mac, Linux, voice recording, saving from a real link, the two Docker tools.
