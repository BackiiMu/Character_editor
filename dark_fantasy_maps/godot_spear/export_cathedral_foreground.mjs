import { readFileSync, writeFileSync } from 'node:fs'
import vm from 'node:vm'
import { deflateSync } from 'node:zlib'

const context = vm.createContext({ Math, Uint32Array, Uint8Array })
vm.runInContext(readFileSync(new URL('../purple_sky/platforms.js', import.meta.url), 'utf8'), context)
const art = context.CathedralPlatforms.render()
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function chunk(name, data) {
  const type = Buffer.from(name), crcData = Buffer.concat([type, data]), out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0); type.copy(out, 4); data.copy(out, 8)
  let crc = 0xffffffff
  for (const b of crcData) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8)
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + data.length)
  return out
}
const rows = Buffer.alloc(art.height * (1 + art.width * 4))
for (let y = 0; y < art.height; y++) for (let x = 0; x < art.width; x++) {
  const i = y * art.width + x, at = y * (1 + art.width * 4) + 1 + x * 4, c = art.pixels[i]
  rows[at] = c >>> 16 & 255; rows[at + 1] = c >>> 8 & 255; rows[at + 2] = c & 255; rows[at + 3] = art.alpha[i]
}
const header = Buffer.alloc(13)
header.writeUInt32BE(art.width, 0); header.writeUInt32BE(art.height, 4); header[8] = 8; header[9] = 6
writeFileSync(new URL('assets/cathedral-foreground.png', import.meta.url), Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))
]))
