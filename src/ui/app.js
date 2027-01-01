// The interface. Design source: docs/damn-good-toolkit.html
import { getTools, openPdf, run } from '../engine/client';
import { findMedia, saveMedia, webPageToPdf } from '../engine/link';
import { catalog, META, shownOptions, WHEN } from './catalog';
import { find } from './find';
import { openHtml, renderHtml } from './html';
import { chatter, did, facts, timeLeft } from './changed';
import { ANDROID, INSTALLED, saveNative, working } from './native';
import { appFiles, save, startOffline } from './offline';
import { plan } from './plan';

const TOOLS = catalog(await getTools().catch((e) => { document.querySelector('#main').textContent = 'The tools could not be loaded. Check your connection and reload the page.'; throw e; })).filter((x) => !ANDROID || !x.server) // there is no server part on Android
  .filter((x) => !INSTALLED || !['office-to-pdf', 'web-to-pdf'].includes(x.id)) // these need a separate converter
  .map((x) => INSTALLED ? { ...x, download: undefined } : x); // installed apps have the AI models inside
const IMG = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'gif', 'bmp', 'tif', 'tiff', 'ico'];
const SVG = ['svg'];
const PDF = ['pdf'];
const VID = ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'ts'];
const AUD = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'weba'];

const FAMILIES = {
  image: { name: 'Image', plural: 'Image tools', blurb: 'Photos, screenshots, scans.', shape: 'photo', groups: ['Everyday', 'Clean up', 'Look', 'Frame', 'Combine', 'Handy'] },
  svg: { name: 'SVG', plural: 'SVG tools', blurb: 'Icons, logos, drawings that scale.', shape: 'vector', groups: ['Convert', 'Improve'] },
  pdf: { name: 'PDF', plural: 'PDF tools', blurb: 'Documents, forms, notes.', shape: 'page', groups: ['Convert', 'Organise', 'Edit', 'Protect', 'Improve'] },
  video: { name: 'Video', plural: 'Video tools', blurb: 'Clips, screen recordings, GIFs.', shape: 'clip', groups: ['Everyday', 'Pictures', 'Sound', 'Change'] },
  audio: { name: 'Audio', plural: 'Audio tools', blurb: 'Songs, voice notes, podcasts.', shape: 'wave', groups: ['Everyday', 'Change', 'Extra'] }
};

/* 2. ICONS. One solid 24-unit style, defined once, used through <use>. */
const P = 'M4 1h11l5 5v17H4z';
const ICONS = {
  convert: 'M2 7h12V2.5l8 7H2zM22 17H10v4.5l-8-7h20z',
  compress: 'M10 1h4v4h4l-6 5.5L6 5h4zM3 10.8h18v2.4H3zM10 23h4v-4h4l-6-5.5L6 19h4z',
  resize: 'M3 3h9L8.5 6.5l9 9L21 12v9h-9l3.5-3.5-9-9L3 12z',
  crop: 'M6 1h3v5h9v9h5v3h-5v5h-3v-5H6V9H1V6h5zM9 9v6h6V9z',
  star: 'M12 1.5l3.2 6.7 7.3.9-5.4 5 1.4 7.3L12 17.8l-6.5 3.6 1.4-7.3-5.4-5 7.3-.9z',
  rotate: 'M12 3a9 9 0 1 1-8.5 6h3.3A6 6 0 1 0 12 6v4L5.5 5 12 0z',
  flip: 'M10 4v16H1zM14 4v16h9zM11.2 1h1.6v22h-1.6z',
  tilt: 'M7 3l15 5-5 14L2 17zM8.5 9.5l-1 2.8 8 2.7 1-2.8z',
  pinoff: 'M12 1a8 8 0 0 1 8 8c0 6-8 14-8 14S4 15 4 9a8 8 0 0 1 8-8zM9.9 5.5 8.5 6.9 10.6 9l-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4L13.4 9l2.1-2.1-1.4-1.4L12 7.6z',
  hide: 'M3 3h6v6H3zM9 9h6v6H9zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z',
  trim: 'M6 14.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM18 14.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM6 1l9 13-2 2.2L4.5 4zM18 1l1.5 3L14.5 11 12.6 8.6zM10.5 11.8l1.5 2.5-1 1.7L9 14.2z',
  drop: 'M12 1s8 8.5 8 14a8 8 0 0 1-16 0C4 9.5 12 1 12 1zM12 6.5V20a5 5 0 0 0 5-5c0-2.5-2.5-6-5-8.5z',
  fill: 'M9.5 1l11 11-8 8a2.5 2.5 0 0 1-3.5 0L2.5 13.5a2.5 2.5 0 0 1 0-3.5l5-5L6 3.2zM5.5 11h11L11 5.5zM21 14.5s2 3 2 5a2 2 0 0 1-4 0c0-2 2-5 2-5z',
  person: 'M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM2.5 22.5c0-6 4.5-9 9.5-9s9.5 3 9.5 9z',
  upscale: 'M2 12h10v10H2zM14 2h8v8l-3-3-4.5 4.5-2-2L17 5z',
  sliders: 'M4 2h3v5h2v4H7v11H4V11H2V7h2zM10.5 2h3v11h2v4h-2v5h-3v-5h-2v-4h2zM17 2h3v3h2v4h-2v13h-3V9h-2V5h2z',
  half: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM12 5v14a7 7 0 0 0 0-14z',
  thresh: 'M2 2h20v20H2zM5 19h14V5z',
  polaroid: 'M3 2h18v20H3zM6 5v11h12V5z',
  invert: 'M2 2h20v20H2zM12 5v3.5a3.5 3.5 0 0 1 0 7V19h7V5z',
  duo: 'M9 4a8 8 0 1 1 0 16A8 8 0 0 1 9 4zM15 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z',
  steps: 'M2 22v-6h5v-5h5V6h5V1h5v21z',
  vignette: 'M2 3h20v18H2zM12 6.5c-5 0-7.5 2.5-7.5 5.5s2.5 5.5 7.5 5.5 7.5-2.5 7.5-5.5-2.5-5.5-7.5-5.5z',
  blur: 'M12 1s8 8.5 8 14a8 8 0 0 1-16 0C4 9.5 12 1 12 1z',
  sharp: 'M12 2l10.5 19.5h-21zM12 8.5v10h5.3z',
  opacity: 'M2 2h10v10H2zM12 12h10v10H12zM14 2h3v3h-3zM19 2h3v3h-3zM14 7h3v3h-3zM19 7h3v3h-3zM2 14h3v3H2zM7 14h3v3H7zM2 19h3v3H2zM7 19h3v3H7z',
  border: 'M2 2h20v20H2zM6 6v12h12V6z',
  round: 'M2 22V11a9 9 0 0 1 9-9h11v5H11a4 4 0 0 0-4 4v11z',
  square: 'M2 2h20v20H2zM5 5v3h14V5zM5 16v3h14v-3z',
  stamp: 'M8 6a4 4 0 1 1 8 0c0 3-2 4-2 7h6v5H4v-5h6c0-3-2-4-2-7zM4 20h16v2.5H4z',
  collage: 'M2 2h9v12H2zM13 2h9v6h-9zM13 10h9v12h-9zM2 16h9v6H2z',
  join: 'M1 5h6.3v14H1zM8.8 5h6.4v14H8.8zM16.7 5H23v14h-6.3z',
  film: 'M2 4h20v16H2zM4 6v2.5h2V6zM4 10.7v2.6h2v-2.6zM4 15.5V18h2v-2.5zM18 6v2.5h2V6zM18 10.7v2.6h2v-2.6zM18 15.5V18h2v-2.5zM9.5 7.5v9l6-4.5z',
  frames: 'M6 2h16v14H6zM2 6h2.4v11.6H18V20H2z',
  passport: 'M4 1h16v22H4zM12 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 5zM6.5 18.5h11c0-3.5-2.5-5.5-5.5-5.5s-5.5 2-5.5 5.5z',
  browser: 'M2 3h20v18H2zM4.5 5.5V8H7V5.5zM4.5 10v8.5h15V10z',
  swatches: 'M2 2h6v17a3 3 0 0 1-6 0zM10 7l4-4 5 5-9 9zM12.5 22l6-6H22v6z',
  copies: 'M2 2h13v13H2zM17 8h5v14H8v-5h9z',
  rename: 'M16 1.5l6.5 6.5L9 21.5H2.5V15zM14 19h8.5v3H11.5z',
  ocr: 'M2 2h6v3H5v3H2zM16 2h6v6h-3V5h-3zM2 16h3v3h3v3H2zM19 16h3v6h-6v-3h3zM7 7h10v3.2h-3.4V17h-3.2v-6.8H7z',
  vector: 'M2 2h6.5v6.5H2zM15.5 15.5H22V22h-6.5zM8.5 4H11c6 0 9.5 4 9.5 9.5V14h-3v-.5C17.5 9.5 15 7 11 7H8.5z',
  nib: 'M12 .5l6 12.5-4 7h-4l-4-7zM12 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 21h8v2.5H8z',
  shield: 'M12 1l9 3.5V11c0 6-4 10-9 12-5-2-9-6-9-12V4.5zM10.7 16.7 17.5 9.9l-2-2-4.8 4.8-2.2-2.2-2 2z',
  roller: 'M3 2h14v7H3zM18.5 4H22v8h-9v3h1.5v8h-5v-8H11v-5h8.5V6.5h-1z',
  code: 'M8 4.5l2.3 2.3L5 12l5.3 5.2L8 19.5.5 12zM16 4.5L23.5 12 16 19.5l-2.3-2.3L19 12l-5.3-5.2z',
  photopage: P + 'M7 19h10l-3.5-5.5-2.5 3.5-1.5-2z',
  pagephoto: 'M2 1h10v9H9v11H2zM11 12h12v11H11zM13 21h8l-2.8-4.5-2 2.5-1.2-1.3z',
  photo: 'M1 4h22v16H1zM7 7a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 7 7zM4 17.5h16l-5.5-7.3-4 5L8 12.7z',
  page: P + 'M7 9.5v2h10v-2zM7 13.5v2h10v-2zM7 17.5v2h6v-2z',
  text: P + 'M7 9.5v2h10v-2zM7 13.5v2h10v-2zM7 17.5v2h6v-2z',
  office: P + 'M6.5 10l2 8.5H11l1-4.5 1 4.5h2.5l2-8.5h-2.2l-1.1 5-1.1-5h-2.2l-1.1 5-1.1-5z',
  globe: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM4.6 11h4.9c.1-2.2.5-4.2 1-5.8A7.5 7.5 0 0 0 4.6 11zm14.8 0a7.5 7.5 0 0 0-5.9-5.8c.5 1.6.9 3.6 1 5.8zM4.6 13a7.5 7.5 0 0 0 5.9 5.8c-.5-1.6-.9-3.6-1-5.8zm9.9 0c-.1 2.2-.5 4.2-1 5.8a7.5 7.5 0 0 0 5.9-5.8z',
  merge: 'M2 2h8v9H2zM14 2h8v9h-8zM10.5 12h3v3H18l-6 7.5L6 15h4.5z',
  split: 'M3 2h18v7.5H3zM3 14.5h18V22H3zM1 11.2h4v1.6H1zM7 11.2h4v1.6H7zM13 11.2h4v1.6h-4zM19 11.2h4v1.6h-4z',
  pages: 'M2 2h8.5v9H2zM13.5 2H22v9h-8.5zM2 13h8.5v9H2zM13.5 13H22v9h-8.5z',
  extract: 'M2 1h11v8H9v8h4v6H2zM15 8l8 5-8 5v-3.5h-4v-3h4z',
  pagex: P + 'M8.9 9.5 7.5 10.9 10.6 14l-3.1 3.1 1.4 1.4 3.1-3.1 3.1 3.1 1.4-1.4-3.1-3.1 3.1-3.1-1.4-1.4-3.1 3.1z',
  pageplus: P + 'M10.8 9.5v3.3H7.5v2.4h3.3v3.3h2.4v-3.3h3.3v-2.4h-3.3V9.5z',
  nup: 'M3 1h18v22H3zM5.5 3.5v7.2h5.3V3.5zM13.2 3.5v7.2h5.3V3.5zM5.5 13.3v7.2h5.3v-7.2zM13.2 13.3v7.2h5.3v-7.2z',
  pagenum: P + 'M9 15.5V20h6v-4.5z',
  header: 'M4 1h16v22H4zM6.5 3.5V7h11V3.5zM6.5 17v3.5h11V17z',
  marker: 'M14 1l8 8-9.5 9H5v-7.5zM2 20h20v3H2z',
  type: 'M3 3h18v6h-3V7h-4v11h3v3H7v-3h3V7H6v2H3z',
  form: 'M3 2h18v20H3zM6 6v4h12V6zM6 14v4h5v-4z',
  sign: 'M17 1l6 6-11 11-7 1 1-7zM2 20.5c4-2 6 1 9 0s5-2 11 0V23c-5-1.5-8 .5-11 .5S5 21.5 2 23z',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3h2v13H4V10zM9 10h6V7a3 3 0 0 0-6 0zM10.7 14v4.5h2.6V14z',
  unlock: 'M6 10V7a6 6 0 0 1 11.6-2.1l-2.7 1.2A3 3 0 0 0 9 7v3h11v13H4V10zM10.7 14v4.5h2.6V14z',
  redact: 'M2 4h20v5H2zM2 11h13v5H2zM2 18h17v3H2z',
  info: P + 'M10.7 8.5V11h2.6V8.5zM10.7 12.5v7h2.6v-7z',
  wrench: 'M21.5 6.5 17 11l-4-4 4.5-4.5A6.5 6.5 0 0 0 9 10.3L1.8 17.5a3.3 3.3 0 0 0 4.7 4.7l7.2-7.2a6.5 6.5 0 0 0 7.8-8.5z',
  layers: 'M12 1.5l11 6.5-11 6.5L1 8zM3.5 11.8 12 16.8l8.5-5L23 13.3l-11 6.5-11-6.5z',
  compare: 'M2 3h9v18H2zM13 3h9v18h-9zM15.5 6v2h4V6zM15.5 10v2h4v-2z',
  flow: 'M2 2h7v7H2zM15 8.5h7v7h-7zM2 15h7v7H2zM10 4.5h4V8h-2v-.5h-2zM10 19.5v-3h2V16h2v3.5z',
  clip: 'M1 4h22v16H1zM9.5 7.5v9l7-4.5z',
  note: 'M9 3l12-2v16.5a3.5 3.5 0 1 1-3-3.5V6.5l-6 1V20a3.5 3.5 0 1 1-3-3.5z',
  mute: 'M11 3v18l-6-5H1V8h4zM14.5 8 16 6.5l2.5 2.5L21 6.5 22.5 8 20 10.5 22.5 13 21 14.5 18.5 12 16 14.5 14.5 13 17 10.5z',
  volume: 'M11 3v18l-6-5H1V8h4zM13.5 8c3 1.5 3 6.5 0 8zM15 3.5c8 2 8 15 0 17V17.8c4.5-2 4.5-9.6 0-11.6z',
  swapnote: 'M6 2l8-1.5V11a2.8 2.8 0 1 1-2.4-2.8V4.5L8.4 5.2V13A2.8 2.8 0 1 1 6 10.2zM14 15.5h4V13l5 4.5-5 4.5v-2.5h-4z',
  speed: 'M2 4l9 8-9 8zM12 4l9 8-9 8zM21.5 4H24v16h-2.5z', reverse: 'M22 4l-9 8 9 8zM12 4l-9 8 9 8zM0 4h2.5v16H0z',
  wave: 'M1 9h2.6v6H1zM5.8 5h2.6v14H5.8zM10.7 1.5h2.6v21h-2.6zM15.6 6h2.6v12h-2.6zM20.4 9.5H23v5h-2.6z',
  fadeio: 'M1 20 9 5v15zM10.5 5h3v15h-3zM23 20 15 5v15z',
  mic: 'M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zM4 10h2.7a5.3 5.3 0 0 0 10.6 0H20a8 8 0 0 1-6.7 7.8V20.5H17V23H7v-2.5h3.7v-2.7A8 8 0 0 1 4 10z',
  play: 'M5 2l16 10L5 22z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', stop: 'M4 4h16v16H4z', undo: 'M9 3v5h5a6 6 0 0 1 0 12H6v-3h8a3 3 0 0 0 0-6H9v5L1.5 9.5z', prev: 'M20 4v16L8 12zM4 4h3v16H4z', nextf: 'M4 4v16l12-8zM17 4h3v16h-3z',
  search: 'M10 2a8 8 0 0 1 6.5 12.7l5.5 5.5-1.9 1.9-5.5-5.5A8 8 0 1 1 10 2zm0 2.7a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z',
  close: 'M5.5 3.5 12 10l6.5-6.5 2 2L14 12l6.5 6.5-2 2L12 14l-6.5 6.5-2-2L10 12 3.5 5.5z',
  plus: 'M10.6 3h2.8v7.6H21v2.8h-7.6V21h-2.8v-7.6H3v-2.8h7.6z', minus: 'M3 10.6h18v2.8H3z',
  menu: 'M3 6h18v2.6H3zM3 15.4h18V18H3z',
  trash: 'M9 1.5h6v2h6v2.8H3V3.5h6zM5 8h14l-1 14.5H6zM9 11v8.5h1.8V11zM13.2 11v8.5H15V11z',
  download: 'M10.6 2h2.8v9.5H18l-6 6.5-6-6.5h4.6zM3 19.5h18v2.8H3z',
  home: 'M12 2L1.5 11.5H5V22h5v-6.5h4V22h5V11.5h3.5z',
  up: 'M12 3.5l8 9h-5v8H9v-8H4z', down: 'M12 20.5l8-9h-5v-8H9v8H4z', left: 'M3.5 12l9-8v5h8v6h-8v5z', right: 'M20.5 12l-9-8v5h-8v6h8v5z',
  grip: 'M7.5 4h3v3h-3zM13.5 4h3v3h-3zM7.5 10.5h3v3h-3zM13.5 10.5h3v3h-3zM7.5 17h3v3h-3zM13.5 17h3v3h-3z',
  check: 'M9 20.5l-7.5-7.5 2.5-2.5 5 5L20 4.5 22.5 7z',
  alert: 'M12 1.5l11.5 20.5H.5zM10.7 9v6.5h2.6V9zM10.7 17v2.5h2.6V17z',
  folder: 'M1 4h8l3 3h11v14H1z', paste: 'M8 1h8v3h5v19H3V4h5zM10 3v3h4V3z',
  eye: 'M12 4c6 0 10 5 11 8-1 3-5 8-11 8S2 15 1 12c1-3 5-8 11-8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  chevron: 'M4 7.5l8 8 8-8 2 2-10 10-10-10z',
  device: 'M6 1h12v22H6zM8.5 4v13h7V4z',
  cloud: 'M7 20a6 6 0 0 1-1-11.9A7 7 0 0 1 19 9a5.5 5.5 0 0 1-1 11h-4.5v-5H17l-5-6-5 6h3.5v5z',
  grid: 'M3 3h7.5v7.5H3zM13.5 3H21v7.5h-7.5zM3 13.5h7.5V21H3zM13.5 13.5H21V21h-7.5z', list: 'M3 4h18v3.5H3zM3 10.2h18v3.6H3zM3 16.5h18V20H3z'
};


/* ==========================================================================
   3. ENGINE. Workspaces add `marks` to the options: what was marked on screen.
   plan() turns them into one or more engine tools for each file.
   ========================================================================== */
const TYPES = { svg: 'image/svg+xml', pdf: 'application/pdf' };
const toFile = (src) => (o) => { const f = new File([o.blob ?? o.bytes], o.name, { type: TYPES[extOf(o.name)] ?? '' }); sourceOf.set(f, sourceOf.get(src) ?? src); f.note = o.note; return f; };
const engine = {
  async run(id, files, { marks, ...values }, { signal, onResult, onProgress }) {
    const tool = toolById(id);
    if (!marks) return run(tool.engine ?? id, files, values, { signal, onResult, onProgress });
    const jobs = tool.mode === 'all' ? [files] : files.map((f) => [f]);
    // ponytail: one file at a time, since each may have its own marks; use lanes if big batches feel slow
    for (const [i, input] of jobs.entries()) {
      signal?.throwIfAborted();
      const steps = plan(id, input, values, marks); let current = input, output = [], named, error = steps.length ? undefined : 'Nothing is marked on this file yet.';
      for (const [k, { tool: step, options, add }] of steps.entries()) {
        const [r] = await run(step, add ? [...current, add] : current, options, { signal, onProgress: (f) => onProgress?.((k + f) / steps.length, i) });
        if (r.error) { error = r.error; break; }
        output = r.output; if (step === id) named = output; current = output.map((o) => new File([o.bytes], input[0].name));
      }
      if (output.length === 1 && named?.length === 1) output = [{ ...output[0], name: named[0].name }]; // named after this tool, not the last step
      onResult?.({ input, output: error ? [] : output, error }, i + 1, jobs.length);
    }
  }
};
// PDFs that are open for showing pages. They close when the page changes.
const opened = new Map();
const pdfOf = (file) => { if (!opened.has(file)) opened.set(file, openPdf(file)); return opened.get(file); };
const closePdfs = () => { for (const p of opened.values()) p.then((d) => d.close(), () => {}); opened.clear(); };

/* ==========================================================================
   4. SMALL HELPERS
   ========================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 860px), (max-width: 1024px) and (max-height: 480px)');

// Builds elements. Strings always become text nodes, so file names are never read as HTML.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (k in el && !k.includes('-') && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
function s(tag, props = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}
const icon = (name) => s('svg', { class: 'ic', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('use', { href: `#i-${name}` }));

// Family marker: one shape per family, with the tool's icon on it.
const SHAPES = {
  image: ['M24 1a23 23 0 1 1 0 46 23 23 0 0 1 0-46z', 12, 12, 24], svg: ['M24 0l25 46H-1z', 14.5, 21.5, 19], pdf: ['M2 2h44v44H2z', 11, 11, 26],
  video: ['M24-1l25 25-25 25L-1 24z', 13.5, 13.5, 21], audio: ['M3 1h17a23 23 0 0 1 0 46H3z', 10, 12.5, 23]
};
function marker(family, name, cls = 'mk') {
  const [, x, y, size] = SHAPES[family];
  return s('svg', { class: cls, viewBox: '0 0 48 48', 'aria-hidden': 'true' }, s('use', { href: `#s-${family}`, class: 'shape' }),
    s('use', { href: `#i-${name}`, class: 'glyph', x, y, width: size, height: size }));
}
const meta = (tool) => META[tool.id] ?? {};
const toolById = (id) => TOOLS.find((x) => x.id === id);
const toolMark = (tool) => marker(tool.category, meta(tool).icon ?? FAMILIES[tool.category].shape);

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('dgt.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('dgt.' + k, JSON.stringify(v)); } catch { /* private mode: keep going */ } },
  clear() { try { Object.keys(localStorage).filter((k) => k.startsWith('dgt.')).forEach((k) => localStorage.removeItem(k)); } catch { /* same */ } }
};
const LOW = 30, settings = { theme: 'system', language: 'en', quality: 0, ...store.get('settings', {}) };
if (settings.quality < LOW) settings.quality = 0; // version 1.0.0 could set this by accident while scrolling

const size = (b) => b < 1000 ? `${Math.round(b)} B` : b < 1e6 ? `${Math.round(b / 1e3)} KB` : b < 1e9 ? `${(b / 1e6).toFixed(b < 1e8 ? 1 : 0)} MB` : `${(b / 1e9).toFixed(1)} GB`;
const byteLen = (b) => b.byteLength ?? b.size;
const clock = (sec) => `${Math.floor(sec / 60)}:${(sec % 60).toFixed(2).padStart(5, '0')}`;
const extOf = (n) => (n.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let sayTimer;
function announce(text) { clearTimeout(sayTimer); $('#live').textContent = ''; sayTimer = setTimeout(() => { $('#live').textContent = text; }, 80); }
let toastTimer;
function toast(text, action, fn) {
  $('.toast')?.remove(); clearTimeout(toastTimer);
  const el = h('div', { class: 'toast' }, h('span', {}, text), action && h('button', { class: 'btn', onclick: () => { el.remove(); fn(); } }, action));
  document.body.append(el); announce(text);
  toastTimer = setTimeout(() => el.remove(), action ? 8000 : 4500);
}
function dialog(title, body, buttons, cls = '') {
  const d = h('dialog', { class: cls, 'aria-labelledby': 'dlg-t' }, h('div', { class: 'dlg' }, h('h1', { id: 'dlg-t' }, title), body, h('div', { class: 'row' },
    buttons.map((b) => h('button', { class: `btn ${b.main ? 'main' : ''}`, autofocus: !!b.safe, onclick: () => { if (b.fn?.() !== false) d.close(); } }, b.label)))));
  d.addEventListener('close', () => d.remove());
  const f = document.querySelector('main [data-family]')?.dataset.family; if (f) d.dataset.family = f;
  document.body.append(d); d.showModal(); return d;
}
const animate = (el, frames, opts) => calm() ? null : el.animate(frames, opts);
const EASE = { out: 'cubic-bezier(.23,1,.32,1)', snap: 'cubic-bezier(.34,1.4,.64,1)', move: 'cubic-bezier(.77,0,.175,1)' };

// Split-flap text. Only the characters that changed turn over, left to right.
function flap(el, text) {
  if (el.dataset.v === text) return;
  el.classList.add('flap'); el.dataset.v = text;
  let label = el.firstElementChild;
  if (!label) { label = h('span', { class: 'sr' }); el.append(label); }
  label.textContent = text;
  const cells = [...el.querySelectorAll('i')];
  [...text].forEach((ch, i) => {
    let c = cells[i];
    if (!c) { c = h('i', { 'aria-hidden': 'true' }); el.append(c); }
    if (c.textContent === ch && c.className === (ch === ' ' ? 'sp' : '')) return;
    c.className = ch === ' ' ? 'sp' : ''; c.textContent = ch;
    c.getAnimations().forEach((a) => a.cancel());
    animate(c, [{ transform: 'rotateX(88deg)' }, { transform: 'none' }], { duration: 160, delay: i * 14, easing: EASE.out, fill: 'backwards' });
  });
  cells.slice(text.length).forEach((c) => c.remove());
}

// Adds long lists to the page a piece at a time, as the reader scrolls.
function inPieces(list, items, make, piece = 48) {
  let at = 0; const mark = h(list.tagName === 'UL' || list.tagName === 'OL' ? 'li' : 'div', { 'aria-hidden': 'true', style: 'height:1px;grid-column:1/-1' });
  const more = (n = piece) => {
    const f = document.createDocumentFragment();
    items.slice(at, at + n).forEach((x, k) => { const el = make(x, at + k); if (at + k > 11) el.classList.add('far'); f.append(el); });
    at += n; mark.before(f); if (at >= items.length) { io.disconnect(); mark.remove(); }
  };
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { more(); io.unobserve(mark); if (at < items.length) io.observe(mark); } }, { rootMargin: '900px' });
  list.append(mark); more(Math.max(piece, list._shown ?? 0)); if (at < items.length) io.observe(mark);
}

// Drag to reorder for lists and grids. Others move aside; the held one lifts.
function sortable(list, onDrop) {
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]'); if (!grip || e.button) return;
    e.preventDefault();
    const item = grip.closest('[data-id]'), id = e.pointerId, home = item.nextElementSibling;
    grip.setPointerCapture(id);
    const r0 = item.getBoundingClientRect(), gx = e.clientX - r0.left, gy = e.clientY - r0.top;
    let x = e.clientX, y = e.clientY, raf, quietUntil = 0, moved = false;
    item.classList.add('lifted'); document.documentElement.classList.add('is-drag');
    const place = () => { item.style.translate = 'none'; const r = item.getBoundingClientRect(); item.style.translate = `${x - gx - r.left}px ${y - gy - r.top}px`; };
    const others = () => [...list.querySelectorAll('[data-id]')].filter((o) => o !== item);
    const tick = (now) => {
      const edge = y < 150 ? y - 150 : y > innerHeight - 150 ? y - innerHeight + 150 : 0;
      if (edge) scrollBy(0, edge / 9);
      if (now > quietUntil) {
        const over = document.elementsFromPoint(x, y).map((n) => n.closest?.('[data-id]')).find((n) => n && n !== item && list.contains(n));
        if (over) {
          const after = item.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING;
          const near = others().filter((o) => { const q = o.getBoundingClientRect(); return q.bottom > -200 && q.top < innerHeight + 200; });
          const was = near.map((o) => o.getBoundingClientRect());
          over[after ? 'after' : 'before'](item); moved = true; quietUntil = now + 190;
          near.forEach((o, i) => { const q = o.getBoundingClientRect(), dx = was[i].left - q.left, dy = was[i].top - q.top; if (dx || dy) animate(o, [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 180, easing: EASE.out }); });
        }
      }
      place(); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const move = (ev) => { if (ev.pointerId === id) { x = ev.clientX; y = ev.clientY; } };
    const end = (cancel) => {
      cancelAnimationFrame(raf); document.documentElement.classList.remove('is-drag'); item.classList.remove('lifted');
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', off); removeEventListener('keydown', esc, true);
      const from = item.style.translate; item.style.translate = '';
      if (cancel) { home ? home.before(item) : list.append(item); announce('Move cancelled'); return; }
      animate(item, [{ translate: from }, { translate: '0 0' }], { duration: 200, easing: EASE.out });
      if (moved) onDrop(item.dataset.id, [...list.querySelectorAll('[data-id]')].map((o) => o.dataset.id));
    };
    const up = (ev) => ev.pointerId === id && end(false), off = () => end(true), esc = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); end(true); } };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', off); addEventListener('keydown', esc, true);
  });
}
// Shown part of a list was reordered; keep the not-yet-shown rest in place.
const reorder = (all, ids) => { const map = new Map(all.map((x) => [x.id, x])), shown = new Set(ids); return [...ids.map((i) => map.get(i)), ...all.filter((x) => !shown.has(x.id))]; };

/* 5. WORDS. Interface language. Tool names live in TOOLS. */
const WORDS = {
  en: { hero: 'Drop something. Anything.', heroSub: 'Photos, PDFs, SVGs, video, audio. Five files or five hundred. We lay out the tools that fit.', choose: 'Choose files', folder: 'Choose a folder', paste: 'Paste', stays: 'Your files stay on this device.', search: 'Search tools', home: 'Dashboard', workflows: 'Workflows', settings: 'Settings', about: 'About', add: 'Add more', clear: 'Clear all', options: 'Options', cancel: 'Cancel', all: 'Everything in the shop', fit: 'These fit', done: 'Damn good.', zip: 'Download all (ZIP)', download: 'Download', again: 'Start again', retry: 'Retry', next: 'Use these results in another tool', recent: 'Back to work', link: 'Or get files from a link', stayTitle: 'Nobody sees your files. Not even us.' },
  hi: { hero: 'कुछ भी यहाँ छोड़ें।', heroSub: 'फ़ोटो, PDF, SVG, वीडियो, ऑडियो। पाँच फ़ाइलें हों या पाँच सौ, सही टूल हम सामने रख देंगे।', choose: 'फ़ाइलें चुनें', folder: 'फ़ोल्डर चुनें', paste: 'पेस्ट करें', stays: 'आपकी फ़ाइलें इसी डिवाइस पर रहती हैं।', search: 'टूल खोजें', home: 'डैशबोर्ड', workflows: 'वर्कफ़्लो', settings: 'सेटिंग्स', about: 'जानकारी', add: 'और जोड़ें', clear: 'सब हटाएँ', options: 'विकल्प', cancel: 'रद्द करें', all: 'सारे टूल', fit: 'ये टूल काम आएँगे', done: 'एकदम बढ़िया।', zip: 'सब डाउनलोड करें (ZIP)', download: 'डाउनलोड', again: 'फिर से शुरू करें', retry: 'दोबारा कोशिश करें', next: 'इन्हें दूसरे टूल में इस्तेमाल करें', recent: 'हाल के टूल', link: 'या लिंक से फ़ाइलें लें', stayTitle: 'आपकी फ़ाइलें कोई नहीं देखता। हम भी नहीं।' },
  gu: { hero: 'કંઈ પણ અહીં મૂકો.', heroSub: 'ફોટા, PDF, SVG, વીડિયો, ઑડિયો. પાંચ ફાઇલ હોય કે પાંચસો, યોગ્ય ટૂલ અમે સામે મૂકી દઈશું.', choose: 'ફાઇલો પસંદ કરો', folder: 'ફોલ્ડર પસંદ કરો', paste: 'પેસ્ટ કરો', stays: 'તમારી ફાઇલો આ ડિવાઇસ પર જ રહે છે.', search: 'ટૂલ શોધો', home: 'ડેશબોર્ડ', workflows: 'વર્કફ્લો', settings: 'સેટિંગ્સ', about: 'માહિતી', add: 'વધુ ઉમેરો', clear: 'બધું કાઢો', options: 'વિકલ્પો', cancel: 'રદ કરો', all: 'બધાં ટૂલ', fit: 'આ ટૂલ કામ લાગશે', done: 'એકદમ જોરદાર.', zip: 'બધું ડાઉનલોડ કરો (ZIP)', download: 'ડાઉનલોડ', again: 'ફરી શરૂ કરો', retry: 'ફરી પ્રયત્ન કરો', next: 'આ પરિણામ બીજા ટૂલમાં વાપરો', recent: 'તાજેતરનાં ટૂલ', link: 'અથવા લિંકમાંથી ફાઇલો લો', stayTitle: 'તમારી ફાઇલો કોઈ જોતું નથી. અમે પણ નહીં.' }
};
const t = (k) => WORDS[settings.language]?.[k] ?? WORDS.en[k];

/* ==========================================================================
   6. FILES
   ========================================================================== */
let uid = 0, held = [];                       // the files currently loaded; they follow you between tools
const KIND = { image: IMG, svg: SVG, pdf: PDF, video: VID, audio: AUD };
const NOUN = { image: ['image', 'images'], svg: ['SVG', 'SVGs'], pdf: ['PDF', 'PDFs'], video: ['video', 'videos'], audio: ['audio file', 'audio files'], other: ['file', 'files'] };
const sourceOf = new WeakMap();               // result file -> the file it came from, for thumbnails
function kindOf(file) {
  const e = extOf(file.name);
  if (e === 'webm') return file.type.startsWith('audio') ? 'audio' : 'video';
  return Object.keys(KIND).find((k) => KIND[k].includes(e)) ?? 'other';
}
const wrapFile = (file) => ({ id: 'f' + ++uid, file, kind: kindOf(file) });
const accepts = (tool, x) => tool.accept.includes(extOf(x.file.name));
const count = (n, kind) => `${n} ${NOUN[kind][n === 1 ? 0 : 1]}`;
function describe(items) {
  const kinds = [...new Set(items.map((x) => x.kind))];
  if (kinds.length !== 1) return count(items.length, 'other');
  const exts = new Set(items.map((x) => extOf(x.file.name).replace('jpeg', 'jpg')));
  if (kinds[0] === 'image' && exts.size === 1) return `${items.length} ${[...exts][0].toUpperCase()}${items.length === 1 ? '' : 's'}`;
  return count(items.length, kinds[0]);
}
const totalSize = (items) => items.reduce((n, x) => n + x.file.size, 0);

const urls = new WeakMap();
const urlOf = (file) => { if (!urls.has(file)) urls.set(file, URL.createObjectURL(file)); return urls.get(file); };
const posters = new WeakMap(); let posterQueue = Promise.resolve();
function posterOf(file, at = 0.4) {             // one still picture from a video
  if (!posters.has(file)) {
    posterQueue = posterQueue.then(() => new Promise((ok) => {
      const v = h('video', { muted: true, preload: 'auto', playsinline: true, src: urlOf(file) }); const stop = setTimeout(() => ok(null), 4000);
      v.onerror = () => { clearTimeout(stop); ok(null); };
      v.onloadeddata = () => { v.currentTime = Math.min(at, (v.duration || 1) / 2); };
      v.onseeked = () => { clearTimeout(stop); const c = h('canvas', { width: 480, height: Math.round(480 * v.videoHeight / v.videoWidth) || 270 }); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => ok(b && URL.createObjectURL(b)), 'image/jpeg', 0.8); };
    }));
    posters.set(file, posterQueue);
  }
  return posters.get(file);
}
// Picture for a file, or its family marker when there is nothing to show.
function face(x, lazy = true) {
  const file = ['image', 'svg', 'video'].includes(x.kind) ? x.file : sourceOf.get(x.file) ?? x.file, kind = kindOf(file);
  const mark = () => { const f = SHAPES[x.kind] ? x.kind : 'pdf'; const m = marker(f, FAMILIES[f].shape); m.dataset.family = f; return m; };
  if (kind === 'image' || kind === 'svg') {
    const img = h('img', { alt: '', decoding: 'async', class: kind === 'svg' ? 'fit' : '' }); if (lazy) img.loading = 'lazy';
    img.onerror = () => img.replaceWith(mark()); img.src = urlOf(file); return img;
  }
  if (kind === 'video') {
    const box = mark(); posterOf(file).then((u) => u && box.isConnected && box.replaceWith(h('img', { alt: '', src: u }))); return box;
  }
  return mark();
}
const thumb = (x, tag = 'span') => h(tag, { class: 'thumb', 'data-family': SHAPES[x.kind] ? x.kind : 'pdf' }, face(x));
// The same picture as two ink layers. --o moves them from out of line (1) to in register (0).
const inkLayers = (x) => [h('span', { class: 'l1' }, face(x)), h('span', { class: 'l2' }, face(x))];

function download(name, bytes) {
  if (ANDROID) return void saveNative(name, new Blob([bytes])).then((f) => toast(`${f.name} is saved in Documents, in the folder Damn Good Toolkit`, 'Share', f.share), () => toast('The file could not be saved. Check that there is enough free space.'));
  const a = h('a', { href: URL.createObjectURL(new Blob([bytes])), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
async function downloadZip(files, zipName) {   // stored, not compressed: the files are already small
  if (files.reduce((n, f) => n + byteLen(f.bytes), 0) > 4e9) return toast('Together these are too big for one ZIP. Download them one by one.');
  const enc = new TextEncoder(), parts = [], dir = [], used = new Map(); let off = 0;
  for (const f of files) {
    const seen = used.get(f.name) ?? 0; used.set(f.name, seen + 1);
    const name = enc.encode(seen ? f.name.replace(/(\.[^.]+)?$/, ` (${seen + 1})$1`) : f.name);
    const data = new Uint8Array(await f.bytes.arrayBuffer());
    let c = 0xFFFFFFFF; for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
    const head = (sig, extra) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let p = 0; const w = (n, b) => { b === 4 ? v.setUint32(p, n, true) : v.setUint16(p, n, true); p += b; }; w(sig, 4); if (extra) w(20, 2); w(20, 2); w(0x800, 2); w(0, 2); w(0, 2); w(0x5C21, 2); w(c, 4); w(data.length, 4); w(data.length, 4); w(name.length, 2); w(0, 2); if (extra) { w(0, 2); w(0, 2); w(0, 2); w(0, 4); w(off, 4); } return v.buffer; };
    parts.push(head(0x04034b50), name, f.bytes); dir.push(head(0x02014b50, true), name); off += 30 + name.length + data.length;
    await new Promise((r) => setTimeout(r));
  }
  const dirSize = dir.reduce((n, d) => n + d.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dirSize, true); e.setUint32(16, off, true);
  download(zipName, new Blob([...parts, ...dir, e.buffer]));
}

async function filesFromDrop(dt) {
  const entries = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.some((e) => e.isDirectory)) return [...dt.files];
  const out = [], walk = async (e) => {
    if (e.isFile) out.push(await new Promise((ok, no) => e.file(ok, no)));
    else { const rd = e.createReader(); for (let b; (b = await new Promise((ok, no) => rd.readEntries(ok, no))).length;) for (const c of b) await walk(c); }
  };
  for (const e of entries) await walk(e);
  return out.filter((f) => !f.name.startsWith('.'));
}

/* 7. WHAT FITS: suggestions after a drop, button wording, and search. */
const VERBS = new Set(['Convert', 'Compress', 'Resize', 'Crop', 'Rotate', 'Flip', 'Trim', 'Straighten', 'Upscale', 'Blur', 'Sharpen', 'Invert', 'Posterize', 'Reverse', 'Split']);
function runLabel(tool, items) {
  const n = describe(items).replace(/^(\d+) (JPG|PNG|WEBP|HEIC|GIF|AVIF|BMP|TIFF)s?$/, (_, c) => count(+c, 'image')), run = meta(tool).run, verb = tool.name.split(' ')[0];
  if (run) return run.replace('{n}', n);
  return VERBS.has(verb) ? `${verb} ${n}` : tool.mode === 'all' ? tool.name : `Apply to ${n}`;
}
const FITS = {
  image: (n, x) => x.every((i) => extOf(i.file.name) === 'gif') ? ['gif-to-video', 'gif-frames', 'convert', 'resize'] : n > 1 ? ['compress', 'convert', 'images-to-pdf', 'resize', 'collage'] : ['compress', 'convert', 'resize', 'crop', 'remove-background'],
  svg: () => ['svg-to-image', 'svg-recolor', 'svg-minify', 'svg-to-code', 'favicon'],
  pdf: (n) => n > 1 ? ['merge-pdf', 'compress-pdf', 'organise-pdf', 'pdf-to-images', 'protect-pdf'] : ['organise-pdf', 'compress-pdf', 'sign-pdf', 'split-pdf', 'pdf-to-images'],
  video: (n) => ['compress-video', 'trim-video', 'video-frames', 'extract-audio', n > 1 ? 'join-videos' : 'video-to-gif'],
  audio: (n) => n > 1 ? ['join-audio', 'trim-audio', 'convert-audio', 'compress-audio', 'normalize-audio'] : ['trim-audio', 'convert-audio', 'compress-audio', 'audio-volume', 'split-audio'],
  other: (n, x) => TOOLS.filter((tool) => x.some((i) => accepts(tool, i))).map((tool) => tool.id)
};
function suggest(items, max = 5, skip) {
  const groups = Object.entries(Object.groupBy ? Object.groupBy(items, (x) => x.kind) : items.reduce((o, x) => ((o[x.kind] ??= []).push(x), o), {})).sort((a, b) => b[1].length - a[1].length);
  const each = groups.length === 1 ? max : groups.length === 2 ? 3 : 2;
  return groups.flatMap(([kind, xs]) => FITS[kind](xs.length, xs).filter((id) => id !== skip).slice(0, each).map((id) => { const tool = toolById(id), fit = xs.filter((x) => accepts(tool, x)); return fit.length && { tool, label: ['pages', 'canvas', 'form'].includes(meta(tool).work) || tool.server ? tool.name : runLabel(tool, fit) }; })).filter(Boolean).slice(0, max + 1);
}
const presets = {};                            // option values to use when a tool opens next
function openTool(id, values, mark) {
  if (values) presets[id] = values;
  document.querySelectorAll('[style*="tool-marker"]').forEach((e) => { e.style.viewTransitionName = ''; });
  if (mark) mark.style.viewTransitionName = 'tool-marker';
  location.hash = `#/tool/${id}`;
}
const toolLink = (tool, cls, values, ...kids) => { const a = h('a', { href: `#/tool/${tool.id}`, class: cls, 'data-family': tool.category }, kids); a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if ($('dialog.finder')) $('dialog.finder').close(); openTool(tool.id, values, a.querySelector('.mk')); }); return a; };

const recents = () => store.get('recent', []).filter(toolById);
const favs = () => store.get('favs', []).filter(toolById);

function openFinder() {
  if ($('dialog.finder')) return;
  let at = 0, hits = [];
  const list = h('div', { role: 'listbox', id: 'hits', 'aria-label': 'Tools' });
  const input = h('input', { type: 'search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'hits', 'aria-label': t('search'), placeholder: 'Describe what you need', autocomplete: 'off', spellcheck: 'false', autofocus: true });
  const go = (x) => { d.close(); openTool(x.tool.id, x.values); };
  const mark = () => { [...list.children].forEach((o, i) => { o.setAttribute('aria-selected', String(i === at)); if (i === at) { input.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } }); };
  const draw = () => {
    hits = input.value.trim() ? find(input.value, TOOLS, [...new Set(held.map((x) => x.kind))])
      : [...new Set([...recents(), ...TOOLS.filter((x) => meta(x).top === 1).map((x) => x.id)])].slice(0, 8).map((id) => ({ tool: toolById(id), label: toolById(id).name }));
    at = 0;
    list.replaceChildren(...(hits.length ? hits.map((x, i) => h('div', { class: 'tool', role: 'option', id: `hit${i}`, 'data-family': x.tool.category, onclick: () => go(x), onpointermove: () => { if (at !== i) { at = i; mark(); } } }, toolMark(x.tool), h('span', {}, x.label, h('small', {}, x.tool.description))))
      : [h('p', { style: 'padding:22px 14px' }, `Nothing fits "${input.value}". Say what you want to do, like "my photo is too big" or "sign a PDF".`)]));
    mark();
  };
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); mark(); } else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); go(hits[at]); } });
  const d = h('dialog', { class: 'finder', 'aria-label': t('search'), closedby: 'any' }, h('div', { class: 'field2' }, icon('search'), input, h('button', { class: 'btn icon quiet', 'aria-label': 'Close search', onclick: () => d.close() }, icon('close'))), list);
  d.addEventListener('close', () => d.remove()); document.body.append(d); draw(); d.showModal();
}

/* ==========================================================================
   8. OPTIONS FORM. Built from tool.options. Five types, one control each.
   ========================================================================== */
function buildOptions(options, values, onChange = () => {}, when = {}) {
  const controls = {}, fields = h('div', { class: 'fields' }), rows = {};
  const relate = () => { for (const [k, [other, ...v]] of Object.entries(when)) if (rows[k]) rows[k].hidden = !v.includes(values[other]); };
  const put = (o, v) => { values[o.key] = v; relate(); onChange(o.key, v); };
  for (const o of options) {
    if (!(o.key in values)) values[o.key] = o.default;
    const id = `o${++uid}`; let el;
    if (o.type === 'number') {
      const step = o.step ?? 1, slide = o.max - o.min <= 400;
      const input = h('input', { class: 'inp', type: 'number', inputmode: 'decimal', id, min: String(o.min), max: String(o.max), step: String(step) });
      const range = slide && h('input', { type: 'range', min: String(o.min), max: String(o.max), step: String(step), 'aria-label': o.label, tabindex: '-1' });
      const low = o.key === 'quality' && h('p', { class: 'err', role: 'status', hidden: true }, 'Very low. Colours and details will be lost.');
      const show = (v) => { if (low) low.hidden = v >= LOW; if (document.activeElement !== input) input.value = String(+(+v).toFixed(3)); if (range) { range.value = v; range.style.setProperty('--p', `${(v - o.min) / (o.max - o.min) * 100}%`); } };
      input.addEventListener('input', () => { if (input.value !== '' && !Number.isNaN(+input.value)) { const v = clamp(+input.value, o.min, o.max); put(o, v); show(v); } });
      input.addEventListener('blur', () => { input.value = String(+(+values[o.key]).toFixed(3)); });
      if (range) {
        range.addEventListener('input', () => { put(o, +range.value); show(+range.value); });
        // A finger that starts on the slider but scrolls the page must not change it.
        let was; range.addEventListener('pointerdown', () => { was = values[o.key]; }); range.addEventListener('pointercancel', () => { put(o, was); show(was); });
      }
      const boxed = h('span', { class: `withunit ${o.unit ? '' : 'nounit'}` }, input, o.unit && h('span', { class: 'unit', 'aria-hidden': 'true' }, o.unit));
      el = h('div', { class: 'field' }, h('label', { for: id }, o.label, o.unit && h('span', { class: 'sr' }, ` in ${o.unit}`)), slide ? h('div', { class: 'numrow' }, range, boxed) : boxed, low);
      show(values[o.key]); controls[o.key] = { set: (v) => { values[o.key] = v; show(v); } };
    } else if (o.type === 'select' && o.choices.length <= 4) {
      const long = o.choices.some((c) => c.label.length > 15) || (o.choices.length > 3 && o.choices.some((c) => c.label.length > 7));
      const seg = h('div', { class: `seg ${long ? 'long' : ''}` }, o.choices.map((c) => h('label', {}, h('input', { type: 'radio', name: id, value: String(c.value), checked: values[o.key] === c.value, onchange: () => put(o, c.value) }), c.label)));
      el = h('fieldset', { class: 'field' }, h('legend', {}, o.label), seg);
      controls[o.key] = { set: (v) => { values[o.key] = v; seg.querySelectorAll('input').forEach((r) => { r.checked = r.value === String(v); }); } };
    } else if (o.type === 'select') {
      const sel = h('select', { class: 'inp', id, onchange: () => put(o, o.choices[sel.selectedIndex].value) }, o.choices.map((c) => h('option', { value: String(c.value) }, c.label)));
      const show = (v) => { sel.selectedIndex = o.choices.findIndex((c) => c.value === v); }; show(values[o.key]);
      el = h('div', { class: 'field' }, h('label', { for: id }, o.label), h('span', { class: 'pick' }, sel, icon('chevron')));
      controls[o.key] = { set: (v) => { values[o.key] = v; show(v); } };
    } else if (o.type === 'text') {
      const input = h('input', { class: 'inp', id, type: o.secret ? 'password' : 'text', placeholder: o.placeholder, value: values[o.key], autocomplete: o.secret ? 'new-password' : 'off', 'aria-describedby': `${id}e`, 'aria-required': o.required ? 'true' : null });
      const err = h('p', { class: 'err', id: `${id}e`, hidden: true });
      const eye = o.secret && h('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: () => { const on = input.type === 'password'; input.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(on)); eye.lastChild.textContent = on ? 'Hide' : 'Show'; } }, icon('eye'), 'Show');
      input.addEventListener('input', () => { put(o, input.value); err.hidden = true; input.removeAttribute('aria-invalid'); });
      el = h('div', { class: 'field' }, h('label', { for: id }, o.label), o.secret ? h('div', { class: 'secret' }, input, eye) : input, err);
      controls[o.key] = { set: (v) => { values[o.key] = v; input.value = v; }, check: () => { if (!o.required || values[o.key].trim()) return true; err.replaceChildren(icon('alert'), `Fill in "${o.label}" first.`); err.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); return false; } };
    } else if (o.type === 'color') {
      const pick = h('input', { type: 'color', value: values[o.key], 'aria-label': `${o.label}, colour picker` }), hex = h('input', { class: 'inp', id, value: values[o.key], maxlength: '7', spellcheck: 'false', autocomplete: 'off' });
      pick.addEventListener('input', () => { hex.value = pick.value; put(o, pick.value); });
      hex.addEventListener('input', () => { const m = hex.value.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i); hex.toggleAttribute('aria-invalid', false); if (m) { const v = '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase(); pick.value = v; put(o, v); } });
      hex.addEventListener('blur', () => { hex.value = values[o.key]; });
      el = h('div', { class: 'field' }, h('label', { for: id }, o.label), h('div', { class: 'colour' }, pick, hex));
      controls[o.key] = { set: (v) => { values[o.key] = v; pick.value = hex.value = v; } };
    } else {
      const input = h('input', { type: 'checkbox', role: 'switch', checked: !!values[o.key], onchange: () => put(o, input.checked) });
      el = h('label', { class: 'switch' }, o.label, input); controls[o.key] = { set: (v) => { values[o.key] = v; input.checked = v; } };
    }
    fields.append(rows[o.key] = el);
    const { set } = controls[o.key]; controls[o.key].set = (v) => { set(v); relate(); };
  }
  relate();
  return { el: fields, controls, check: () => Object.values(controls).every((c) => c.check?.() ?? true) };
}
function defaults(tool) {
  const v = Object.fromEntries(tool.options.map((o) => [o.key, o.default]));
  if (settings.quality && typeof v.quality === 'number') v.quality = settings.quality;
  return Object.assign(v, presets[tool.id]);
}

/* ==========================================================================
   9. WORKSPACES. Each returns { el, extra(), stop() }.
   extra() gives the marks that plan() turns into engine steps.
   ========================================================================== */
const btn = (label, name, fn, cls = '') => h('button', { class: `btn ${cls}`, type: 'button', onclick: fn }, name && icon(name), label);
const iconBtn = (label, name, fn, cls = '') => h('button', { class: `btn icon ${cls}`, type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(name));
const picker = (items, onPick) => {          // "2 of 12" with previous and next
  if (items.length < 2) return null;
  let i = 0; const out = h('span', {}); const go = (d) => { i = (i + d + items.length) % items.length; out.textContent = `${i + 1} of ${items.length}`; onPick(items[i]); };
  out.textContent = `1 of ${items.length}`;
  return h('span', { class: 'row' }, iconBtn('Previous file', 'left', () => go(-1), 'quiet'), out, iconBtn('Next file', 'right', () => go(1), 'quiet'));
};
// Two pictures on top of each other, with a handle to slide between them.
function slider(before, after) {
  const range = h('input', { type: 'range', min: '0', max: '100', value: '50', 'aria-label': 'Slide to compare before and after' });
  const l = h('span', { class: 'tag2 l' }, 'Before'), r = h('span', { class: 'tag2 r' }, 'After');
  const cmp = h('div', { class: 'cmp', style: '--cut:50%' }, before, h('div', { class: 'clip' }, after), h('div', { class: 'bar2' }), range), stage = h('div', { class: 'stage' }, cmp, l, r);
  range.addEventListener('input', () => cmp.style.setProperty('--cut', `${range.value}%`)); return { range, l, r, cmp, stage };
}
// Not decode(): browsers hold that back for seconds while the page is in the background.
const loaded = (im, src) => new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = src; });
// Gives both pictures the same size on screen, without stretching them.
const match = (a, b, w, hh, w2 = w) => { for (const el of [a, b]) { el.style.width = `min(${Math.max(w, w2)}px, calc(var(--tall) * ${w / hh}))`; el.style.aspectRatio = `${w}/${hh}`; } };
// Size, length and number of pages of a file, and a picture of it.
async function lookAt(x) {
  const out = { bytes: x.file.size, ext: extOf(x.file.name) };
  if (x.kind === 'pdf') { const d = await pdfOf(x.file); out.pages = d.count; const { bitmap } = await d.page(0, 700), c = h('canvas', { width: bitmap.width, height: bitmap.height }); c.getContext('2d').drawImage(bitmap, 0, 0); bitmap.close(); out.src = c.toDataURL(); }
  else if (x.kind === 'video' || x.kind === 'audio') { const v = h(x.kind, { preload: 'metadata' }); v.src = urlOf(x.file); await new Promise((r) => { v.onloadedmetadata = v.onerror = r; setTimeout(r, 4000); }); if (isFinite(v.duration)) out.seconds = v.duration; if (v.videoWidth) { out.width = v.videoWidth; out.height = v.videoHeight; out.src = await posterOf(x.file); } v.removeAttribute('src'); }
  else if (x.kind === 'image' || x.kind === 'svg') { const im = new Image(); await loaded(im, out.src = await pictureOf(x) ?? ''); out.width = im.naturalWidth; out.height = im.naturalHeight; }
  return out;
}
// The result in everyday words, with before and after next to each other.
function whatChanged(done, steps, stopped) {
  const first = [...steps.map((x) => did(x.toolId, x.options)), ...steps.filter((x) => x.options.quality < LOW).slice(0, 1).map((x) => `It was saved at quality ${x.options.quality} out of 100, so colours and details are lost. For a better result, raise Quality in Options.`)].filter(Boolean), list = h('ul', {}, first.map((x) => h('li', {}, x))), pics = h('div', {}), el = h('section', { class: 'changed', 'aria-labelledby': 'h-changed' }, h('h2', { id: 'h-changed' }, 'What changed'), list, pics); let turn = 0;
  const show = async (j) => {
    const mine = ++turn, own = [...new Set(j.output.map((o) => o.note).filter(Boolean))].map((x) => h('li', {}, x)); list.replaceChildren(...first.map((x) => h('li', {}, x)), ...own);
    if (j.xs.length > 1 || j.output.length !== 1) return pics.replaceChildren();
    const [was, now] = await Promise.all([lookAt(j.xs[0]), lookAt(wrapFile(j.output[0].bytes))].map((p) => p.catch(() => null))); if (mine !== turn || !was || !now) return;
    list.append(...facts(was, now).map((x) => h('li', {}, x)));
    if (!was.src || !now.src) return pics.replaceChildren(); const a = h('img', { alt: 'Before', src: was.src }), b = h('img', { alt: 'After', src: now.src });
    const same = !MOVED.test(steps.map((x) => x.toolId).join()) && was.width && now.width && Math.abs(was.width / was.height / (now.width / now.height) - 1) < 0.01;
    if (same) match(a, b, was.width, was.height, now.width);
    pics.replaceChildren(same ? slider(a, b).stage : h('div', { class: 'pair' }, h('figure', {}, a, h('figcaption', {}, 'Before')), h('figure', {}, b, h('figcaption', {}, 'After'))));
  };
  show(done[0]).catch(() => {}); const pick = picker(done, (j) => show(j).catch(() => {})); if (pick) el.append(pick); return el;
}
const viewable = new WeakMap();                // browsers cannot show these formats, so we convert a copy
const pictureOf = async ({ file, kind }) => {
  if (kind === 'video') return posterOf(file);
  if (!/^(heic|heif|tiff?)$/.test(extOf(file.name))) return urlOf(file);
  if (!viewable.has(file)) viewable.set(file, run('convert', [file], { format: 'jpg' }).then(([r]) => r.output[0] ? URL.createObjectURL(new Blob([r.output[0].bytes])) : urlOf(file)));
  return viewable.get(file);
};

// Tools that move or cut the picture, so a slider between before and after would not line up.
const MOVED = /crop|rotate|flip|trim|tilt|passport|collage|border|square|per-sheet|page-size/;
// Previews of many pictures together use small copies, so a hundred photos stay quick.
const copies = new WeakMap(), smallCopy = (x) => {
  if (!copies.has(x.file)) copies.set(x.file, (async () => {
    const im = new Image(); await loaded(im, await pictureOf(x)); const k = Math.min(1, 600 / Math.max(im.naturalWidth, im.naturalHeight)), c = h('canvas', { width: Math.max(1, Math.round(im.naturalWidth * k)), height: Math.max(1, Math.round(im.naturalHeight * k)) });
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { k, file: new File([await new Promise((r) => c.toBlob(r))], 'small.png', { type: 'image/png' }) };
  })().catch(() => ({ k: 1, file: x.file })));
  return copies.get(x.file);
};
// The same look at the size of the small copies.
const LIGHT = {
  collage: (o) => { const f = Math.min(1, 300 / o.cell); return { cell: Math.round(o.cell * f), gap: Math.round(o.gap * f) }; },
  stitch: (o, k) => ({ gap: Math.round(o.gap * k) }),
  'gif-maker': (o) => ({ width: Math.min(o.width, 400) }),
};

const WORK = {
  // Drag a box over the picture. x, y, width, height are normal options, so typing works too.
  area({ tool, items, values, controls }) {
    const img = h('img', { alt: 'Your picture' }), px = h('span', { class: 'grow', 'aria-live': 'off' });
    const box = h('div', { class: `box ${tool.id === 'hide-area' ? 'cover' : ''}`, tabindex: '0', role: 'group', 'aria-label': 'Selected area. Arrow keys move it, Shift and arrow keys resize it.' });
    const frame = h('div', { class: 'frame' }, img, box), v = values; let ratio = 0;
    const HANDLES = [['nw', 0, 0], ['ne', 100, 0], ['sw', 0, 100], ['se', 100, 100], ['n', 50, 0], ['s', 50, 100], ['w', 0, 50], ['e', 100, 50]];
    HANDLES.forEach(([dir, l, tp]) => box.append(h('span', { class: 'hd', 'data-dir': dir, style: `left:${l}%;top:${tp}%;cursor:${dir}-resize` })));
    const paint = () => {
      box.style.cssText = `left:${v.x}%;top:${v.y}%;width:${v.width}%;height:${v.height}%`;
      if (v.style) box.className = `box cover ${v.style}`;
      if (img.naturalWidth) px.textContent = `${Math.round(v.width / 100 * img.naturalWidth)} × ${Math.round(v.height / 100 * img.naturalHeight)} px`;
    };
    const put = (x, y, w, hh) => {
      w = clamp(w, 2, 100); hh = clamp(hh, 2, 100); x = clamp(x, 0, 100 - w); y = clamp(y, 0, 100 - hh);
      for (const [k, n] of [['x', x], ['y', y], ['width', w], ['height', hh]]) controls[k].set(+n.toFixed(1)); paint();
    };
    box.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); box.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId);
      const dir = e.target.dataset.dir ?? '', r = frame.getBoundingClientRect(), s0 = { ...v }, x0 = e.clientX, y0 = e.clientY;
      const move = (ev) => {
        const dx = (ev.clientX - x0) / r.width * 100, dy = (ev.clientY - y0) / r.height * 100;
        if (!dir) return put(s0.x + dx, s0.y + dy, s0.width, s0.height);
        let { x, y, width: w, height: q } = s0;
        if (dir.includes('e')) w = Math.min(100 - x, w + dx); if (dir.includes('s')) q = Math.min(100 - y, q + dy);
        if (dir.includes('w')) { const m = clamp(dx, -x, w - 2); x += m; w -= m; } if (dir.includes('n')) { const m = clamp(dy, -y, q - 2); y += m; q -= m; }
        if (ratio) { q = w / ratio * (r.width / r.height); if (y + q > 100) { q = 100 - y; w = q * ratio * (r.height / r.width); } }
        put(x, y, w, q);
      };
      const up = () => { box.removeEventListener('pointermove', move); };
      box.addEventListener('pointermove', move); box.addEventListener('pointerup', up, { once: true }); box.addEventListener('pointercancel', up, { once: true });
    });
    box.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      e.shiftKey ? put(v.x, v.y, v.width + d[0], v.height + d[1]) : put(v.x + d[0], v.y + d[1], v.width, v.height);
    });
    const shape = h('div', { class: 'row' }, [['Free', 0], ['Square', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['9:16', 9 / 16]].map(([l, r]) => h('button', { class: 'btn', type: 'button', onclick: () => {
      ratio = r; if (!r) return; const a = img.clientWidth / img.clientHeight; let w = 90, q = w * a / r; if (q > 90) { q = 90; w = q * r / a; } put((100 - w) / 2, (100 - q) / 2, w, q);
    } }, l)));
    const show = async (x) => { img.src = await pictureOf(x) ?? ''; }; img.onload = paint; show(items[0]);
    return { el: h('div', { class: 'work' }, h('div', { class: 'stage' }, frame), h('div', { class: 'under' }, px, picker(items, show), shape), items.length > 1 && h('p', { class: 'muted', style: 'margin-top:8px' }, `The same box is used on all ${items.length} files.`)), changed: paint, extra: () => ({}) };
  },

  // The result while you change the settings, next to the original, with a live size from the engine.
  compare({ tool, items, list, values }) {
    const all = tool.mode === 'all', before = h('img', { alt: 'Before' }), after = h('img', { alt: 'After' }), video = tool.category === 'video';
    const { range, l, r, cmp, stage } = slider(before, after), info = h('span', { class: 'grow' });
    let x = items[0], ctrl, timer, zoom = 1, last;
    const swap = (on) => { cmp.classList.toggle('swap', on); flip.hidden = !on || all; if (!on) original(false); l.hidden = r.hidden = on; };
    const original = (on) => { cmp.classList.toggle('was', on); flip.setAttribute('aria-pressed', String(on)); flip.lastChild.textContent = on ? 'Show result' : 'Show original'; };
    const flip = btn('Show original', 'eye', () => { original(!cmp.classList.contains('was')); ready(); });
    const ready = () => { info.textContent = !cmp.classList.contains('swap') ? 'Slide to compare' : all ? 'This is how it will look' : cmp.classList.contains('was') ? l.textContent.replace('Before', 'Original') : r.textContent.replace('After', 'Result'); };
    // A quick stand-in look until the engine's own picture arrives.
    const look = () => { const o = values, k = (n) => 1 + (n ?? 0) / 100; return { blur: `blur(${(o.radius ?? 0) / 3}px)`, grayscale: 'grayscale(1)', threshold: 'grayscale(1) contrast(30)', sepia: 'sepia(.85)', invert: 'invert(1)', posterize: 'contrast(1.8) saturate(1.5)', sharpen: 'contrast(1.2)', duotone: 'grayscale(1) sepia(1) hue-rotate(200deg) saturate(2)', adjust: `brightness(${k(o.brightness)}) contrast(${k(o.contrast)}) saturate(${k(o.saturation)})`, 'adjust-video': `brightness(${o.brightness}%) contrast(${o.contrast}%) saturate(${o.saturation}%) blur(${o.blur / 3}px)`, compress: o.quality < 35 ? `blur(${(35 - o.quality) / 40}px)` : 'none' }[tool.id] ?? 'none'; };
    const free = () => { if (!last) return; URL.revokeObjectURL(urls.get(last)); urls.delete(last); opened.get(last)?.then((d) => d.close(), () => {}); opened.delete(last); last = null; };
    const update = () => {
      clearTimeout(timer); ctrl?.abort();
      if (!all) { after.style.filter = look(); after.style.rotate = tool.id === 'tilt' ? `${values.angle}deg` : ''; }
      if (video) return ready();
      const empty = tool.options.find((o) => o.required && !String(values[o.key]).trim());
      if (empty) { info.textContent = `Fill in "${empty.label}" to see the result`; return; }
      if (!all && x.file.size > 6e7) { info.textContent = 'This file is large. Press the button to see the result.'; return; }
      info.textContent = 'Updating the preview'; r.textContent = all ? 'Preview' : 'After: checking size';
      timer = setTimeout(async () => {
        const mine = ctrl = new AbortController(), old = () => mine.signal.aborted;
        try {
          let files = [x.file], o = { ...values };
          if (all) {
            files = []; const now = list(); let k = 1;
            for (const [i, n] of now.entries()) { if (i) info.textContent = `Updating the preview, ${i + 1} of ${now.length}`; const c = await smallCopy(n); if (old()) return; if (!i) k = c.k; files.push(c.file); }
            Object.assign(o, LIGHT[tool.id]?.(o, k));
          }
          await engine.run(tool.id, files, o, { signal: mine.signal, onResult: async ({ output, error }) => {
            if (old()) return; if (error || !output[0]) { r.textContent = 'After'; info.textContent = error ?? 'Nothing would change'; return; }
            const made = toFile(files[0])(output[0]), n = made.size, now = await lookAt(wrapFile(made)).catch(() => null);
            if (old() || !now?.src) { if (!old()) info.textContent = 'No preview for this file'; return; }
            await loaded(after, now.src).catch(() => {}); if (old()) return; free(); last = made; after.style.filter = after.style.rotate = '';
            r.textContent = all ? 'Preview' : `After: ${size(n)}${n < x.file.size ? `, ${Math.round(100 - n / x.file.size * 100)}% smaller` : ''}`;
            const same = !all && !MOVED.test(tool.id) && Math.abs(before.naturalWidth / before.naturalHeight / (after.naturalWidth / after.naturalHeight) - 1) < 0.01;
            before.style.width = after.style.width = before.style.aspectRatio = after.style.aspectRatio = ''; if (same) match(before, after, before.naturalWidth, before.naturalHeight, after.naturalWidth);
            swap(!same); ready();
          } });
        } catch (e) { if (!old()) info.textContent = e.name === 'UserError' ? e.message : 'No preview for this file'; }
      }, 220);
    };
    const show = async (n) => {
      x = n; if (all) { before.remove(); swap(true); return update(); }
      let why = 'No preview for this file'; const u = await (x.kind === 'pdf' ? lookAt(x).then((o) => o.src) : pictureOf(x)).catch((e) => { if (x.kind === 'pdf') why = e.message; }); if (x !== n) return;
      if (!u) { info.textContent = why; return; }
      before.src = after.src = u; l.textContent = `Before: ${size(x.file.size)}`; update();
    };
    const zb = btn('1×', 'search', () => { zoom = zoom === 4 ? 1 : zoom * 2; cmp.style.setProperty('--z', zoom); zb.lastChild.textContent = `${zoom}×`; }); zb.title = 'Zoom'; zb.prepend(h('span', { class: 'sr' }, 'Zoom'));
    swap(MOVED.test(tool.id)); show(items[0]);
    if (!all && !store.get('seenSlider')) { store.set('seenSlider', true); before.onload = () => { before.onload = null; if (calm()) return; const t0 = performance.now(); const nudge = (n) => { const p = Math.min(1, (n - t0) / 480); cmp.style.setProperty('--cut', `${50 + 14 * Math.sin(p * Math.PI)}%`); if (p < 1 && range.value === '50') requestAnimationFrame(nudge); }; requestAnimationFrame(nudge); }; }
    return { el: h('div', { class: 'work live' }, stage, h('div', { class: 'under' }, info, all ? null : picker(items, show), flip, zb)), changed: update, stop: () => { clearTimeout(timer); ctrl?.abort(); free(); }, extra: () => ({}) };
  },

  // Page thumbnails: pick, reorder, turn, delete, split.
  pages({ tool, items, refresh }) {
    let pages = [], anchor = null, history = []; const grid = h('ol', { class: 'pagegrid', 'aria-label': 'Pages' }), info = h('span', { class: 'count', role: 'status' });
    const sel = () => pages.filter((p) => p.selected), need = (fn) => () => { if (!sel().length) return toast('Pick a page first. Tap one to select it.'); save(); fn(); };
    const save = () => { history.push(pages.map((p) => ({ ...p }))); if (history.length > 30) history.shift(); };
    const state = () => { const n = sel().length; info.textContent = `${pages.length} pages${n ? `, ${n} selected` : ''}`; refresh(); };
    const pics = new Map(), counts = new Map(), picture = (p, el) => {
      const key = `${items.findIndex((x) => x.file === p.file)}:${p.page}`, put = (c) => { el.style.aspectRatio = `${c.width} / ${c.height}`; el.replaceChildren(c); }; if (pics.has(key)) return put(pics.get(key));
      pdfOf(p.file).then((d) => d.page(p.page - 1, 220)).then(({ bitmap }) => { const c = h('canvas', { width: bitmap.width, height: bitmap.height }); c.getContext('2d').drawImage(bitmap, 0, 0); bitmap.close(); pics.set(key, c); put(c); }).catch(() => {}); // the page number stays
    };
    const card = (p) => {
      const sheet = h('button', { class: 'sheet', type: 'button', 'aria-pressed': String(!!p.selected), onclick: (e) => {
        const i = pages.indexOf(p); if (e.shiftKey && anchor != null) { const [a, b] = [anchor, i].sort((x, y) => x - y); pages.slice(a, b + 1).forEach((q) => { q.selected = true; }); draw(); return; }
        anchor = i; p.selected = !p.selected; sheet.setAttribute('aria-pressed', String(p.selected)); state();
      }, onkeydown: (e) => { if (!e.altKey) return; const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); save(); step([p], d); grid.querySelector(`[data-id="${p.id}"] .sheet`)?.focus(); } } },
        h('span', { class: `paper ${p.page ? '' : 'blank'}`, style: `rotate:${p.rotate}deg` }, p.page ? String(p.page) : 'Blank')); if (p.page) picture(p, sheet.firstChild);
      sheet.setAttribute('aria-label', `${p.page ? `Page ${p.page}` : 'Blank page'}${items.length > 1 && p.page ? ` of ${p.file.name}` : ''}${p.rotate % 360 ? `, turned ${((p.rotate % 360) + 360) % 360} degrees` : ''}`);
      return h('li', { class: `pg ${p.splitAfter ? 'cut' : ''}`, 'data-id': p.id }, sheet, h('span', { class: 'tick' }, icon('check')), h('div', { class: 'cap' }, h('span', { class: 'pos' }, String(pages.indexOf(p) + 1)), h('span', { class: 'btn icon quiet grip', 'data-grip': true, 'aria-hidden': 'true' }, icon('grip'))));
    };
    const draw = (flip) => {
      const was = flip && !calm() ? new Map([...grid.querySelectorAll('[data-id]')].slice(0, 120).map((n) => [n.dataset.id, n.getBoundingClientRect()])) : null;
      grid._shown = Math.max(60, grid.querySelectorAll('[data-id]').length); grid.replaceChildren(); inPieces(grid, pages, card, 60); state();
      if (was) grid.querySelectorAll('[data-id]').forEach((n) => { const a = was.get(n.dataset.id); if (!a) return; const b = n.getBoundingClientRect(); if (a.left !== b.left || a.top !== b.top) animate(n, [{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 220, easing: EASE.out }); });
    };
    const step = (group, d) => { const set = new Set(group), order = d < 0 ? pages : [...pages].reverse(); const out = [...order]; for (let i = 1; i < out.length; i++) if (set.has(out[i]) && !set.has(out[i - 1])) [out[i - 1], out[i]] = [out[i], out[i - 1]]; pages = d < 0 ? out : out.reverse(); draw(true); announce(`Moved to position ${pages.indexOf(group[0]) + 1}`); };
    const turn = (d) => need(() => { sel().forEach((p) => { p.rotate += d; const el = grid.querySelector(`[data-id="${p.id}"] .paper`); if (el) el.style.rotate = `${p.rotate}deg`; }); state(); });
    const remove = need(() => { if (sel().length === pages.length) { history.pop(); return toast('Leave at least one page.'); } const n = sel().length; pages = pages.filter((p) => !p.selected); draw(true); toast(`${n} ${n === 1 ? 'page' : 'pages'} deleted`, 'Undo', undo); });
    const undo = () => { if (history.length) { pages = history.pop(); draw(true); } };
    const blank = () => { save(); const i = sel().length ? pages.indexOf(sel().at(-1)) + 1 : pages.length; pages.splice(i, 0, { id: 'p' + ++uid, file: null, page: 0, rotate: 0 }); draw(true); };
    const cut = need(() => { sel().forEach((p) => { p.splitAfter = !p.splitAfter; p.selected = false; }); draw(); });
    sortable(grid, (id, ids) => { save(); const p = pages.find((q) => q.id === id); pages = reorder(pages, ids); if (p.selected && sel().length > 1) { const group = sel(), rest = pages.filter((q) => !q.selected || q === p); rest.splice(rest.indexOf(p), 1, ...group); pages = rest; draw(true); } else { grid.querySelectorAll('.pos').forEach((n, i) => { n.textContent = i + 1; }); announce(`Moved to position ${pages.indexOf(p) + 1}`); } });
    const bar = h('div', { class: 'toolbar sticky' }, info, btn('Select all', null, () => { const all = sel().length < pages.length; pages.forEach((p) => { p.selected = all; }); draw(); }),
      iconBtn('Move earlier', 'left', need(() => step(sel(), -1))), iconBtn('Move later', 'right', need(() => step(sel(), 1))), iconBtn('Turn selected pages right', 'rotate', turn(90)), iconBtn('Delete selected pages', 'trash', remove), iconBtn('Undo', 'undo', undo),
      tool.id === 'split-pdf' ? btn('Split after', 'split', cut) : btn('Blank page', 'plus', blank));
    Promise.all(items.map(async (x) => { const n = (await pdfOf(x.file)).count; counts.set(x.file, n); return Array.from({ length: n }, (_, i) => ({ id: 'p' + ++uid, file: x.file, page: i + 1, rotate: 0 })); })).then((all) => { pages = all.flat(); draw(); }).catch((e) => grid.replaceWith(h('div', { class: 'note', role: 'alert' }, icon('alert'), h('div', {}, e.message))));
    const hint = { 'extract-pages': 'Tap the pages you want to keep.', 'delete-pages': 'Tap the pages to remove, then press the bin.', 'split-pdf': 'Tap a page, then "Split after" to cut there. With no cuts, every file gets the number of pages set in Options.', 'rotate-pages': 'Tap pages, then turn them.' }[tool.id] ?? 'Tap to select. Drag the dots to reorder.';
    return { el: h('div', { class: 'work' }, h('p', { class: 'muted' }, hint), bar, grid), extra: () => ({ marks: { counts, pages: pages.map(({ file, page, rotate, selected, splitAfter }) => ({ file, page, rotate: ((rotate % 360) + 360) % 360, selected: !!selected, splitAfter: !!splitAfter })) } }) };
  },

  // Put things on a page: signature, words, picture, highlight, black boxes, pen lines.
  canvas({ tool, items, values }) {
    const all = [], pen = tool.id === 'draw-pdf'; let doc = items[0], page = 1, pages = 1, on = null, turns = 0, paper = { width: 595, height: 842 };
    const ghost = h('canvas', { class: 'ghost', 'aria-hidden': 'true' }), ink = s('svg', { class: 'ink', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const sheet = h('div', { class: `sheetbig ${pen ? 'pen' : ''}` }, ghost, ink), where = h('span', {}), tools = h('div', { class: 'under', hidden: true });
    const ratio = () => paper.height / paper.width, here = (it) => it.file === doc.file && it.page === page;
    const pick = (it) => { on = it; sheet.querySelectorAll('.it').forEach((n) => n.classList.toggle('on', n._it === it)); tools.hidden = !it; };
    const paint = (it) => {
      if (it.type === 'stroke') { for (const [k, v] of Object.entries({ points: (it.points.length > 1 ? it.points : [it.points[0], it.points[0]]).join(' '), stroke: values.color, 'stroke-width': values.width * sheet.clientWidth / paper.width, 'stroke-opacity': values.opacity / 100 })) it.el.setAttribute(k, v); return; }
      it.el.style.left = `${it.x}%`; it.el.style.top = `${it.y}%`; it.el.style.width = `${it.width}%`; it.el.style.height = `${it.height}%`;
      if (it.text) { it.size = it.height / 100 * paper.height * 0.72; it.el.style.fontSize = `${it.height * ratio() * 0.72}cqw`; if ('text' in values) it.el.style.color = values.color; }
      if (it.type === 'highlight') { it.el.style.background = values.style === 'marker' ? values.color : 'none'; it.el.style.boxShadow = values.style === 'box' ? `inset 0 0 0 2px ${values.color}` : values.style === 'line' ? `inset 0 -2px 0 ${values.color}` : ''; }
    };
    const nudge = (dx, dy, dw = 0) => { if (!on) return; const k = (on.width + dw) / on.width; if (on.width + dw > 3 && on.width + dw <= 100) { on.width += dw; on.height *= k; } on.x = clamp(on.x + dx, 0, 100 - on.width); on.y = clamp(on.y + dy, 0, 100 - on.height); paint(on); };
    const mount = (it) => {
      if (it.type === 'stroke') { it.el = s('polyline', { fill: 'none', 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); paint(it); ink.append(it.el); return; }
      it.el = h('div', { class: `it ${it.text ? 'text' : ''} ${it.type === 'highlight' ? 'marker' : ''} ${it.type === 'redact' ? 'black' : ''}`, tabindex: '0', role: 'group', 'aria-label': `${it.type}. Arrow keys move, Shift and arrow keys resize, Delete removes.` }, it.text ? h('span', {}, it.text) : it.src ? h('img', { src: it.src, alt: '' }) : null, h('span', { class: 'hd', 'data-size': true, style: 'margin:0;transform:translate(50%,50%)' }));
      it.el._it = it; paint(it); sheet.append(it.el);
      it.el.addEventListener('focus', () => pick(it));
      it.el.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); if (e.shiftKey) { if (it.src || it.text) nudge(0, 0, d[0] - d[1]); else { it.width = clamp(it.width + d[0], 2, 100 - it.x); it.height = clamp(it.height + d[1], 1, 100 - it.y); paint(it); } } else nudge(...d); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(); } });
      it.el.addEventListener('pointerdown', (e) => {
        if (e.button) return; e.preventDefault(); it.el.focus({ preventScroll: true }); it.el.setPointerCapture(e.pointerId); const r = sheet.getBoundingClientRect(), a = { ...it }, x0 = e.clientX, y0 = e.clientY, rs = !!e.target.closest('[data-size]');
        const move = (ev) => { const dx = (ev.clientX - x0) / r.width * 100, dy = (ev.clientY - y0) / r.height * 100; if (!rs) { it.x = clamp(a.x + dx, 0, 100 - it.width); it.y = clamp(a.y + dy, 0, 100 - it.height); } else if (it.src || it.text) { it.width = clamp(a.width + dx, 4, 100 - it.x); it.height = a.height * it.width / a.width; } else { it.width = clamp(a.width + dx, 2, 100 - it.x); it.height = clamp(a.height + dy, 1, 100 - it.y); } paint(it); };
        it.el.addEventListener('pointermove', move); const up = () => it.el.removeEventListener('pointermove', move); it.el.addEventListener('pointerup', up, { once: true }); it.el.addEventListener('pointercancel', up, { once: true });
      });
    };
    const add = (o) => { const it = { file: doc.file, page, x: 30, y: 40, width: 36, height: 7, ...o }; all.push(it); mount(it); it.el.focus({ preventScroll: true }); animate(it.el, [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE.snap }); };
    const addPicture = (picture, src, w, q, width = 34) => add({ type: 'picture', picture, src, width, height: width * q / w / ratio() });
    const addCanvas = (c, width) => c.toBlob((b) => addPicture(new File([b], 'signature.png', { type: 'image/png' }), URL.createObjectURL(b), c.width, c.height, width));
    const drop = () => { if (!on) return; const it = on; all.splice(all.indexOf(it), 1); it.el.remove(); pick(null); toast('Removed', 'Undo', () => { all.push(it); if (here(it)) mount(it); }); };
    const undoLine = () => { const i = all.findLastIndex(here); if (i < 0) return toast('There is no line to undo on this page.'); all[i].el.remove(); all.splice(i, 1); };
    if (pen) sheet.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); sheet.setPointerCapture(e.pointerId); const r = sheet.getBoundingClientRect(), at = (ev) => [clamp((ev.clientX - r.left) / r.width * 100, 0, 100), clamp((ev.clientY - r.top) / r.height * 100, 0, 100)];
      const it = { file: doc.file, page, type: 'stroke', points: [at(e)] }; all.push(it); mount(it);
      const move = (ev) => { if (ev.pointerId === e.pointerId) { it.points.push(at(ev)); paint(it); } }, up = () => sheet.removeEventListener('pointermove', move);
      sheet.addEventListener('pointermove', move); sheet.addEventListener('pointerup', up, { once: true }); sheet.addEventListener('pointercancel', up, { once: true });
    });
    const clear = () => { sheet.querySelectorAll('.it').forEach((n) => n.remove()); ink.replaceChildren(); pick(null); };
    const show = async () => {
      const mine = ++turns; clear(); where.textContent = `Page ${page} of ${pages}`;
      try {
        const p = await (await pdfOf(doc.file)).page(page - 1, 1100); if (mine !== turns) return p.bitmap.close();
        paper = p; sheet.style.aspectRatio = `${p.width} / ${p.height}`; ghost.width = p.bitmap.width; ghost.height = p.bitmap.height; ghost.getContext('2d').drawImage(p.bitmap, 0, 0); p.bitmap.close();
      } catch (e) { if (mine === turns) toast(e.message); return; }
      clear(); all.filter(here).forEach(mount);
    };
    const load = async (x) => { doc = x; page = pages = 1; try { pages = (await pdfOf(x.file)).count; } catch { /* show() says why */ } if (doc === x) show(); }; load(doc);
    const turn = (d) => { page = clamp(page + d, 1, pages); show(); };
    const askText = (title, fn) => { const f = h('input', { class: 'inp', 'aria-label': title, maxlength: '80', autofocus: true }); dialog(title, f, [{ label: t('cancel') }, { label: 'Put it on the page', main: true, fn: () => { if (!f.value.trim()) { f.focus(); return false; } fn(f.value.trim()); } }]); };
    const words = (text) => add({ type: 'text', text, width: clamp(text.length * 1.7, 8, 80), height: 3.2 });
    const signed = (text) => {      // a picture, so it looks the same in every PDF reader
      const c = h('canvas', {}), g = c.getContext('2d'), font = '96px "Segoe Script", "Bradley Hand", "Snell Roundhand", "Dancing Script", cursive'; g.font = font;
      c.width = Math.ceil(g.measureText(text).width) + 60; c.height = 190; g.font = font; g.fillStyle = '#1a1815'; g.textBaseline = 'middle'; g.fillText(text, 30, 95); addCanvas(c, clamp(text.length * 3.4, 12, 60));
    };
    const askFile = () => { const f = h('input', { type: 'file', accept: 'image/*', onchange: () => { const file = f.files[0]; if (!file) return; const im = new Image(); im.onload = () => addPicture(file, im.src, im.width, im.height); im.onerror = () => toast('That picture could not be shown. Convert it to PNG or JPG first.'); im.src = URL.createObjectURL(file); } }); f.click(); };
    const askDraw = () => {
      const c = h('canvas', { class: 'pad', width: 960, height: 440, 'aria-label': 'Draw your signature here' }), g = c.getContext('2d'); g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1a1815'; let b = null, last;
      const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 960 / r.width, (e.clientY - r.top) * 440 / r.height]; };
      c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); last = at(e); }; c.onpointerup = () => { last = null; };
      c.onpointermove = (e) => { if (!last) return; const p = at(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; b = b ? [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])] : [...p, ...p]; };
      dialog('Draw your signature', h('div', {}, c, h('p', { class: 'muted', style: 'margin-top:8px' }, 'It stays on this device and is not saved.')), [{ label: 'Clear', fn: () => { g.clearRect(0, 0, 960, 440); b = null; return false; } }, { label: t('cancel') }, { label: 'Put it on the page', main: true, fn: () => { if (!b) return false; const o = h('canvas', { width: Math.ceil(b[2] - b[0] + 20), height: Math.ceil(b[3] - b[1] + 20) }); o.getContext('2d').drawImage(c, -b[0] + 10, -b[1] + 10); addCanvas(o); } }]);
    };
    const acts = {
      'sign-pdf': [btn('Draw signature', 'sign', askDraw, 'main'), btn('Type it', 'type', () => askText('Type your name', signed)), btn('Upload picture', 'photo', askFile), btn('Add date', 'plus', () => words(new Date().toLocaleDateString()))],
      'redact-pdf': [btn('Add black box', 'redact', () => add({ type: 'redact', height: 4 }), 'main')],
      'highlight-pdf': [btn('Highlight', 'marker', () => add({ type: 'highlight', height: 3 }), 'main'), btn('Note', 'type', () => askText('Write a note', words))],
      'draw-pdf': [h('span', { class: 'count' }, 'Draw on the page.'), btn('Undo last line', 'undo', undoLine)]
    }[tool.id] ?? [btn('Add text', 'type', () => askText('What should it say?', words), 'main'), btn('Add picture', 'photo', askFile)];
    tools.append(h('span', { class: 'grow' }, 'Selected item'), iconBtn('Move left', 'left', () => nudge(-2, 0)), iconBtn('Move right', 'right', () => nudge(2, 0)), iconBtn('Move up', 'up', () => nudge(0, -2)), iconBtn('Move down', 'down', () => nudge(0, 2)), iconBtn('Smaller', 'minus', () => nudge(0, 0, -3)), iconBtn('Bigger', 'plus', () => nudge(0, 0, 3)), iconBtn('Remove', 'trash', () => drop()));
    return { el: h('div', { class: 'work' }, h('div', { class: 'toolbar' }, acts), h('div', { class: 'canvas' }, sheet), tools, h('div', { class: 'under' }, h('span', { class: 'grow' }, where), picker(items, load), iconBtn('Previous page', 'left', () => turn(-1)), iconBtn('Next page', 'right', () => turn(1)))), changed: () => all.filter(here).forEach(paint), extra: () => ({ marks: { items: all.map(({ el, src, ...o }) => o) } }) };
  },

  // The questions of a PDF form, as a normal form.
  form({ items }) {
    const box = h('div', {}), opened = new Map();
    const load = async (x) => {
      if (!opened.has(x)) {
        box.replaceChildren(h('p', { class: 'muted', role: 'status' }, 'Reading the form.'));
        const [r] = await run('form-data', [x.file], {});
        if (r.error) opened.set(x, { el: h('div', { class: 'note' }, icon('alert'), h('div', {}, r.error)) });
        else {
          const values = {}, answers = {}, defs = JSON.parse(new TextDecoder().decode(r.output[0].bytes)).map(({ name, type, value, choices }) => ({ key: name, label: name, default: value, type: { text: 'text', checkbox: 'boolean', choice: 'select' }[type], choices: choices && [{ value: '', label: 'No answer' }, ...choices.map((c) => ({ value: c, label: c }))] }));
          opened.set(x, { answers, el: buildOptions(defs, values, (k, v) => { answers[k] = v; }).el });
        }
      }
      box.replaceChildren(opened.get(x).el);
    };
    load(items[0]);
    return { el: h('div', { class: 'work' }, h('div', { class: 'under', style: 'margin:0 0 16px' }, h('span', { class: 'grow' }, 'Your answers'), picker(items, load)), box), extra: () => ({ marks: { answers: [...opened].filter(([, o]) => o.answers).map(([x, o]) => ({ file: x.file, answers: o.answers })) } }) };
  },

  // Video or sound with start and end handles, frame steps and typed times.
  timeline({ tool, items, values, controls }) {
    const ranged = 'start' in values, cuts = tool.id.startsWith('split'), ranges = items.map((x) => ({ x, start: 0, end: 0, length: 0, cuts: [], at: 0 }));
    const sec = (text) => { const n = String(text ?? '').split(':').reduce((a, p) => a * 60 + +p, 0); return Number.isFinite(n) ? n : 0; }, write = (key) => controls[key].set(key === 'end' && cur.end >= cur.length - 0.01 ? '' : String(+cur[key].toFixed(2)));
    let cur = ranges[0], media, playing = false, playTo = null;
    const player = h('div', { class: 'player' }), strip = h('canvas', { width: 1400, height: 160 }), sum = h('p', { class: 'sum' }), track = h('div', { class: 'track' }, strip), wrapEl = h('div', { class: 'work' });
    const shadeL = h('span', { class: 'shade', style: 'left:0' }), shadeR = h('span', { class: 'shade', style: 'right:0' }), sel = h('span', { class: 'sel' }), head = h('span', { class: 'head' });
    const hand = (key, label) => {
      const lab = h('span', {}), el = h('button', { class: 'hand', type: 'button', role: 'slider', 'aria-label': label }, lab);
      const to = (v) => { v = clamp(v, 0, cur.length); cur[key] = key === 'start' ? Math.min(v, cur.end - 0.05) : Math.max(v, cur.start + 0.05); cur[key] = +cur[key].toFixed(2); write(key); seek(cur[key]); paint(); };
      el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); to(cur[key] + d * (e.shiftKey ? 1 : 0.1)); } });
      el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); const r = track.getBoundingClientRect(); const mv = (ev) => to((ev.clientX - r.left) / r.width * cur.length); el.addEventListener('pointermove', mv); const up = () => el.removeEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true }); });
      el._paint = () => { el.style.left = `${cur[key] / (cur.length || 1) * 100}%`; lab.textContent = clock(cur[key]); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', cur.length.toFixed(2)); el.setAttribute('aria-valuenow', cur[key].toFixed(2)); el.setAttribute('aria-valuetext', clock(cur[key])); };
      return el;
    };
    const a = ranged && hand('start', 'Start'), b = ranged && hand('end', 'End');
    if (ranged) track.append(shadeL, shadeR, sel); track.append(head); if (ranged) track.append(a, b);
    const seek = (v) => { cur.at = clamp(v, 0, cur.length); if (media) media.currentTime = cur.at; stamp(); };
    const stamp = () => controls.time?.set(String(+cur.at.toFixed(2)));
    const tail = (n) => `${+n.toFixed(2)} s`;
    const paint = () => {
      const L = cur.length || 1, pct = (v) => `${v / L * 100}%`; head.style.left = pct(cur.at);
      if (player.classList.contains('sound')) player.firstChild.textContent = clock(cur.at);
      if (ranged) { shadeL.style.width = pct(cur.start); shadeR.style.width = pct(L - cur.end); sel.style.left = pct(cur.start); sel.style.width = pct(cur.end - cur.start); a._paint(); b._paint(); }
      track.querySelectorAll('.cutmark').forEach((n) => n.remove()); cur.cuts.forEach((c) => track.append(h('span', { class: 'cutmark', style: `left:${pct(c)}` })));
      const len = cur.end - cur.start;
      if (tool.id === 'video-frames' || tool.id === 'video-to-gif') {
        if (values.rate === 'every') return sum.replaceChildren(`Every frame in ${tail(len)}`, h('small', {}, 'Most videos have 25 to 60 frames in each second.'));
        const n = values.rate === 'count' ? values.count : Math.max(1, Math.round(len * values.fps));
        sum.replaceChildren(`${values.rate === 'count' ? '' : `${values.fps} per second × ${tail(len)} = `}${n.toLocaleString()} ${n === 1 ? 'image' : 'images'}`, h('small', {}, tool.id === 'video-to-gif' && n > 600 ? 'A GIF can have 600 at most. Choose a shorter part.' : n > 2000 ? 'That is a lot of pictures. A lower rate is usually enough.' : tool.id === 'video-to-gif' ? 'Short clips make the best GIFs.' : 'They arrive as one ZIP.'));
      } else if (cuts) sum.replaceChildren(`${cur.cuts.length + 1} ${cur.cuts.length ? 'parts' : 'part'}`, h('small', {}, cur.cuts.length ? `Cuts at ${cur.cuts.map(clock).join(', ')}` : 'Move the marker, then press "Cut here". With no cuts, the length in Options is used.'));
      else if (ranged) sum.replaceChildren(`Keeping ${tail(len)}`, h('small', {}, `Out of ${tail(cur.length)}.`));
      else sum.replaceChildren(`Picture at ${clock(cur.at)}`);
    };
    track.addEventListener('pointerdown', (e) => { if (e.target.closest('.hand')) return; const r = track.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * cur.length); paint(); });
    const playB = btn('Play', 'play', () => { if (!media) return; if (playing) return media.pause(); if (ranged && (cur.at < cur.start || cur.at >= cur.end - 0.05)) seek(cur.start); playTo = ranged ? cur.end : null; media.play().catch(() => {}); });
    const loop = () => { if (!playing) return; cur.at = media.currentTime; if (playTo && cur.at >= playTo) media.pause(); paint(); requestAnimationFrame(loop); };
    const ink = () => getComputedStyle(wrapEl).getPropertyValue('--ink');
    const drawWave = async (file) => {
      const g = strip.getContext('2d'); g.clearRect(0, 0, 1400, 160); if (file.size > 80e6) return;
      try { const ac = new (window.AudioContext ?? window.webkitAudioContext)(), buf = await ac.decodeAudioData(await file.arrayBuffer()); ac.close(); const d = buf.getChannelData(0), n = 200, w = d.length / n | 0, peaks = Array.from({ length: n }, (_, i) => { let m = 0; for (let k = i * w; k < (i + 1) * w; k += 16) m = Math.max(m, Math.abs(d[k])); return m; }), top = Math.max(...peaks, 0.01); g.fillStyle = ink(); peaks.forEach((p, i) => { const q = Math.max(4, p / top * 140); g.fillRect(i * 7 + 1, 80 - q / 2, 5, q); }); } catch { /* no waveform for this format; times still work */ }
    };
    const drawStrip = async (file) => {
      const g = strip.getContext('2d'); g.clearRect(0, 0, 1400, 160); const v = h('video', { muted: true, preload: 'auto', playsinline: true, src: urlOf(file) }), mine = cur;
      await new Promise((ok) => { v.onloadeddata = v.onerror = ok; }); if (!v.videoWidth) return; const w = 160 * v.videoWidth / v.videoHeight, n = Math.ceil(1400 / w);
      for (let i = 0; i < n && mine === cur; i++) { v.currentTime = (i + 0.5) / n * cur.length; await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 900); }); g.drawImage(v, i * w, 0, w, 160); }
    };
    const show = async (x) => {
      media?.pause(); cur = ranges.find((r) => r.x === x); const file = x.file, sound = x.kind === 'audio';
      media = h(sound ? 'audio' : 'video', { src: urlOf(file), preload: 'auto', playsinline: true }); player.className = `player ${sound ? 'sound' : ''}`; player.replaceChildren(sound ? h('b', {}, '0:00.00') : media);
      media.onplay = () => { playing = true; playB.replaceChildren(icon('pause'), 'Pause'); loop(); }; media.onpause = () => { playing = false; stamp(); playB.replaceChildren(icon('play'), 'Play'); };
      media.onseeked = () => { if (!playing) paint(); };
      media.onerror = () => { player.replaceChildren(h('p', { style: 'padding:28px;color:#fffdf7;max-width:44ch' }, 'Your browser cannot play this type of file, so there is no preview. Type the times below instead.')); };
      media.onloadedmetadata = async () => {
        if (media.duration === Infinity) { media.currentTime = 1e7; await new Promise((ok) => { media.ondurationchange = ok; }); media.currentTime = 0; }
        if (!cur.length) { cur.length = media.duration; cur.start = Math.min(sec(values.start), media.duration - 0.05); cur.end = ranges[0] === cur && values.end ? Math.min(sec(values.end), media.duration) : media.duration; if (tool.id === 'video-to-gif') cur.end = Math.min(cur.end, cur.start + 3); }
        if (ranged) { write('start'); write('end'); } stamp(); paint(); sound ? drawWave(file) : drawStrip(file);
      };
    };
    const FRAME = 1 / 30, bar = h('div', { class: 'under', style: 'margin-top:0' }, playB, iconBtn('Back one frame', 'prev', () => { media?.pause(); seek(cur.at - FRAME); paint(); }), iconBtn('Forward one frame', 'nextf', () => { media?.pause(); seek(cur.at + FRAME); paint(); }),
      ranged && btn('Start here', null, () => { cur.start = Math.min(cur.at, cur.end - 0.05); write('start'); paint(); }), ranged && btn('End here', null, () => { cur.end = Math.max(cur.at, cur.start + 0.05); write('end'); paint(); }),
      cuts && btn('Cut here', 'trim', () => { const v = +cur.at.toFixed(2); if (v > 0 && !cur.cuts.includes(v)) { cur.cuts.push(v); cur.cuts.sort((p, q) => p - q); controls.cuts.set(cur.cuts.join(', ')); paint(); } }, 'main'), cuts && btn('Undo last cut', 'undo', () => { cur.cuts.pop(); controls.cuts.set(cur.cuts.join(', ')); paint(); }), h('span', { class: 'grow' }), picker(items, show));
    queueMicrotask(() => show(items[0]));
    wrapEl.append(player, track, bar);
    const times = ranged && h('div', { class: 'times' }); if (times) wrapEl.append(times); wrapEl.append(sum);
    return { el: wrapEl, times, stop: () => media?.pause(), changed: (key) => { if (!cur.length) return; if (key === 'start') cur.start = clamp(sec(values.start), 0, Math.max(0, cur.end - 0.05)); if (key === 'end') cur.end = values.end ? clamp(sec(values.end), cur.start + 0.05, cur.length) : cur.length; if (key === 'cuts') cur.cuts = values.cuts.split(',').map(sec).filter((c) => c > 0 && c < cur.length).sort((p, q) => p - q); if (key === 'time') { cur.at = clamp(sec(values.time), 0, cur.length); media.currentTime = cur.at; } paint(); }, extra: () => ({ marks: { ranges: ranges.map(({ x, start, end, length, cuts: c, at }) => ({ file: x.file, start, end, length, cuts: c, at })) } }) };
  }
};

function recorder(onFile) {
  let rec, chunks, t0, timer, stream; const time = h('b', { style: 'font:400 2rem/1 var(--display)' }, '0:00'), msg = h('p', {}, 'Press the button and talk. Nothing leaves this device.');
  const b = h('button', { class: 'btn main icon rec', type: 'button', 'aria-label': 'Start recording', onclick: async () => {
    if (rec?.state === 'recording') return rec.stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { msg.textContent = 'We could not use your microphone. Allow it for this site in your browser settings, then press the button again.'; announce(msg.textContent); return; }
    rec = new MediaRecorder(stream); chunks = []; t0 = Date.now(); rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => { clearInterval(timer); stream.getTracks().forEach((k) => k.stop()); b.replaceChildren(icon('mic')); b.setAttribute('aria-label', 'Start recording'); const type = rec.mimeType || 'audio/webm'; onFile(new File(chunks, `Recording ${new Date().toLocaleTimeString().replace(/[:\s]+/g, '-')}.${type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'}`, { type: type.split(';')[0] })); };
    rec.start(); b.replaceChildren(icon('stop')); b.setAttribute('aria-label', 'Stop recording'); msg.textContent = 'Recording. Press again to stop.'; announce('Recording'); timer = setInterval(() => { time.textContent = clock((Date.now() - t0) / 1000).slice(0, -3); }, 250);
  } }, icon('mic'));
  return { el: h('div', { class: 'recbox' }, b, h('div', {}, time, msg)), stop: () => { if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); stream.getTracks().forEach((k) => k.stop()); clearInterval(timer); } } };
}

/* ==========================================================================
   10. THE BENCH. One layout for every tool: empty, files, working, done.
   ========================================================================== */
const main = $('#main');
let leave = [];                                // clean-up for the current page
let takeFiles = () => {};                      // where dropped and pasted files go

const fileInput = (accept, folder) => h('input', { type: 'file', multiple: true, hidden: true, accept: accept && accept.map((x) => `.${x}`).join(','), webkitdirectory: folder, onchange: (e) => { takeFiles([...e.target.files]); e.target.value = ''; } });
async function pasteFiles() {
  try { const out = []; for (const it of await navigator.clipboard.read()) for (const ty of it.types) if (ty.startsWith('image/')) out.push(new File([await it.getType(ty)], `Pasted.${ty.split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg')}`, { type: ty })); if (out.length) return takeFiles(out); toast('There is no picture to paste. Copy one first.'); } catch { toast('Press Ctrl V (or ⌘ V) to paste.'); }
}
function dropActs(accept, big = true) {
  const f = fileInput(accept), d = fileInput(accept, true);
  return h('div', { class: 'acts' }, f, d, btn(t('choose'), 'plus', () => f.click(), `main ${big ? 'big' : ''}`), 'webkitdirectory' in HTMLInputElement.prototype && !matchMedia('(pointer: coarse)').matches && btn(t('folder'), 'folder', () => d.click(), big ? 'big' : ''), btn(t('paste'), 'paste', pasteFiles, big ? 'big' : ''));
}
const heldMsg = () => h('div', { class: 'held', 'aria-hidden': 'true' }, h('span', { class: 'heldn' }, 'Let go'));

// Printed picture for empty trays. Layers sit a little out of register until files arrive.
function printArt(families) {
  const L = (f, ...kids) => { const g = s('g', { class: 'ly', 'data-family': f }, ...kids); return g; }, fill = (o) => ({ fill: 'var(--c)', ...o });
  const dots = (id, f, w = 9) => s('pattern', { id, width: w, height: w, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)', 'data-family': f }, s('circle', { cx: w / 2, cy: w / 2, r: w / 3, fill: 'var(--c)' }));
  if (families.length === 1) { const f = families[0]; return h('div', { class: 'print', 'aria-hidden': 'true' }, s('svg', { viewBox: '0 0 300 300', preserveAspectRatio: 'xMidYMid meet' }, s('defs', {}, dots('ht1', f, 2.1)), L(f, s('use', { href: `#s-${f}`, x: 40, y: 40, width: 220, height: 220, fill: 'url(#ht1)', transform: 'translate(17 17)' }), s('use', { href: `#s-${f}`, x: 40, y: 40, width: 220, height: 220, fill: 'var(--c)' })), L(f, s('use', { href: `#i-${FAMILIES[f].shape}`, x: 95, y: f === 'svg' ? 122 : 95, width: 110, height: 110, fill: 'var(--ink)', 'fill-rule': 'evenodd' })))); }
  return h('div', { class: 'print', 'aria-hidden': 'true' }, s('svg', { viewBox: '0 0 560 540', preserveAspectRatio: 'xMidYMid slice' }, s('defs', {}, dots('hta', 'image'), dots('htb', 'pdf'), dots('htc', 'video')),
    L('audio', s('path', fill({ d: 'M0 300h140a120 120 0 0 1 0 240H0z' })), s('circle', fill({ cx: 470, cy: 90, r: 66 }))),
    L('image', s('circle', fill({ cx: 206, cy: 196, r: 146 })), s('rect', { x: 372, y: 330, width: 190, height: 212, fill: 'url(#hta)' })),
    L('pdf', s('path', fill({ d: 'M262 140h196v262H262z' })), s('rect', { x: 0, y: 0, width: 120, height: 150, fill: 'url(#htb)' })),
    L('svg', s('path', fill({ d: 'M330 540 212 336 94 540z' }))),
    L('video', s('path', fill({ d: 'M452 262l104 104-104 104-104-104z' })), s('circle', { cx: 330, cy: 60, r: 70, fill: 'url(#htc)' }))));
}

function makeBench(cfg) {
  const { tool, accept, mode, options, values, steps, label } = cfg, kindName = cfg.family;
  const mainCol = h('div', { class: 'benchmain' }), optBox = h('section', { class: `options ${options?.length ? '' : 'none'}`, 'data-part': 'options', 'aria-label': t('options') }), body = h('div', { class: 'traybody', hidden: true }), run = h('div', { class: 'run', 'data-part': 'run' });
  const side = h('aside', { class: 'side', 'aria-label': 'Tray' }, optBox, body, run), root = h('div', { class: `bench ${cfg.solo ? 'solo' : ''}` }, mainCol, side);
  let items = [], refused = [], phase = 'files', jobs = [], work = null, ctrl = null, form = null, view = store.get('view', 'list'), stopped = false, lastSay = 0, ink = null;
  const ordered = mode === 'all' && (!cfg.work || cfg.work === 'compare'), own = ['pages', 'canvas', 'form'].includes(cfg.work); root.classList.toggle('own', own);
  const fits = (x) => accept().includes(extOf(x.file.name));
  const split = (list) => { items.push(...list.filter(fits)); refused = list.filter((x) => !fits(x)); };
  split(held);

  /* options */
  const placed = tool && meta(tool).work === 'timeline' ? ['start', 'end'] : [];
  if (options) {
    const change = (k) => { work?.changed?.(k); if (phase === 'files') paintRun(); };
    const rest = options.filter((o) => !placed.includes(o.key)), first = options.filter((o) => placed.includes(o.key));
    form = buildOptions(rest, values, change, WHEN[tool?.id]); const near = first.length ? buildOptions(first, values, change) : null; form.near = near;
    const reset = btn('Reset', null, () => { const d = Object.fromEntries(options.map((o) => [o.key, o.default])); Object.entries({ ...form.controls }).forEach(([k, c]) => c.set(d[k])); work?.changed?.(); paintRun(); }, 'quiet');
    optBox.append(h('div', { class: 'opthead' }, h('h2', {}, t('options')), rest.length ? reset : null), rest.length ? form.el : h('p', { class: 'muted' }, 'Nothing to set. Add files and press the button.'));
  }
  leave.push(() => { ctrl?.abort(); work?.stop?.(); });

  /* adding files */
  function take(files) {
    if (phase === 'working') return toast('Still working. Add more when this batch is done.');
    const list = files.map(wrapFile); if (phase === 'done') { items = []; jobs = []; phase = 'files'; }
    const n = items.length; split(list); held = [...items]; draw();
    const got = items.length - n; announce(`${got} added.${refused.length ? ` ${refused.length} not accepted.` : ''}`);
    if (got) land(mainCol.querySelectorAll('.file .thumb, .pg'), n ? 3 : 8);
    if (got >= 200) toast(`${got} files. We've got this.`);
  }
  const land = (els, max) => [...els].slice(0, max).forEach((el, i) => animate(el, [{ transform: `translateY(-90px) rotate(${i % 2 ? 7 : -7}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 30, easing: EASE.snap, fill: 'backwards' }));

  const refusedNote = () => {
    if (!refused.length) return null;
    const names = refused.length === 1 ? refused[0].file.name : `${refused.length} files`, offers = suggest(refused, 3, tool?.id), keep = refused;
    return h('div', { class: 'note', role: 'alert' }, icon('alert'), h('div', {}, h('b', {}, `${names} ${refused.length === 1 ? 'does' : 'do'} not fit here`), `${cfg.title} takes ${accept().filter((x) => x !== 'jpeg').map((x) => x.toUpperCase()).join(', ')}.`, h('div', { class: 'row' }, offers.map((o) => { const b = btn(o.label, null, () => { held = keep; openTool(o.tool.id); }); return b; }), btn('Dismiss', null, () => { refused = []; draw(); }, 'quiet'))));
  };

  /* states 1, 2, 3, 7 */
  function row(x) {
    const order = ordered, list = items;
    const shift = (d) => { const i = list.indexOf(x), j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; const el = ul.querySelector(`[data-id="${x.id}"]`), other = d < 0 ? el.previousElementSibling : el.nextElementSibling; const a = el.getBoundingClientRect().top, b = other.getBoundingClientRect().top; d < 0 ? other.before(el) : other.after(el); animate(el, [{ translate: `0 ${a - el.getBoundingClientRect().top}px` }, { translate: '0 0' }], { duration: 180, easing: EASE.out }); animate(other, [{ translate: `0 ${b - other.getBoundingClientRect().top}px` }, { translate: '0 0' }], { duration: 180, easing: EASE.out }); held = [...items]; work?.changed?.(); announce(`${x.file.name}, now ${j + 1} of ${list.length}`); el.querySelector(d < 0 ? '[data-up]' : '[data-down]').focus(); };
    const move = (lab, name, d, mark) => { const b = iconBtn(`${lab} ${x.file.name}`, name, () => shift(d), 'quiet'); b.setAttribute(mark, ''); return b; };
    return h('li', { class: `file ${order ? '' : 'noorder'}`, 'data-id': x.id }, order && h('span', { class: 'btn icon quiet grip', 'data-grip': true, 'aria-hidden': 'true' }, icon('grip')), thumb(x), h('div', {}, h('span', { class: 'fname', title: x.file.name }, x.file.name), h('span', { class: 'fmeta' }, size(x.file.size))),
      h('div', { class: 'acts2' }, order && [move('Move up', 'up', -1, 'data-up'), move('Move down', 'down', 1, 'data-down')], iconBtn(`Remove ${x.file.name}`, 'close', () => { items = items.filter((i) => i !== x); held = [...items]; const el = ul.querySelector(`[data-id="${x.id}"]`), nxt = el.nextElementSibling?.querySelector('.acts2 .btn:last-child'); el.remove(); announce(`${x.file.name} removed`); if (!items.length || work) draw(); else { paintCount(); paintRun(); nxt?.focus(); } }, 'quiet')));
  }
  let ul, countEl; const paintCount = () => { if (countEl) countEl.textContent = `${describe(items)}, ${size(totalSize(items))}`; };
  function toolbar() {
    const f = fileInput(accept()); countEl = h('span', { class: 'count' }); paintCount(); const order = ordered && items.length > 1;
    const sort = (fn) => { items.sort(fn); held = [...items]; draw(); };
    const orderSel = order && h('span', { class: 'pick', style: 'width:150px' }, h('select', { class: 'inp', 'aria-label': 'Sort files', onchange: (e) => { const v = e.target.value; if (v === 'name') sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })); if (v === 'date') sort((a, b) => a.file.lastModified - b.file.lastModified); if (v === 'rev') { items.reverse(); held = [...items]; draw(); } } }, h('option', { value: '' }, 'Sort by'), h('option', { value: 'name' }, 'Name'), h('option', { value: 'date' }, 'Date'), h('option', { value: 'rev' }, 'Reverse')), icon('chevron'));
    const pics = items.some((x) => ['image', 'svg', 'video'].includes(x.kind)) && !order && !own;
    return h('div', { class: 'toolbar' }, f, countEl, orderSel, pics && iconBtn(view === 'grid' ? 'Show as list' : 'Show as pictures', view === 'grid' ? 'list' : 'grid', () => { view = view === 'grid' ? 'list' : 'grid'; store.set('view', view); draw(); }), btn(t('add'), 'plus', () => f.click()),
      btn(t('clear'), 'trash', () => { const was = items; items = []; held = []; draw(); toast(`${was.length} ${was.length === 1 ? 'file' : 'files'} cleared`, 'Undo', () => { items = was; held = [...was]; draw(); }); }, 'quiet'));
  }
  function empty() {
    const up = tool?.server;
    const list = accept().filter((x) => x !== 'jpeg').map((x) => x.toUpperCase()).join(', '), families = [kindName];
    let extra = null; if (cfg.work === 'record') { const r = recorder((f) => take([f])); extra = r.el; leave.push(r.stop); }
    return [extra, h('div', { class: 'drop empty small', 'data-part': 'dropzone' }, heldMsg(), h('div', { class: 'say' }, h('h2', {}, extra ? 'Or drop a recording.' : up ? 'Choose a file to upload.' : settings.language === 'en' ? 'Drop something here.' : t('hero')), h('p', {}, `${list}. ${tool && mode === 'all' ? 'Add them all, then put them in order.' : 'As many files as you like.'}`), dropActs(accept(), false)), printArt(families))];
  }
  function draw() {
    work?.stop?.(); work = null; root.classList.toggle('is-empty', !items.length); main.classList.toggle('has-run', !!items.length);
    body.hidden = true; optBox.hidden = false; if (side !== run.parentNode) side.append(run);
    if (!items.length) { mainCol.replaceChildren(...[refusedNote(), ...empty()].filter(Boolean)); paintRun(); return; }
    const W = WORK[cfg.work], kids = [refusedNote()];
    if (W) { work = W({ tool, items, list: () => items, values, controls: { ...form.controls, ...form.near?.controls }, refresh: () => paintRun() }); if (work.times) work.times.append(...form.near.el.children); }
    const bar = toolbar(); if (work && !own) kids.push(work.el, bar); else kids.push(bar, work?.el);
    if (!own) { ul = h(mode === 'all' ? 'ol' : 'ul', { class: `files ${view === 'grid' && mode !== 'all' ? 'grid' : ''}`, 'data-part': 'file-list' }); inPieces(ul, items, row); if (mode === 'all') sortable(ul, (id, ids) => { items = reorder(items, ids); held = [...items]; work?.changed?.(); announce(`Now ${items.findIndex((x) => x.id === id) + 1} of ${items.length}`); }); kids.push(ul); }
    mainCol.replaceChildren(...kids.filter(Boolean)); if (work?.times === undefined && form?.near) form.near.el.remove(); paintRun();
  }
  function paintRun() {
    if (phase !== 'files') return;
    const go = h('button', { class: 'btn main big', type: 'button', disabled: !items.length || (cfg.ready && !cfg.ready()), onclick: () => start() }, items.length ? label(items) : 'Add files first');
    run.replaceChildren(...[go]); run.hidden = false;
    if (phone.matches && !items.length) run.hidden = true;
  }

  /* states 4, 5, 6, 8 */
  function start() {
    if (form && !form.check()) return;
    if (form?.near && !form.near.check()) return;
    const bytes = totalSize(items), many = items.length >= 300 || bytes > 1.5e9 || (navigator.deviceMemory <= 4 && bytes > 6e8);
    if (!many) return begin();
    dialog('This is a big one', h('p', {}, `${describe(items)}, ${size(bytes)} in total. There is no limit on how many files you add, but your device may run short of memory. Closing other tabs helps. If it stops, do it in two or three batches.`), [{ label: 'Go back', safe: true }, { label: 'Continue anyway', main: true, fn: () => { setTimeout(begin); } }]);
  }
  function begin() {
    const extra = work?.extra?.() ?? {}; work?.stop?.(); phase = 'working'; stopped = false; jobs = (mode === 'all' ? [items] : items.map((x) => [x])).map((xs) => ({ xs, id: xs[0].id, state: 'wait', part: 0 }));
    drawJobs(); if (cfg.solo && !phone.matches) root.scrollIntoView(); go(jobs, extra); cfg.lastExtra = extra;
  }
  async function go(todo, extra) {
    phase = 'working'; stopped = false; ctrl = new AbortController(); const S = steps(), t0 = performance.now(); clearInterval(clock); began = t0; clock = setInterval(tick, 1000); leave.push(() => clearInterval(clock)); awake(true); todo.forEach((j) => { j.state = 'wait'; j.part = 0; j.error = null; j.files = j.xs.map((x) => x.file); });
    paintTray(true); announce(`Started. ${todo.length} to do.`); let finished = [], rate = 0; let live = todo;
    try {
      for (let k = 0; k < S.length && live.length; k++) {
        const step = S[k], last = k === S.length - 1, one = toolById(step.toolId).mode === 'all'; const flat = live.flatMap((j) => j.files.map((f) => [f, j])), who = new Map(flat), next = [];
        cfg.stepNow = S.length > 1 ? `Step ${k + 1} of ${S.length}: ${toolById(step.toolId).name}` : '';
        await engine.run(step.toolId, flat.map((x) => x[0]), { ...step.options, ...extra }, { signal: ctrl.signal, onProgress: (f, i) => { const j = one ? live[0] : flat[i]?.[1]; if (j && j.state !== 'done') { j.state = 'busy'; j.part = (k + f) / S.length; paintJob(j); paintTray(); } },
          onResult: (r) => {
            const j = who.get(r.input[0]); if (!j) return;
            if (r.error) { j.state = 'bad'; j.error = r.error; j.part = 1; } else if (last) { j.state = 'done'; j.output = r.output.map((o) => ({ name: o.name, bytes: toFile(r.input[0])(o), note: o.note })); j.part = 1; } else { j.files = r.output.map(toFile(r.input[0])); j.part = (k + 1) / S.length; if (!next.includes(j)) next.push(j); }
            const now = performance.now(); finished.push(now); finished = finished.filter((x) => now - x < 1000); rate = finished.length; paintJob(j, rate <= 10); paintTray();
            const q = Math.floor(jobs.filter((x) => x.part === 1).length / jobs.length * 4); if (q > lastSay && q < 4) { lastSay = q; announce(`${jobs.filter((x) => x.part === 1).length} of ${jobs.length} done`); }
          } });
        live = next;
      }
    } catch (e) { if (e.name !== 'AbortError') { jobs.filter((j) => j.state !== 'done' && j.state !== 'bad').forEach((j) => { j.state = 'bad'; j.error = 'Something went wrong while working on this file.'; }); console.error(e); } stopped = ctrl.signal.aborted; }
    clearInterval(clock); awake(false); working(null);
    if (!root.isConnected) return; phase = 'done'; lastSay = 0; cfg.stepNow = ''; cfg.took = performance.now() - t0; finish();
  }
  // Once a second: time left, and something new to read.
  let clock, began, lock; const share = () => jobs.reduce((m, j) => m + j.part, 0) / jobs.length;
  const awake = (on) => { if (on) navigator.wakeLock?.request('screen').then((l) => { if (phase === 'working') lock = l; else l.release(); }).catch(() => {}); else { lock?.release().catch(() => {}); lock = null; } };
  function tick() {
    if (phase !== 'working' || !ink) return; const ms = performance.now() - began, p = share(), left = timeLeft(ms, p), lines = chatter(kindName, ANDROID, !!tool?.server); ink.left.textContent = left;
    if (ms > 2500) ink.fun.hidden = false; const say = lines[Math.floor(ms / 6000) % lines.length];
    if (ink.say.textContent !== say) { ink.say.textContent = say; animate(ink.say, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 270, easing: EASE.out }); }
    working(cfg.title, left, p);
  }
  const again = (list) => { list.forEach((j) => { j.state = 'wait'; }); drawJobs(); go(list, cfg.lastExtra); };
  const outs = () => jobs.flatMap((j) => j.output ?? []);
  const doneN = () => jobs.filter((j) => j.state === 'done').length;

  function jobRow(j) {
    const x = j.xs[0], many = j.xs.length > 1, el = h('li', { class: 'job', 'data-id': j.id });
    const th = h('span', { class: 'thumb reg', 'data-family': kindName }, inkLayers(x)); const nm = h('span', { class: 'fname' }), mt = h('span', { class: 'fmeta' }), end = h('span', { class: 'pc plain' }); j.el = el; j.parts = { th, nm, mt, end, x, many }; el.append(th, h('div', {}, nm, mt), end); paintJob(j, false); return el;
  }
  function paintJob(j, party = false) {
    const p = j.parts; if (!p) return; const { th, nm, mt, end, x, many } = p, el = j.el; el.className = `job ${el.classList.contains('far') ? 'far' : ''} ${j.state === 'done' ? '' : j.state === 'bad' ? 'bad' : 'busy'}`;
    el.style.setProperty('--o', String(1 - j.part)); const from = j.xs.reduce((n, i) => n + i.file.size, 0); el.querySelectorAll(':scope > .btn').forEach((b) => b.remove()); end.hidden = false;
    if (j.state === 'done') {
      const o = j.output, to = o.reduce((n, i) => n + byteLen(i.bytes), 0), less = Math.round(100 - to / from * 100); el.style.setProperty('--o', '0');
      if (!th.classList.contains('aligned')) { if (party) th.classList.add('snap'); const real = face(o.length === 1 ? wrapFile(o[0].bytes) : x); if (real.tagName === 'IMG') { real.classList.add('real'); th.append(real); requestAnimationFrame(() => th.classList.add('aligned')); } }
      nm.textContent = o.length > 1 ? `${o.length} files from ${x.file.name}` : o[0]?.name ?? 'No changes needed'; const small = steps().at(-1).toolId.includes('compress') && less <= 0;
      mt.textContent = small ? 'This was already small. We left it alone.' : `${size(from)} → ${size(to)}`; end.className = 'pc'; end.textContent = `${less}% smaller`; end.hidden = less < 1; if (!o.length) return;
      el.append(phone.matches ? iconBtn(`${t('download')} ${nm.textContent}`, 'download', () => o.length > 1 ? downloadZip(o, `${x.file.name.replace(/\.[^.]+$/, '')}.zip`) : download(o[0].name, o[0].bytes)) : btn(t('download'), 'download', () => o.length > 1 ? downloadZip(o, `${x.file.name.replace(/\.[^.]+$/, '')}.zip`) : download(o[0].name, o[0].bytes)));
      if (!phone.matches) el.lastChild.setAttribute('aria-label', `${t('download')} ${nm.textContent}`);
    } else {
      nm.textContent = many ? cfg.title : x.file.name; end.className = 'pc plain';
      if (j.state === 'bad') { el.style.setProperty('--o', '.6'); mt.textContent = j.error; mt.className = 'why'; end.hidden = true; if (phase === 'done') { const b = btn(t('retry'), 'rotate', () => again([j])); b.setAttribute('aria-label', `${t('retry')} ${x.file.name}`); el.append(b); } if (party) animate(el, [{ transform: 'translateX(-28px)' }, { transform: 'none' }], { duration: 240, easing: EASE.out }); }
      else { mt.className = 'fmeta'; mt.textContent = many ? `${j.xs.length} files, ${size(from)}` : size(from); end.textContent = j.state === 'busy' ? `${Math.round(j.part * 100)}%` : phase === 'done' ? 'Not done' : 'Waiting'; }
    }
  }
  function drawJobs() {
    root.classList.remove('is-empty'); main.classList.add('has-run'); optBox.hidden = true; body.hidden = false; jobs.forEach((j) => { j.parts = null; });
    ul = h('ol', { class: 'files', 'data-part': 'results' }); inPieces(ul, jobs, jobRow); mainCol.replaceChildren(ul);
    const x = items[0], stamp = h('span', { class: 'stamp', hidden: true }, t('done')), art = h('div', { class: 'sheet1 reg', 'data-family': kindName }, inkLayers(x));
    const say = h('p', {}); ink = { x, art, stamp, big: h('div', {}), line: h('p', { class: 'muted', style: 'margin-top:8px' }), left: h('p', { class: 'left' }), say, fun: h('div', { class: 'fun', hidden: true, 'aria-hidden': 'true' }, h('div', { class: 'hop' }, Object.entries(FAMILIES).map(([k, f]) => h('span', { 'data-family': k }, marker(k, f.shape)))), say), sizes: h('div') };
    body.replaceChildren(h('div', { class: 'outtray', 'aria-hidden': 'true' }, jobs.length > 1 || items.length > 1 ? [h('span', { class: 'under1' }), h('span', { class: 'under1' })] : null, art, stamp), h('div', { 'data-part': 'progress' }, ink.big, ink.left, ink.line, ink.fun), ink.sizes); body.scrollTop = 0; if (phone.matches) scrollTo(0, 0);
  }
  function paintTray(fresh) {
    if (!ink) return; const n = jobs.length, d = jobs.filter((j) => j.part === 1).length, p = share();
    if (fresh) { const bar = h('progress', { max: '1', 'aria-label': 'Progress' }); ink.bar = bar; const stop = btn(t('cancel'), 'close', () => ctrl.abort()); const had = run.contains(document.activeElement); run.hidden = false; run.replaceChildren(h('div', { class: 'meter' }, bar), stop); if (had) stop.focus(); ink.sizes.replaceChildren(); ink.stamp.hidden = true; ink.art.className = 'sheet1 reg'; ink.left.textContent = ''; ink.fun.hidden = true; }
    flap(ink.big, n > 1 ? `${d} of ${n}` : `${Math.round(p * 100)}%`);
    ink.line.textContent = cfg.stepNow || (n > 1 ? 'Finished files are ready to download now.' : tool?.download && p < 0.1 ? 'The first time takes longer, while the helper downloads.' : '');
    if (p) ink.bar.value = p; ink.art.style.setProperty('--o', String(1 - p));
  }
  function finish() {
    const ok = doneN(), bad = jobs.filter((j) => j.state === 'bad'), rest = jobs.filter((j) => j.state === 'wait' || j.state === 'busy'); if (!ok && !bad.length) { phase = 'files'; draw(); return toast('Cancelled. Your files are still here.'); }
    ink.left.textContent = ''; ink.fun.hidden = true; rest.forEach((j) => { j.state = 'wait'; j.part = 0; }); jobs.forEach((j) => paintJob(j)); const files = outs();
    const from = jobs.filter((j) => j.output).reduce((n, j) => n + j.xs.reduce((m, x) => m + x.file.size, 0), 0), to = files.reduce((n, f) => n + byteLen(f.bytes), 0), less = Math.round(100 - to / from * 100);
    ink.art.classList.add('snap'); ink.art.style.setProperty('--o', '0'); const real = face(files.length === 1 ? wrapFile(files[0].bytes) : ink.x, false); if (real.tagName === 'IMG') { real.classList.add('real'); ink.art.append(real); requestAnimationFrame(() => ink.art.classList.add('aligned')); }
    const perfect = ok === jobs.length;
    if (perfect) { ink.stamp.hidden = false; animate(ink.stamp, [{ transform: 'translateX(-50%) rotate(-16deg) scale(2)', opacity: 0 }, { transform: 'translateX(-50%) rotate(-7deg) scale(1)', opacity: 1 }], { duration: 480, easing: EASE.snap }); const b = $('.brand'); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1600); }
    flap(ink.big, files.length > 1 && jobs.length === 1 ? `${files.length} files` : jobs.length === 1 && ok ? '1 file' : `${ok} of ${jobs.length}`); ink.line.textContent = perfect ? (files.length === 1 ? `${files[0].name} is ready.` : 'All ready.') : stopped ? `Stopped. ${ok ? 'The finished ones are ready.' : ''}` : '';
    if (ok) { const a = h('i', {}), b = h('i', {}), after = h('span', { class: 'fl2' }); ink.sizes.className = 'sizes'; ink.sizes.replaceChildren(h('div', { class: 'was' }, a, `Before ${size(from)}`), h('div', {}, b, h('span', {}, 'After '), after, less > 0 ? h('span', {}, ` ${less}% smaller`) : null)); const top = Math.max(from, to); a.style.width = `${from / top * 100}%`; b.style.width = `${to / top * 100}%`; after.style.fontSize = '1.375rem'; flap(after, size(from)); setTimeout(() => flap(after, size(to)), calm() ? 0 : 160); if (from > to) animate(b, [{ transform: `scaleX(${from / to})` }, { transform: 'none' }], { duration: 480, delay: 160, easing: EASE.move, fill: 'backwards' }); }
    run.replaceChildren(...[files.length ? h('button', { class: 'btn main big', type: 'button', onclick: () => files.length === 1 ? download(files[0].name, files[0].bytes) : downloadZip(files, 'Damn Good Toolkit.zip') }, icon('download'), files.length === 1 ? t('download') : t('zip')) : h('button', { class: 'btn main big', type: 'button', onclick: () => again(bad) }, `Retry ${bad.length}`), btn(t('again'), null, () => { items = []; held = []; jobs = []; phase = 'files'; draw(); scrollTo(0, 0); })].filter(Boolean));
    if (document.activeElement === document.body) run.querySelector('.main')?.focus({ preventScroll: true });
    const notes = []; if (bad.length) { const nm = bad.length === 1 ? bad[0].xs[0].file.name : `${bad.length} files`; notes.push(h('div', { class: 'note' }, icon('alert'), h('div', {}, h('b', {}, `${nm} did not work. ${ok ? `The other ${ok === 1 ? 'one is' : `${ok} are`} done.` : ''}`), bad.length === 1 ? bad[0].error : 'Each one says why in the list below.', h('div', { class: 'row' }, btn(bad.length === 1 ? 'Retry it' : `Retry these ${bad.length}`, 'rotate', () => again(bad)))))); }
    if (rest.length) notes.push(h('div', { class: 'row', style: 'margin-bottom:16px' }, btn(`Finish the other ${rest.length}`, 'play', () => again(rest))));
    if (bad.length) { bad.slice().reverse().forEach((j) => { if (j.el) ul.prepend(j.el); }); }
    const outItems = files.slice(0, 2000).map((o) => { return wrapFile(o.bytes); }), offers = suggest(outItems, 4, tool?.id);
    const more = offers.length ? h('section', { class: 'next' }, h('h2', {}, t('next')), h('div', { class: 'drawers' }, offers.map((o) => { const a = toolLink(o.tool, 'drawer', null, toolMark(o.tool), h('span', {}, h('b', {}, o.label), h('small', {}, o.tool.description)), h('span', { class: 'pull', 'aria-hidden': 'true' })); a.addEventListener('click', () => { held = outItems; }, true); return a; }))) : null;
    mainCol.replaceChildren(...[...notes, ok && whatChanged(jobs.filter((j) => j.state === 'done'), steps(), stopped), ul, more].filter(Boolean)); announce(`${ok} of ${jobs.length} done.${bad.length ? ` ${bad.length} did not work.` : ''}`);
  }
  draw(); takeFiles = take;
  return { root, take, start, redraw: draw, paintRun, get items() { return items; } };
}

/* ==========================================================================
   11. PAGES
   ========================================================================== */
function homeView() {
  const drop = h('section', { class: 'drop home', 'data-part': 'dropzone' }), wall = h('div', {});
  const draw = (fresh) => {
    if (!held.length) { drop.className = 'drop home empty'; drop.removeAttribute('data-family'); drop.replaceChildren(heldMsg(), h('div', { class: 'say' }, h('h1', { tabindex: '-1' }, t('hero')), h('p', {}, t('heroSub')), dropActs(), toolById('save-link') && h('p', { class: 'stay' }, h('a', { href: '#/tool/save-link' }, t('link'))), h('p', { class: 'stay' }, icon('lock'), t('stays'))), printArt([])); drawWall(); return; }
    const offers = suggest(held), first = offers[0], f = fileInput(), pics = held.slice(0, 8), n = h('span', {}, describe(held));
    drop.className = 'drop home landed'; if (first) drop.dataset.family = first.tool.category;
    const stack = h('div', { class: 'stack', 'aria-hidden': 'true' }, pics.map((x, i) => { const el = h('div', { 'data-family': SHAPES[x.kind] ? x.kind : 'pdf', style: `--i:${i};--k:${[-4, 3, -2, 5, -3, 2, -5, 1][i]}` }, face(x, false)); return el; }));
    const imgs = held.filter((x) => x.kind === 'image').length === held.length;
    drop.replaceChildren(heldMsg(), h('div', { class: 'have' }, h('div', {}, h('h1', { tabindex: '-1' }, n), h('p', {}, `${size(totalSize(held))}${held.length >= 200 ? ". We've got this." : ', ready to go.'}`)), stack, h('div', { class: 'row' }, f, btn(t('add'), 'plus', () => f.click()), btn(t('clear'), 'trash', () => { const was = held; held = []; draw(); toast('Tray cleared', 'Undo', () => { held = was; draw(); }); }, 'quiet'))),
      h('div', { class: 'drawers' }, h('h2', {}, first ? t('fit') : 'We have no tool for these files yet'), offers.map((o, i) => toolLink(o.tool, `drawer ${i ? '' : 'first'}`, null, toolMark(o.tool), h('span', {}, h('b', {}, o.label), h('small', {}, o.tool.description)), h('span', { class: 'pull', 'aria-hidden': 'true' }))),
        imgs && h('div', { class: 'quick row' }, [['Under 200 KB each', { target: 200 }], ['Under 1 MB each', { target: 1000 }]].map(([l, v]) => btn(l, null, () => openTool('compress', v))), btn('Save as WebP', null, () => openTool('convert', { format: 'webp' })))));
    if (fresh) {
      [...stack.children].forEach((el, i) => animate(el, [{ transform: `translate(${(i % 3 - 1) * 60}px, -260px) rotate(${i % 2 ? 18 : -16}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 270, delay: i * 30, easing: EASE.snap, fill: 'backwards' }));
      drop.querySelectorAll('.drawer').forEach((el, i) => animate(el, [{ translate: '-46px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 240, delay: 120 + i * 30, easing: EASE.out, fill: 'backwards' }));
      if (held.length > 8 && !calm()) { const word = describe(held).replace(/^\d+/, ''), t0 = performance.now(); const up = (now) => { const p = Math.min(1, (now - t0) / 480); n.textContent = Math.round(8 + (held.length - 8) * p) + word; if (p < 1) requestAnimationFrame(up); }; requestAnimationFrame(up); }
      announce(`${describe(held)} added. ${offers.length} suggested tools.`);
    }
    drawWall();
  };
  const take = (files) => { if (!files.length) return; held.push(...files.map(wrapFile)); draw(true); if (drop.getBoundingClientRect().top < 0) scrollTo({ top: 0 }); drop.querySelector('.drawer')?.focus({ preventScroll: true }); };
  const drawWall = () => {
    const fit = (tool) => held.length ? (held.some((x) => accepts(tool, x)) ? 'yes' : 'no') : null, mine = [...new Set([...favs(), ...recents()])].slice(0, 8);
    const tag = (el, tool) => { const f = fit(tool); if (f) el.dataset.fit = f; return el; };
    wall.replaceChildren(...[
      mine.length ? h('section', { class: 'sect' }, h('h2', {}, t('recent')), h('div', { class: 'shelf' }, mine.map((id) => tag(toolLink(toolById(id), '', null, toolMark(toolById(id)), toolById(id).name), toolById(id))))) : null,
      h('nav', { class: 'jump', 'aria-label': 'Tool families' }, h('div', { class: 'in' }, Object.entries(FAMILIES).map(([k, f]) => h('button', { type: 'button', 'data-family': k, onclick: () => { const el = $(`#fam-${k}`); el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); el.querySelector('h2').focus({ preventScroll: true }); } }, marker(k, f.shape), f.name)))),
      ...Object.entries(FAMILIES).map(([k, f]) => {
        const all = TOOLS.filter((x) => x.category === k), top = all.filter((x) => meta(x).top).sort((a, b) => meta(a).top - meta(b).top), rest = all.filter((x) => !meta(x).top), groups = [...f.groups, 'More'];
        return h('section', { class: 'family', id: `fam-${k}`, 'data-family': k, 'aria-labelledby': `h-${k}` }, h('header', {}, marker(k, f.shape, 'mk bigmk'), h('div', {}, h('h2', { id: `h-${k}`, tabindex: '-1' }, f.name), h('p', {}, f.blurb))),
          h('div', {}, h('div', { class: 'pop' }, top.map((x) => tag(toolLink(x, 'big1', null, toolMark(x), h('span', {}, h('b', {}, x.name), h('small', {}, x.description))), x))),
            h('div', { class: 'rare' }, groups.map((g) => { const list = rest.filter((x) => (meta(x).group ?? 'More') === g); return list.length ? h('section', {}, h('h3', {}, g), h('ul', {}, list.map((x) => h('li', {}, tag(toolLink(x, '', null, x.name, x.server ? h('span', { class: 'sr' }, ' (uses the server part)') : null, x.server ? (() => { const i = icon('cloud'); i.style.cssText = 'width:16px;height:16px;margin-left:7px'; return i; })() : null), x))))) : null; }))));
      })].filter(Boolean));
  };
  const keep = h('section', { class: 'keep' }, h('h2', {}, t('stayTitle')), h('div', {}, h('p', {}, 'Your browser does the work, right here on your device. Your files are not sent anywhere, so there is no queue, no account and nothing for us to delete.'), !ANDROID && h('p', {}, `${TOOLS.filter((x) => x.server).length} tools are different: ${TOOLS.filter((x) => x.server).map((x) => x.name).join(', ')}. They use the server part of the app, and say so before you start. If you run the app yourself, that is your own computer.`)));
  draw(); takeFiles = take;
  return [h('div', { class: 'wrap' }, drop, wall, keep)];
}

function toolHead(tool) {
  const m = meta(tool), id = tool.id;
  store.set('recent', [id, ...store.get('recent', []).filter((x) => x !== id)].slice(0, 6));
  const mark = toolMark(tool), isFav = () => favs().includes(id);
  const star = iconBtn('Keep as favourite', 'star', () => { store.set('favs', isFav() ? favs().filter((x) => x !== id) : [id, ...favs()]); star.setAttribute('aria-pressed', String(isFav())); toast(isFav() ? 'Added to your favourites' : 'Removed from favourites'); }, 'star'); star.setAttribute('aria-pressed', String(isFav()));
  const where = tool.server ? h('p', { class: 'where up' }, icon('cloud'), tool.link ? 'This tool needs internet. The server part of the app opens the link for you.' : 'This tool uses the server part of the app, which deletes your file after conversion.') : h('p', { class: 'where' }, icon('lock'), tool.download || m.helper ? `${t('stays')} The first time, this tool downloads ${tool.download ? `a ${tool.download} MB helper` : m.helper}.` : t('stays'));
  const back = h('a', { class: 'btn icon back', href: '#/', 'aria-label': `Back to ${t('home')}`, title: `Back to ${t('home')}` }, icon('left'));
  return h('header', { class: 'toolhead' }, back, mark, h('div', { class: 'ttl' }, h('h1', { tabindex: '-1' }, tool.name), h('p', {}, tool.description)), star, where);
}

function toolView(id) {
  const tool = toolById(id); if (!tool) return lostView(); if (tool.link) return tool.link === 'code' ? codeView(tool) : linkView(tool);
  const m = meta(tool), values = defaults(tool), head = toolHead(tool); delete presets[id];
  const bench = makeBench({ tool, title: tool.name, family: tool.category, accept: () => tool.accept, mode: tool.mode, work: m.work ?? null, options: shownOptions(tool), values, steps: () => [{ toolId: id, options: { ...values } }], label: (xs) => runLabel(tool, xs)});
  return [h('div', { class: 'wrap', 'data-family': tool.category }, head, bench.root)];
}
// Files that a page made, ready to save or use in another tool.
function showFiles(out, files, missed = 0) {
  out.replaceChildren(h('h2', { tabindex: '-1' }, files.length === 1 ? `${files[0].name} is ready.` : `${files.length} files are ready.`), h('p', { class: 'muted' }, `${size(files.reduce((n, f) => n + f.size, 0))}${missed ? `. ${missed} could not be fetched.` : ''}`),
    h('div', { class: 'row' }, h('button', { class: 'btn main big', type: 'button', onclick: () => files.length === 1 ? download(files[0].name, files[0]) : downloadZip(files.map((f) => ({ name: f.name, bytes: f })), 'Damn Good Toolkit.zip') }, icon('download'), files.length === 1 ? t('download') : t('zip')), btn(t('next'), null, () => { held = files.map(wrapFile); location.hash = '#/'; }, 'big')));
  out.querySelector('h2').focus({ preventScroll: true });
}

const SAMPLE = `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #ffe45c; font: 800 72px system-ui }
  h1 { animation: hop 1s ease-in-out infinite alternate }
  @keyframes hop { to { transform: translateY(-60px) rotate(-4deg) } }
</style>
<h1>Hello!</h1>`;
// Code in, pictures out. The code runs in a frame of its own that cannot reach this page or the internet.
function codeView(tool) {
  const values = defaults(tool), out = h('div', { class: 'linkout' }), stage = h('div', { class: 'stage' }), f = h('input', { type: 'file', hidden: true, accept: '.html,.htm', onchange: () => take([...f.files]) }); delete presets[tool.id];
  const code = h('textarea', { class: 'inp code', 'aria-label': 'HTML code', spellcheck: 'false', autocapitalize: 'off' }); code.value = SAMPLE;
  const go = h('button', { class: 'btn main big', type: 'button' }, 'Make it'), stop = h('button', { class: 'btn big', type: 'button', hidden: true, onclick: () => ctrl.abort() }, t('cancel')), bar = h('progress', { class: 'barline', 'aria-label': 'Progress', hidden: true });
  let ctrl, timer, view = 0, shown;
  const fit = () => { stage.style.height = `${values.height * stage.clientWidth / values.width}px`; const el = stage.querySelector('iframe'); if (el) el.style.transform = `scale(${stage.clientWidth / values.width})`; };
  const preview = async () => { const mine = ++view; shown?.close(); shown = null; stage.replaceChildren(); fit(); const waiting = openHtml(code.value, { width: values.width, height: values.height, live: true }, stage); fit(); try { const it = await waiting; if (mine === view) shown = it; else it.close(); } catch { /* the button explains it */ } };
  const soon = () => { clearTimeout(timer); timer = setTimeout(preview, 400); };
  const take = async (files) => { const file = files.find((x) => /html?$/.test(extOf(x.name))); if (!file) return toast('Choose an HTML file, or paste the code.'); code.value = await file.text(); preview(); };
  const form = buildOptions(tool.options, values, (k) => { if (k === 'width' || k === 'height') soon(); }, WHEN[tool.id]);
  go.addEventListener('click', async () => {
    if (!code.value.trim()) return code.focus();
    ctrl = new AbortController(); const { signal } = ctrl; go.disabled = true; stop.hidden = bar.hidden = false; bar.value = 0; out.replaceChildren();
    try {
      const { name, frames } = await renderHtml(code.value, values, { signal, progress: (x) => { bar.value = x; } });
      if (values.as === 'image') return showFiles(out, frames);
      bar.removeAttribute('value');
      const [id, options, ext] = { pdf: ['images-to-pdf', {}, 'pdf'], gif: ['gif-maker', { delay: Math.max(20, Math.round(1000 / values.fps)), width: values.width }, 'gif'], video: ['images-to-video', { seconds: 1 / values.fps, format: values.video }, values.video] }[values.as];
      const [r] = await run(id, frames, options, { signal }); if (r.error) throw Object.assign(new Error(r.error), { name: 'UserError' });
      showFiles(out, [new File([r.output[0].bytes], `${name}.${ext}`, { type: TYPES[ext] ?? '' })]);
    } catch (e) { if (!signal.aborted) out.replaceChildren(h('div', { class: 'note', role: 'alert' }, icon('alert'), h('div', {}, e.name === 'UserError' ? e.message : 'Something went wrong with this code.'))); }
    finally { go.disabled = false; stop.hidden = bar.hidden = true; }
  });
  code.addEventListener('input', soon); addEventListener('resize', fit); takeFiles = take;
  leave.push(() => { clearTimeout(timer); view++; shown?.close(); ctrl?.abort(); removeEventListener('resize', fit); }); requestAnimationFrame(preview);
  return [h('div', { class: 'wrap', 'data-family': tool.category }, toolHead(tool), h('div', { class: 'codebench' },
    h('div', {}, h('div', { class: 'toolbar' }, btn('Open an HTML file', 'folder', () => f.click()), f), code, stage, h('p', { class: 'muted' }, 'The code runs without internet, so pictures, fonts and scripts from other websites are left out. Put them inside the code instead. PDF pages are pictures, so their text cannot be selected.')),
    h('div', { class: 'codeside' }, form.el, h('div', { class: 'row' }, go, stop), bar, out)))];
}
// Tools that start from a link. Our server opens it, because browsers may not read other sites.
function linkView(tool) {
  const page = tool.link === 'page', out = h('div', { class: 'linkout' }); let ctrl; leave.push(() => ctrl?.abort());
  const input = h('input', { class: 'inp', inputmode: 'url', placeholder: 'https://', 'aria-label': 'Link', autocomplete: 'off', spellcheck: 'false' }), go = h('button', { class: 'btn main big' }, page ? 'Make PDF' : 'Find files');
  const say = (text) => out.replaceChildren(h('p', { class: 'muted', role: 'status' }, text));
  const attempt = async (work) => {
    ctrl?.abort(); const mine = ctrl = new AbortController(); go.disabled = true;
    try { await work(mine.signal); } catch (e) { if (!mine.signal.aborted) out.replaceChildren(h('div', { class: 'note', role: 'alert' }, icon('alert'), h('div', {}, e.name === 'UserError' ? e.message : 'Something went wrong with that link.'))); } finally { if (mine === ctrl) go.disabled = false; }
  };
  const got = (files, missed) => showFiles(out, files, missed);
  const list = (media) => {
    const picked = new Set(media), get = h('button', { class: 'btn main big', type: 'button', onclick: () => attempt(async (signal) => {
      const all = [...picked], files = [];
      for (const [i, m] of all.entries()) { say(`Getting ${i + 1} of ${all.length}.`); try { files.push(await saveMedia(m, signal)); } catch (e) { if (signal.aborted || (all.length === 1)) throw e; } }
      if (!files.length) return say('None of them could be fetched.'); got(files, all.length - files.length);
    }) }), count2 = () => { get.textContent = `Get ${picked.size} ${picked.size === 1 ? 'file' : 'files'}`; get.disabled = !picked.size; }; count2();
    const name = ({ url }) => { try { return decodeURIComponent(new URL(url).pathname.split('/').pop()) || new URL(url).hostname; } catch { return url; } };
    out.replaceChildren(h('h2', {}, `${media.length} ${media.length === 1 ? 'file' : 'files'} found`), h('div', { class: 'medialist' }, media.map((m) => h('label', { class: 'switch' }, h('span', { title: m.url }, name(m), h('small', {}, m.type)), h('input', { type: 'checkbox', role: 'switch', checked: true, onchange: (e) => { e.target.checked ? picked.add(m) : picked.delete(m); count2(); } })))), get);
  };
  const form = h('form', { class: 'linkform', onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return input.focus(); say(page ? 'Opening the page.' : 'Looking for files.'); attempt(async (signal) => { page ? got([await webPageToPdf(input.value, signal)]) : list(await findMedia(input.value, signal)); }); } }, input, go);
  return [h('div', { class: 'wrap', 'data-family': tool.category }, toolHead(tool), form, h('p', { class: 'muted' }, page ? 'The page is opened as a visitor who is not signed in.' : 'Works with files a page shares openly, not with sites that have their own player. Only save what you are allowed to use.'), out)];
}

const STARTERS = [{ name: 'Shop photos', steps: [['resize', { by: 'longest', longest: 1200 }], ['watermark-image', { text: 'My shop' }], ['convert', { format: 'webp' }]] }, { name: 'Photos for a form', steps: [['strip-metadata', {}], ['compress', { target: 200 }]] }, { name: 'Voice notes', steps: [['remove-silence', {}], ['normalize-audio', {}], ['convert-audio', { format: 'mp3' }]] }];
function workflowView() {
  let flow = []; const list = h('ol', { class: 'steps' }), wrapEl = h('div', { class: 'wrap', 'data-family': 'image' }), saved = h('div', { class: 'row' }), benchBox = h('div', {}); let bench;
  const usable = (x) => x.mode === 'each' && !x.server && !['pages', 'canvas', 'form', 'timeline', 'record', 'area'].includes(meta(x).work);
  const load = (st) => { flow = st.map(([id, o]) => ({ tool: toolById(id), values: { ...defaults(toolById(id)), ...o } })).filter((x) => x.tool); draw(); };
  const drawSaved = () => { const mine = store.get('flows', []); saved.replaceChildren(...STARTERS.map((p) => btn(p.name, 'flow', () => load(p.steps))), ...mine.map((p) => h('span', { class: 'row', style: 'gap:0' }, btn(p.name, 'star', () => load(p.steps)), iconBtn(`Delete ${p.name}`, 'close', () => { store.set('flows', mine.filter((q) => q !== p)); drawSaved(); }, 'quiet')))); };
  const draw = () => {
    const fam = flow[0]?.tool.category; wrapEl.dataset.family = fam ?? 'image';
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= flow.length) return; [flow[i], flow[j]] = [flow[j], flow[i]]; draw(); announce(`${flow[j].tool.name} is now step ${j + 1}`); list.children[j]?.querySelector('.hd2 .btn:nth-of-type(1)')?.focus(); };
    list.replaceChildren(...flow.map((st, i) => h('li', { class: 'step', 'data-family': st.tool.category }, h('div', { class: 'hd2' }, toolMark(st.tool), st.tool.name), st.tool.options.length ? h('details', { open: !i && innerWidth > 860 }, h('summary', {}, icon('sliders'), t('options')), buildOptions(st.tool.options, st.values, undefined, WHEN[st.tool.id]).el) : null, h('div', { class: 'row', style: 'gap:0' }, iconBtn(`Move ${st.tool.name} earlier`, 'left', () => move(i, -1), 'quiet'), iconBtn(`Move ${st.tool.name} later`, 'right', () => move(i, 1), 'quiet'), iconBtn(`Remove ${st.tool.name}`, 'trash', () => { flow.splice(i, 1); draw(); }, 'quiet')))), flow.length ? h('li', { class: 'step zip' }, h('div', { class: 'hd2' }, icon('download'), 'ZIP to download')) : null);
    const sel = h('select', { class: 'inp', 'aria-label': 'Step to add' }, Object.entries(FAMILIES).filter(([k]) => !fam || k === fam).map(([k, f]) => h('optgroup', { label: f.name }, TOOLS.filter((x) => x.category === k && usable(x)).map((x) => h('option', { value: x.id }, x.name)))));
    adder.replaceChildren(h('div', { class: 'addstep' }, h('span', { class: 'pick' }, sel, icon('chevron')), btn('Add step', 'plus', () => { const tool = toolById(sel.value); flow.push({ tool, values: defaults(tool) }); draw(); })), flow.length ? btn('Save this workflow', 'star', () => { const f = h('input', { class: 'inp', 'aria-label': 'Name', placeholder: 'Product photos', autofocus: true }); dialog('Name this workflow', f, [{ label: t('cancel') }, { label: 'Save workflow', main: true, fn: () => { if (!f.value.trim()) { f.focus(); return false; } store.set('flows', [...store.get('flows', []), { name: f.value.trim(), steps: flow.map((x) => [x.tool.id, x.values]) }]); drawSaved(); toast('Workflow saved on this device'); } }]); }) : null);
    if (bench) { leave.forEach((f) => f()); leave = []; }
    if (!flow.length) { benchBox.replaceChildren(h('p', { class: 'muted', style: 'font-size:1.125rem' }, 'Pick a ready-made workflow above, or add your first step.')); takeFiles = () => toast('Add a step first, then drop your files.'); return; }
    bench = makeBench({ title: 'This workflow', family: fam, accept: () => flow[0].tool.accept, mode: 'each', solo: true, options: null, values: {}, work: null, steps: () => flow.map((x) => ({ toolId: x.tool.id, options: { ...x.values } })), label: (xs) => `Run ${flow.length} ${flow.length === 1 ? 'step' : 'steps'} on ${describe(xs)}`, ready: () => flow.every((x) => x.tool.options.every((o) => !o.required || x.values[o.key].trim()))});
    benchBox.replaceChildren(bench.root);
  };
  const adder = h('div', { class: 'row' }); wrapEl.append(h('header', { style: 'padding-block:16px 24px' }, h('h1', { tabindex: '-1' }, t('workflows')), h('p', { style: 'font-size:1.125rem;margin-top:8px' }, 'Chain tools together once, then run the whole chain on as many files as you like.')), saved, list, adder, h('div', { style: 'height:32px' }), benchBox);
  list.addEventListener('input', () => bench?.paintRun()); drawSaved(); load(STARTERS[0].steps); return [wrapEl];
}

let installEvent; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
const installApp = async () => {
  if (installEvent) { installEvent.prompt(); installEvent = null; return; }
  dialog('Install as an app', h('p', {}, matchMedia('(display-mode: standalone)').matches ? 'You are already using the installed app.' : /iPhone|iPad/.test(navigator.userAgent) ? 'Press Share in Safari, then "Add to Home Screen".' : 'Open the menu of your browser and choose "Install" or "Add to home screen". Some browsers cannot install apps.'), [{ label: 'OK', main: true }]);
};
// Saves every tool on the device. The big part is optional, because people may pay for their data.
function offlineRow() {
  const note = h('span', { class: 'muted' }), row = h('div', { class: 'setrow row' }); let ctrl;
  const text = async () => { try { const mb = Math.round(Object.values(await appFiles()).reduce((a, b) => a + b, 0) / 1e6); return `Tools you have used already work without internet. This saves the rest, about ${mb} MB. AI helpers are saved the first time you use them.`; } catch { return 'Connect to the internet to save the tools.'; } };
  const draw = async () => {
    const on = store.get('offline', false); row.replaceChildren(h('div', { style: 'flex:1 1 280px' }, h('h3', {}, 'Use without internet'), note),
      on ? btn('Remove saved tools', 'trash', async () => { store.set('offline', false); await caches.delete('app'); draw(); toast('Saved tools removed'); }) : btn('Save all tools', 'download', async (e) => {
        const b = e.currentTarget; b.disabled = true; ctrl = new AbortController();
        try { await save(true, (x) => { note.textContent = `Saving: ${Math.round(x * 100)}%`; }, ctrl.signal); store.set('offline', true); navigator.storage?.persist?.(); toast('Every tool that runs on your device is saved'); } catch { if (!ctrl.signal.aborted) toast('The tools could not all be saved. Check your connection and free space.'); }
        draw();
      }));
    note.textContent = on ? 'Every tool that runs on your device is saved. Saving from a link and web pages still need internet.' : await text();
  };
  leave.push(() => ctrl?.abort()); if (window.caches) draw(); return window.caches ? row : null;
}
function settingsView() {
  const v = { theme: settings.theme, language: settings.language, quality: settings.quality || 80 };
  const form = buildOptions([{ key: 'theme', label: 'Paper', type: 'select', default: 'system', choices: [{ value: 'system', label: 'Match device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] }, { key: 'language', label: 'Language', type: 'select', default: 'en', choices: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'gu', label: 'ગુજરાતી' }] }, { key: 'quality', label: 'Usual quality for photos, video and audio', type: 'number', default: 80, min: 1, max: 100 }], v, (k, val) => { settings[k] = val; store.set('settings', settings); if (k === 'theme') setTheme(true); if (k === 'language') { chrome(); render(); } });
  return [h('div', { class: 'wrap' }, h('div', { class: 'prose' }, h('h1', { tabindex: '-1' }, t('settings')), h('div', { class: 'setrow' }, form.el), !INSTALLED && offlineRow(), !INSTALLED && h('div', { class: 'setrow row' }, h('div', { style: 'flex:1 1 280px' }, h('h3', {}, 'Install as an app'), h('span', { class: 'muted' }, 'Opens from your home screen, in a window of its own.')), btn('Install app', 'device', installApp)), h('div', { class: 'setrow row' }, h('div', { style: 'flex:1 1 280px' }, h('h3', {}, 'Saved data'), h('span', { class: 'muted' }, 'Favourites, recent tools, workflows and these settings. Your files are never saved.')), btn('Clear saved data', 'trash', () => dialog('Clear saved data?', h('p', {}, 'This removes your favourites, recent tools, saved workflows and settings from this device. It cannot be undone.'), [{ label: 'Keep it', safe: true }, { label: 'Clear saved data', main: true, fn: () => { store.clear(); Object.assign(settings, { theme: 'system', language: 'en', quality: 0 }); setTheme(); chrome(); render(); toast('Saved data cleared'); } }])))))];
}
function aboutView() {
  const P = (...x) => h('p', {}, x);
  return [h('div', { class: 'wrap' }, h('article', { class: 'prose' }, h('h1', { tabindex: '-1' }, 'About and privacy'), P('Damn Good Toolkit is a free set of tools for photos, SVGs, PDFs, video and audio. No account, no watermark on your results, no waiting line.'), h('h2', {}, 'Where your files go'), P('Nowhere, except for the tools listed below. Your browser opens your files and does the work on your own device. We cannot see them, and there is no copy to delete.'), !ANDROID && h('h2', {}, 'The tools that use the server part'), !ANDROID && P(`${TOOLS.filter((x) => x.server).map((x) => x.name).join(', ')}. Each one says so before you start. If you run the app yourself, that part is on your own computer. A file is converted and deleted. A link is opened for you and its content is passed on.`), h('h2', {}, 'The tools that download a helper'), P(`${INSTALLED ? '' : `${TOOLS.filter((x) => x.download).map((x) => `${x.name} (${x.download} MB)`).join(', ')}. The helper downloads once, the first time you use the tool. `}${TOOLS.filter((x) => meta(x).helper).map((x) => x.name).join(' and ')} download word lists from cdn.jsdelivr.net. Your file still stays with you.`), h('h2', {}, 'What we keep on your device'), P('Your favourites, recent tools, workflows and settings, and the app itself so that it opens without internet. Clear them any time in Settings.'), h('h2', {}, 'Limits'), P('There is no limit on the number of files. Very large files are limited by the memory in your device, and we warn you before a big job starts.'), h('h2', {}, 'Built with'), P('Open-source software, fonts and AI models. ', h('a', { href: '/licences.txt', target: '_blank' }, 'See their licences'), '.')))];
}
function lostView() { const m = marker('image', 'search'); m.style.cssText = 'width:150px;height:150px'; m.dataset.family = 'image'; return [h('div', { class: 'wrap' }, h('div', { class: 'lost' }, m, h('h1', { tabindex: '-1' }, 'Nothing on this shelf.'), h('p', { style: 'font-size:1.125rem' }, 'That page does not exist, or it moved. Search for the tool you need.'), h('div', { class: 'row' }, btn(t('search'), 'search', openFinder, 'main big'), h('a', { class: 'btn big', href: '#/' }, 'See all tools'))))]; }


/* ==========================================================================
   13. FRAME: header, theme, install, offline, routes
   ========================================================================== */
const dark = matchMedia('(prefers-color-scheme: dark)');
function setTheme(slide) {
  const apply = () => { const d = settings.theme === 'dark' || (settings.theme === 'system' && dark.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; themeBtn.title = d ? 'Switch to day' : 'Switch to night'; themeBtn.setAttribute('aria-label', themeBtn.title); $('meta[name="theme-color"]').content = d ? '#1d1a16' : '#f5f1e6'; };
  if (!slide || calm() || !document.startViewTransition) return apply();
  document.documentElement.classList.add('papering'); const v = document.startViewTransition(apply); v.ready.catch(() => {}); v.finished.catch(() => {}).finally(() => document.documentElement.classList.remove('papering'));
}
dark.addEventListener('change', () => setTheme());
// One tap between day and night. "Match device" stays in Settings.
const themeBtn = iconBtn('', 'half', () => { settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('settings', settings); setTheme(true); }, 'themebtn');
/** The dashboard and every tool, by family. Beside the page on a wide screen, inside the menu on others. */
function toolTree(name) {
  const at = location.hash.split('?')[0], now = toolById(at.split('/')[2]);
  return h('div', { class: 'tree' }, h('a', { href: '#/', 'aria-current': at.length < 3 ? 'page' : null }, icon('home'), t('home')),
    Object.entries(FAMILIES).map(([k, f]) => h('details', { name, 'data-family': k, open: now?.category === k }, h('summary', {}, marker(k, f.shape), f.name, icon('chevron')),
      TOOLS.filter((x) => x.category === k).sort((a, b) => (meta(a).top ?? 99) - (meta(b).top ?? 99) || a.name.localeCompare(b.name)).map((x) => { const a = toolLink(x, '', null, x.name); if (x === now) a.setAttribute('aria-current', 'page'); return a; }))));
}
function chrome() {
  const side = $('.sidebar'), was = side.scrollTop; side.replaceChildren(toolTree('side')); side.scrollTop = was;
  const on = side.querySelector('details [aria-current]'); if (on && side.clientHeight) { const a = on.getBoundingClientRect(), b = side.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) side.scrollTop += a.top - b.top - b.height / 3; }
  document.documentElement.lang = settings.language; const here = location.hash.split('/')[1];
  const links = () => [['workflows'], ['settings'], ['about']].map(([k]) => h('a', { href: `#/${k}`, 'aria-current': here === k ? 'page' : null }, t(k)));
  const menu = h('div', { class: 'menu', id: 'menu', popover: 'auto', onclick: (e) => e.target.closest('a') && menu.hidePopover() }, h('nav', { 'aria-label': 'Menu' }, toolTree('menu'), links()), h('button', { type: 'button', onclick: () => { menu.hidePopover(); themeBtn.click(); } }, icon('half'), 'Day or night'));
  $('.top').replaceChildren(h('div', { class: 'wrap' }, h('a', { class: 'brand', href: '#/', 'data-t': 'Damn Good Toolkit' }, 'Damn Good Toolkit'), h('button', { class: 'btn findbtn', type: 'button', 'aria-label': t('search'), 'aria-keyshortcuts': '/ Control+K', onclick: openFinder }, icon('search'), h('span', {}, t('search')), h('kbd', { 'aria-hidden': 'true' }, '/')), h('nav', { 'aria-label': 'Main' }, links()), themeBtn, h('button', { class: 'btn icon menubtn', type: 'button', 'aria-label': 'Menu', popovertarget: 'menu' }, icon('menu')), menu));
  $('.foot').replaceChildren(h('div', { class: 'wrap' }, h('span', { style: 'margin-right:auto' }, 'Free. No account. No limit on the number of files.'), h('a', { href: '#/about' }, 'Privacy'), h('a', { href: '#/settings' }, t('settings'))));
}
function netBar(on) { $('.bar.net')?.remove(); if (!on) { $('#bars').append(h('div', { class: 'bar net', role: 'status' }, icon('alert'), h('span', {}, 'You are offline. Tools you have not used yet may not load, and those that open links will not work.'))); } }
addEventListener('online', () => { netBar(true); toast('Back online'); }); addEventListener('offline', () => netBar(false));

function render() {
  leave.forEach((f) => f()); leave = []; closePdfs(); $('dialog[open]')?.close(); main.className = '';
  const [, page = '', id] = (location.hash || '#/').split('?')[0].split('/');
  const view = { '': homeView, tool: () => toolView(id), workflows: workflowView, settings: settingsView, about: aboutView}[page] ?? lostView;
  main.replaceChildren(...view()); chrome(); scrollTo(0, 0); document.title = `${main.querySelector('h1').textContent} | Damn Good Toolkit`;
}
let first = true;
function route() {
  const go = () => { render(); if (!first) main.querySelector('h1')?.focus({ preventScroll: true }); first = false; };
  if (first || calm() || !document.startViewTransition) return go();
  const v = document.startViewTransition(go); v.ready.catch(() => {}); v.finished.catch(() => {});   // a newer page change may replace this one
}
// Back first closes what is open, and never throws away running work without asking.
let depth = 0, here = location.hash, sure = false; history.replaceState({ n: 0 }, '');
addEventListener('hashchange', () => {
  const n = history.state?.n, back = n != null && n < depth, open = $('dialog[open]'), to = location.hash, busy = main.querySelector('.meter') && !sure; sure = false;
  if (busy || (back && open)) {
    history.pushState({ n: depth }, '', here || '#/'); if (open) return open.close();
    return void dialog('Stop this job?', h('p', {}, 'It is still working. If you leave this page, it stops.'), [{ label: 'Keep working', safe: true, main: true }, { label: 'Stop and leave', fn: () => { sure = true; location.hash = to || '#/'; } }]);
  }
  depth = n ?? depth + 1; history.replaceState({ n: depth }, ''); here = to; route();
});

/* Files can be dropped or pasted anywhere on the page. */
let deep = 0; const holding = (on, n) => { document.documentElement.classList.toggle('hold', on); if (on) document.querySelectorAll('.heldn').forEach((e) => { e.textContent = n ? `Let go of ${n} ${n === 1 ? 'file' : 'files'}` : 'Let go'; }); };
const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
addEventListener('dragenter', (e) => { if (hasFiles(e)) { e.preventDefault(); deep++; holding(true, [...e.dataTransfer.items].filter((i) => i.kind === 'file').length); } });
addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('dragleave', (e) => { if (hasFiles(e) && --deep <= 0) { deep = 0; holding(false); } });
addEventListener('drop', async (e) => { if (!hasFiles(e)) return; e.preventDefault(); deep = 0; holding(false); takeFiles(await filesFromDrop(e.dataTransfer)); });
addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); takeFiles(f); } });
addEventListener('keydown', (e) => { const typing = e.target.closest?.('input:not([type=range]):not([type=checkbox]):not([type=radio]), select, textarea'); if ((e.key === '/' && !typing && !e.ctrlKey) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openFinder(); } });
addEventListener('beforeunload', (e) => { if (main.querySelector('.meter')) e.preventDefault(); });

$('#sprite').append(...Object.entries(ICONS).map(([k, d]) => s('symbol', { id: `i-${k}`, viewBox: '0 0 24 24' }, s('path', { d }))), ...Object.entries(SHAPES).map(([k, [d]]) => s('symbol', { id: `s-${k}`, viewBox: '0 0 48 48', overflow: 'visible' }, s('path', { d }))));
$('.skip').addEventListener('click', (e) => { e.preventDefault(); main.querySelector('h1').focus(); });
setTheme(); chrome(); if (!navigator.onLine) netBar(false); route();
if (!INSTALLED) startOffline(store.get('offline', false)).catch(() => {}); // the app works the same without it
