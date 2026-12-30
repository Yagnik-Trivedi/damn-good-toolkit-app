# Design inspiration and motion

Give this to Claude Design together with `claude-design-prompt.md`. The brief says **what** to build. This says **how it should feel**. Where the two disagree, the brief wins on structure and this file wins on motion.

Borrow the thinking behind these references. Do not copy anyone's logo, artwork, layout or typeface.

---

## The big idea: a tiny print shop

Every other converter site looks like software. This one should feel like a **Risograph print shop**: paper, a few strong inks, honest machinery, and someone who enjoys the work.

It suits the product, not just the look:

| Print shop | Toolkit |
|---|---|
| A sheet of paper | A file |
| An ink drum | A tool family |
| Loading the tray | Dropping files |
| Layers out of line | Work in progress |
| **Layers snapping into line** | **Finished** |
| The stack in the out-tray | Results |

### The signature moment: "in register"

Riso prints are made one ink at a time, so the layers never line up perfectly. Printers call perfect alignment being *in register*.

- While a file is processing, its thumbnail and name show two ink layers slightly out of line.
- They drift closer as progress rises.
- When the file is done, they **snap into line** and the stamp lands.

One idea works as the logo, the loader, the progress display and the reward. If only one animation gets polished, polish this one.

### Five inks for five families

Print approximations to start from. Adjust them until they work on screen.

| Family | Ink | Start from |
|---|---|---|
| Image | Orange | `#FF6C2F` |
| SVG | Green | `#00A95C` |
| PDF | Blue | `#0078BF` |
| Video | Pink | `#FF48B0` |
| Audio | Yellow | `#FFE800` |

- Paper is warm off-white. Text is near-black, never coloured.
- Use inks as **areas and shapes**, with dark text on top. Most of these inks fail contrast as small text on paper, and yellow always will.
- A tool page uses its own family's ink plus black. Only the home page shows all five together.
- Where two inks overlap, let them mix (`mix-blend-mode: multiply`).
- Dark theme is **dark paper**, not inverted colours. `multiply` disappears on dark, so use `screen` and slightly softer inks.
- Every family also has its own shape, so colour is never the only clue.

---

## Where the ideas come from

### Outside software

**Risograph printing.** One to four inks per project, new colours made by overlap, and slight misalignment accepted as part of the charm.
*Take:* few colours, visible layers, halftone dots instead of gradients.
*Leave:* grain over everything. Texture belongs on large shapes, never behind text or controls.
[Intro to Risograph](https://dribbble.com/stories/2020/03/02/intro-to-risograph) · [The rise of Riso](https://www.commarts.com/columns/the-rise-of-riso) · [Riso print guide](https://web.faa.illinois.edu/app/uploads/sites/6/2021/05/riso_print_guide.pdf)

**The New York subway.** Vignelli's 1972 map gave every line one colour, used only 45° and 90° angles, and dropped every detail that did not help you travel. It was also criticised for dropping too much.
*Take:* one bold marker per family, used the same way everywhere, so 100+ tools stay navigable.
*Learn from the criticism:* never simplify away something people need to find their way.
[MoMA](https://www.moma.org/collection/works/89300) · [How Vignelli's design still influences the map](https://medium.com/nightingale/how-vignellis-design-still-influences-nyc-s-subway-maps-today-63159e8845c9) · [Design Observer](https://designobserver.com/mr-vignellis-map/)

**Teenage Engineering.** The OP-1 synthesiser has a handful of coloured knobs, each matching something on its small, playful screen. Its founder describes setting himself restrictions before designing.
*Take:* every control visibly belongs to the thing it changes. Sliders feel like good hardware: solid, exact, with marked stops.
*Leave:* mystery. Their devices reward hours of learning, and our users have ten seconds.
[Wallpaper on the OP-1](https://wallpaper.com/lifestyle/the-op-1-synthesiser-by-teenage-engineering) · [SFMOMA interview](https://www.sfmoma.org/read/stay-curious-stay-naive-an-interview-with-teenage-engineering-jesper-kouthoofd/)

**Split-flap departure boards.** People remember them fondly because change is physical: you see and hear characters ripple into place.
*Take:* use it for numbers that matter, such as `4.2 MB → 610 KB` or `38 of 120`. Only changed digits flip, left to right.
*Leave:* flipping whole sentences. Sound stays **off** by default.
[Split-flap display](https://en.wikipedia.org/wiki/Split-flap_display) · [How the Solari board became a travel icon](https://executivetraveller.com/solari-board)

**Indian truck art and hand-painted signs.** Confident lettering with built-in shadow, warmth and humour, in many scripts, and different from state to state. It is a living craft now being replaced by stickers and printed banners.
*Take:* the confidence and wit, for big headings, empty states and the finished stamp. Give Gujarati and Hindi the same care as English.
*Leave:* pasting on motifs as decoration, or copying a painter's work. If the influence becomes obvious, credit it or commission a sign painter.
[Why India's street lettering inspires designers](https://www.creativeboom.com/books/why-indias-disappearing-street-lettering-is-unmissable-inspiration-for-designers/) · [India's sign-wallas](https://bl.ag/indias-sign-wallas-on-the-brush-on-the-subcontinent) · [India's truck art](https://hyperallergic.com/india-vibrant-idiosyncratic-truck-art)

### Inside software

**McMaster-Carr.** An industrial parts catalogue loved for its speed and restraint. It looks plain, and people get in, find the part, and get back to work.
*Take:* density where people browse, instant search, nothing between arriving and doing. **Speed is the first animation.**
[It's Nice That](https://www.itsnicethat.com/articles/mcmaster-carr) · [Why it is so fast](https://www.unsung.aresluna.org/everything-possible-to-make-this-website-as-fast-as-they-can/)

**Squoosh.** Drop an image and work starts at once, with a draggable line between before and after.
*Take:* the comparison is the interface, not a feature inside it.
*Improve:* Squoosh centres on one image. We need the same clarity for 500.
[Squoosh source](https://github.com/GoogleChromeLabs/squoosh)

**Family (wallet app).** Its designer describes interfaces you move through like water, with complexity revealed gradually.
*Take:* one tray that changes shape from options to progress to results, instead of three separate screens.
[Family Values](https://benji.org/family-values)

---

## Motion

### Rules

1. **Motion answers a question:** where did it go, what changed, is it working, is it done? If it answers none, remove it.
2. **The more often it happens, the less it moves.** Search and keyboard shortcuts: no animation. First drop: a little theatre. Finishing a job: a small celebration.
3. **Never make people wait for it.** Everything can be interrupted and works while still moving.
4. **Start fast, land softly.** Ease out for anything entering or leaving. Avoid ease-in, which feels slow to respond.
5. **Only move `transform` and `opacity`**, so a budget phone stays smooth.
6. **Nothing loops forever** except a real progress indicator.

Rules 2 to 4 follow Emil Kowalski's advice: [Great animations](https://emilkowal.ski/ui/great-animations) · [7 practical tips](https://emilkowal.ski/ui/7-practical-animation-tips)

### Timing

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);     /* enter, leave, most things */
  --ease-move: cubic-bezier(0.77, 0, 0.175, 1);   /* something travelling across the screen */
  --ease-snap: cubic-bezier(0.34, 1.4, 0.64, 1);  /* landing. Use for register and stamp only */

  --t-press: 120ms;
  --t-small: 160ms;    /* tooltip, switch, menu */
  --t-panel: 240ms;    /* sheet, tray, page change */
  --t-moment: 480ms;   /* files landing, in register. Never blocks input */
}
```

### The set pieces

| Moment | What happens | Time |
|---|---|---|
| **Files dragged over** | The tray opens slightly and the page dims behind it. The tray shows how many files are held. | 160 ms |
| **Files land** | Sheets fall from the drop point into a neat stack, 30 ms apart. Animate **8 at most**, and the rest arrive with a number that counts up. | 480 ms |
| **Tools suggested** | The best tools for those files slide out of the tray like labelled drawers. | 240 ms |
| **Open a tool** | The tool's marker grows into the page header while the ink colour spreads. Files stay where they are. | 240 ms |
| **Press the main button** | It pushes down like a real key, then becomes the progress bar in the same place. | 120 ms |
| **Processing** | Two ink layers out of line, drifting closer with real progress. | Real progress |
| **A file finishes** | Its layers snap into line. | 240 ms |
| **Size saved** | Digits flip from old to new, then the bar shrinks to the true proportion. | 480 ms |
| **Everything finishes** | One rubber stamp lands on the stack: "Damn good." Tilted, slightly uneven ink, once only. | 480 ms |
| **A file fails** | It slides out of the stack, stays readable, and says why. No shaking, no flashing red. | 240 ms |
| **Reorder pages** | The held page lifts and tilts 2°. The others move aside with a spring. | Follows finger |
| **Compare** | On first view only, the divider slides a little to show that it moves. | 480 ms |
| **Trim a video** | The strip outside the selection fades like paper that has been cut away. | 160 ms |
| **Change theme** | New paper slides over the old from the switch. | 240 ms |

With 500 files, only what is on screen animates. If files finish faster than about 10 per second, stop celebrating each one and move the total instead.

### Reduced motion

When `prefers-reduced-motion` is on: no travelling, tilting, flipping, bouncing or drifting. Use 120 ms fades. The state change must stay just as clear: layers simply appear aligned, digits simply change, the stamp simply appears.

### Building it without libraries

- `document.startViewTransition()` for moving between home, tool and results. Chrome lists support in current Chrome, Edge, Firefox and Safari. Check that it exists first, and switch instantly when it does not. [Chrome guide](https://developer.chrome.com/docs/web-platform/view-transitions) · [2025 support update](https://developer.chrome.com/blog/view-transitions-in-2025)
- The Web Animations API (`element.animate`) for landings and flips, because it can be cancelled.
- Pointer events and a small spring function for dragging.
- CSS radial gradients or one small SVG pattern for halftone dots. No large texture images.

---

## Layout

- **Paper, not cards.** Use rules, trays, tabs and overlap. Avoid floating rounded boxes with soft shadows.
- **Shadows are hard and short**, like a sheet on a desk.
- **The home page is a contents page**, not a wall of tiles: five sections with big markers, popular tools large, rare tools as dense readable lines.
- **Type:** one display face with real character for headings, one very readable face for everything else, and even-width digits for sizes and times. Check that Gujarati and Devanagari have matching weights.
- **Slightly imperfect on purpose:** the logo a touch out of register, a stamp not quite straight. Controls, text and grids stay perfectly aligned.

## Voice

Short, warm, slightly cheeky. Never cheeky about errors, passwords or privacy.

| Moment | Say |
|---|---|
| Empty | Drop something. Anything. |
| 200+ files | 214 files. We've got this. |
| Done | Damn good. |
| Already small | This was already small. We left it alone. |
| Failed file | page-12.pdf is damaged. The other 23 are done. |
| Privacy | Your files stay on this device. |

---

## Two backup directions

If the print shop does not work after an honest try, commit fully to one of these. Do not mix them.

1. **Transit system.** Tools are stations, families are lines, a workflow is a route with changes. Strong for navigation, and natural for the workflow builder.
2. **Bench instrument.** One beautifully made device with physical controls and a small screen. Strong for tool pages, weaker for browsing 100+ tools.

## Test before calling it finished

1. Cover the logo. Would someone still recognise the site from a screenshot?
2. Use one tool ten times in a row. Does any animation become annoying? Cut it.
3. Turn on reduced motion. Is everything still clear?
4. View it in greyscale. Can you still tell the families apart?
5. Slow the processor six times in browser tools and drop 500 files. Is it still smooth?
