// Draws the icons as PNG files, using only Node's zlib, so no image library is needed. Run: npm run icons
// The app list's icon is three coloured dots on a green square. Each app that installs on its own has its own
// colour and picture (#277 (Apps: polish installing as an app (names, install help, each app installable on its own))).
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const BG = [38, 103, 73]
const DOTS = [
  { x: 0.34, y: 0.38, r: 0.17, c: [255, 196, 61] },
  { x: 0.66, y: 0.36, r: 0.13, c: [120, 214, 196] },
  { x: 0.5, y: 0.68, r: 0.15, c: [241, 128, 116] },
]
const WHITE = [255, 255, 255]
const circle = (x, y, r, c) => ({ inside: (u, v) => (u - x) ** 2 + (v - y) ** 2 <= r ** 2, c })
const rect = (x0, y0, x1, y1, c) => ({ inside: (u, v) => u >= x0 && u <= x1 && v >= y0 && v <= y1, c })

// Later shapes paint over earlier ones. Shapes stay inside the middle 80% so a round mask keeps them whole.
const APP_ICONS = {
  // A list: three lines, each with a yellow tick-box.
  planner: { bg: [47, 95, 179], shapes: [0.3, 0.5, 0.7].flatMap((y) => [rect(0.24, y - 0.05, 0.34, y + 0.05, [255, 196, 61]), rect(0.4, y - 0.035, 0.76, y + 0.035, WHITE)]) },
  // Three blocks, one on two.
  builder: { bg: [51, 65, 85], shapes: [rect(0.24, 0.53, 0.48, 0.75, WHITE), rect(0.52, 0.53, 0.76, 0.75, WHITE), rect(0.38, 0.27, 0.62, 0.49, [255, 196, 61])] },
  // A map pin over a horizon.
  trip: { bg: [14, 116, 144], shapes: [rect(0.2, 0.74, 0.8, 0.78, [120, 214, 196]), rect(0.46, 0.44, 0.54, 0.72, WHITE), circle(0.5, 0.4, 0.17, WHITE), circle(0.5, 0.4, 0.07, [14, 116, 144])] },
  // A plate between a fork and a knife.
  menu: { bg: [194, 65, 12], shapes: [circle(0.5, 0.5, 0.22, WHITE), circle(0.5, 0.5, 0.15, [253, 186, 116]), rect(0.17, 0.26, 0.21, 0.74, WHITE), rect(0.79, 0.26, 0.83, 0.74, WHITE)] },
  // A dumbbell.
  exercise: { bg: [109, 40, 217], shapes: [rect(0.3, 0.46, 0.7, 0.54, WHITE), rect(0.2, 0.32, 0.3, 0.68, WHITE), rect(0.7, 0.32, 0.8, 0.68, WHITE), rect(0.13, 0.4, 0.2, 0.6, WHITE), rect(0.8, 0.4, 0.87, 0.6, WHITE)] },
  // Rising bars with a coin above the lowest.
  retirement: { bg: [21, 128, 61], shapes: [rect(0.22, 0.58, 0.38, 0.78, WHITE), rect(0.42, 0.44, 0.58, 0.78, WHITE), rect(0.62, 0.28, 0.78, 0.78, WHITE), circle(0.32, 0.36, 0.12, [255, 196, 61])] },
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function png(size, bg = BG, shapes = DOTS.map((d) => circle(d.x, d.y, d.r, d.c))) {
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size
      const v = (y + 0.5) / size
      let col = bg
      for (const s of shapes) if (s.inside(u, v)) col = s.c
      const i = y * (size * 4 + 1) + 1 + x * 4
      raw[i] = col[0]
      raw[i + 1] = col[1]
      raw[i + 2] = col[2]
      raw[i + 3] = 255
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Apps</title><rect width="100" height="100" rx="18" fill="rgb(${BG})"/>${DOTS.map(
  (d) => `<circle cx="${d.x * 100}" cy="${d.y * 100}" r="${d.r * 100}" fill="rgb(${d.c})"/>`,
).join('')}</svg>\n`

writeFileSync('public/icon-192.png', png(192))
writeFileSync('public/icon-512.png', png(512))
writeFileSync('public/apple-touch-icon.png', png(180))
writeFileSync('public/icon.svg', svg)
mkdirSync('public/icons', { recursive: true })
for (const [app, { bg, shapes }] of Object.entries(APP_ICONS)) {
  for (const size of [180, 192, 512]) writeFileSync('public/icons/' + app + '-' + size + '.png', png(size, bg, shapes))
}
console.log('icons written')
