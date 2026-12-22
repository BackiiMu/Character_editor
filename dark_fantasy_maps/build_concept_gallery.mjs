import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const plans = JSON.parse(readFileSync(join(here, 'nonlinear_layouts.json'), 'utf8'));
const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>다크 판타지 입체 맵 시안</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#100e13;color:#e5e0e4;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}
main{max-width:1080px;width:96vw;margin:24px auto 60px}h1{font-size:23px;margin:0 0 4px}p{color:#aaa3ac;margin:0 0 16px}
.tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px}button{background:#28232d;color:inherit;border:1px solid #6b6170;border-radius:5px;padding:8px 11px;font:inherit;cursor:pointer}
button[aria-pressed="true"]{background:#59465d;border-color:#c3a6c6}.art{aspect-ratio:2/1;overflow:hidden;border:1px solid #6b6170;background:#17131c}
.art img{display:block;width:200%;max-width:none;height:auto;image-rendering:pixelated;transform-origin:top left}
h2{font-size:18px;margin:22px 0 4px}.diagram{width:100%;height:auto;display:block;border:1px solid #4f4854;background:#18171c;image-rendering:pixelated}
.legend{display:flex;flex-wrap:wrap;gap:14px;color:#aaa3ac;margin:8px 0 0;font-size:13px}.legend span:before{content:'■ ';color:var(--color)}
small{display:block;color:#918a94;margin-top:12px}
</style></head><body><main>
<h1>다크 판타지 입체 맵 시안</h1>
<p>상층 우회로와 하층 위험 경로가 갈라졌다 다시 만나는 횡스크롤 구조입니다.</p>
<div class="tabs" id="tabs"></div>
<div class="art"><img id="concept" src="nonlinear_concepts.png" alt="4가지 다크 판타지 횡스크롤 맵 이미지 시안"></div>
<h2 id="mapName"></h2><p id="theme"></p>
<canvas id="diagram" class="diagram" width="640" height="192" aria-label="선택한 맵의 이동 경로도"></canvas>
<div class="legend"><span style="--color:#d4b6a9">보행·계단</span><span style="--color:#a8bdc7">다리·사다리·승강기</span><span style="--color:#bb6559">위험구간</span></div>
<small>이미지는 분위기와 공간 구성 시안입니다. 아래 경로도는 구현용 좌표 초안이며, 정확한 충돌 지형은 다음 단계에서 정할 수 있습니다.</small>
</main><script>
const DATA=${JSON.stringify(plans)};
const tabs=document.getElementById('tabs'),image=document.getElementById('concept');
const canvas=document.getElementById('diagram'),ctx=canvas.getContext('2d');
function choose(index){
  const map=DATA.maps[index],row=Math.floor(index/2),col=index%2;
  image.style.transform='translate('+(-50*col)+'%,'+(-50*row)+'%)';
  document.getElementById('mapName').textContent=map.name;
  document.getElementById('theme').textContent=map.theme;
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  ctx.clearRect(0,0,640,192);
  for(let y of [85,145]){ctx.strokeStyle='#292833';ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(640,y);ctx.stroke()}
  ctx.setLineDash([]);
  const nodes=Object.fromEntries(map.nodes.map(n=>[n.id,n]));
  for(const h of map.hazards){ctx.fillStyle='rgba(187,101,89,.26)';ctx.fillRect(h.x/2,(h.y-12)/2,h.width/2,16)}
  for(const [a,b,kind] of map.links){
    const A=nodes[a],B=nodes[b];ctx.strokeStyle=['bridge','ladder','elevator'].includes(kind)?'#a8bdc7':'#d4b6a9';
    ctx.lineWidth=kind==='bridge'?3:2;ctx.setLineDash(kind==='ladder'?[3,4]:[]);
    ctx.beginPath();ctx.moveTo(A.x/2,A.y/2);ctx.lineTo(B.x/2,B.y/2);ctx.stroke()
  }
  ctx.setLineDash([]);
  for(const n of map.nodes){
    ctx.fillStyle=n.id==='entry'?'#a0c8a8':n.id==='exit'?'#f0d594':'#ddd3d4';
    ctx.fillRect(n.x/2-3,n.y/2-3,7,7)
  }
  ctx.fillStyle='#e9e0e5';ctx.font='12px sans-serif';
  ctx.fillText('시작',8,174);ctx.fillText('출구',608,174)
}
DATA.maps.forEach((m,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+m.name;b.onclick=()=>choose(i);tabs.append(b)});
choose(0);
</script></body></html>`;
writeFileSync(join(here, 'nonlinear_concepts.html'), html);
writeFileSync(join(here, 'dark_fantasy_maps.html'), html);
writeFileSync(join(here, 'layouts.json'), JSON.stringify(plans, null, 2));
