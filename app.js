
const {posed,posedParts,skeleton,shortfall,STAND,WEAPONS}=PFX;
const READY={crouch:3,fx:11,fy:-21,bx:9,by:-21,ffx:7,fbx:-7};
const lerp=(a,b,u)=>a+(b-a)*u;
function lerpPose(a,b,u){const out={...STAND,...a},B={...STAND,...b};
  for(const k of Object.keys(B)){const v=B[k];if(typeof v==="number"&&typeof out[k]==="number")out[k]=lerp(out[k],v,u);else if(out[k]===undefined&&typeof v==="number")out[k]=v}
  for(const k of ["hx","hy","lean","crouch"])if(B[k]===undefined&&typeof out[k]==="number")out[k]=lerp(out[k],0,u);
  if(B.wl===undefined&&typeof out.wl==="number")out.wl=lerp(out.wl,1,u);
  return out}
const cv=document.getElementById("cv"),ctx=cv.getContext("2d");
const Z=10,OX=280,OY=cv.height-160;
let frames=[{...READY,weapon:"sword",sa:-0.5}],cur=0,playing=false,acc=0,dragging=null,hover=null,t0=0;
const $=id=>document.getElementById(id);
const SC=()=>cv.width/Math.max(1,cv.getBoundingClientRect().width);
const clone=o=>JSON.parse(JSON.stringify(o));
let THICK=0.72;const full=p=>{const o={...STAND,thick:THICK};for(const k in p)if(k[0]!=="_")o[k]=p[k];return o};const J=v=>JSON.stringify(v,(k,x)=>k[0]==="_"?undefined:x);
for(const k of ["(없음)",...Object.keys(WEAPONS)]){const o=document.createElement("option");o.value=k==="(없음)"?"":k;o.textContent=k;$("weapon").appendChild(o)}
const NUM=["crouch","lean","yaw","hx","hy","y","sa"];
function col(c){return `rgb(${c&255},${(c>>>8)&255},${(c>>>16)&255})`}
const RAMP={hair:["#96642a","#c8943f","#f0c864","#ffe896"],skin:["#c8845a","#e6aa80","#fad8b4","#ffeccc"],top:["#a89878","#d2c4a4","#eee6d2","#fffaf0"],belt:["#4a2a1e","#6e4030","#8c5840","#a87050"],skirt:["#a88a5a","#c8aa78","#e2cc9c","#f2e2b8"],boot:["#3a2018","#5e3424","#7c4a34","#9a6444"]};
const PARTGRP={head:"hair",face:"skin",neck:"skin",chest:"top",waist:"belt",pelvis:"skirt",upperN:"belt",upperF:"belt",elbowN:"belt",elbowF:"belt",foreN:"skin",foreF:"skin",handN:"skin",handF:"skin",thighN:"skin",thighF:"skin",kneeN:"boot",kneeF:"boot",shinN:"boot",shinF:"boot",footN:"boot",footF:"boot"};
function tintPose(c,p,ox,oy,z,alpha){
  c.globalAlpha=alpha;const parts=posedParts(p).sort((a,b)=>a.z-b.z);
  for(const pt of parts){const g=PARTGRP[pt.name];
    for(let i=0;i<pt.n;i++){const cc=pt.color[i],r=cc&255,gg=(cc>>>8)&255,b=(cc>>>16)&255,l=(r+gg+b)/765;let s;
      if(!g)s=col(cc);else if(l<0.16)s="#28191a";else{const R=RAMP[g];s=R[l<0.4?0:l<0.62?1:l<0.82?2:3]}
      c.fillStyle=s;c.fillRect(ox+(pt.xs[i]+(p.x||0))*z,oy+(pt.ys[i]+(p.y||0))*z,z,z)}}
  c.globalAlpha=1;
}
function drawPose(c,p,ox,oy,z,alpha){
  const tn=document.getElementById("tint");if(tn&&tn.checked)return tintPose(c,p,ox,oy,z,alpha);
  const r=posed(p);c.globalAlpha=alpha;
  for(let i=0;i<r.n;i++){c.fillStyle=col(r.color[i]);c.fillRect(ox+(r.xs[i]+(p.x||0))*z,oy+(r.ys[i]+(p.y||0))*z,z,z)}
  c.globalAlpha=1;
}
/* 핸들 정의: 이름, 읽기(스켈레톤), 쓰기(좌표→포즈) */
function calib(key,joint,axis,probe){const a=skeleton(full({...frames[cur],[key]:0})).joints[joint][axis],b=skeleton(full({...frames[cur],[key]:probe})).joints[joint][axis];return (b-a)/probe||1}
function pts(p){
  const S=skeleton(p),J=S.joints,yo=p.y||0,xo=p.x||0,pt=(n,c,lab)=>({n,x:J[n][0]+xo,y:J[n][1]+yo,c,lab});
  const list=[pt("elbowN","#ffd0c0","가까운 팔꿈치"),pt("elbowF","#c0e0ff","먼 팔꿈치"),pt("kneeN","#ffd0c0","가까운 무릎"),pt("kneeF","#c0e0ff","먼 무릎"),pt("toeN","#ff9a39","가까운 발끝"),pt("toeF","#39a0ff","먼 발끝"),pt("handN","#ff7a59","가까운 손"),pt("handF","#59b7ff","먼 손"),pt("ankleN","#ff7a59","가까운 발"),pt("ankleF","#59b7ff","먼 발"),pt("pelvis","#7be07b","골반(숙임)"),pt("chest","#7be07b","가슴(기울기)"),pt("head","#f2c14e","머리")];
  if(p.weapon){const h=J.handN,L=(WEAPONS[p.weapon]&&p.weapon==="dagger")?12:p.weapon==="greatsword"?32:p.weapon==="spear"?36:26,wl=(p.wl===undefined?1:p.wl);list.push({n:"tip",x:h[0]+xo+Math.cos(p.sa||0)*L*wl,y:h[1]+yo+SGN*Math.sin(p.sa||0)*L*wl,c:"#e8e8f0",lab:"무기 끝"})}
  return {list,S};
}
let SGN=1;
const IMGS=new Map();
function getImg(src){let i=IMGS.get(src);if(!i){i=new Image();i.onload=()=>render();i.src=src;IMGS.set(src,i)}return i}
function drawRef(r){const im=getImg(r.src);if(!im.complete||!im.naturalWidth)return;ctx.globalAlpha=r.a;ctx.drawImage(im,OX+r.x,OY+r.y,im.naturalWidth*r.s,im.naturalHeight*r.s);ctx.globalAlpha=1}
let imgMove=false;

function render(){
  const p=full(frames[cur]);
  ctx.clearRect(0,0,cv.width,cv.height);ctx.fillStyle="#0d0d0f";ctx.fillRect(0,0,cv.width,cv.height);
  // 격자
  ctx.strokeStyle="#1d1a2a";ctx.lineWidth=1;for(let x=0;x<cv.width;x+=Z){ctx.beginPath();ctx.moveTo(x+.5,0);ctx.lineTo(x+.5,cv.height);ctx.stroke()}for(let y=0;y<cv.height;y+=Z){ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(cv.width,y+.5);ctx.stroke()}
  ctx.strokeStyle="#3a3358";ctx.beginPath();ctx.moveTo(0,OY+.5);ctx.lineTo(cv.width,OY+.5);ctx.stroke();ctx.beginPath();ctx.moveTo(OX+.5,0);ctx.lineTo(OX+.5,cv.height);ctx.stroke();
  const _r=frames[cur]._ref;if(_r&&!$("r_front").checked)drawRef(_r);
  if($("onion").checked&&!playing){if(cur>0)drawPose(ctx,full(frames[cur-1]),OX,OY,Z,.18);if(cur<frames.length-1)drawPose(ctx,full(frames[cur+1]),OX,OY,Z,.18)}
  const shown=playing?playPose():p;
  drawPose(ctx,shown,OX,OY,Z,1);
  if(_r&&$("r_front").checked)drawRef(_r);
  if(!playing&&$("bones").checked){
    const {list,S}=pts(p),J=S.joints,xo=p.x||0,yo=p.y||0;
    ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1.5;
    for(const [a,b] of S.bones){ctx.beginPath();ctx.moveTo(OX+(J[a][0]+xo+.5)*Z,OY+(J[a][1]+yo+.5)*Z);ctx.lineTo(OX+(J[b][0]+xo+.5)*Z,OY+(J[b][1]+yo+.5)*Z);ctx.stroke()}
    for(const n in J){ctx.fillStyle="rgba(255,255,255,.55)";ctx.fillRect(OX+(J[n][0]+xo+.5)*Z-2,OY+(J[n][1]+yo+.5)*Z-2,4,4)}
    const sf=shortfall(p);
    for(const q of list){const X=OX+(q.x+.5)*Z,Y=OY+(q.y+.5)*Z,on=dragging===q.n||hover===q.n;
      const rs=Math.max(1,SC()*0.9);ctx.beginPath();ctx.arc(X,Y,(on?9:7)*rs,0,7);ctx.fillStyle=q.c;ctx.fill();ctx.lineWidth=2*rs;ctx.strokeStyle=(q.n.startsWith("hand")&&sf>0.8)?"#ff3355":"#111";ctx.stroke()}
    $("info").textContent=`프레임 ${cur+1}/${frames.length}`+(sf>0.8?`  · 팔이 ${sf.toFixed(1)}px 모자라 닿지 않아요(팔은 늘어나지 않음)`:"");
    $("pts").innerHTML=list.map(q=>`<span style="color:${q.c}">●</span> ${q.lab}: ${q.x.toFixed(1)}, ${q.y.toFixed(1)}`).join("<br>");
  }
}
function playPose(){
  const n=frames.length;if(n===1)return full(frames[0]);
  const i=Math.floor(t0)%n,u=t0%1,a=frames[i],b=frames[(i+1)%n];
  const out=$("interp").checked?lerpPose(a,b,u):full(a);
  return {...out,weapon:a.weapon,two:a.two,x:0,y:out.y};
}
function syncUI(){
  const p=full(frames[cur]);
  for(const k of ["crouch","lean","yaw","hx","hy","y","sa"]){const el=$("s_"+k);const pv=(p[k]===undefined?0:p[k]);el.value=pv;el.nextElementSibling.textContent=(+pv).toFixed(1)}
  const hasTurn=frames[cur].turn!==undefined;$("c_turn").checked=hasTurn;$("s_turn").disabled=!hasTurn;if(hasTurn){$("s_turn").value=frames[cur].turn;$("s_turn").nextElementSibling.textContent=(+frames[cur].turn).toFixed(2)}
  $("weapon").value=frames[cur].weapon||"";$("two").checked=!!frames[cur].two;
  syncRef();strip();render();$("ta").value=J(frames);
}
function strip(){
  const s=$("strip");s.innerHTML="";
  frames.forEach((f,i)=>{const c=document.createElement("canvas");c.width=96;c.height=120;const x=c.getContext("2d");drawPose(x,full(f),48,100,3,1);if(i===cur)c.className="sel";c.onclick=()=>{cur=i;playing=false;$("play").textContent="▶ 재생";syncUI()};s.appendChild(c)})
}
/* 슬라이더 */
for(const k of ["crouch","lean","yaw","hx","hy","y","sa"])$("s_"+k).oninput=e=>{frames[cur][k]=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(1);strip();render();$("ta").value=J(frames)};
$("s_turn").oninput=e=>{frames[cur].turn=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2);strip();render()};
$("c_turn").onchange=e=>{if(e.target.checked)frames[cur].turn=0.6;else delete frames[cur].turn;syncUI()};
$("weapon").onchange=e=>{if(e.target.value)frames[cur].weapon=e.target.value;else{delete frames[cur].weapon;delete frames[cur].two}syncUI()};
$("two").onchange=e=>{frames[cur].two=e.target.checked;syncUI()};
$("s_thick").oninput=e=>{THICK=+e.target.value;e.target.nextElementSibling.textContent=THICK.toFixed(2);for(const f of frames)f.thick=THICK;syncUI()};
/* 참고 이미지 */
function setRef(i,src,keep){const old=frames[i]._ref||frames[cur]._ref||{x:0,y:-560,s:.5,a:.5};frames[i]._ref={src,x:old.x,y:old.y,s:old.s,a:old.a}}
$("imgb").onclick=()=>$("imgf").click();
$("imgf").onchange=async e=>{const files=[...e.target.files];if(!files.length)return;
  const read=f=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
  const srcs=[];for(const f of files)srcs.push(await read(f));
  const base=frames[cur]._ref;const dim=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=srcs[0]});
  const init=base||{x:Math.round(-dim.naturalWidth*Math.min(1,600/dim.naturalWidth,500/dim.naturalHeight)/2),y:-560+0,s:Math.min(1,600/dim.naturalWidth,500/dim.naturalHeight),a:.5};
  srcs.forEach((s,k)=>{const idx=cur+k;while(frames.length<=idx)frames.push(clone(frames[frames.length-1]));if(frames[idx]._ref===undefined||k>=0)frames[idx]._ref={...(frames[idx]._ref||init),src:s}});
  e.target.value="";syncUI()};
$("imgm").onclick=()=>{imgMove=!imgMove;$("imgm").classList.toggle("on",imgMove);cv.style.cursor=imgMove?"move":"crosshair"};
$("imgx").onclick=()=>{if($("r_all").checked)for(const f of frames)delete f._ref;else delete frames[cur]._ref;syncUI()};
function refSet(k,v){const targets=$("r_all").checked?frames:[frames[cur]];for(const f of targets)if(f._ref)f._ref[k]=v}
for(const [id,k,fmt] of [["r_a","a",2],["r_s","s",2],["r_x","x",0],["r_y","y",0]])$(id).oninput=e=>{refSet(k,+e.target.value);e.target.nextElementSibling.textContent=(+e.target.value).toFixed(fmt);render()};
function syncRef(){const r=frames[cur]._ref;for(const [id,k,fmt] of [["r_a","a",2],["r_s","s",2],["r_x","x",0],["r_y","y",0]]){const el=$(id);if(r){el.value=r[k];el.nextElementSibling.textContent=(+r[k]).toFixed(fmt)}}}
$("r_front").onchange=render;
/* 드래그 */
function pos(e){const r=cv.getBoundingClientRect();return{mx:(e.clientX-r.left)*cv.width/r.width,my:(e.clientY-r.top)*cv.height/r.height}}
function pick(mx,my){const {list}=pts(full(frames[cur]));let best=null,bd=(TOUCH?30:18)*Math.max(1,SC());for(const q of list){const d=Math.hypot(OX+(q.x+.5)*Z-mx,OY+(q.y+.5)*Z-my);if(d<bd){bd=d;best=q.n}}return best}
let TOUCH=false;
const MAP={handN:["fx","fy"],handF:["bx","by"],ankleN:["ffx","ffy"],ankleF:["fbx","fby"],elbowN:["enx","eny"],elbowF:["efx","efy"],kneeN:["knx","kny"],kneeF:["kfx","kfy"],toeN:["tnx","tny"],toeF:["tfx","tfy"]};
let GO={x:0,y:0};
function applyDrag(n,mx,my){mx+=GO.x;my+=GO.y;
  const f=frames[cur],p=full(f),X=(mx-OX)/Z-.5-(p.x||0),Y=(my-OY)/Z-.5-(p.y||0),r1=v=>Math.round(v*2)/2;
  if(MAP[n]){f[MAP[n][0]]=r1(X);f[MAP[n][1]]=r1(Y)}
  else if(n==="pelvis"){const k=-1;const base=skeleton(full({...f,crouch:0})).joints.pelvis[1];f.crouch=Math.max(0,Math.min(14,r1(Y-base)))}
  else if(n==="chest"){const c=calib("lean","chest",0,6);f.lean=Math.max(-10,Math.min(12,Math.round(X/c*2)/2))}
  else if(n==="head"){const cx=calib("hx","head",0,3),cy=calib("hy","head",1,3),b=skeleton(full({...f,hx:0,hy:0})).joints.head;f.hx=Math.max(-6,Math.min(6,Math.round((X-b[0])/cx*2)/2));f.hy=Math.max(-6,Math.min(6,Math.round((Y-b[1])/cy*2)/2))}
  else if(n==="tip"){const h=skeleton(p).joints.handN;f.sa=Math.round(Math.atan2((Y-h[1])*SGN,X-h[0])*20)/20}
  syncUI();
}
let refDrag=null;
cv.addEventListener("pointerdown",e=>{if(playing)return;const {mx,my}=pos(e);if(imgMove&&frames[cur]._ref){refDrag={mx,my};cv.setPointerCapture(e.pointerId);return}TOUCH=e.pointerType==="touch";const n=pick(mx,my);if(n){dragging=n;cv.setPointerCapture(e.pointerId);const q=pts(full(frames[cur])).list.find(z=>z.n===n);GO={x:OX+(q.x+.5)*Z-mx,y:OY+(q.y+.5)*Z-my};applyDrag(n,mx,my)}});
cv.addEventListener("pointermove",e=>{const {mx,my}=pos(e);if(refDrag){const r=frames[cur]._ref,dx=mx-refDrag.mx,dy=my-refDrag.my;refDrag={mx,my};const ts=$("r_all").checked?frames:[frames[cur]];for(const f of ts)if(f._ref){f._ref.x+=dx;f._ref.y+=dy}syncRef();render();return}if(dragging)applyDrag(dragging,mx,my);else{const n=playing?null:pick(mx,my);if(n!==hover){hover=n;render()}}});
const endD=()=>{dragging=null;refDrag=null;render()};cv.addEventListener("pointerup",endD);cv.addEventListener("pointercancel",endD);
/* 프레임 */
function gotoF(i){playing=false;$("play").textContent="▶ 재생";cur=(i+frames.length)%frames.length;syncUI()}
$("prevf").onclick=()=>gotoF(cur-1);$("nextf").onclick=()=>gotoF(cur+1);
document.addEventListener("keydown",e=>{if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==="ArrowLeft")gotoF(cur-1);if(e.key==="ArrowRight")gotoF(cur+1)});
$("add").onclick=()=>{frames.splice(cur+1,0,clone(frames[cur]));cur++;syncUI()};
$("del").onclick=()=>{if(frames.length>1){frames.splice(cur,1);cur=Math.min(cur,frames.length-1);syncUI()}};
$("left").onclick=()=>{if(cur>0){[frames[cur-1],frames[cur]]=[frames[cur],frames[cur-1]];cur--;syncUI()}};
$("right").onclick=()=>{if(cur<frames.length-1){[frames[cur+1],frames[cur]]=[frames[cur],frames[cur+1]];cur++;syncUI()}};
$("reset").onclick=()=>{const w=frames[cur].weapon;frames[cur]=w?{...READY,weapon:w,sa:(frames[cur].sa===undefined?-0.5:frames[cur].sa)}:{...STAND};syncUI()};
$("autoj").onclick=()=>{for(const k of ["enx","eny","efx","efy","knx","kny","kfx","kfy","tnx","tny","tfx","tfy"])delete frames[cur][k];syncUI()};
$("mirror").onclick=()=>{const f=frames[cur],p=full(f);Object.assign(f,{ffx:p.fbx,ffy:p.fby,fbx:p.ffx,fby:p.ffy});syncUI()};
const R0={...READY};
const RUN=[
 {crouch:3,lean:6,fx:-7,fy:-22,bx:9,by:-25,ffx:11,ffy:-2,fbx:-12,fby:-9,toeB:true},
 {crouch:6,lean:6,fx:1,fy:-21,bx:3,by:-22,ffx:2,ffy:-2,fbx:3,fby:-12},
 {crouch:3,lean:6,fx:9,fy:-25,bx:-7,by:-22,ffx:-12,ffy:-9,fbx:11,fby:-2,toeF:true},
 {crouch:6,lean:6,fx:3,fy:-22,bx:1,by:-21,ffx:3,ffy:-12,fbx:2,fby:-2}];
const RUN_FIXED=[
 {"crouch":6,"lean":12,"fx":3.5,"fy":-15,"bx":15.5,"by":-14,"ffx":2.5,"ffy":-4,"fbx":-10,"fby":-6,"thick":0.72,"knx":8.5,"kny":-9.5,"tfx":-7.5,"tfy":0.5,"tnx":5.5,"tny":2.5,"enx":-1.5,"eny":-20.5,"kfx":-2,"kfy":-6.5,"efx":12,"efy":-14},
 {"crouch":3,"lean":12,"fx":-2.5,"fy":-18.5,"bx":18.5,"by":-17,"ffx":11.5,"ffy":-5.5,"fbx":-9.5,"fby":-15,"toeB":true,"thick":0.72,"efx":11.5,"efy":-15.5,"enx":-6.5,"eny":-24.5,"tfx":-14,"tfy":-9.5,"kfx":-4.5,"kfy":-8.5,"knx":10.5,"kny":-12,"tnx":18,"tny":-6.5},
 {"crouch":3,"lean":12,"fx":4,"fy":-16.5,"bx":10,"by":-13,"ffx":3,"ffy":-2.5,"fbx":-8,"fby":-9,"toeF":true,"thick":0.72,"efx":1.5,"efy":-19.5,"enx":-2,"eny":-22,"knx":8.5,"kny":-7,"tnx":8,"tny":-0.5,"tfx":-7.5,"tfy":-2.5,"kfx":0.5,"kfy":-8},
 {"crouch":6,"lean":12,"fx":13,"fy":-14.5,"bx":1,"by":-14,"ffx":-9.5,"ffy":-5,"fbx":5,"fby":-4,"thick":0.72,"knx":-2.5,"kny":-5.5,"tfx":6.5,"tfy":1.5,"tnx":-7.5,"tny":-0.5,"enx":4.5,"eny":-15.5,"kfx":9,"kfy":-2,"efx":1,"efy":-21},
 {"crouch":3,"lean":12,"fx":17.5,"fy":-17.5,"bx":0,"by":-20.5,"ffx":-10,"ffy":-14,"fbx":12,"fby":-2,"toeB":true,"thick":0.72,"efx":1.5,"efy":-24,"enx":9.5,"eny":-15.5,"tfx":17.5,"tfy":-1.5,"kfx":9.5,"kfy":-7.5,"knx":-7,"kny":-10,"tnx":-11.5,"tny":-8.5},
 {"crouch":3,"lean":12,"fx":10.5,"fy":-13,"bx":2.5,"by":-16.5,"ffx":-8,"ffy":-9,"fbx":3.5,"fby":-2,"toeF":true,"thick":0.72,"efx":-1,"efy":-20,"enx":2.5,"eny":-16,"knx":-3.5,"kny":-7,"tnx":-6.5,"tny":-0.5,"tfx":10.5,"tfy":2.5,"kfx":7,"kfy":-6.5}
];
const GS={...R0,weapon:"sword",fx:12,fy:-21,sa:-0.85};
const SWORD=[{...GS,x:-8},{...GS,x:-8,crouch:4,lean:-4,fx:-7,fy:-35,sa:-2.65,bx:9,by:-25,armsFront:true,ffx:9,fbx:-8},
 {...GS,crouch:2,lean:3,fx:16,fy:-37,sa:-1.45,bx:-7,by:-24,ffx:11,fbx:-10},{...GS,x:2,crouch:5,lean:5,fx:20,fy:-21,sa:0.62,bx:-9,by:-24,ffx:13,fbx:-10,toeB:true},
 {...GS,x:1,crouch:3,fx:15,fy:-21,sa:0.1,bx:-5,by:-21,ffx:9,fbx:-7}];
const SP={...R0,weapon:"spear",sa:-1.42,fx:11,fy:-21,bx:7,by:-16};
const SPEAR=[SP,{...SP,two:true,crouch:4,fx:14,fy:-22,sa:-0.7},{...SP,two:true,yaw:2.5,crouch:6,lean:2,fx:15,fy:-17,sa:0.05,ffx:9,fbx:-8},
 {...SP,two:true,yaw:1.3,x:1,crouch:6,lean:6,fx:20,fy:-15,sa:0.04,ffx:12,fbx:-10,toeB:true},{...SP,two:true,x:2,crouch:6,lean:6,fx:20,fy:-15,sa:0.04,ffx:12,fbx:-10,toeB:true}];
const FI={...R0,fx:12,fy:-25,bx:9,by:-27,crouch:3,lean:1};
const PUNCH=[FI,{...FI,crouch:6,lean:-2,fx:4,fy:-23,bx:11,by:-27,ffx:9,fbx:-9},{...FI,x:3,crouch:3,lean:6,fx:21,fy:-28,bx:3,by:-26,ffx:13,fbx:-10,toeB:true},{...FI,x:3,crouch:4,lean:5,fx:19,fy:-27,bx:5,by:-26,ffx:13,fbx:-10,toeB:true}];
const PRESETS={run:RUN,run_fixed:RUN_FIXED,sword:SWORD,spear:SPEAR,punch:PUNCH};
$("preset").onchange=e=>{
  const v=e.target.value;
  if(v==="stand")frames=[{...STAND}];
  else if(v==="ready")frames=[{...READY,weapon:"sword",sa:-0.5}];
  else if(PRESETS[v])frames=clone(PRESETS[v]);
  if(v==="run_fixed"){
    THICK=RUN_FIXED[0].thick;$("s_thick").value=THICK;$("s_thick").nextElementSibling.textContent=THICK.toFixed(2);
    $("interp").checked=false;
  }else for(const f of frames)f.thick=THICK;
  cur=0;e.target.value="";syncUI()
};
/* 재생 */
let last=performance.now();
function loop(now){const dt=(now-last)/1000;last=now;if(playing){t0+=dt*(+$("fps").value);render()}requestAnimationFrame(loop)}
$("play").onclick=()=>{playing=!playing;t0=0;$("play").textContent=playing?"■ 정지":"▶ 재생";render()};
$("fps").oninput=e=>$("fpsv").textContent=e.target.value;
for(const id of ["interp","onion","bones","tint"])$(id).onchange=()=>syncUI();
/* 내보내기 */
function dl(name,url){const a=document.createElement("a");a.href=url;a.download=name;a.click()}
function frameCanvas(p,w,h,ox,oy){const c=document.createElement("canvas");c.width=w;c.height=h;drawPose(c.getContext("2d"),full(p),ox,oy,1,1);return c}
$("png1").onclick=()=>dl(`pose_${cur+1}.png`,frameCanvas(frames[cur],64,64,32,56).toDataURL());
$("sheet").onclick=()=>{const w=64,h=64,c=document.createElement("canvas");c.width=w*frames.length;c.height=h;const x=c.getContext("2d");frames.forEach((f,i)=>x.drawImage(frameCanvas(f,w,h,32,56),i*w,0));dl("character_sheet.png",c.toDataURL())};
$("json").onclick=()=>{$("ta").value=J(frames);$("ta").select();try{navigator.clipboard.writeText($("ta").value)}catch(e){}};
$("load").onclick=()=>{try{const v=JSON.parse($("ta").value);if(Array.isArray(v)&&v.length){frames=v;if(v[0].thick!==undefined){THICK=v[0].thick;$("s_thick").value=THICK;$("s_thick").nextElementSibling.textContent=THICK.toFixed(2)}cur=0;syncUI()}}catch(e){alert("JSON을 읽지 못했습니다")}};
/* 무기 각도 부호 보정: sa>0이 화면에서 위로 가는지 확인 */
(function(){const a=skeleton(full({weapon:"sword",sa:0.8,fx:11,fy:-21})).joints;SGN=1})();
for(const f of frames)f.thick=THICK;
const q=new URLSearchParams(location.search);
if(PRESETS[q.get("p")]){
  frames=clone(PRESETS[q.get("p")]);
  if(q.get("p")==="run_fixed"){$("interp").checked=false}
  else for(const f of frames)f.thick=THICK
}
if(q.get("f"))cur=+q.get("f");if(q.get("ref")){for(const f of frames)f._ref={src:q.get("ref"),x:-190,y:-540,s:1,a:.5}}if(q.get("tint")==="1")$("tint").checked=true;
if(q.get("drag")){for(const d of q.get("drag").split(";")){const [n,xy]=d.split(":"),[x,y]=xy.split(",");applyDrag(n,OX+(+x+.5)*Z,OY+(+y+.5)*Z)}}
syncUI();requestAnimationFrame(loop);
