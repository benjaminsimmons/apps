// Draws the app icon (three coloured dots on a green square) as PNG files,
// using only Node's zlib, so no image library is needed. Run: npm run icons
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [38, 103, 73]
const DOTS = [
  { x: 0.34, y: 0.38, r: 0.17, c: [255, 196, 61] },
  { x: 0.66, y: 0.36, r: 0.13, c: [120, 214, 196] },
  { x: 0.5, y: 0.68, r: 0.15, c: [241, 128, 116] },
]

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

function png(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size
      const v = (y + 0.5) / size
      let col = BG
      for (const d of DOTS) if ((u - d.x) ** 2 + (v - d.y) ** 2 <= d.r ** 2) col = d.c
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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Customer Groups</title><rect width="100" height="100" rx="18" fill="rgb(${BG})"/>${DOTS.map(
  (d) => `<circle cx="${d.x * 100}" cy="${d.y * 100}" r="${d.r * 100}" fill="rgb(${d.c})"/>`,
).join('')}</svg>\n`

writeFileSync('public/icon-192.png', png(192))
writeFileSync('public/icon-512.png', png(512))
writeFileSync('public/apple-touch-icon.png', png(180))
writeFileSync('public/icon.svg', svg)
console.log('icons written')
