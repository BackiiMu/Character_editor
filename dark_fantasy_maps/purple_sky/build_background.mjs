import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { deflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const skySource = readFileSync(join(here, 'sky.js'), 'utf8');
const architectureSource = readFileSync(join(here, 'architecture.js'), 'utf8');
const context = vm.createContext({ Math, Uint32Array, Uint8Array });
vm.runInContext(skySource + '\n' + architectureSource, context);
const sky = context.PurpleSky.render();
const layer = context.CathedralArchitecture.render();
const complete = context.CathedralArchitecture.compose(sky.pixels);

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type), length = Buffer.alloc(4), checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  let crc = 0xffffffff;
  for (const b of Buffer.concat([name, data])) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, name, data, checksum]);
}
function png(width, height, colors, alphas) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  const rows = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const color = colors[y * width + x], i = y * (1 + width * 4) + 1 + x * 4;
    rows[i] = (color >>> 16) & 255; rows[i + 1] = (color >>> 8) & 255;
    rows[i + 2] = color & 255; rows[i + 3] = alphas ? alphas[y * width + x] : 255;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const architecturePng = png(layer.width, layer.height, layer.color, layer.alpha);
const backgroundPng = png(complete.width, complete.height, complete.pixels);
writeFileSync(join(here, 'cathedral_architecture_layer.png'), architecturePng);
writeFileSync(join(here, 'cathedral_background.png'), backgroundPng);
writeFileSync(join(here, 'cathedral_background_v2.png'), backgroundPng);

const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>보라색 하늘과 성당 배경구조물</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#0e0c14;display:grid;place-items:center;padding:12px}
canvas{display:block;width:min(100%,1440px);height:auto;image-rendering:pixelated;border:1px solid #40394d}</style></head>
<body><canvas id="scene" width="${complete.width}" height="${complete.height}" aria-label="달과 구름 뒤에 무너진 고딕 성당이 보이는 배경"></canvas>
<script>${skySource.replaceAll('</script', '<\\/script')}
${architectureSource.replaceAll('</script', '<\\/script')}
const sky=PurpleSky.render();CathedralArchitecture.render();
const scene=CathedralArchitecture.compose(sky.pixels),canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
const image=ctx.createImageData(scene.width,scene.height);
for(let i=0;i<scene.pixels.length;i++){
  const c=scene.pixels[i],j=i*4;
  image.data[j]=(c>>>16)&255;image.data[j+1]=(c>>>8)&255;image.data[j+2]=c&255;image.data[j+3]=255;
}
ctx.putImageData(image,0,0);
<\/script></body></html>`;
writeFileSync(join(here, 'cathedral_background.html'), html);
writeFileSync(join(here, 'cathedral_background_v2.html'), html);

const motion = readFileSync(join(here, 'background_motion_runtime.js'), 'utf8');
const movingHtml = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>보라색 하늘과 성당 배경 · 분리 움직임</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#0e0c14;display:grid;place-items:center;padding:12px}
canvas{display:block;width:min(100%,1440px);height:auto;image-rendering:pixelated;border:1px solid #40394d}</style></head>
<body><canvas id="scene" width="${complete.width}" height="${complete.height}" aria-label="구름과 고딕 성당이 서로 다른 속도로 움직이는 배경"></canvas>
<script>${skySource.replaceAll('</script', '<\\/script')}
${architectureSource.replaceAll('</script', '<\\/script')}
${motion.replaceAll('</script', '<\\/script')}</script></body></html>`;
writeFileSync(join(here, 'cathedral_background.html'), movingHtml);
writeFileSync(join(here, 'cathedral_background_parallax.html'), movingHtml);
