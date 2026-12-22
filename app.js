
const {posed,posedParts,skeleton,shortfall,STAND,WEAPONS,MATERIALS,setWeapon,delWeapon}=PFX;
const READY={crouch:3,fx:11,fy:-21,bx:9,by:-21,ffx:7,fbx:-7};
const lerp=(a,b,u)=>a+(b-a)*u;
function lerpPose(a,b,u){const out={...STAND,...a},B={...STAND,...b};
  for(const k of Object.keys(B)){const v=B[k];if(typeof v==="number"&&typeof out[k]==="number")out[k]=lerp(out[k],v,u);else if(out[k]===undefined&&typeof v==="number")out[k]=v}
  for(const k of ["hx","hy","lean","crouch"])if(B[k]===undefined&&typeof out[k]==="number")out[k]=lerp(out[k],0,u);
  if(B.wl===undefined&&typeof out.wl==="number")out.wl=lerp(out.wl,1,u);
  return out}
const cv=document.getElementById("cv"),ctx=cv.getContext("2d");
const Z=10,OX=900,OY=cv.height-160;
let frames=[{...READY,weapon:"sword",sa:-0.5}],cur=0,playing=false,acc=0,dragging=null,hover=null,t0=0;
const $=id=>document.getElementById(id);
const SC=()=>cv.width/Math.max(1,cv.getBoundingClientRect().width);
const clone=o=>JSON.parse(JSON.stringify(o));
let THICK=0.72;const full=p=>{const o={...STAND,thick:THICK};for(const k in p)if(k[0]!=="_")o[k]=p[k];return o};const J=v=>JSON.stringify(v,(k,x)=>k[0]==="_"?undefined:x);
const BUILTIN=Object.keys(WEAPONS);
let CW={};try{CW=JSON.parse(localStorage.getItem("ce_weapons")||"{}")}catch(e){}
function saveCW(){try{localStorage.setItem("ce_weapons",JSON.stringify(CW))}catch(e){}}
for(const n in CW)setWeapon(n,CW[n]);
function fillWeapons(){const sel=$("weapon");sel.innerHTML="";for(const k of ["(없음)",...BUILTIN,...Object.keys(CW)]){const o=document.createElement("option");o.value=k==="(없음)"?"":k;o.textContent=(CW[k]?"★ ":"")+k;sel.appendChild(o)}}
fillWeapons();
const PT={haft:{n:"막대",f:[["from","시작",-40,80],["to","끝",-40,80],["r","굵기",.3,3]],d:{from:-2.6,to:6,r:.8,m:"grip"}},
 blade:{n:"날",f:[["from","시작",-10,80],["len","길이",1,70],["w","폭",.4,8],["point","뾰족한 길이",0,20]],d:{from:3,len:25,w:2.2,point:5,m:"steel",ridge:0},ridge:1},
 bar:{n:"가로대",f:[["at","위치",-40,80],["half","반폭",.5,12]],d:{at:2.6,half:4.6,m:"gold"}},
 box:{n:"네모",f:[["i0","i 시작",-40,80],["i1","i 끝",-40,80],["k0","k 위",-12,12],["k1","k 아래",-12,12]],d:{i0:0,i1:10,k0:-3,k1:0,m:"dark"}},
 arc:{n:"활 모양",f:[["half","반길이",4,40],["bulge","휜 정도",0,16],["i0","시위 위치",-10,10]],d:{half:17,bulge:6,i0:-1,m:"wood",string:1}}};
const TPL={
 glaive:{ver:2,two:-14.7,parts:[{t:"haft",from:-31.5,to:16.7,r:.65,m:"dark"},{t:"bar",at:-24.6,half:2.2,m:"gold"},{t:"bar",at:9.9,half:2.2,m:"gold"},{t:"blade",from:11.7,len:17,w:2.4,point:9,m:"steel",ridge:1},{t:"blade",from:-26.3,len:-17,w:2.4,point:9,m:"steel",ridge:1}]},
 pole:{two:-22,parts:[{t:"haft",from:-26,to:64,r:.6,m:"wood"},{t:"bar",at:-26,half:.9,m:"gold"},{t:"bar",at:63,half:2.4,m:"gold"},{t:"blade",from:64,len:12,w:1.8,point:7,m:"steel",ridge:1}]},
 great:{two:-5.4,parts:[{t:"haft",from:-8,to:2.2,r:.9,m:"grip"},{t:"bar",at:-8.4,half:1.8,m:"gold"},{t:"bar",at:2.8,half:7,m:"gold"},{t:"blade",from:3.4,len:44,w:3.6,point:6,m:"steel",ridge:1}]},
 rifle:{across:true,two:9,parts:[{t:"box",i0:-17,i1:-6,k0:-4.2,k1:-1.2,m:"wood"},{t:"box",i0:-6,i1:9,k0:-4.8,k1:-1.4,m:"dark"},{t:"box",i0:9,i1:15,k0:-4,k1:-1.8,m:"wood"},{t:"box",i0:15,i1:29,k0:-3.6,k1:-2.4,m:"steel"},{t:"box",i0:-1.2,i1:1.2,k0:-1.4,k1:3,m:"grip"},{t:"box",i0:2.4,i1:5.2,k0:-1.4,k1:2.6,m:"dark"},{t:"box",i0:24,i1:25,k0:-4.6,k1:-3.6,m:"steel"}]},
 bow:{across:true,parts:[{t:"arc",half:20,bulge:7,i0:-1,m:"wood",string:1}]},
 blank:{parts:[{t:"haft",from:-2.6,to:6,r:.8,m:"grip"}]}};
let WSEL=null;
function wApply(){if(WSEL&&CW[WSEL]){setWeapon(WSEL,CW[WSEL]);saveCW()}syncUI()}
function winfo(){const n=frames[cur].weapon;$("winfo").textContent=n?`길이 ${wLen(full(frames[cur])).toFixed(0)}px · 키(${BODY_H}px) 대비 ${(wLen(full(frames[cur]))/BODY_H*100).toFixed(0)}%`:""}
function wEditor(){
  const n=frames[cur].weapon,box=$("wed");WSEL=CW[n]?n:null;box.style.display=WSEL?"block":"none";$("wdel").style.display=WSEL?"":"none";if(!WSEL)return;
  const d=CW[WSEL];if(document.activeElement!==$("w_name"))$("w_name").value=WSEL;
  $("w_two").value=d.two===undefined?"":d.two;$("w_scale").value=d.scale||1;$("w_across").checked=!!d.across;$("wta").value=J(d);
  const root=$("wparts");root.innerHTML="";
  d.parts.forEach((p,i)=>{const def=PT[p.t],row=document.createElement("div");row.style.cssText="border:1px solid #4a4070;border-radius:6px;padding:4px 6px;margin:4px 0";
    const top=document.createElement("div");top.className="row";top.innerHTML=`<b style="flex:1;font-size:12px">${i+1}. ${def.n}</b>`;
    const ms=document.createElement("select");for(const k in MATERIALS){const o=document.createElement("option");o.value=k;o.textContent=k;ms.appendChild(o)}ms.value=p.m||"steel";ms.onchange=()=>{p.m=ms.value;wApply()};top.appendChild(ms);
    for(const [lab,fn] of [["▲",()=>{if(i>0){[d.parts[i-1],d.parts[i]]=[d.parts[i],d.parts[i-1]];wApply();wEditor()}}],["▼",()=>{if(i<d.parts.length-1){[d.parts[i+1],d.parts[i]]=[d.parts[i],d.parts[i+1]];wApply();wEditor()}}],["×",()=>{d.parts.splice(i,1);wApply();wEditor()}]]){const b=document.createElement("button");b.textContent=lab;b.style.padding="2px 8px";b.onclick=fn;top.appendChild(b)}
    row.appendChild(top);
    const g=document.createElement("div");g.style.cssText="display:flex;flex-wrap:wrap;gap:4px 8px";
    for(const [k,lab,mn,mx] of def.f){const w=document.createElement("label");w.style.cssText="font-size:11px;color:var(--mut);display:flex;align-items:center;gap:4px";w.textContent=lab;const inp=document.createElement("input");inp.type="number";inp.step=.5;inp.value=p[k];inp.style.cssText="width:64px;background:#0d0d0f;color:var(--ink);border:1px solid #4a4070;border-radius:6px;padding:4px";inp.oninput=()=>{const v=parseFloat(inp.value);if(!isNaN(v)){p[k]=Math.max(mn,Math.min(mx,v));wApply()}};w.appendChild(inp);g.appendChild(w)}
    if(def.ridge){const w=document.createElement("label");w.style.cssText="font-size:11px;color:var(--mut)";const c=document.createElement("input");c.type="checkbox";c.checked=!!p.ridge;c.onchange=()=>{p.ridge=c.checked?1:0;wApply()};w.appendChild(c);w.append(" 중앙선");g.appendChild(w)}
    row.appendChild(g);root.appendChild(row)})
}
function newWeapon(def){let n="내무기",i=1;while(CW[n+i]||WEAPONS[n+i])i++;n+=i;CW[n]=JSON.parse(JSON.stringify(def));setWeapon(n,CW[n]);saveCW();fillWeapons();frames[cur].weapon=n;if(CW[n].two===undefined)delete frames[cur].two;syncUI()}
const NUM=["crouch","lean","yaw","hx","hy","y","sa","wg","wk"];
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
const WLC=new Map(),BODY_H=38;
function wLen(p){const n=p.weapon;if(!n)return 0;const k=n+"|"+(CW[n]?JSON.stringify(CW[n]):"");let v=WLC.get(k);
  if(v===undefined){const q={...STAND,weapon:n,two:false,sa:0,fx:11,fy:-21,wg:0,wk:0,thick:.72},hand=skeleton(q).joints.handN;let m=0;
    for(const pt of posedParts(q)){if(pt.name!=="weapon")continue;for(let t=0;t<pt.n;t++)m=Math.max(m,pt.xs[t]-hand[0])}
    v=m||26;WLC.set(k,v)}
  return v}
function pts(p){
  const S=skeleton(p),J=S.joints,yo=p.y||0,xo=p.x||0,pt=(n,c,lab)=>({n,x:J[n][0]+xo,y:J[n][1]+yo,c,lab});
  const list=[pt("elbowN","#ffd0c0","가까운 팔꿈치"),pt("elbowF","#c0e0ff","먼 팔꿈치"),pt("kneeN","#ffd0c0","가까운 무릎"),pt("kneeF","#c0e0ff","먼 무릎"),pt("toeN","#ff9a39","가까운 발끝"),pt("toeF","#39a0ff","먼 발끝"),pt("handN","#ff7a59","가까운 손"),pt("handF","#59b7ff","먼 손"),pt("ankleN","#ff7a59","가까운 발"),pt("ankleF","#59b7ff","먼 발"),pt("pelvis","#7be07b","골반(숙임)"),pt("chest","#7be07b","가슴(기울기)"),pt("head","#f2c14e","머리")];
  if(p.weapon){const h=J.handN,L=wLen(p),wl=(p.wl===undefined?1:p.wl);const ca=Math.cos(p.sa||0),sa=SGN*Math.sin(p.sa||0),g=p.wg||0,kk=(p.wk||0)*KS,E=L*wl+g;
    list.push({n:"tip",x:h[0]+xo+ca*E-sa*kk,y:h[1]+yo+sa*E+ca*kk,c:"#e8e8f0",lab:"무기 끝(돌리기)"});
    list.push({n:"wbody",x:h[0]+xo+ca*(L*wl/2+g)-sa*kk,y:h[1]+yo+sa*(L*wl/2+g)+ca*kk,c:"#7be0ff",lab:"무기 몸통(끌어 이동)"})}
  return {list,S};
}
let SGN=1,KS=1;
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
  const fi=playing?Math.floor(t0)%frames.length:cur,fu=playing?t0%1:0;
  fxBehind(fi,fu,shown);
  drawPose(ctx,shown,OX,OY,Z,1);
  fxFront(fi,fu,shown);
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

/* 이펙트: pixelfx 라이브러리 이펙트를 캐릭터·무기 위치에 맞춰 얹음 (프레임 데이터는 그대로, 보기용) */
const FXI=document.createElement("canvas");let FXFR=null,FXID=null;
function tipPt(p,frac){const J=skeleton(p).joints.handN,L=wLen(p)*(p.wl===undefined?1:p.wl),g=p.wg||0,kk=(p.wk||0)*KS,ca=Math.cos(p.sa||0),sa=SGN*Math.sin(p.sa||0),E=L*frac+g;
  return [J[0]+(p.x||0)+ca*E-sa*kk,J[1]+(p.y||0)+sa*E+ca*kk]}
function poseAtF(j,u){const a=full(frames[j]),b=full(frames[Math.min(frames.length-1,j+1)]);const o=lerpPose(a,b,u);o.weapon=a.weapon;o.two=a.two;return o}
function actorOf(p){
  const ps=posedParts(p).filter(pt=>pt.name!=="weapon"&&pt.name!=="offWeapon");let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const pt of ps)for(let n=0;n<pt.n;n++){x0=Math.min(x0,pt.xs[n]);x1=Math.max(x1,pt.xs[n]);y0=Math.min(y0,pt.ys[n]);y1=Math.max(y1,pt.ys[n])}
  const w=x1-x0+1,h=y1-y0+1,data=new Uint8Array(w*h),pix=new Uint32Array(w*h);
  for(const pt of ps)for(let n=0;n<pt.n;n++){const k=(pt.ys[n]-y0)*w+(pt.xs[n]-x0);data[k]=1;pix[k]=pt.color[n]}
  return {mask:{w,h,data},pixels:pix,x:x0,y:y0,w,h,k:1,head:[0,y0],chest:[0,y0+Math.round(h*.3)]}
}
const normA=a=>{a=a%(Math.PI*2);if(a>Math.PI)a-=Math.PI*2;if(a<-Math.PI)a+=Math.PI*2;return a};
/* 종류별: 라이브러리 효과 이름, 타격 순간(초), 지속(초), 위치 맞춤 */
const FXD={
 slash:{m:"slash",hit:.06,dur:.75},
 rise:{m:"slash",hit:.06,dur:.75},
 thrust:{m:"thrust",hit:.07,dur:.75},
 sweep:{m:"sweep",hit:.1,dur:1.5}};
function swingFit(h){
  const tip=tt=>{const j=Math.min(frames.length-1,Math.max(0,Math.floor(tt+1e-9)));return tipPt(poseAtF(j,Math.min(1,tt-j)),1)};
  for(const back of [4,3,2,1.5]){
    const pts=[];for(let tt=h;tt>=Math.max(0,h-back)-1e-9;tt-=.25)pts.unshift(tip(tt));
    let s=0;for(let k=pts.length-1;k>0;k--)if(Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1])<1.2){s=k;break}
    const f=PFX.fitSwing(pts.slice(s));if(f&&f.err<7)return f}
  return null}
function fxOpts(k,p,h){
  const s=skeleton(p).joints,hx=(p.x||0)+s.handN[0],hy=(p.y||0)+s.handN[1],L=wLen(p)*(p.wl===undefined?1:p.wl)+(p.wg||0),sh=[(p.x||0)+s.chest[0],(p.y||0)+s.chest[1]];
  if(k==="slash"||k==="rise"){const f=swingFit(h);
    if(f)return {x:0,y:0,cx:f.cx,cy:f.cy,radius:f.R+1,a0:f.a0,a1:f.a1,sy:1,rot:0,W:Math.max(5,Math.min(14,f.R*.25))};
    return {x:Math.round(sh[0]-6),y:Math.round(sh[1]+26),radius:Math.max(24,Math.round(L*.9))}}
  if(k==="thrust"){return {x:Math.round(hx-9),y:Math.round(hy+20),reach:Math.max(20,Math.round(L-4))}}
  if(k==="sweep"){return {x:Math.round(hx-2),y:Math.round(hy+12)}}
  return {x:0,y:0}}
function fxEnsure(){const W=Math.round(cv.width/Z),H=Math.round(cv.height/Z);
  if(!FXFR||FXFR.w!==W||FXFR.h!==H){FXFR=PFXFX.createFrame(W,H,-OX/Z,-OY/Z);FXID=new ImageData(W,H);FXI.width=W;FXI.height=H}
  PFXFX.clearFrame(FXFR)}
function fxFlush(){FXID.data.fill(0);PFXFX.composite(FXFR,FXID.data,null);FXI.getContext("2d").putImageData(FXID,0,0);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(FXI,0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=sm}
function fxPass(i,u,layer,shownPose){
  if(!$("fx").checked||typeof PFXFX==="undefined")return;
  const d=1/(+$("fps").value),jobs=[];
  for(let h=0;h<frames.length;h++){const f=frames[h],k=f.hit;if(!k||!FXD[k]||!f.weapon)continue;const D=FXD[k],T=(i+u-h)*d+D.hit;if(T<0||T>D.dur+0.05)continue;jobs.push([h,k,D,T])}
  if(!jobs.length)return;
  fxEnsure();
  for(const [h,k,D,T] of jobs){
    const o=fxOpts(k,full(frames[h]),h);
    const fx=PFXFX.createFx(PFXFX[D.m],o);
    for(let t=0;t<T-1e-9;t+=1/60)fx.update(Math.min(1/60,T-t));
    fx.draw(FXFR,layer)}
  fxFlush();
}

function fxDash(i,u){
  if(!$("fx").checked||!frames[i].dash)return;
  let s=i;while(s>0&&frames[s-1].dash)s--;
  const T=i+u;
  // 잔상: 앞 프레임들의 몸 윤곽이 점점 옅어지며 남는다
  for(let k=1;k<=3;k++){const j=i-k;if(j<0)break;const pj=full(frames[j]),r=posed(pj);ctx.fillStyle=`rgba(150,205,255,${0.36/k})`;
    for(let n=0;n<r.n;n++)ctx.fillRect(OX+(r.xs[n]+(pj.x||0))*Z,OY+(r.ys[n]+(pj.y||0))*Z,Z,Z)}
  // 속도선: 몸 뒤로 길게
  const x=full(frames[i]).x||0;
  for(let k=0;k<9;k++){const r1=rnd(i*13+k),y=-4-r1*32,len=12+Math.round(rnd(i*7+k)*22),sx=x-16-rnd(i*5+k)*26;
    for(let q=0;q<len;q++){fxBox(sx-q,y,q<3?"rgba(255,255,255,.95)":q<len*.5?"rgba(190,222,255,.7)":"rgba(140,190,255,.4)",1)}}
  // 발 밑 먼지: 지나온 자리마다 뭉게뭉게 피어오른다
  for(let j=Math.max(0,s);j<=i;j++){const pj=full(frames[j]),a=T-j;if(a<0||a>4)continue;
    for(let k=0;k<5;k++){const bx=(pj.x||0)+(pj.fbx||-10)-3+(rnd(j*11+k)-.5)*8,sz=1+Math.floor(a*1.2)+(k%2),rise=a*(1.2+rnd(j*3+k)*1.5);
      fxBox(bx-a*2.2,-1-rise-sz+1,`rgba(${150+k*8},${135+k*6},${112+k*5},${Math.max(0,.75-a*.17).toFixed(2)})`,sz)}}
}
const rnd=s=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function fxBox(x,y,c,s){ctx.fillStyle=c;ctx.fillRect(OX+Math.round(x)*Z,OY+Math.round(y)*Z,s*Z,s*Z)}

function fxGhost(i,u){
  if(!$("fx").checked)return;
  const T=i+u,f=frames[i];
  if(f.ghost&&i>0){
    for(let k=6;k>=1;k--){const tt=T-k*.15;if(tt<i-1||tt<0)continue;const j=Math.floor(tt+1e-9),p=poseAtF(j,Math.min(1,tt-j)),r=posed(p);
      ctx.fillStyle=`rgba(120,175,255,${(0.42*(1-k/7)).toFixed(2)})`;
      for(let n=0;n<r.n;n++)ctx.fillRect(OX+(r.xs[n]+(p.x||0))*Z,OY+(r.ys[n]+(p.y||0))*Z,Z,Z)}
  }
  // 출발점과 도착점에서 터지는 먼지
  for(let h=Math.max(0,i-4);h<=i;h++){const g=frames[h];if(!g.ghost)continue;const first=h===0||!frames[h-1].ghost,last=h===frames.length-1||!frames[h+1].ghost;
    const spots=[];if(first)spots.push([(frames[Math.max(0,h-1)].x||0)+(frames[Math.max(0,h-1)].fbx||-10),-1]);if(last)spots.push([(g.x||0)+(g.fbx||-10),1]);
    for(const [sx,dir] of spots){const a=T-h;if(a<0||a>3.2)continue;
      for(let k=0;k<8;k++){const vx=dir*(2+rnd(h*9+k)*7)*(k%2?1:-.6),sz=1+Math.floor(a*1.3)+(k%3===0?1:0),rise=a*(1+rnd(h*5+k)*1.8);
        fxBox(sx+vx*a*1.3,-1-rise-sz+1,`rgba(${160+k*6},${142+k*5},${118+k*4},${Math.max(0,.8-a*.22).toFixed(2)})`,sz)}}}
}
function fxBehind(i,u,sp){fxDash(i,u);fxGhost(i,u);fxPass(i,u,"back",sp)}
/* 양날창 연속 공격 이펙트: 예시 스프라이트(greatsword.mjs의 fx·strikes)를 그대로 옮김. 스프라이트 프레임 f = 3 × 에디터 프레임 */
const GLT=[[0,85,102],[8,85,102],[16,85,102],[21,82,103],[26,79,104],[28,81,104],[30,106,102],[32,136,98],[33,141,98],[36,141,98],[40,145,97],[44,145,97],[47,139,99],[49,132,100],[51,121,104],[53,118,105],[56,118,105],[60,124,104],[63,126,104],[65,133,101],[67,143,97],[69,147,94],[71,148,94],[75,148,94],[79,148,94],[82,148,94],[87,146,95],[92,139,96],[96,108,98],[99,89,101],[102,85,102],[106,85,102],[114,85,102],[120,85,102]];
const GLC={R:"#ff3c23",G:"#ffb64b",x:"#ffffff",Y:"#ffe598",W:"#fffdf8",I:"#fff6d8",a:"#f19a34",V:"#45e3c6"};
function glFloor(f){let k=GLT.findIndex(r=>r[0]>f);if(k<1)k=1;if(k>=GLT.length)k=GLT.length-1;const A=GLT[k-1],B=GLT[k],t=Math.max(0,Math.min(1,(f-A[0])/(B[0]-A[0])));return A[2]+(B[2]-A[2])*t}
const hex2=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const SCF=.66,clamp01=v=>Math.max(0,Math.min(1,v));
function scanFill(d,W,H,pts,rgb){
  let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
  for(let y=Math.max(0,Math.floor(y0));y<=Math.min(H-1,Math.ceil(y1));y++){
    const Y=y+.5,xs=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const A=pts[i],B=pts[j];if((A[1]>Y)!==(B[1]>Y))xs.push(A[0]+(B[0]-A[0])*(Y-A[1])/(B[1]-A[1]))}
    xs.sort((p,q)=>p-q);
    for(let k=0;k+1<xs.length;k+=2)for(let x=Math.max(0,Math.round(xs[k]));x<Math.min(W,Math.round(xs[k+1]));x++){const o=(y*W+x)*4;d[o]=rgb[0];d[o+1]=rgb[1];d[o+2]=rgb[2];d[o+3]=255}}
}
function glaiveFx(f,i,u){
  const W=Math.round(cv.width/Z),H=Math.round(cv.height/Z),ox=OX/Z,oy=OY/Z,img=new ImageData(W,H),d=img.data,fl=glFloor(f);
  const rgb=c=>hex2(GLC[c]);
  const P=(xs,ys)=>[(xs-118)*SCF+ox,(ys-fl)*SCF+oy];
  const poly=(c,pts)=>scanFill(d,W,H,pts.map(p=>P(p[0],p[1])),rgb(c));
  const dot=(c,x,y)=>{const p=P(x,y),px=Math.round(p[0]),py=Math.round(p[1]);if(px<0||py<0||px>=W||py>=H)return;const o=(py*W+px)*4,q=rgb(c);d[o]=q[0];d[o+1]=q[1];d[o+2]=q[2];d[o+3]=255};
  const line=(c,x,y,X,Y)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))*SCF));for(let k=0;k<=n;k++)dot(c,x+(X-x)*k/n,y+(Y-y)*k/n)};
  const rad=Math.PI/180;
  const arc=(c,x,y,rx,ry,begin,end,w,phase=0)=>{const L=[],R=[];for(let k=0;k<=96;k++){const t=k/96,a=(begin+(end-begin)*t)*rad,z=w*Math.pow(Math.sin(Math.PI*t),.74)*(.34+t),t1=x+rx*Math.cos(a),t2=y+ry*Math.sin(a)+phase*Math.cos(a);L.push([t1,t2]);R.unshift([t1-z*Math.cos(a),t2-z*Math.sin(a)])}poly(c,L.concat(R))};
  const streak=(c,x,y,X,Y,b)=>{const dx=X-x,dy=Y-y,S=Math.hypot(dx,dy)||1,ii=b*dy/S,jj=-b*dx/S;poly(c,[[x,y],[x+.61*dx+ii,y+.61*dy+jj],[X,Y],[x+.61*dx-ii,y+.61*dy-jj]])};
  if(f>=29&&f<43){const t=clamp01((f-29)/4),fade=clamp01((43-f)/7),a=-153+(1-fade)*179,b=-120+t*155+(1-fade)*25;
    arc("G",146,82,76,68,a+10,b-6,16*fade);arc("x",146,82,75,66,a,b,21*fade**2);arc("W",146,82,79,70,a+40,b+5,2.8*fade);arc("I",146,82,60,60,a+10,b-10,3*fade)}
  if(f>=49&&f<=62){const t=clamp01((f-49)/4),fade=clamp01((62-f)/6),a=155+(1-fade)*184,b=182+224*t+(1-fade)*45;
    arc("x",128,76,94,42,a,b,16*fade*fade,-6);arc("W",128,76,97,46,a+18,b-20,2*fade,-6);arc("V",128,76,89,39,a+100,b-28,4*fade,-6)}
  if(f>=64&&f<77){const t=clamp01((f-64)/5),fade=clamp01((77-f)/6),a=72-(1-fade)*125,b=40-t*144;
    arc("a",144,65,79,59,a,b,30*fade);arc("I",144,65,78,59,a-3,b-3,24*fade**2);arc("W",144,65,82,62,a+6,b+5,3*fade);arc("G",144,65,56,55,a,b-8,7*fade)}
  if(f>=52&&f<61){const v=clamp01((61-f)/6);arc("W",128,76,94,42,407,407+105*v,7*v,-6);arc("x",128,76,94,45,429,429+70*v,2*v,-6)}
  for(const [first,hold,x,y,sign] of [[32,36,203,84,1],[53,56,181,83,1],[67,70,201,47,1]]){
    if(f<first||f>hold+10)continue;
    const t=Math.max(0,f-hold)/10,q=1-t,r=(f-first)*.03+t;let seed=9034+first;
    const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    if(f<=hold+2){
      for(const [aa,w,c] of [[-.34,1.9,"R"],[.41,1.5,"R"],[.12,1,"x"],[-.6,.8,"G"]])streak(c,x-60*q,y-aa*60*q,x+48*q,y+aa*48*q,w*q);
      for(let k=0;k<9;k++){const aa=k*2.4,sz=roll()*22*q;streak(k%2?"x":"Y",x+sz*Math.cos(aa),y+sz*Math.sin(aa),x,y,2*q)}}
    for(let k=0;k<38;k++){const aa=roll()*6.28,h=(roll()*38+14)*r+2,X=x+Math.cos(aa)*h+sign*r*9,Y=y+Math.sin(aa)*h*.72-18*r+23*r*r,len=Math.pow(roll(),3)*14*q+1;
      line(["W","G","R","Y","R"][k%5],X,Y,X+len*Math.cos(aa),Y+len*Math.sin(aa)*.75)}
  }
  FXI.width=W;FXI.height=H;FXI.getContext("2d").putImageData(img,0,0);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(FXI,0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=sm;
}

function fxSpin(i,u){
  if(!$("fx").checked)return;const c0=frames[i];if(!c0.spin||!c0.weapon)return;
  const W=Math.round(cv.width/Z),H=Math.round(cv.height/Z),ox=OX/Z,oy=OY/Z,img=new ImageData(W,H),d=img.data;
  const p=poseAtF(i,u),yaw=p.yaw||0,R=wLen(p)+13,ry=R*.3,cx=(p.x||0),cy=p.fy||-22,rad=Math.PI/180,rgb=c=>hex2(GLC[c]);
  const ring=(c,rx,ry2,begin,end,w)=>{const L=[],Rr=[];for(let k=0;k<=72;k++){const t=k/72,aa=(begin+(end-begin)*t)*rad,z=w*Math.pow(Math.sin(Math.PI*t),.74)*(.34+t),x1=cx+rx*Math.cos(aa),y1=cy+ry2*Math.sin(aa),dx=Math.cos(aa),dy=Math.sin(aa)*(ry2/rx);
    L.push([x1+ox,y1+oy]);Rr.unshift([x1-z*dx+ox,y1-z*dy+oy])}scanFill(d,W,H,L.concat(Rr),rgb(c))};
  const a1=yaw/rad;
  // 가장 최근 한 바퀴 반의 궤적이 점점 가늘어지며 따라온다
  ring("a",R,ry,a1-250,a1,13);ring("G",R-1,ry*.96,a1-210,a1,8);ring("I",R-2,ry*.93,a1-160,a1,4);ring("x",R+1,ry*1.02,a1-120,a1,2.2);
  ring("R",R,ry,a1-420,a1-250+40,6);
  FXI.width=W;FXI.height=H;FXI.getContext("2d").putImageData(img,0,0);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(FXI,0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=sm;
}
function fxFront(i,u,sp){try{fxSpin(i,u)}catch(e){window.__fxerr=String(e&&e.stack||e)}try{if($("fx").checked&&frames[0]&&frames[0].fxprog==="glaive")glaiveFx(Math.min(119.9,3*(i+u)),i,u)}catch(e){window.__fxerr=String(e&&e.stack||e)}fxPass(i,u,"front",sp)}
function playPose(){
  const n=frames.length;if(n===1)return full(frames[0]);
  const i=Math.floor(t0)%n,u=t0%1,a=frames[i],b=frames[(i+1)%n];
  const out=$("interp").checked?lerpPose(a,b,u):full(a);
  return {...out,weapon:a.weapon,two:a.two,x:0,y:out.y};
}
function syncUI(){
  const p=full(frames[cur]);
  for(const k of ["crouch","lean","yaw","hx","hy","y","sa","wg","wk"]){const el=$("s_"+k);const pv=(p[k]===undefined?0:p[k]);el.value=pv;el.nextElementSibling.textContent=(+pv).toFixed(1)}
  const hasTurn=frames[cur].turn!==undefined;$("c_turn").checked=hasTurn;$("s_turn").disabled=!hasTurn;if(hasTurn){$("s_turn").value=frames[cur].turn;$("s_turn").nextElementSibling.textContent=(+frames[cur].turn).toFixed(2)}
  $("weapon").value=frames[cur].weapon||"";$("w_nock").checked=!!frames[cur].nocked;$("w_hit").value=frames[cur].hit===true?"spark":(frames[cur].hit||"");$("w_dash").checked=!!frames[cur].dash;$("w_pull").checked=!!frames[cur].pull;$("two").checked=!!frames[cur].two;
  syncRef();strip();render();wEditor();winfo();$("ta").value=exportJ();
}
function strip(){
  const s=$("strip");s.innerHTML="";
  frames.forEach((f,i)=>{const c=document.createElement("canvas");c.width=96;c.height=120;const x=c.getContext("2d");drawPose(x,full(f),48,100,3,1);if(i===cur)c.className="sel";c.onclick=()=>{cur=i;playing=false;$("play").textContent="▶ 재생";syncUI()};s.appendChild(c)})
}
/* 슬라이더 */
for(const k of ["crouch","lean","yaw","hx","hy","y","sa","wg","wk"])$("s_"+k).oninput=e=>{frames[cur][k]=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(1);strip();render();$("ta").value=exportJ()};
$("s_turn").oninput=e=>{frames[cur].turn=+e.target.value;e.target.nextElementSibling.textContent=(+e.target.value).toFixed(2);strip();render()};
$("c_turn").onchange=e=>{if(e.target.checked)frames[cur].turn=0.6;else delete frames[cur].turn;syncUI()};
$("weapon").onchange=e=>{if(e.target.value)frames[cur].weapon=e.target.value;else{delete frames[cur].weapon;delete frames[cur].two}syncUI()};
$("w_dash").onchange=e=>{if(e.target.checked)frames[cur].dash=true;else delete frames[cur].dash;syncUI()};
$("w_hit").onchange=e=>{if(e.target.value)frames[cur].hit=e.target.value;else delete frames[cur].hit;syncUI()};
$("w_nock").onchange=e=>{if(e.target.checked)frames[cur].nocked=true;else delete frames[cur].nocked;syncUI()};
$("w_pull").onchange=e=>{if(e.target.checked)frames[cur].pull=true;else delete frames[cur].pull;syncUI()};
$("wtpl").onchange=e=>{const v=e.target.value;e.target.value="";if(TPL[v])newWeapon(TPL[v])};
$("wadd").onchange=e=>{const v=e.target.value;e.target.value="";if(PT[v]&&WSEL){CW[WSEL].parts.push({t:v,...PT[v].d});wApply();wEditor()}};
$("wdel").onclick=()=>{if(!WSEL||!confirm(WSEL+" 무기를 삭제할까요?"))return;const n=WSEL;delete CW[n];delWeapon(n);saveCW();for(const f of frames)if(f.weapon===n){delete f.weapon;delete f.two}fillWeapons();syncUI()};
$("w_name").onchange=e=>{const nn=e.target.value.trim();if(!WSEL||!nn||nn===WSEL||CW[nn]||WEAPONS[nn]){e.target.value=WSEL||"";return}const o=WSEL;CW[nn]=CW[o];delete CW[o];delWeapon(o);setWeapon(nn,CW[nn]);saveCW();for(const f of frames)if(f.weapon===o)f.weapon=nn;fillWeapons();syncUI()};
$("w_scale").oninput=e=>{if(!WSEL)return;const v=parseFloat(e.target.value);if(!isNaN(v)&&v>=.3&&v<=3){CW[WSEL].scale=v;wApply()}};
$("w_two").oninput=e=>{if(!WSEL)return;const v=parseFloat(e.target.value);if(isNaN(v))delete CW[WSEL].two;else CW[WSEL].two=v;wApply()};
$("w_across").onchange=e=>{if(WSEL){CW[WSEL].across=e.target.checked;wApply()}};
$("wjson").onclick=()=>{$("wta").select();try{navigator.clipboard.writeText($("wta").value)}catch(e){}};
$("wload").onclick=()=>{try{const d=JSON.parse($("wta").value);if(!d||!Array.isArray(d.parts))throw 0;if(WSEL){CW[WSEL]=d;wApply();wEditor()}else newWeapon(d)}catch(e){alert("무기 JSON을 읽지 못했습니다")}};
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
  else if(n==="wbody"){const h=skeleton(p).joints.handN,L=wLen(p),ca=Math.cos(p.sa||0),sa=SGN*Math.sin(p.sa||0),dx=X-h[0],dy=Y-h[1],al=dx*ca+dy*sa,pe=-dx*sa+dy*ca;f.wg=Math.max(-30,Math.min(30,r1(al-L*(p.wl===undefined?1:p.wl)/2)));f.wk=Math.max(-10,Math.min(10,r1(pe*KS)))}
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
const TW={"양날창":"glaive","장창":"pole","대검":"great","소총":"rifle","활":"bow"};
function ensureW(fr){for(const f of fr){const k=TW[f.weapon];if(k&&(!CW[f.weapon]||(TPL[k].ver&&CW[f.weapon].ver!==TPL[k].ver))){CW[f.weapon]=clone(TPL[k]);setWeapon(f.weapon,CW[f.weapon])}}saveCW();fillWeapons()}
const PL={...R0,weapon:"양날창",two:true,wg:0,wk:0};
const POLE=[
 {"x":-22,"crouch":3,"lean":1,"fx":10,"fy":-21.5,"sa":-0.31,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3,"lean":1.5,"fx":10,"fy":-21,"sa":-0.3,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3.5,"lean":1.5,"fx":10.5,"fy":-20,"sa":-0.29,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3.5,"lean":1.5,"fx":10.5,"fy":-20,"sa":-0.29,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3.5,"lean":1.5,"fx":10,"fy":-20.5,"sa":-0.31,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3,"lean":1.5,"fx":10,"fy":-21.5,"sa":-0.33,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22.5,"crouch":4,"lean":0,"fx":7,"fy":-24.5,"sa":-0.65,"ffx":7.0,"fbx":-7.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-24,"crouch":5.5,"lean":-1,"fx":1,"fy":-27.5,"sa":-1.12,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-25,"crouch":8,"lean":1,"fx":-7,"fy":-28,"sa":-2.04,"ffx":9.0,"fbx":-9.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-25,"crouch":9.5,"lean":3.5,"fx":-9.5,"fy":-25.5,"sa":-2.57,"ffx":9.5,"fbx":-9.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-8,"y":-2,"crouch":8.5,"lean":7,"fx":12.5,"fy":-33,"sa":-1.38,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":15,"crouch":9.5,"lean":8,"fx":21.5,"fy":-9.5,"sa":0.24,"ffx":11.0,"fbx":-11.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":15,"crouch":9.5,"lean":8,"fx":21.5,"fy":-9.5,"sa":0.24,"ffx":11.0,"fbx":-11.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":17,"crouch":8,"lean":6,"fx":17,"fy":-9.5,"sa":0.49,"ffx":10.5,"fbx":-10.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":18,"crouch":6.5,"lean":4,"fx":10.5,"fy":-11,"sa":0.79,"ffx":9.0,"fbx":-9.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":16.5,"crouch":6,"lean":1,"fx":-0.5,"fy":-10,"sa":1.49,"ffx":8.5,"fbx":-8.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":11.5,"crouch":9,"lean":-2.5,"fx":-13,"fy":-11,"sa":2.85,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":2,"y":-0.5,"crouch":7.5,"lean":5,"fx":9,"fy":-26.5,"sa":4.71,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":0,"crouch":9,"lean":7,"fx":19,"fy":-15,"sa":6.13,"ffx":11.0,"fbx":-11.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":1,"crouch":9.5,"lean":7,"fx":18.5,"fy":-12.5,"sa":6.24,"ffx":11.0,"fbx":-11.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":4,"crouch":10.5,"lean":7,"fx":16,"fy":-4.5,"sa":6.6,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":5.5,"crouch":11,"lean":5.5,"fx":12,"fy":-4,"sa":6.61,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":13,"y":-5.5,"crouch":5,"lean":1,"fx":15.5,"fy":-26.5,"sa":5.72,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":19,"y":-12,"crouch":4.5,"lean":-3,"fx":3,"fy":-34.5,"sa":4.69,"ffx":6.0,"fbx":-6.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":20,"y":-11,"crouch":4.5,"lean":-3,"fx":-2.5,"fy":-32.5,"sa":4.16,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":20,"y":-6.5,"crouch":5.5,"lean":-1,"fx":-6.5,"fy":-26.5,"sa":3.56,"ffx":7.0,"fbx":-7.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":20,"y":-1.5,"crouch":9.5,"lean":5,"fx":-3.5,"fy":-13,"sa":2.97,"ffx":9.5,"fbx":-9.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":20,"crouch":10.5,"lean":6,"fx":-3.5,"fy":-8.5,"sa":2.84,"ffx":10.0,"fbx":-10.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":19.5,"crouch":8,"lean":3.5,"fx":-4.5,"fy":-12,"sa":2.91,"ffx":9.0,"fbx":-9.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":18.5,"crouch":5,"lean":0.5,"fx":-5,"fy":-16.5,"sa":2.97,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":15.5,"crouch":6.5,"lean":1.5,"fx":-2,"fy":-16,"sa":2.83,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":8.5,"y":-1.5,"crouch":7,"lean":3,"fx":0,"fy":-15.5,"sa":2.59,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-6.5,"y":-6.5,"crouch":4.5,"lean":4,"fx":2,"fy":-16.5,"sa":2.15,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-19,"y":-3.5,"crouch":5.5,"lean":2.5,"fx":11,"fy":-17,"sa":0.96,"ffx":7.0,"fbx":-7.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":9,"lean":3.5,"fx":12.5,"fy":-14,"sa":-0.05,"ffx":8.5,"fbx":-8.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":7.5,"lean":3,"fx":11.5,"fy":-15.5,"sa":-0.17,"ffx":8.0,"fbx":-8.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":6,"lean":2.5,"fx":11,"fy":-17.5,"sa":-0.24,"ffx":7.5,"fbx":-7.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":4.5,"lean":2,"fx":10.5,"fy":-19.5,"sa":-0.29,"ffx":7.0,"fbx":-7.0,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3,"lean":1,"fx":10,"fy":-21.5,"sa":-0.33,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0},
 {"x":-22,"crouch":3,"lean":1,"fx":10,"fy":-21.5,"sa":-0.32,"ffx":6.5,"fbx":-6.5,"weapon":"양날창","two":true,"wg":0,"wk":0}];
const GW={...R0,weapon:"대검",two:true,wg:0,wk:0};
const GREAT=[
 {"x":-16.5,"crouch":3,"lean":2,"fx":10.5,"fy":-21,"sa":-0.66,"ffx":4.5,"fbx":-4.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-16.5,"crouch":3.5,"lean":2,"fx":10.5,"fy":-21,"sa":-0.64,"ffx":4.5,"fbx":-4.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-16.5,"crouch":3.5,"lean":2.5,"fx":10.5,"fy":-20.5,"sa":-0.61,"ffx":4.5,"fbx":-4.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-18,"crouch":5,"lean":2.5,"fx":10,"fy":-20,"sa":-0.54,"ffx":5.5,"fbx":-3,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-20.5,"crouch":5,"lean":0,"fx":8.5,"fy":-24.5,"sa":-1.08,"ffx":8.5,"fbx":-0.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-22.5,"crouch":3.5,"lean":-2.5,"fx":5.5,"fy":-35,"sa":-1.9,"ffx":9.5,"fbx":1.5,"ffy":-5.5,"weapon":"대검","two":true,"wg":0,"wk":0,"fby":-4,"thick":0.72},
 {"x":-22.5,"crouch":3,"lean":-3,"fx":2,"fy":-41,"sa":-2.71,"ffx":9.5,"fbx":1.5,"ffy":-6.5,"weapon":"대검","two":true,"wg":0,"wk":0,"fby":-4,"thick":0.72},
 {"x":-19,"crouch":4.5,"lean":-0.5,"fx":4.5,"fy":-41.5,"sa":-2.9,"ffx":11,"fbx":-0.5,"ffy":-8.5,"weapon":"대검","two":true,"wg":0,"wk":0,"fby":-4,"thick":0.72},
 {"x":0,"crouch":6.5,"lean":8,"fx":18,"fy":-27.5,"sa":-0.91,"ffx":4,"fbx":-10,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-10,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":6,"crouch":9,"lean":9,"fx":19,"fy":-12.5,"sa":0.28,"ffx":1,"fbx":-11,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-11,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":6.5,"crouch":9,"lean":9,"fx":19,"fy":-12,"sa":0.27,"ffx":0.5,"fbx":-11.5,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-11.5,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":7,"crouch":9.5,"lean":8,"fx":18,"fy":-11.5,"sa":0.26,"ffx":0.5,"fbx":-9.5,"fby":-6.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"thick":0.72,"tfx":-9,"tfy":-2.5},
 {"x":6.5,"crouch":8.5,"lean":6.5,"fx":14.5,"fy":-13,"sa":0.3,"ffx":1,"fbx":-9.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":4,"crouch":7.5,"lean":5,"fx":8.5,"fy":-15,"sa":0.35,"ffx":3.5,"fbx":-6.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72,"tfx":-2,"tfy":0.5},
 {"x":5.5,"crouch":8.5,"lean":6.5,"fx":14,"fy":-12.5,"sa":0.26,"ffx":3.5,"fbx":-6.5,"ffy":-4.5,"fby":-7,"weapon":"대검","two":true,"wg":0,"wk":0,"thick":0.72,"tfx":-5.5,"tfy":-2},
 {"x":15,"crouch":3,"lean":1,"fx":13,"fy":-32.5,"sa":-1.13,"ffx":3,"fbx":-7,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-7,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":16.5,"crouch":2.5,"lean":-2,"fx":6.5,"fy":-35.5,"sa":-1.62,"ffx":2,"fbx":-7,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-7,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":17,"crouch":2.5,"lean":-3,"fx":2.5,"fy":-38.5,"sa":-2.25,"ffx":1,"fbx":-7,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-7,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":17,"crouch":3,"lean":-2.5,"fx":0,"fy":-39.5,"sa":-2.64,"ffx":1,"fbx":-7,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-7,"tfy":-2,"ffy":-4,"thick":0.72},
 {"x":16,"crouch":4.5,"lean":-1,"fx":2,"fy":-38.5,"sa":-2.58,"ffx":3,"fbx":-5,"fby":-5.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"thick":0.72},
 {"x":14,"crouch":5.5,"lean":0.5,"fx":6,"fy":-35.5,"sa":-2.11,"ffx":4,"fbx":-6,"fby":-5.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"thick":0.72,"kfx":3.5,"kfy":-6,"tfx":-2,"tfy":-1},
 {"x":10,"crouch":6,"lean":2.5,"fx":9,"fy":-30.5,"sa":-1.52,"ffx":5,"fbx":-6,"ffy":-4.5,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-6,"tfy":-2,"thick":0.72},
 {"x":3.5,"crouch":4.5,"lean":3.5,"fx":11.5,"fy":-25.5,"sa":-0.9,"ffx":6,"fbx":-6,"ffy":-6,"fby":-8,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-3,"tfy":-0.5,"thick":0.72},
 {"x":-6.5,"crouch":3,"lean":3.5,"fx":12,"fy":-22,"sa":-0.48,"ffx":5.5,"fbx":-6.5,"ffy":-7.5,"fby":-5,"weapon":"대검","two":true,"wg":0,"wk":0,"tfx":-0.5,"tfy":-1,"thick":0.72},
 {"x":-13.5,"crouch":6,"lean":3.5,"fx":11,"fy":-18.5,"sa":-0.43,"ffx":5,"fbx":-6.5,"ffy":-5.5,"weapon":"대검","two":true,"wg":0,"wk":0,"fby":-4,"thick":0.72},
 {"x":-16,"crouch":4.5,"lean":3,"fx":10.5,"fy":-19.5,"sa":-0.55,"ffx":4,"fbx":-5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72},
 {"x":-16.5,"crouch":3.5,"lean":2,"fx":10.5,"fy":-20.5,"sa":-0.62,"ffx":4,"fbx":-4.5,"weapon":"대검","two":true,"wg":0,"wk":0,"ffy":-4,"fby":-4,"thick":0.72}];
const CLEAVE=[
 {"crouch":3,"fx":11,"fy":-21,"bx":9,"by":-21,"ffx":7,"fbx":-7,"weapon":"greatsword","two":true,"sa":-1,"x":-4,"y":0},
 {"crouch":4,"fx":13,"fy":-29,"bx":9,"by":-21,"ffx":7,"fbx":-7,"weapon":"greatsword","two":true,"sa":-1.3,"x":-3,"y":0},
 {"crouch":4,"fx":1,"fy":-42,"bx":9,"by":-21,"ffx":8,"fbx":-7,"weapon":"greatsword","two":true,"sa":-2.45,"x":-4,"y":0},
 {"crouch":3.5,"fx":1,"fy":-42,"bx":9,"by":-21,"ffx":8,"fbx":-7,"weapon":"greatsword","two":true,"sa":-2.45,"x":-4,"lean":-2,"y":0},
 {"crouch":3,"fx":1,"fy":-42,"bx":9,"by":-21,"ffx":8,"fbx":-7,"weapon":"greatsword","two":true,"sa":-2.45,"x":-4,"lean":-2,"y":0},
 {"crouch":0,"fx":11,"fy":-42,"bx":9,"by":-21,"ffx":10,"fbx":-7,"weapon":"greatsword","two":true,"sa":-1.45,"x":-1,"lean":2,"y":-2},
 {"crouch":3,"fx":18,"fy":-33,"bx":9,"by":-21,"ffx":12,"fbx":-7,"weapon":"greatsword","two":true,"sa":-0.45,"x":0,"y":-1,"lean":4},
 {"crouch":7,"fx":17,"fy":-21,"bx":9,"by":-21,"ffx":11,"fbx":-10,"weapon":"greatsword","two":true,"sa":0.7,"x":0,"y":0,"lean":6,"toeB":true},
 {"crouch":6.65,"fx":17,"fy":-21,"bx":9,"by":-21,"ffx":11,"fbx":-10,"weapon":"greatsword","two":true,"sa":0.7,"x":0,"lean":5.65,"toeB":true,"y":0},
 {"crouch":6.35,"fx":17,"fy":-21,"bx":9,"by":-21,"ffx":11,"fbx":-10,"weapon":"greatsword","two":true,"sa":0.7,"x":0,"lean":5.35,"toeB":true,"y":0},
 {"crouch":6,"fx":17,"fy":-21,"bx":9,"by":-21,"ffx":11,"fbx":-10,"weapon":"greatsword","two":true,"sa":0.7,"x":0,"lean":5,"toeB":true,"y":0},
 {"crouch":5.35,"fx":16.35,"fy":-21.65,"bx":9,"by":-21,"ffx":9.65,"fbx":-9,"weapon":"greatsword","two":true,"sa":0.5,"x":-0.65,"lean":4,"toeB":true,"y":0},
 {"crouch":4.65,"fx":15.65,"fy":-22.35,"bx":9,"by":-21,"ffx":8.35,"fbx":-8,"weapon":"greatsword","two":true,"sa":0.3,"x":-1.35,"lean":3,"toeB":true,"y":0},
 {"crouch":4,"fx":15,"fy":-23,"bx":9,"by":-21,"ffx":7,"fbx":-7,"weapon":"greatsword","two":true,"sa":0.1,"x":-2,"lean":2,"y":0},
 {"crouch":3.5,"fx":13,"fy":-22,"bx":9,"by":-21,"ffx":7,"fbx":-7,"weapon":"greatsword","two":true,"sa":-0.45,"x":-3,"lean":2,"y":0},
 {"crouch":3,"fx":11,"fy":-21,"bx":9,"by":-21,"ffx":7,"fbx":-7,"weapon":"greatsword","two":true,"sa":-1,"x":-4,"lean":2,"y":0}];
POLE[0].fxprog="glaive";GREAT[9].hit="slash";GREAT[15].hit="rise";
const RF={...R0,weapon:"소총",two:true,wg:0,wk:0};
const RIFLE=[{...RF,crouch:3,lean:0,fx:9,fy:-19,sa:0.8,ffx:8,fbx:-7},
 {...RF,crouch:4,lean:1,fx:11,fy:-23,sa:0.25,ffx:9,fbx:-8},
 {...RF,crouch:5,lean:2,fx:13,fy:-26,sa:0,ffx:10,fbx:-8},
 {...RF,crouch:5,lean:-3,fx:9,fy:-27,sa:-0.1,wg:-2,ffx:10,fbx:-8,x:-2},
 {...RF,crouch:5,lean:1,fx:13,fy:-26,sa:0,ffx:10,fbx:-8}];
const BW0={...R0,weapon:"활",wg:0,wk:0};
const BOW=[{...BW0,crouch:3,fx:13,fy:-24,sa:0.3,bx:7,by:-18,ffx:9,fbx:-8},
 {...BW0,crouch:4,fx:14,fy:-25,sa:0.05,bx:5,by:-22,nocked:true,ffx:10,fbx:-8},
 {...BW0,crouch:5,lean:-1,fx:15,fy:-26,sa:0,bx:2,by:-26,nocked:true,pull:true,ffx:11,fbx:-9},
 {...BW0,crouch:5,lean:-2,fx:15,fy:-26,sa:0,bx:-3,by:-26,nocked:true,pull:true,ffx:11,fbx:-9},
 {...BW0,crouch:4,lean:0,fx:14,fy:-25,sa:0.05,bx:-5,by:-24,ffx:10,fbx:-8}];

const LEGK=["ffx","ffy","fbx","fby","knx","kny","kfx","kfy","tnx","tny","tfx","tfy","toeB","toeF"];
const RYK=[3,0,2,4,3,3];
const rl=k=>{const o={},s=RUN_FIXED[k%6];for(const n of LEGK)if(s[n]!==undefined)o[n]=s[n];return o};
const SC0={...R0,weapon:"양날창",two:true,wg:0,wk:0};
// 돌진: 다리는 런지 자세로 고정하고 몸 위치(x)만 크게 미끄러진다. 선딜·후딜 없이 처음부터 돌진한다.
const LUNGE={crouch:9,lean:12,ffx:13,fbx:-12};
const SPEAR_CHARGE=[[-50,0],[-33,2],[-14,4],[5,6],[19,8],[27,8],[30,8]].map(([x,wg],k)=>({...SC0,...LUNGE,x,fx:20,fy:-17,sa:0,wg,dash:k<5,...(k===5?{hit:"thrust"}:{})}));
const GC0={...R0,weapon:"대검",two:true,wg:0,wk:0};
// 대검 돌진(휠윈드): 검을 뒤로 두고 출발 → 검을 옆으로 뻗은 채 두 바퀴 연속으로 돌며 앞으로 미끄러진다
const GSA=[2.9,1.4,0.1,0.1,0.1,0.1,0.1,-0.7,-1.3],GYAW=[0,1.0,2.9,5.2,7.5,9.8,11.9,12.57,12.57];
const GFX=[4,10,14,14,14,14,14,14,12],GFY=[-17,-20,-22,-22,-22,-22,-22,-25,-28],GX=[-50,-43,-31,-15,1,15,25,30,32];
const GREAT_CHARGE=GSA.map((sa,k)=>({...GC0,...LUNGE,x:GX[k],fx:GFX[k],fy:GFY[k],sa,yaw:GYAW[k],dash:k>=1&&k<=6,spin:k>=1&&k<=6}));
// 대시 돌진 (pixelfx dash-strike 방식): 낮은 자세로 한 번 버틴 뒤, 자세는 그대로 몸만 순간 이동하며 파란 잔상이 남고 도착하자마자 공격한다.
const SD0={...SC0,crouch:6,lean:6,fx:21,fy:-20,sa:0,ffx:12,fbx:-11,toeB:true};
const SPEAR_DASH=[{...SD0,x:-50,crouch:8,wg:-6},{...SD0,x:-26,wg:0,ghost:true},{...SD0,x:-1,wg:0,ghost:true},
 {...SD0,x:20,crouch:7,lean:7,wg:8,ghost:true,hit:"thrust"},{...SD0,x:21,crouch:7,lean:6,wg:8},{...SD0,x:20,crouch:5,lean:3,fx:15,fy:-20,wg:2,toeB:false}];
const GD0={...GC0,crouch:8,lean:6,ffx:12,fbx:-11};
const GREAT_DASH=[{...GD0,x:-50,sa:2.9,yaw:0,fx:4,fy:-17},{...GD0,x:-28,sa:1.5,yaw:2.4,fx:8,fy:-17,ghost:true},{...GD0,x:-4,sa:0.1,yaw:4.7,fx:14,fy:-19,ghost:true},
 {...GD0,x:18,crouch:10,lean:9,sa:0.7,yaw:6.28,fx:19,fy:-14,ghost:true,hit:"slash"},{...GD0,x:19,crouch:10,lean:9,sa:0.7,yaw:6.28,fx:19,fy:-14},{...GD0,x:18,crouch:5,lean:3,sa:-0.7,yaw:6.28,fx:13,fy:-21}];
for(const A of [POLE,GREAT,GREAT_CHARGE,SPEAR_CHARGE,SPEAR_DASH,GREAT_DASH])for(const f of A)f.clip=true;
const PRESETS={run:RUN,run_fixed:RUN_FIXED,sword:SWORD,spear:SPEAR,punch:PUNCH,pole:POLE,great:GREAT,gcharge:GREAT_CHARGE,sdash:SPEAR_DASH,gdash:GREAT_DASH,scharge:SPEAR_CHARGE,cleave:CLEAVE,rifle:RIFLE,bow:BOW};
$("preset").onchange=e=>{
  const v=e.target.value;
  if(v==="stand")frames=[{...STAND}];
  else if(v==="ready")frames=[{...READY,weapon:"sword",sa:-0.5}];
  else if(PRESETS[v]){frames=clone(PRESETS[v]);ensureW(frames)}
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
for(const id of ["interp","onion","bones","tint","fx"])$(id).onchange=()=>syncUI();
/* 내보내기 */
function dl(name,url){const a=document.createElement("a");a.href=url;a.download=name;a.click()}
function frameCanvas(p,w,h,ox,oy){const c=document.createElement("canvas");c.width=w;c.height=h;drawPose(c.getContext("2d"),full(p),ox,oy,1,1);return c}
$("png1").onclick=()=>dl(`pose_${cur+1}.png`,frameCanvas(frames[cur],64,64,32,56).toDataURL());
$("sheet").onclick=()=>{const w=64,h=64,c=document.createElement("canvas");c.width=w*frames.length;c.height=h;const x=c.getContext("2d");frames.forEach((f,i)=>x.drawImage(frameCanvas(f,w,h,32,56),i*w,0));dl("character_sheet.png",c.toDataURL())};
function exportJ(){const used={};for(const f of frames)if(f.weapon&&CW[f.weapon])used[f.weapon]=CW[f.weapon];return Object.keys(used).length?J({weapons:used,frames}):J(frames)}
$("json").onclick=()=>{$("ta").value=exportJ();$("ta").select();try{navigator.clipboard.writeText($("ta").value)}catch(e){}};
$("load").onclick=()=>{try{let v=JSON.parse($("ta").value);if(v&&!Array.isArray(v)&&Array.isArray(v.frames)){for(const n in (v.weapons||{})){CW[n]=v.weapons[n];setWeapon(n,CW[n])}saveCW();fillWeapons();v=v.frames}if(Array.isArray(v)&&v.length){frames=v;if(v[0].thick!==undefined){THICK=v[0].thick;$("s_thick").value=THICK;$("s_thick").nextElementSibling.textContent=THICK.toFixed(2)}cur=0;syncUI()}}catch(e){alert("JSON을 읽지 못했습니다")}};
/* 무기 각도 부호 보정: sa>0이 화면에서 위로 가는지 확인 */
(function(){const a=skeleton(full({weapon:"sword",sa:0.8,fx:11,fy:-21})).joints;SGN=1})();
for(const f of frames)f.thick=THICK;
const q=new URLSearchParams(location.search);
if(PRESETS[q.get("p")]){
  frames=clone(PRESETS[q.get("p")]);ensureW(frames);
  if(q.get("p")==="run_fixed"){$("interp").checked=false}
  else for(const f of frames)f.thick=THICK
}
if(q.get("w")&&TPL[q.get("w")]){newWeapon(TPL[q.get("w")]);for(const k of ["two","sa","wg","wk","fx","fy","bx","by","nocked","pull"]){const v=q.get("w_"+k);if(v!==null)frames[cur][k]=(k==="two"||k==="nocked"||k==="pull")?v==="1":+v}}
if(q.get("f"))cur=+q.get("f");if(q.get("ref")){for(const f of frames)f._ref={src:q.get("ref"),x:-190,y:-540,s:1,a:.5}}if(q.get("tint")==="1")$("tint").checked=true;
if(q.get("drag")){for(const d of q.get("drag").split(";")){const [n,xy]=d.split(":"),[x,y]=xy.split(",");applyDrag(n,OX+(+x+.5)*Z,OY+(+y+.5)*Z)}}
syncUI();requestAnimationFrame(loop);

if(q.get("sheet")){
  const n=frames.length,per=+q.get("per")||6,top=+q.get("top")||150,tw=Math.round(cv.width*.3),th=Math.round((cv.height-top)*.3);
  const sh=document.createElement("canvas");sh.width=per*tw;sh.height=Math.ceil(n/per)*th;const sx=sh.getContext("2d");
  $("bones").checked=false;$("onion").checked=false;
  for(let i=0;i<n;i++){cur=i;render();sx.drawImage(cv,0,top,cv.width,cv.height-top,(i%per)*tw,Math.floor(i/per)*th,tw,th);sx.fillStyle="#f55";sx.font="14px monospace";sx.fillText(String(i),(i%per)*tw+4,Math.floor(i/per)*th+14)}
  document.body.innerHTML="";document.body.style.cssText="margin:0;background:#000";document.body.appendChild(sh);
}
