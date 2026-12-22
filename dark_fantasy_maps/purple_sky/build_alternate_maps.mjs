import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sky = readFileSync(join(here, 'sky.js'), 'utf8');
const scenes = readFileSync(join(here, 'alternate_scenes.js'), 'utf8');
const rig = readFileSync(join(here, '../../rig.bundle.js'), 'utf8');
const frames = JSON.parse(readFileSync(join(here, '../../examples/user-run/run-6frames.json'), 'utf8'));
const runtime = readFileSync(join(here, 'demo_runtime.js'), 'utf8');
const maps = [
  { key: 'bell', title: '기울어진 종탑', description: '무너진 종탑과 끊어진 석교를 지나며 높이가 다른 돌 발판으로 이동합니다.' },
  { key: 'thorn', title: '가시 묘지', description: '앙상한 나무와 묘지 사이에서 뿌리와 낡은 목교를 건너갑니다.' },
];
for (const map of maps) {
  const script = [sky, scenes,
    `const scene = AlternateScenes.create('${map.key}'); const CathedralArchitecture = scene.architecture; const CathedralPlatforms = scene.platforms;`,
    rig, `const RUN_FRAMES=${JSON.stringify(frames)};`, runtime].join('\n').replaceAll('</script', '<\\/script');
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${map.title} · 횡스크롤 맵</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#100d15;color:#eee;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}
main{width:min(96vw,980px);margin:20px auto 40px}h1{font-size:22px;margin:0 0 4px}p{color:#b8aebd;margin:0 0 14px}
canvas{display:block;width:100%;height:auto;image-rendering:pixelated;border:1px solid #5d536a;background:#211b2c}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px}button{background:#30283a;color:inherit;border:1px solid #85748d;border-radius:5px;padding:9px 13px;font:inherit;cursor:pointer;touch-action:none}
button:hover{background:#4a3a58}#status{margin-left:auto;color:#b8aebd;font-size:13px}.touch{margin-top:10px}
small{display:block;color:#968b9b;margin-top:9px}button:focus-visible{outline:2px solid #d6b9d6;outline-offset:2px}
</style></head><body><main>
<h1>${map.title} · 맵 시안</h1><p>${map.description} 하늘·달·구름과 배경 구조물은 서로 다른 속도로 움직입니다.</p>
<canvas id="game" width="480" height="320" aria-label="${map.title} 발판 위를 달리는 캐릭터"></canvas>
<div class="row"><button id="mode">직접 조작</button><button id="restart">처음부터</button><span id="status" role="status"></span></div>
<div class="row touch"><button id="left" aria-label="왼쪽 이동">◀</button><button id="right" aria-label="오른쪽 이동">▶</button><button id="jump">점프</button></div>
<small>키보드: A/D 또는 ←/→ 이동, Space·W·↑ 점프. 움직임 키를 누르면 자동 재생에서 직접 조작으로 전환됩니다.</small>
</main><script>${script}</script></body></html>`;
  writeFileSync(join(here, `${map.key}_run_demo.html`), html);
}
