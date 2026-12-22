import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { deflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, 'maps.js'), 'utf8');
const context = vm.createContext({ Math, Uint32Array });
vm.runInContext(source, context);
const { MAPS, renderMap, width: W, height: H } = context.DarkFantasyMaps;
writeFileSync(join(here, 'straight_layouts_v1.json'), JSON.stringify({ width: W, height: H, maps: MAPS }, null, 2));

const crcTable = Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type), length = Buffer.alloc(4), checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  let crc = 0xffffffff;
  for (const b of Buffer.concat([name, data])) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, name, data, checksum]);
}
function png(w, h, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0); header.writeUInt32BE(h, 4); header[8] = 8; header[9] = 6;
  const rows = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const color = pixels[y * w + x], at = y * (1 + w * 4) + 1 + x * 4;
    rows[at] = (color >>> 16) & 255; rows[at + 1] = (color >>> 8) & 255;
    rows[at + 2] = color & 255; rows[at + 3] = 255;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const encoded = [], images = [];
for (let i = 0; i < MAPS.length; i++) {
  const map = renderMap(i), data = png(W, H, map.pixels);
  writeFileSync(join(here, `${map.slug}.png`), data);
  encoded.push(`data:image/png;base64,${data.toString('base64')}`);
  images.push(map.pixels);
}
const gap = 9, contactH = H * MAPS.length + gap * (MAPS.length - 1);
const contact = new Uint32Array(W * contactH).fill(0x101014);
for (let i = 0; i < images.length; i++) {
  const top = i * (H + gap);
  for (let y = 0; y < H; y++) contact.set(images[i].subarray(y * W, (y + 1) * W), (top + y) * W);
}
writeFileSync(join(here, 'all-maps.png'), png(W, contactH, contact));

const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>다크 판타지 횡스크롤 맵 4종</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101014;color:#ddd;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}
main{width:min(96vw,1020px);margin:24px auto 60px}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#a6a5a9}
canvas{display:block;image-rendering:pixelated}#stage{width:100%;height:auto;aspect-ratio:5/3;border:1px solid #57535a;touch-action:none;cursor:grab}#stage:active{cursor:grabbing}
#overview{width:100%;height:auto;margin-top:12px;border:1px solid #464349;cursor:pointer}
.toolbar,.tabs{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:12px 0}button{background:#26242b;color:#e5dfe2;border:1px solid #59545f;border-radius:5px;padding:8px 11px;font:inherit;cursor:pointer}
button:hover,button[aria-pressed="true"]{background:#49414e;border-color:#c7b5ad}#position{width:100%;accent-color:#a88887}output{margin-left:auto;font-variant-numeric:tabular-nums;color:#aaa}
small{display:block;color:#919097;margin-top:10px}button:focus-visible,canvas:focus-visible,input:focus-visible{outline:2px solid #d7b5a8;outline-offset:2px}
</style></head><body><main>
<h1>다크 판타지 횡스크롤 맵</h1><p id="description"></p>
<div class="tabs" id="tabs"></div>
<canvas id="stage" width="320" height="192" tabindex="0" aria-label="맵 탐색 화면"></canvas>
<div class="toolbar"><button id="left">◀ 왼쪽</button><button id="right">오른쪽 ▶</button><output id="counter"></output></div>
<input id="position" type="range" min="0" max="960" value="0" aria-label="맵 가로 위치">
<canvas id="overview" width="1280" height="192" tabindex="0" aria-label="맵 전체 보기"></canvas>
<small>화면을 끌거나 좌우 방향키로 이동합니다. 아래 전체 지도를 누르면 해당 위치로 이동합니다. 원본 PNG는 HTML과 같은 폴더에 있습니다.</small>
</main><script>
const MAPS=${JSON.stringify(MAPS)};
const SOURCES=${JSON.stringify(encoded)};
const stage=document.getElementById('stage'),ctx=stage.getContext('2d');
const overview=document.getElementById('overview'),ov=overview.getContext('2d');
const slider=document.getElementById('position');
let selected=0,camera=0,dragging=false,dragX=0,dragCamera=0;
const imgs=SOURCES.map(src=>{const image=new Image();image.src=src;image.onload=()=>{if(imgs[selected]===image)draw()};return image});
function setCamera(x){camera=Math.max(0,Math.min(960,Math.round(x)));slider.value=camera;draw()}
function draw(){
  const image=imgs[selected];if(!image.complete||!image.naturalWidth)return;
  ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,320,192);ctx.drawImage(image,camera,0,320,192,0,0,320,192);
  ov.imageSmoothingEnabled=false;ov.drawImage(image,0,0);
  ov.fillStyle='rgba(230,214,205,.14)';ov.fillRect(camera,0,320,192);
  ov.strokeStyle='#e9d2c3';ov.lineWidth=3;ov.strokeRect(camera+1,1,318,190);
  document.getElementById('counter').textContent=(Math.floor(camera/320)+1)+' / 4 화면';
}
function setMap(i){
  selected=i;camera=0;slider.value=0;
  document.getElementById('description').textContent=MAPS[i].note;
  [...document.getElementById('tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  draw()
}
MAPS.forEach((m,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+m.name;b.onclick=()=>setMap(i);document.getElementById('tabs').append(b)});
slider.oninput=()=>setCamera(Number(slider.value));
document.getElementById('left').onclick=()=>setCamera(camera-160);
document.getElementById('right').onclick=()=>setCamera(camera+160);
stage.addEventListener('pointerdown',e=>{dragging=true;dragX=e.clientX;dragCamera=camera;stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(dragging)setCamera(dragCamera-(e.clientX-dragX)*320/stage.getBoundingClientRect().width)});
stage.addEventListener('pointerup',()=>{dragging=false});stage.addEventListener('pointercancel',()=>{dragging=false});
overview.addEventListener('pointerdown',e=>{const r=overview.getBoundingClientRect();setCamera((e.clientX-r.left)*1280/r.width-160)});
document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(document.activeElement===slider)return;e.preventDefault();setCamera(camera+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?80:24))
}});
setMap(0);
</script></body></html>`;
writeFileSync(join(here, 'straight_maps_v1.html'), html);
