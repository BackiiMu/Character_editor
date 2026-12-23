/* 맨손 용사 — 임시 횡스크롤 로그라이크. 캐릭터와 모션은 Character_editor의 pixelfx 리그/프리셋(game_data.js)을 쓴다. */
(function(){
"use strict";
var PF=PFX,posedParts=PF.posedParts,STAND=PF.STAND,D=GAME_DATA;
var TW={"양날창":"glaive","장창":"pole","대검":"great","소총":"rifle","활":"bow"};
for(var n in TW)PF.setWeapon(n,D.TPL[TW[n]]);
var $=function(id){return document.getElementById(id)};
window.addEventListener("error",function(e){var b=$("err");b.style.display="block";b.textContent=String(e.message)+" @"+e.lineno});

/* ---------- 화면 ---------- */
var VW=320,VH=180,GY=150; // GY: 현재 방의 바닥 y
var cv=$("cv"),cx=cv.getContext("2d");cx.imageSmoothingEnabled=false;
var TAU=Math.PI*2;
function rnd(a,b){return a+Math.random()*(b-a)}
function rint(a,b){return Math.floor(rnd(a,b+1))}
function clamp(v,a,b){return v<a?a:v>b?b:v}
var seed=1;function sr(){seed=(seed*16807)%2147483647;return seed/2147483647}
function rect(x,y,w,h,c,a){if(a!==undefined)cx.globalAlpha=a;cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),w,h);if(a!==undefined)cx.globalAlpha=1}

/* ---------- 포즈 ---------- */
function lerp(a,b,u){return a+(b-a)*u}
function lerpPose(a,b,u){var out=Object.assign({},STAND,a),B=Object.assign({},STAND,b);
  Object.keys(B).forEach(function(k){var v=B[k];if(typeof v==="number"&&typeof out[k]==="number")out[k]=lerp(out[k],v,u);else if(out[k]===undefined&&typeof v==="number")out[k]=v});
  ["hx","hy","lean","crouch"].forEach(function(k){if(B[k]===undefined&&typeof out[k]==="number")out[k]=lerp(out[k],0,u)});
  return out}
var colCache={};
function css(c){var s=colCache[c];if(!s){s=colCache[c]="rgb("+(c&255)+","+((c>>>8)&255)+","+((c>>>16)&255)+")"}return s}
var JUMP=Object.assign({},STAND,{thick:.72,crouch:2,ffx:4,ffy:-9,fbx:-4,fby:-6});
var FALL=Object.assign({},STAND,{thick:.72,crouch:1,ffx:5,ffy:-7,fbx:-5,fby:-10});
var RUNF=D.PRESETS.run_fixed;

/* ---------- 스킬 ---------- */
function F(k){return D.PRESETS[k]}
function mk(base,list){return list.map(function(o){return Object.assign({},base,o)})}
var BASE={crouch:3,fx:11,fy:-21,bx:9,by:-21,ffx:7,fbx:-7};
var RISE=mk(Object.assign({},BASE,{weapon:"장창",two:true,wg:0,wk:0}),[
  {crouch:8,lean:5,fx:12,fy:-20,sa:-.75,ffx:10,fbx:-9,wg:-4},
  {crouch:3,lean:11,fx:19,fy:-26,sa:-.78,ffx:6,ffy:-10,fbx:-4,fby:-6,wg:2},
  {crouch:2,lean:11,fx:19,fy:-27,sa:-.78,ffx:6,ffy:-11,fbx:-4,fby:-7,wg:4},
  {crouch:2,lean:11,fx:19,fy:-27,sa:-.78,ffx:6,ffy:-11,fbx:-4,fby:-7,wg:4},
  {crouch:3,lean:5,fx:14,fy:-24,sa:-.4,ffx:5,ffy:-9,fbx:-5,fby:-8,wg:0}]);
var PLUNGE=mk(Object.assign({},BASE,{weapon:"대검",two:true,wg:0,wk:0}),[
  {crouch:2,lean:-3,fx:5,fy:-38,sa:-2.5,ffx:5,ffy:-8,fbx:-4,fby:-6},
  {crouch:1,lean:3,fx:9,fy:-38,sa:1.45,ffx:4,ffy:-8,fbx:-5,fby:-9,wg:-9},
  {crouch:10,lean:9,fx:14,fy:-12,sa:1.0,ffx:12,fbx:-11,wg:-3}]);
PLUNGE.forEach(function(f){f.clip=true});
/* acts: [시작프레임, 끝프레임, 피해, 넉백] */
var SKILLS=[
 {id:"punch",name:"주먹",tag:"맨손",desc:"맨손 연타. 기본 공격.",fr:F("punch"),fps:18,cd:.12,parts:["handN","handF"],acts:[[1.6,3.6,7,55]],fx:"hit"},
 {id:"sword",name:"검 베기",tag:"검",desc:"검을 꺼내 한 번 벤다.",fr:F("sword"),fps:13,cd:.35,acts:[[1.8,3.6,14,85]],trail:1,fx:"slash"},
 {id:"spear",name:"창 찌르기",tag:"창",desc:"창으로 앞을 길게 찌른다.",fr:F("spear"),fps:11,cd:.5,acts:[[2,4.6,16,100]],fx:"hit"},
 {id:"glaive",name:"양날창 연속 공격",tag:"양날창",desc:"양날창을 돌리며 네 번 벤다.",fr:F("pole"),fps:24,cd:3,acts:[[8.5,12.5,12,60],[15.5,21.5,12,60],[23,27.5,16,90],[31.5,36,14,70]],trail:1,fx:"slash"},
 {id:"great",name:"대검 휘두르기",tag:"대검",desc:"대검으로 내려치고 올려벤다.",fr:F("great"),fps:24,cd:2,acts:[[8,12.6,28,130],[15,18.6,32,150]],trail:1,fx:"slash"},
 {id:"sdash",name:"창 돌진",tag:"창",desc:"낮게 버틴 뒤 순식간에 돌진하며 찌른다.",fr:F("sdash"),fps:12,cd:3,acts:[[1.2,5,22,130]],move:1,ghost:1,iframes:1,fx:"hit"},
 {id:"gdash",name:"대검 회전 돌진",tag:"대검",desc:"검을 뒤로 둔 채 달려 한 바퀴 돌며 벤다.",fr:F("gdash"),fps:13,cd:4,acts:[[1.5,5.3,26,150]],move:1,ghost:1,iframes:1,trail:1,fx:"slash"},
 {id:"rise",name:"비상 돌진",tag:"장창",desc:"대각선 위로 창을 내밀고 날아오른다.",fr:RISE,fps:12,cd:3,acts:[[.8,4.6,22,120]],fly:{from:1,to:4,vx:215,vy:-205},iframes:1,fx:"hit"},
 {id:"plunge",name:"내려찍기",tag:"공중 전용 · 대검",desc:"공중에서만 쓸 수 있다. 내리꽂아 충격파를 일으킨다.",fr:PLUNGE,fps:12,cd:3,air:1,plunge:1},
 {id:"bow",name:"활 쏘기",tag:"활",desc:"활을 꺼내 화살을 쏜다.",fr:F("bow"),fps:10,cd:.6,shoot:[{at:3.6,kind:"arrow"}]},
 {id:"rifle",name:"총 쏘기",tag:"소총",desc:"소총을 꺼내 한 발 쏜다.",fr:F("rifle"),fps:10,cd:.5,shoot:[{at:2.9,kind:"bullet"}]}
];
var SKBY={};SKILLS.forEach(function(s){SKBY[s.id]=s});
var KEYS=["KeyQ","KeyW","KeyE","KeyR","KeyA","KeyS","KeyD","KeyF","KeyZ","KeyX"];
var KLAB=["Q","W","E","R","A","S","D","F","Z","X"];
var DEF_SLOTS=["glaive","sdash","bow","rifle","gdash","rise","plunge","sword","great","punch"];
var QS=new URLSearchParams(location.search);
/* 기억(스킬) 소유: 처음엔 주먹뿐이고, 마을의 유물을 만져 하나씩 얻는다. 테스트용 파라미터는 전부 연다. */
var ALLOWALL=!!(QS.get("all")||QS.get("demo")||QS.get("run")||QS.get("keys")||QS.get("sim")||QS.get("dump"));
var owned={punch:true};
try{if(!QS.get("fresh")){var ow=JSON.parse(localStorage.getItem("cg_owned")||"null");if(ow)owned=ow}}catch(e){}
owned.punch=true;
if(ALLOWALL)SKILLS.forEach(function(s){owned[s.id]=true});
function saveOwned(){if(ALLOWALL)return;try{localStorage.setItem("cg_owned",JSON.stringify(owned))}catch(e){}}
function defSlots(){return DEF_SLOTS.map(function(s){return owned[s]?s:null})}
var slots=defSlots();
try{if(!QS.get("fresh")){var sv=JSON.parse(localStorage.getItem("cg_slots")||"null");if(sv&&sv.length===10)slots=sv.map(function(s){return SKBY[s]&&owned[s]?s:null})}}catch(e){}
if(!slots[9]&&owned.punch&&slots.indexOf("punch")<0)slots[9]="punch";
function saveSlots(){try{localStorage.setItem("cg_slots",JSON.stringify(slots))}catch(e){}}

/* ---------- 세계 ---------- */
var P={w:10,h:34,x:60,y:GY,vx:0,vy:0,dir:1,on:true,jumps:2,hp:100,max:100,inv:0,sk:null,run:0,anim:0,hurt:0,down:false};
var cam=0,camX=0,camY=0,snapCam=1,FL=null,world=null,enemies=[],proj=[],parts=[],pops=[],ghosts=[],trail=[],cd={},shake=0,hitstop=0,fade=0,dead=0;
var mode="town";
var keys={};

var ROOMNAME={start:"입구 홀",combat:"던전",boss:"보스 방",treasure:"보물 방",rest:"쉼터"};
function solidAtPx(px,py){var t=world.tile(Math.floor(px/8),Math.floor(py/8));return t===1||(t===4&&world.locked)}
function setWorld(w){world=w;GY=w.floor;enemies=[];proj=[];parts=[];pops=[];ghosts=[];trail=[];waves=[];flash=null;snapCam=1}
function enterTown(){mode="town";FL=null;var w=GM.buildRoom(GM.townRoom());w.kind="town";w.gate={x:w.W-110};w.relics=RELICS;setWorld(w);
  P.x=70;P.y=w.floor;P.vx=P.vy=0;P.on=true;P.hp=P.max;P.sk=null;P.inv=0;$("loc").textContent="마을";drawMM()}
function startRun(){var sd=Q.get("seed");FL=GM.makeFloor(sd?+sd:(Date.now()%900000)+1);FL.rooms.forEach(function(r){r.visited=false;r.cleared=false;r.built=null;r.used={}});enterRoom(FL.start,null)}
function enterRoom(room,from){
  mode="dungeon";if(!room.built)room.built=GM.buildRoom(room);var w=room.built;w.kind="dungeon";setWorld(w);room.visited=true;
  var rf=w.floor;P.sk=null;P.inv=1;P.on=false;
  if(from==="U"&&w.doorX.U===undefined)from=null;if(from==="D"&&w.doorX.D===undefined)from=null;
  if(from==="L"){P.x=26;P.y=rf;P.vx=0;P.vy=0}else if(from==="R"){P.x=w.W-26;P.y=rf;P.vx=0;P.vy=0}
  else if(from==="D"){P.x=w.doorX.D*8+4;P.y=rf+12;P.vx=0;P.vy=-300}
  else if(from==="U"){P.x=w.doorX.U*8+4;P.y=64;P.vx=0;P.vy=40}
  else{P.x=60;P.y=rf;P.vx=0;P.vy=0}
  w.locked=false;
  if((room.type==="combat"||room.type==="boss")&&!room.cleared){
    w.spawns.forEach(function(sp){enemies.push(mkEnemy(sp.t,sp.x,sp.y))});w.locked=enemies.length>0;if(!w.locked)room.cleared=true}
  $("loc").textContent=(FL?"1층 · ":"")+(ROOMNAME[room.type]||"");drawMM();
  if(w.locked)toast(room.type==="boss"?"보스가 나타났다!":"적을 모두 처치하면 문이 열립니다")}
/* 방 틀 시험: ?tpl=C01[&mirror=1][&on=o1,o2]  (rooms/rooms_bundle.js 필요) */
function enterTemplate(id,mirror,on){
  var tpl=null;(window.ROOM_TEMPLATES||[]).forEach(function(t){if(t.id===id)tpl=t});if(!tpl){toast("없는 방 틀 "+id);return}
  mode="dungeon";var w=GM.fromTemplate(tpl,{mirror:mirror,on:on});w.kind="dungeon";setWorld(w);
  P.x=w.entry.x;P.y=w.entry.y;P.vx=P.vy=0;P.on=false;P.sk=null;P.inv=1;P.hp=P.max;
  w.spawns.forEach(function(sp){var e=mkEnemy(sp.t,sp.x,sp.y);if(sp.elite){e.hp=e.max=e.hp*3;e.w*=1.25;e.h*=1.25}enemies.push(e)});
  $("loc").textContent="틀 시험 · "+tpl.id+" "+tpl.name+(w.mirrored?" (반전)":"")}
function mkEnemy(t,x,y){
  var yy=y===undefined?GY:y,e={t:t,x:x,y:yy,sx:x,sy:yy,vx:0,vy:0,dir:-1,on:false,hp:30,max:30,w:14,h:10,tm:rnd(.4,1.2),hurt:0,cth:0,anim:rnd(0,6),dead:0,atk:0};
  if(t==="slime"){e.hp=e.max=34}
  if(t==="bat"){e.hp=e.max=20;e.w=12;e.h=8;e.fly=1;e.ph=rnd(0,6)}
  if(t==="skel"){e.hp=e.max=50;e.w=9;e.h=22}
  if(t==="boss"){e.hp=e.max=700;e.w=46;e.h=34;e.hops=0}
  return e}
function go(dir){
  var o=world.room,nx=o.doors[dir];if(!nx)return;fade=.6;
  var from={R:"L",L:"R",U:"D",D:"U"}[dir],vx=P.vx,vy=P.vy;enterRoom(nx,from);
  if(from==="D")P.vy=-300;if(from==="U")P.vy=Math.max(40,vy)}
function checkDoors(){
  if(winOpen||dead||world.locked||mode!=="dungeon")return;
  var o=world.room,d=o.doors,W=world.W;
  if(d.R&&P.x>=W-22)go("R");
  else if(d.L&&P.x<=22)go("L");
  else if(d.U&&P.y-P.h<6&&Math.abs(P.x-(world.doorX.U*8+4))<16)go("U");
  else if(d.D&&P.y>world.H+4)go("D")}
function updateCam(dt){
  var tx=clamp(P.x-VW/2,0,Math.max(0,world.W-VW)),ty=clamp(P.y-112,0,Math.max(0,world.H-VH));
  if(snapCam){camX=tx;camY=ty;snapCam=0}else{var k=Math.min(1,dt*9);camX+=(tx-camX)*k;camY+=(ty-camY)*k}}
/* 미니맵 */
var mmc=$("mm").getContext("2d");
function drawMM(){
  mmc.clearRect(0,0,150,72);if(!FL){return}
  var CW=24,CH=16;mmc.fillStyle="rgba(10,8,18,.7)";mmc.fillRect(0,0,150,72);
  var col={start:"#5ab87a",combat:"#8a8aa8",boss:"#e0405a",treasure:"#e8c14a",rest:"#4aa8e8"};
  function pos(o){return{x:3+o.gx*CW,y:3+o.gy*CH,w:CW-6,h:CH-5}}
  FL.rooms.forEach(function(o){
    var show=o.visited;if(!show)for(var k in o.doors)if(o.doors[k].visited)show=true;if(!show)return;
    var p=pos(o);
    for(var k in o.doors){var n=o.doors[k];if(!(o.visited||n.visited))continue;mmc.fillStyle="#6a6088";
      var q=pos(n);mmc.fillRect(Math.round((p.x+p.w/2+q.x+q.w/2)/2)-1,Math.round((p.y+p.h/2+q.y+q.h/2)/2)-1,2,2)}
    mmc.fillStyle=o.visited?col[o.type]:"#3a3450";mmc.fillRect(p.x,p.y,p.w,p.h);
    if(world&&world.room===o){mmc.strokeStyle="#fff";mmc.lineWidth=1;mmc.strokeRect(p.x-.5,p.y-.5,p.w+1,p.h+1)}
    if(!o.visited){mmc.fillStyle="#9a90b8";mmc.fillRect(p.x+p.w/2-1,p.y+p.h/2-1,2,2)}})}

/* ---------- 입력 ---------- */
var winOpen=false;
window.addEventListener("keydown",function(e){
  if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space"].indexOf(e.code)>=0)e.preventDefault();
  if(e.code==="KeyK"&&!e.repeat){toggleWin();return}
  if(winOpen){if(e.code==="Escape")toggleWin();return}
  keys[e.code]=1;
  if(e.code==="Space"&&!e.repeat)tryJump();
  if(e.code==="ArrowUp"&&!e.repeat)tryPortal();
});
window.addEventListener("keyup",function(e){keys[e.code]=0});
window.addEventListener("blur",function(){keys={}});
function tryJump(){
  if(P.sk&&!P.sk.canJump)return;
  if(keys.ArrowDown&&P.on&&standingOnPlat()){P.y+=2;P.on=false;P.dropT=.25;return}
  if(P.jumps>0){P.vy=-245;P.jumps--;P.on=false;puff(P.x,P.y,P.jumps===0?6:4,"#cfc6ee")}
}
function standingOnPlat(){return world.tile(Math.floor((P.x)/8),Math.floor((P.y+1)/8))===2}
function tryPortal(){
  if(winOpen||P.sk)return;
  if(mode==="town"){
    for(var ri=0;ri<RELICS.length;ri++){var rl=RELICS[ri];if(Math.abs(P.x-rl.x)<14){if(owned[rl.id])toast("이미 읽은 기억입니다");else acquire(rl);return}}
    if(Math.abs(P.x-world.gate.x)<22){fade=1;setTimeout(startRun,180);return}}
  if(mode==="dungeon"){
    var o=world.room;
    if(o.type==="boss"&&o.cleared&&Math.abs(P.x-world.W/2)<22){toast("던전을 돌파했다! 마을로 돌아갑니다");fade=1;setTimeout(enterTown,500);return}
    for(var i=0;i<world.props.length;i++){var pr=world.props[i];if(Math.abs(P.x-pr.x)<20&&!(o.used&&o.used[i])){o.used=o.used||{};o.used[i]=1;
      if(pr.k==="chest"){P.max+=10;P.hp=Math.min(P.max,P.hp+20);toast("보물 상자: 최대 체력 +10 (임시 보상)");sparkN(pr.x,pr.y-8,16,"#ffd23a",110)}
      else{P.hp=P.max;toast("쉼터의 샘: 체력을 모두 회복했다");sparkN(pr.x,pr.y-10,14,"#7ad0ff",90)}
      return}}
  }}
var toastT=0;
function toast(s){var m=$("msg");m.textContent=s;m.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(function(){m.style.opacity=0},1400)}

/* ---------- 마을 유물: 만지면 기억이 흘러들어 그 기술이 나가고 스킬창에 들어온다 ---------- */
var RELICS=[
 {id:"sword",who:"이름 모를 병사",item:"검",x:112},{id:"spear",who:"수비대원",item:"창",x:154},
 {id:"glaive",who:"문지기",item:"양날창",x:196},{id:"great",who:"대장장이",item:"대검",x:238},
 {id:"bow",who:"사냥꾼",item:"활",x:280},{id:"rifle",who:"경비병",item:"총",x:322},
 {id:"sdash",who:"기사",item:"투구",x:364},{id:"gdash",who:"용병",item:"방패",x:406},
 {id:"rise",who:"깃발수",item:"깃대",x:448},{id:"plunge",who:"인부",item:"망치",x:490}];
var acqT=0;
function acquire(r){
  var sk=SKBY[r.id],ry=world.floor;
  owned[r.id]=true;saveOwned();
  var t=-1;if(sk.basic&&!slots[9])t=9;else for(var i=0;i<9;i++)if(!slots[i]){t=i;break}
  if(t>=0){slots[t]=r.id;saveSlots()}
  refreshHud();
  if(t>=0&&slotEls[t]){var el=slotEls[t].root;el.classList.remove("got");void el.offsetWidth;el.classList.add("got")}
  // 연출: 섬광, 정지, 기억이 몸으로 흘러듦, 그 기술이 곧바로 나간다
  P.dir=r.x>=P.x?1:-1;P.vx=0;cd[r.id]=0;
  if(sk.air){P.on=false;P.y-=26;P.vy=0}
  var f=$("flash");f.style.transition="none";f.style.opacity=.85;void f.offsetWidth;f.style.transition="opacity .8s ease-out";f.style.opacity=0;
  hitstop=.12;shake=5;
  for(var k=0;k<18;k++){var a=rnd(0,TAU),sp=rnd(20,70),tx=P.x-r.x,ty=(P.y-22)-(ry-14);
    parts.push({x:r.x+Math.cos(a)*6,y:ry-14+Math.sin(a)*6,vx:tx*2+rnd(-20,20),vy:ty*2+rnd(-20,20)-20,l:rnd(.3,.55),t:0,c:k%3?"#bfe8ff":"#fff",g:0,s:2})}
  sparkN(r.x,ry-14,14,"#9ad0ff",110);puffRing(r.x,ry);
  startSkillId(r.id,t>=0?t:0,true);
  var a2=$("acq");a2.innerHTML="<small>기억을 읽었다</small><b>"+sk.name+"</b><span>"+r.who+"의 "+r.item+" · "+sk.tag+"</span><i>"+(t>=0?KLAB[t]+" 키에 등록됨":"스킬창(K)에서 배치하세요")+"</i>";
  a2.className="show";clearTimeout(acqT);acqT=setTimeout(function(){a2.className=""},3200)}
function relicArt(id,x,y){
  if(id==="sword"){rect(x,y-12,2,12,"#b8bcd0");rect(x,y-12,1,12,"#e8ecff");rect(x-5,y-14,12,2,"#caa050");rect(x,y-22,2,8,"#6a4a30");rect(x-1,y-24,4,2,"#caa050");rect(x,y-6,2,5,"#7a1020")}
  else if(id==="spear"){rect(x,y-32,1,32,"#7a5a38");rect(x-1,y-38,3,3,"#d0d4e8");rect(x,y-41,1,3,"#d0d4e8");rect(x-1,y-32,3,2,"#8a1c30")}
  else if(id==="glaive"){rect(x,y-30,1,30,"#6a6e88");rect(x-3,y-34,7,4,"#c8ccdc");rect(x-1,y-38,3,4,"#e8ecff");rect(x-3,y-10,7,3,"#c8ccdc");rect(x,y-14,1,4,"#8a1c30")}
  else if(id==="great"){rect(x-2,y-34,5,28,"#b8bcd0");rect(x-1,y-34,1,28,"#e8ecff");rect(x-1,y-38,3,4,"#b8bcd0");rect(x-8,y-6,17,3,"#caa050");rect(x-1,y-3,3,3,"#6a4a30");rect(x-2,y-20,2,8,"#7a1020")}
  else if(id==="bow"){for(var i=-11;i<=11;i++)rect(x+Math.round(5-i*i/24),y-14+i,1,1,"#8a6a3a");rect(x,y-25,1,23,"#d8d0b8");rect(x+2,y-8,2,1,"#7a1020")}
  else if(id==="rifle"){for(var j=0;j<26;j++){var ox=x+Math.round(j*.3);if(j<9){rect(ox,y-j,2,1,"#6a4a30")}else rect(ox,y-j,1,1,"#7a7e98")}rect(x+7,y-26,1,2,"#c8ccdc")}
  else if(id==="sdash"){rect(x-4,y-8,8,2,"#6a6e88");rect(x-5,y-6,10,5,"#8a8ea8");rect(x-4,y-3,8,1,"#10101a");rect(x-5,y-1,10,1,"#5a5e78");rect(x-3,y-7,2,2,"#7a1020")}
  else if(id==="gdash"){rect(x-4,y-15,9,11,"#36508a");rect(x-3,y-16,7,1,"#36508a");rect(x-3,y-4,7,1,"#36508a");rect(x-1,y-11,3,3,"#b8a060");rect(x-4,y-8,3,1,"#7a1020");rect(x+3,y-14,1,9,"#6a88c8")}
  else if(id==="rise"){rect(x,y-34,1,34,"#5a4030");rect(x+1,y-33,9,2,"#7a1830");rect(x+1,y-31,8,6,"#8a2038");rect(x+1,y-25,6,3,"#7a1830");rect(x+1,y-22,3,2,"#5a1020");rect(x-1,y-36,3,2,"#caa050")}
  else if(id==="plunge"){rect(x,y-22,2,22,"#6a4a30");rect(x-6,y-28,14,7,"#6a6e88");rect(x-6,y-28,14,2,"#9a9eb8");rect(x-3,y-23,2,2,"#7a1020")}}
function drawRelics(){
  var fl=world.floor,tm=performance.now()*.004;
  RELICS.forEach(function(r){
    var own=!!owned[r.id],x=r.x;
    if(x<camX-30||x>camX+VW+30)return;
    if(!own){rect(x-9,fl-34,18,34,"#9ad0ff",.05+.04*Math.sin(tm+r.x));rect(x-5,fl-30,10,30,"#bfe8ff",.05+.04*Math.sin(tm*1.3+r.x))}
    cx.globalAlpha=own?.4:1;relicArt(r.id,x,fl);cx.globalAlpha=1;
    if(!own){for(var k=0;k<4;k++){var a=tm*.7+k*1.7+r.x;rect(x+Math.sin(a)*7,fl-18-((tm*5+k*9+r.x)%26),1,1,k%2?"#bfe8ff":"#fff",.85)}
      if(Math.abs(P.x-x)<14)text("UP",x-4,fl-48,"#fff")}})}
/* ---------- 스킬 실행 ---------- */
function startSkill(i){var id=slots[i];if(!id)return false;return startSkillId(id,i,false)}
function startSkillId(id,i,force){
  var sk=SKBY[id];
  if(!force&&(cd[id]||0)>0)return false;
  if(!force&&sk.air&&P.on){toast("공중에서만 쓸 수 있습니다");cd[id]=.25;return false}
  var s={d:sk,t:0,x0:sk.fr[0].x||0,prevX:sk.fr[0].x||0,hit:[],shot:{},phase:0,pt:0,canJump:false};
  P.sk=s;cd[id]=sk.cd+sk.fr.length/sk.fps*(sk.plunge?0:1);s.slot=i;
  if(!sk.fly&&!sk.plunge){/* 공중 사용 시 약간 부양 유지 */}
  if(sk.ghost)ghostBurst();
  return true}
function skillPose(s){
  var sk=s.d,fr=sk.fr,n=fr.length,t=Math.min(s.t,n-1),i=Math.floor(t),u=t-i;if(i>=n-1){i=n-1;u=0}
  var a=fr[i],b=fr[Math.min(i+1,n-1)];
  var p=lerpPose(a,b,u);p.thick=.72;p.clip=!!a.clip&&P.on;
  if(!sk.move){var ox=(p.x||0)-s.x0;p.x=ox}else p.x=0;
  p.y=0;return p}
function poseOf(){
  if(P.sk)return skillPose(P.sk);
  var p;
  if(!P.on)p=P.vy<0?JUMP:FALL;
  else if(Math.abs(P.vx)>8){p=Object.assign({},STAND,RUNF[Math.floor(P.run)%6],{thick:.72})}
  else{p=Object.assign({},STAND,{thick:.72});p.crouch=.4+.5*Math.sin(P.anim*2.4)}
  p.x=0;p.y=0;return p}
function pixels(p){ // 월드 좌표 파츠 목록
  var pp=posedParts(p),out=[];
  for(var k=0;k<pp.length;k++){var q=pp[k];out.push({name:q.name,z:q.z,n:q.n,xs:q.xs,ys:q.ys,c:q.color})}
  out.sort(function(a,b){return a.z-b.z});return out}
function drawPix(list,ox,oy,dir,alpha,tint){
  cx.globalAlpha=alpha;
  for(var k=0;k<list.length;k++){var q=list[k];
    for(var i=0;i<q.n;i++){cx.fillStyle=tint||css(q.c[i]);cx.fillRect(Math.round(ox+dir*q.xs[i]-(dir<0?1:0)),Math.round(oy+q.ys[i]),1,1)}}
  cx.globalAlpha=1}

function weaponPts(list,sk){
  var names=sk.parts||["weapon","offWeapon"],pts=[];
  for(var k=0;k<list.length;k++){var q=list[k];if(names.indexOf(q.name)<0)continue;
    for(var i=0;i<q.n;i++)pts.push(P.x+P.dir*q.xs[i],P.y+q.ys[i])}
  return pts}
function hitTest(pts,e){
  var x0=e.x-e.w/2-1,x1=e.x+e.w/2+1,y0=e.y-e.h-1,y1=e.y+1;
  for(var i=0;i<pts.length;i+=2)if(pts[i]>=x0&&pts[i]<=x1&&pts[i+1]>=y0&&pts[i+1]<=y1)return true;
  return false}

function updateSkill(dt){
  var s=P.sk,sk=s.d,n=sk.fr.length;
  if(sk.plunge)return updatePlunge(dt,s);
  var tp=s.t;s.t+=dt*sk.fps;
  // 이동 (돌진은 실제 위치가 움직인다)
  if(sk.move){var f0=sk.fr,x=function(t){var i=Math.min(Math.floor(t),n-1),u=t-i;if(i>=n-1)return f0[n-1].x||0;return lerp(f0[i].x||0,f0[i+1].x||0,u)};
    var dx=(x(Math.min(s.t,n-1))-x(Math.min(tp,n-1)))*P.dir;moveX(dx);P.vx=0;P.vy=0}
  else if(sk.fly){var fl=sk.fly;if(s.t>=fl.from&&s.t<fl.to){P.vx=P.dir*fl.vx;P.vy=fl.vy;P.on=false}else if(s.t>=fl.to&&tp<fl.to){P.vx*=.3;P.vy=-30}else if(s.t<fl.from){P.vx=0;P.vy=0}}
  else{P.vx*=.8}
  if(sk.iframes)P.inv=Math.max(P.inv,.05);
  if(sk.ghost&&Math.floor(s.t)!==Math.floor(tp))ghostBurst();
  // 공격 판정
  if(sk.acts){var pose=skillPose(s),list=pixels(pose),pts=weaponPts(list,sk);
    for(var w=0;w<sk.acts.length;w++){var a=sk.acts[w];if(s.t<a[0]||s.t>a[1])continue;
      s.hit[w]=s.hit[w]||[];
      for(var j=0;j<enemies.length;j++){var e=enemies[j];if(e.dead||s.hit[w].indexOf(e)>=0)continue;
        if(hitTest(pts,e)){s.hit[w].push(e);hurtEnemy(e,a[2],a[3],sk)}}}
    if(sk.trail)pushTrail(pts)}
  // 발사체
  if(sk.shoot){for(var q=0;q<sk.shoot.length;q++){var sh=sk.shoot[q];if(!s.shot[q]&&s.t>=sh.at){s.shot[q]=1;fire(sh.kind,s)}}}
  if(s.t>=n+(sk.shoot?.4:0)){endSkill()}
}
function endSkill(){P.sk=null;trail.length=0}
function fire(kind,s){
  var pose=skillPose(s),list=pixels(pose),best=null;
  for(var k=0;k<list.length;k++){var q=list[k];if(q.name!=="weapon")continue;for(var i=0;i<q.n;i++){if(!best||q.xs[i]>best.x)best={x:q.xs[i],y:q.ys[i]}}}
  var sx=P.x+P.dir*(best?best.x:20),sy=P.y+(best?best.y:-22);
  if(kind==="arrow"){proj.push({k:"arrow",x:sx,y:sy,vx:P.dir*330,vy:-8,dir:P.dir,dmg:18,kb:90,life:1.4});sparkN(sx,sy,4,"#e8d6a0",40)}
  else{proj.push({k:"bullet",x:sx,y:sy,vx:P.dir*520,vy:0,dir:P.dir,dmg:14,kb:60,life:.9});sparkN(sx,sy,10,"#ffe27a",90);flash={x:sx,y:sy,t:.07,dir:P.dir};shake=Math.max(shake,1.5);P.vx-=P.dir*25}
}
var flash=null;
/* 내려찍기 */
function updatePlunge(dt,s){
  var sk=s.d;s.pt+=dt;
  if(s.phase===0){P.vx=0;P.vy=0;s.t=0;if(s.pt>.13){s.phase=1;s.pt=0;P.vy=380;P.inv=Math.max(P.inv,.2)}}
  else if(s.phase===1){s.t=1;P.vx=0;P.vy=Math.min(P.vy+900*dt,520);P.inv=Math.max(P.inv,.05);
    var pts=weaponPts(pixels(skillPose(s)),sk);
    for(var j=0;j<enemies.length;j++){var e=enemies[j];if(e.dead||(s.hit[0]||[]).indexOf(e)>=0)continue;
      if(hitTest(pts,e)){(s.hit[0]=s.hit[0]||[]).push(e);hurtEnemy(e,22,60,sk,true)}}
    trailPush();
    if(P.on){s.phase=2;s.pt=0;s.t=2;impact(s)}}
  else{s.t=2;P.vx=0;if(s.pt>.28)endSkill()}
}
var gtk=0;function trailPush(){if(++gtk%4===0)ghostOne(.3)}
function impact(s){
  shake=7;hitstop=.08;puffRing(P.x,P.y);
  for(var j=0;j<enemies.length;j++){var e=enemies[j];if(e.dead)continue;var d=Math.abs(e.x-P.x);if(d<62&&e.on)hurtEnemy(e,36,170,SKBY.plunge,true)}
  waves.push({x:P.x,y:P.y,r:4,t:0})}
var waves=[];

/* ---------- 효과 ---------- */
function sparkN(x,y,n,c,sp){for(var i=0;i<n;i++){var a=rnd(0,TAU),v=rnd(.3,1)*sp;parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-10,l:rnd(.15,.4),t:0,c:c,g:200})}}
function puff(x,y,n,c){for(var i=0;i<n;i++)parts.push({x:x+rnd(-4,4),y:y-1,vx:rnd(-25,25),vy:rnd(-22,-4),l:rnd(.2,.4),t:0,c:c,g:30,s:2})}
function puffRing(x,y){for(var i=0;i<26;i++){var d=i<13?-1:1,v=rnd(40,130);parts.push({x:x,y:y-1,vx:d*v,vy:rnd(-30,-4),l:rnd(.25,.55),t:0,c:i%3?"#8b7aa8":"#d8d0f0",g:60,s:2})}}
function pushTrail(pts){trail.push({pts:pts.slice(),t:0});if(trail.length>5)trail.shift()}
function ghostOne(a){var p=poseOf(),list=pixels(p);ghosts.push({l:list,x:P.x,y:P.y,dir:P.dir,t:0,a:a||.5})}
function ghostBurst(){ghostOne(.4)}
function pop(x,y,txt,c){pops.push({x:x,y:y,s:String(txt),c:c,t:0})}

function hurtEnemy(e,dmg,kb,sk,noStop){
  var crit=Math.random()<.12;if(crit)dmg=Math.round(dmg*1.6);
  dmg=Math.round(dmg*rnd(.92,1.08));e.hp-=dmg;e.hurt=.12;
  var dir=(e.x>=P.x)?1:-1;
  if(e.t!=="boss"){e.vx=dir*kb*(crit?1.2:1);if(!e.fly&&e.on)e.vy=-60}
  else e.vx+=dir*kb*.1;
  pop(e.x,e.y-e.h-4,dmg,crit?"#ffd23a":"#fff");
  var c=sk&&sk.fx==="slash"?"#bfe4ff":"#ffd9a0";sparkN(e.x,e.y-e.h/2,crit?14:8,c,110);
  if(!noStop)hitstop=Math.max(hitstop,crit?.07:.04);
  shake=Math.max(shake,crit?3:1.5);
  if(e.hp<=0){e.dead=.3;sparkN(e.x,e.y-e.h/2,e.t==="boss"?60:16,e.t==="slime"||e.t==="boss"?"#7be07a":e.t==="bat"?"#a46ae0":"#e8e4d0",140)}
}
function hurtPlayer(d,from){
  if(P.inv>0||dead)return;P.hp-=d;P.inv=1;P.hurt=.25;P.vx=(P.x>=from?1:-1)*90;if(P.on)P.vy=-110;P.on=false;
  shake=4;hitstop=.05;pop(P.x,P.y-40,d,"#ff6a6a");sparkN(P.x,P.y-20,10,"#ff6a6a",90);
  if(P.sk&&!P.sk.d.iframes){endSkill()}
  if(P.hp<=0){P.hp=0;dead=1.6;fade=1}
}

/* ---------- 물리 ---------- */
function blockedX(b,nx){var hw=b.w/2,edge=nx+(nx>b.x?hw:-hw);for(var py=b.y-b.h+1;py<=b.y-1+7;py+=8){if(solidAtPx(edge,Math.min(py,b.y-1)))return true}return false}
function moveX(dx){var st=dx>0?1:-1,n=Math.abs(dx);while(n>0){var d=Math.min(1,n)*st;if(blockedX(P,P.x+d))break;P.x+=d;n-=1}}
/* 타일 충돌 이동: b.x 중심, b.y 발, 키 b.h, 폭 b.w */
function moveBody(b,dt,g){
  var hw=b.w/2,T=8;b.hitWall=0;
  var nx=b.x+b.vx*dt;
  if(b.vx!==0){var dir=b.vx>0?1:-1,edge=nx+dir*hw;
    for(var py=b.y-b.h+1;py<=b.y-1+7;py+=8){if(solidAtPx(edge,Math.min(py,b.y-1))){nx=dir>0?Math.floor(edge/T)*T-hw-.01:(Math.floor(edge/T)+1)*T+hw+.01;b.vx=0;b.hitWall=1;break}}}
  b.x=nx;
  b.vy+=g*dt;var ny=b.y+b.vy*dt,landed=false;
  var x0=Math.floor((b.x-hw+1)/T),x1=Math.floor((b.x+hw-1)/T);
  if(b.vy>=0){
    var best=1e9;
    for(var row=Math.floor(b.y/T);row<=Math.floor(ny/T);row++){var top=row*T;
      for(var c=x0;c<=x1;c++){var t=world.tile(c,row);
        if((t===1||(t===4&&world.locked)||(t===2&&!(b.dropT>0)))&&b.y<=top+1&&ny>=top&&top<best)best=top}}
    if(best<1e9){ny=best;landed=true;b.vy=0}
  }else{
    var hr=Math.floor((ny-b.h)/T);
    for(var c2=x0;c2<=x1;c2++){var t2=world.tile(c2,hr);if(t2===1||(t2===4&&world.locked)){ny=(hr+1)*T+b.h;b.vy=0;break}}}
  b.y=ny;b.on=landed;return landed}
function physics(dt){
  if(P.dropT>0)P.dropT-=dt;
  var s=P.sk,g=(s&&(s.d.move||s.d.fly&&s.t>=s.d.fly.from&&s.t<s.d.fly.to||s.d.plunge&&s.phase===0))?0:760;
  var wasOn=P.on,vy0=P.vy;
  if(s&&s.d.move){var sy=P.vy;P.vy=0}
  moveBody(P,dt,g);
  if(P.vy>480&&!(s&&s.d.plunge))P.vy=480;
  if(P.on&&!wasOn){if(vy0>120)puff(P.x,P.y,5,"#9a8fb8");P.jumps=2}
  // 가시
  var tr=Math.floor((P.y-1)/8),tc0=Math.floor((P.x-4)/8),tc1=Math.floor((P.x+4)/8);
  for(var c=tc0;c<=tc1;c++)if(world.tile(c,tr)===3){hurtPlayer(10,P.x+(P.dir>0?-1:1));if(P.inv>0){P.vy=-170;P.on=false}break}
  P.x=clamp(P.x,12,world.W-12)}
function update(dt){
  P.anim+=dt;
  if(P.inv>0)P.inv-=dt;if(P.hurt>0)P.hurt-=dt;
  for(var k in cd)if(cd[k]>0)cd[k]-=dt;
  if(dead>0){dead-=dt;if(dead<=0){dead=0;enterTown();fade=1;toast("쓰러졌다… 마을로 돌아왔습니다")}return}
  // 입력
  var mx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
  if(!P.sk){
    if(mx){P.dir=mx;P.vx=mx*86;P.run+=dt*(P.on?12:0)}else{P.vx*=P.on?.6:.96;if(Math.abs(P.vx)<4)P.vx=0}
    for(var i=0;i<10;i++){if(keys[KEYS[i]]&&startSkill(i))break}
  }else{updateSkill(dt)}
  physics(dt);
  // 적
  updateEnemies(dt);
  for(var q=0;q<proj.length;q++){var a=proj[q];a.x+=a.vx*dt;a.y+=a.vy*dt;if(a.k==="arrow"){a.vy+=26*dt}a.life-=dt;
    for(var j=0;j<enemies.length;j++){var e=enemies[j];if(e.dead||a.life<=0)continue;
      if(a.x>e.x-e.w/2-2&&a.x<e.x+e.w/2+2&&a.y>e.y-e.h-2&&a.y<e.y+2){hurtEnemy(e,a.dmg,a.kb,{fx:"hit"});a.life=0;if(a.k==="bullet")sparkN(a.x,a.y,6,"#ffe27a",70)}}
    if(a.x<0||a.x>world.W||solidAtPx(a.x,a.y)){if(a.life>0)sparkN(a.x,a.y,4,a.k==='arrow'?'#c8a868':'#ffe27a',50);a.life=0}}
  proj=proj.filter(function(a){return a.life>0});
  parts.forEach(function(p){p.t+=dt;p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt});parts=parts.filter(function(p){return p.t<p.l});
  pops.forEach(function(p){p.t+=dt;p.y-=14*dt});pops=pops.filter(function(p){return p.t<.8});
  ghosts.forEach(function(g){g.t+=dt});ghosts=ghosts.filter(function(g){return g.t<.22});
  trail.forEach(function(t){t.t+=dt});
  waves.forEach(function(w){w.t+=dt;w.r+=190*dt});waves=waves.filter(function(w){return w.t<.3});
  if(flash){flash.t-=dt;if(flash.t<=0)flash=null}
  if(shake>0)shake=Math.max(0,shake-dt*22);
  if(fade>0)fade=Math.max(0,fade-dt*2.5);
  // 방 진행
  if(mode==="dungeon"){
    var o=world.room;
    if(world.locked&&enemies.every(function(e){return e.gone})){o.cleared=true;world.locked=false;toast(o.type==="boss"?"보스를 쓰러뜨렸다! 포털에서 ↑ 로 마을로":"방을 정리했다. 문이 열렸다");drawMM()}
    checkDoors()}
  updateCam(dt);
}
function updateEnemies(dt){
  for(var i=0;i<enemies.length;i++){var e=enemies[i];
    if(e.dead>0){e.dead-=dt;if(e.dead<=0){e.dead=0;e.gone=1}continue}
    if(e.gone)continue;
    e.anim+=dt;if(e.hurt>0)e.hurt-=dt;if(e.cth>0)e.cth-=dt;
    var dx=P.x-e.x,ad=Math.abs(dx);e.dir=dx>=0?1:-1;var was=e.on;
    if(e.t==="slime"||e.t==="boss"){
      var big=e.t==="boss";e.tm-=dt;
      if(e.on&&e.tm<=0){e.vy=big?-250:-130;e.vx=e.dir*(big?70:46);e.tm=big?rnd(1,1.6):rnd(.7,1.4);e.on=false}
      moveBody(e,dt,big?520:640);
      if(e.on&&!was){e.vx*=.1;if(big){shake=Math.max(shake,4);puffRing(e.x,e.y);e.hops++;if(e.hops%3===0){enemies.push(mkEnemy("slime",e.x-34,e.y),mkEnemy("slime",e.x+34,e.y))}if(Math.abs(P.x-e.x)<60&&P.on)hurtPlayer(16,e.x)}}
      if(e.on)e.vx*=.88}
    else if(e.t==="bat"){
      e.ph+=dt*3;e.vx+=(e.dir*52-e.vx)*dt*1.5;var ty=P.y-30+Math.sin(e.ph)*24;e.vy+=(ty-e.y)*dt*4;e.vy*=.92;
      var ovx=e.vx;moveBody(e,dt,0);if(e.hitWall)e.vx=-ovx*.6;e.on=false}
    else if(e.t==="skel"){
      if(e.atk>0){e.atk-=dt;if(e.atk<.18&&!e.swung){e.swung=1;if(Math.abs(P.x-(e.x+e.dir*14))<14&&Math.abs(P.y-e.y)<14)hurtPlayer(12,e.x)}}
      else{e.swung=0;
        var ahead=e.x+e.dir*(e.w/2+4),cliff=e.on&&!solidAtPx(ahead,e.y+2)&&world.tile(Math.floor(ahead/8),Math.floor((e.y+2)/8))!==2;
        if(ad>22&&!cliff){e.vx+=(e.dir*30-e.vx)*dt*6}else{e.vx*=.7;if(ad<=22&&e.cth<=0&&Math.abs(P.y-e.y)<30){e.atk=.5;e.cth=1.5}}}
      e.vx*=.95;moveBody(e,dt,600)}
    if(e.y>world.H+20){e.x=e.sx;e.y=e.sy;e.vx=e.vy=0}
    // 접촉 피해
    if(e.atk<=0&&Math.abs(P.x-e.x)<(e.w/2+5)&&P.y>e.y-e.h&&P.y-34<e.y){if(e.t!=="skel"||ad<10)hurtPlayer(e.t==="boss"?18:8,e.x)}
  }
}

/* ---------- 그리기 ---------- */
var FONT={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001001001001","8":"111101111101111","9":"111101111001111"};
function text(s,x,y,c){x=Math.round(x);y=Math.round(y);for(var i=0;i<s.length;i++){var g=FONT[s[i]];if(!g)continue;
  for(var k=0;k<15;k++)if(g[k]==="1"){rect(x+i*4+(k%3)+1,y+((k/3)|0)+1,1,1,"#000");}
  for(k=0;k<15;k++)if(g[k]==="1")rect(x+i*4+(k%3),y+((k/3)|0),1,1,c)}}
function bgTown(){
  var g=cx.createLinearGradient(0,0,0,VH);g.addColorStop(0,"#1a1140");g.addColorStop(.6,"#6a3a6e");g.addColorStop(1,"#e8946a");cx.fillStyle=g;cx.fillRect(0,0,VW,VH);
  seed=5;for(var i=0;i<40;i++){rect(sr()*VW,sr()*70,1,1,"#fff",.3+sr()*.5)}
  rect(238,20,12,12,"#fff2c8");rect(240,18,8,16,"#fff2c8");rect(236,22,16,8,"#fff2c8");
  var base=VH-34-(camY>0?0:0);
  cx.fillStyle="#3a2455";cx.beginPath();cx.moveTo(0,VH);for(var x=0;x<=VW;x+=8){cx.lineTo(x,base-34-18*Math.sin((x+camX*.2)*.03)-10*Math.sin((x+camX*.2)*.09))}cx.lineTo(VW,VH);cx.fill();
  for(var h=0;h<5;h++){var hx=60+h*130-camX*.6,hw=46+h%2*10,hh=34+(h*7)%14;rect(hx,base-hh,hw,hh+30,"#2a1c3c");
    cx.fillStyle="#3c2a52";cx.beginPath();cx.moveTo(hx-4,base-hh);cx.lineTo(hx+hw/2,base-hh-16);cx.lineTo(hx+hw+4,base-hh);cx.fill();
    rect(hx+8,base-hh+10,8,8,"#ffd06a");rect(hx+hw-18,base-hh+10,8,8,"#ffd06a",.8)}
}
function bgDungeon(){
  rect(0,0,VW,VH,"#120d1e");
  var sx=(((-camX*.5)%28)+28)%28,sy=(((-camY*.5)%14)+14)%14,r0=Math.floor(camY*.5/14);
  for(var ri=0,y=-14+sy;y<VH;y+=14,ri++){for(var x=-28;x<VW+28;x+=28){rect(x+sx+((ri+r0)%2?14:0)-28,y,26,12,(ri+r0+x/28|0)%3?"#1c1530":"#211a38")}}
}
var TCOL={dungeon:{base:"#2c2446",base2:"#262040",top:"#7a68a8",top2:"#4a3c6a",edge:"#1a1428",mort:"#1c1630"},town:{base:"#2a4a30",base2:"#24402a",top:"#5a9a4a",top2:"#3a6a3a",edge:"#1e3224",mort:"#1e3224"}};
function drawTiles(){
  var w=world,T=8,C=TCOL[w.kind==="town"?"town":"dungeon"],x0=Math.max(0,Math.floor(camX/T)),x1=Math.min(w.cols-1,Math.floor((camX+VW)/T)),y0=Math.max(0,Math.floor(camY/T)),y1=Math.min(w.rows-1,Math.floor((camY+VH)/T)),tm=performance.now();
  for(var ty=y0;ty<=y1;ty++)for(var tx=x0;tx<=x1;tx++){
    var t=w.g[ty*w.cols+tx];if(!t)continue;if(w.kind==="town"&&ty<w.rows-3)continue;var px=tx*T,py=ty*T;
    if(t===1||(t===4&&w.locked)){
      if(t===4){rect(px,py,T,T,"#1a1428");for(var k=0;k<3;k++)rect(px+1+k*3,py,1,T,"#8a7ab8");rect(px,py,T,1,"#ffd06a");continue}
      rect(px,py,T,T,(tx+ty)%2?C.base:C.base2);
      rect(px,py+T-1,T,1,C.mort);rect(px+((ty%2)?4:0),py,1,T,C.mort);
      var up=w.tile(tx,ty-1);if(up!==1&&!(up===4&&w.locked)){rect(px,py,T,2,C.top);rect(px,py+2,T,1,C.top2)}
    }else if(t===2){rect(px,py,T,3,C.top2);rect(px,py,T,1,C.top);rect(px,py+3,T,1,C.edge)}
    else if(t===3){for(var s2=0;s2<2;s2++){var sx2=px+s2*4;rect(sx2+1,py+3,2,5,"#b8b8d0");rect(sx2+1,py+1,1,3,"#e8e8f8");rect(sx2+2,py+2,1,2,"#e8e8f8")}rect(px,py+7,T,1,"#5a5a78")}
    else if(t===4){var a=.1+.06*Math.sin(tm*.005+tx);rect(px,py,T,T,"#ffd06a",a)}
  }
}
function drawDecor(){
  var w=world;if(w.kind==="town")return;
  w.torches.forEach(function(t){if(t.x<camX-40||t.x>camX+VW+40)return;rect(t.x-1,t.y,3,9,"#4a3020");var f=Math.sin(performance.now()*.01+t.x)*1.5;rect(t.x-2,t.y-8+f,5,8,"#ff9a3a");rect(t.x-1,t.y-11+f,3,6,"#ffe27a");cx.fillStyle="rgba(255,150,60,.08)";cx.beginPath();cx.arc(t.x,t.y-4,30,0,TAU);cx.fill()});
}
function drawGate(){
  var w=world,fl=w.floor,tm=performance.now()*.004;
  if(w.kind==="town"){var x=w.gate.x;
    rect(x-14,fl-44,28,44,"#241a38");rect(x-10,fl-40,20,40,"#0a0614");
    for(var i=0;i<14;i++){var yy=fl-38+i*2.7,a=.35+.25*Math.sin(tm+i);rect(x-9,yy,18,2,i%2?"#7a4aff":"#b48aff",a)}
    rect(x-16,fl-48,32,4,"#4a3c6a");
    text("DUNGEON",x-13,fl-58,"#ffd06a");if(Math.abs(P.x-x)<22)text("UP",x-4,fl-68,"#fff");drawRelics();return}
  var o=w.room;
  // 좌우 문
  [["L",0],["R",w.W-16]].forEach(function(d){if(!o.doors[d[0]])return;var x=d[1];
    rect(x,fl-42,16,42,"#0a0614");rect(x,fl-44,16,3,"#4a3c6a");
    if(w.locked){for(var k=0;k<4;k++)rect(x+2+k*4,fl-41,1,41,"#8a7ab8")}else{rect(x+(d[0]==="L"?0:12),fl-42,4,42,"#ffd06a",.28);rect(x,fl-44,16,2,"#ffd06a")}});
  // 위아래 문 표시
  if(o.doors.U&&!w.locked)text("UP",w.doorX.U*8-3,18,"#ffd06a");
  if(o.doors.D&&!w.locked)text("DN",w.doorX.D*8-3,w.floor-14,"#ffd06a");
  // 소품
  w.props.forEach(function(pr,i){var used=o.used&&o.used[i],x=pr.x,y=pr.y;
    if(pr.k==="chest"){rect(x-8,y-10,16,10,used?"#5a4a3a":"#8a5a2a");rect(x-8,y-10,16,3,used?"#6a5a4a":"#b8803a");rect(x-1,y-7,2,3,"#ffd23a");if(!used&&Math.abs(P.x-x)<20)text("UP",x-4,y-20,"#fff")}
    else{rect(x-9,y-6,18,6,"#4a5a78");rect(x-7,y-12,14,6,used?"#3a4a6a":"#4aa8e8");rect(x-1,y-20,2,8,used?"#3a4a6a":"#7ad0ff");if(!used&&Math.abs(P.x-x)<20)text("UP",x-4,y-26,"#fff")}});
  // 보스 클리어 포털
  if(o.type==="boss"&&o.cleared){var x2=w.W/2;rect(x2-12,fl-40,24,40,"#241a38");for(var j=0;j<13;j++)rect(x2-9,fl-36+j*2.8,18,2,j%2?"#4affb0":"#8affd0",.4+.25*Math.sin(tm+j));text("UP",x2-4,fl-52,"#fff")}
}
function drawEnemy(e){
  var x=e.x-cam,y=e.y;if(x<-60||x>VW+60)return;
  var fl=e.hurt>0,a=e.dead>0?e.dead/.3:1;cx.globalAlpha=a;
  if(e.t==="slime"||e.t==="boss"){
    var k=e.t==="boss"?3:1,sq=e.on?1+.08*Math.sin(e.anim*6):1-clamp(Math.abs(e.vy)/400,0,.25),w=e.w*(e.on?1:.9)*sq,h=e.h*(e.on?1:1.12)/sq;
    var col=e.t==="boss"?["#2f7a5a","#4abe86","#9affc8"]:["#3a9a4a","#6ae07a","#c8ffc8"];if(fl)col=["#fff","#fff","#fff"];
    for(var r=0;r<h;r++){var hw2=w/2*Math.sqrt(Math.max(0,1-Math.pow(1-(r+.5)/h,2)));rect(x-hw2,y-h+r,hw2*2,1,r<h*.28?col[2]:r<h*.65?col[1]:col[0])}
    var ey=y-h*.62;rect(x-w*.22-k,ey,2*k,2*k,"#102a18");rect(x+w*.22-k,ey,2*k,2*k,"#102a18");
    if(e.t==="boss"){rect(x-6,y-h-5,12,5,"#ffd23a");rect(x-6,y-h-9,3,4,"#ffd23a");rect(x+3,y-h-9,3,4,"#ffd23a")}
  }else if(e.t==="bat"){
    var fw=Math.sin(e.anim*20)>0,c1=fl?"#fff":"#6a3aa0",c2=fl?"#fff":"#a46ae0";
    rect(x-3,y-8,6,6,c1);rect(x-2,y-9,1,2,c1);rect(x+1,y-9,1,2,c1);rect(x-2,y-6,1,1,"#ff5a5a");rect(x+1,y-6,1,1,"#ff5a5a");
    var wy=fw?-3:1;rect(x-12,y-8+wy,9,3,c2);rect(x+3,y-8+wy,9,3,c2);rect(x-13,y-7+wy+(fw?1:-1),3,2,c1);rect(x+10,y-7+wy+(fw?1:-1),3,2,c1)}
  else if(e.t==="skel"){
    var c=fl?"#fff":"#e8e4d0",d=e.dir,wk=Math.sin(e.anim*8)*(Math.abs(e.vx)>4?2:0);
    rect(x-3,y-22,6,6,c);rect(x-2+(d>0?1:0),y-20,1,2,"#1a1428");rect(x+1-(d>0?0:1),y-20,1,2,"#1a1428");
    rect(x-2,y-16,4,8,c);rect(x-3,y-14,6,1,"#a89e88");rect(x-3,y-11,6,1,"#a89e88");
    rect(x-2+wk,y-8,1,8,c);rect(x+1-wk,y-8,1,8,c);
    var sw=e.atk>0?(e.atk>.18?-6:8):2;rect(x+d*sw-1,y-17,2,2,c);rect(x+d*(sw+2),y-24,1,14,"#9aa4b8")}
  cx.globalAlpha=1;
  if(e.hp<e.max&&!e.dead){var bw=e.t==="boss"?60:16,bx=x-bw/2,by=y-e.h-(e.t==="boss"?8:5)-(e.t==="skel"?2:0);rect(bx-1,by-1,bw+2,3,"#000");rect(bx,by,bw*e.hp/e.max,1,"#e0405a")}
}
function drawPlayer(){
  var x=P.x-cam;
  var pose=poseOf(),list=pixels(pose);
  // 잔상
  for(var g=0;g<ghosts.length;g++){var gh=ghosts[g];drawPix(gh.l,gh.x-cam,gh.y,gh.dir,gh.a*(1-gh.t/.22),"#6ab4ff")}
  // 무기 궤적
  if(P.sk&&P.sk.d.trail){for(var t=0;t<trail.length;t++){var T=trail[t],al=.22*(t+1)/trail.length;cx.globalAlpha=al;cx.fillStyle="#cfe8ff";for(var i=0;i<T.pts.length;i+=2)cx.fillRect(Math.round(T.pts[i]-cam),Math.round(T.pts[i+1]),1,1);cx.globalAlpha=1}}
  // 그림자
  if(P.on)rect(x-8,P.y,16,1,"#000",.35);
  var blink=P.inv>0&&Math.floor(performance.now()/60)%2&&!(P.sk&&P.sk.d.iframes);
  var sx=x,sy=P.y;
  if(pose.x)sx=x+P.dir*pose.x;
  if(P.hurt>0)drawPix(list,x,sy,P.dir,1,"#ff8a8a");else drawPix(list,x,sy,P.dir,blink?.35:1);
}
function drawFx(){
  waves.forEach(function(w){var a=1-w.t/.3;cx.globalAlpha=a*.8;cx.strokeStyle="#ffe9b0";cx.lineWidth=2;cx.beginPath();cx.ellipse(w.x-cam,w.y-2,w.r,w.r*.22,0,0,TAU);cx.stroke();cx.strokeStyle="#fff";cx.lineWidth=1;cx.beginPath();cx.ellipse(w.x-cam,w.y-2,w.r*.7,w.r*.16,0,0,TAU);cx.stroke();cx.globalAlpha=1});
  proj.forEach(function(a){var x=a.x-cam;
    if(a.k==="arrow"){rect(x-6*a.dir-(a.dir<0?0:0),a.y,8,1,"#c8a868");rect(x+(a.dir>0?2:-3),a.y-1,2,3,"#e8e8f0");rect(x-6*a.dir,a.y-1,2,1,"#e06a6a");rect(x-6*a.dir,a.y+1,2,1,"#e06a6a")}
    else{rect(x-5*a.dir,a.y,8,1,"#fff2a8");rect(x-9*a.dir,a.y,5,1,"#ffb84a",.7)}});
  parts.forEach(function(p){var a=1-p.t/p.l;cx.globalAlpha=a;var s=p.s||1;cx.fillStyle=p.c;cx.fillRect(Math.round(p.x-cam),Math.round(p.y),s,s);cx.globalAlpha=1});
  if(flash){cx.globalAlpha=1;cx.fillStyle="#fff7c0";var fx=flash.x-cam;cx.fillRect(Math.round(fx-1),Math.round(flash.y-2),5*flash.dir>0?5:-5,4);cx.fillStyle="#ffb84a";cx.fillRect(Math.round(fx+flash.dir*3),Math.round(flash.y-1),flash.dir*6,2)}
  pops.forEach(function(p){text(p.s,p.x-cam-p.s.length*2,p.y,p.c)});
}
function render(){
  var sh=shake>0?[Math.round(rnd(-shake,shake)),Math.round(rnd(-shake,shake))]:[0,0];
  cx.save();cx.translate(sh[0],sh[1]);
  cx.fillStyle="#000";cx.fillRect(-8,-8,VW+16,VH+16);
  if(world.kind==="town")bgTown();else bgDungeon();
  cx.translate(-Math.round(camX),-Math.round(camY));
  drawDecor();drawTiles();drawGate();
  enemies.forEach(drawEnemy);
  drawPlayer();drawFx();
  cx.restore();
  if(fade>0){cx.globalAlpha=Math.min(1,fade);cx.fillStyle="#000";cx.fillRect(0,0,VW,VH);cx.globalAlpha=1}
  if(dead>0){cx.fillStyle="rgba(0,0,0,.5)";cx.fillRect(0,0,VW,VH)}
  // HUD
  $("hpf").style.width=(P.hp/P.max*100)+"%";$("hpt").textContent=Math.ceil(P.hp)+" / "+P.max;
  for(var i=0;i<10;i++){var id=slots[i],el=slotEls[i];if(!el)continue;var c=id?Math.max(0,(cd[id]||0)/Math.max(.2,SKBY[id].cd+SKBY[id].fr.length/SKBY[id].fps*(SKBY[id].plunge?0:1))):0;el.cd.style.height=(c*100)+"%"}
}

/* ---------- 슬롯 UI ---------- */
var slotEls=[],hudBuilt=false;
function buildHud(){
  var groups=[$("g1"),$("g2"),$("g3")];groups.forEach(function(g){g.innerHTML=""});
  var order=[[8,9],[0,1,2,3],[4,5,6,7]];
  order.forEach(function(idxs,gi){idxs.forEach(function(i){
    var d=document.createElement("div");d.className="slot";d.innerHTML='<span class="k">'+KLAB[i]+'</span><span class="n"></span><div class="cd"></div>';
    groups[gi].appendChild(d);slotEls[i]={root:d,name:d.querySelector(".n"),cd:d.querySelector(".cd")}})});
  refreshHud()}
function refreshHud(){for(var i=0;i<10;i++){var el=slotEls[i],id=slots[i];el.root.className="slot"+(id?"":" empty");el.name.textContent=id?SKBY[id].name:"비어 있음"}}
var selCard=null,hoverCard=null,tab="all",BASIC=["punch","sword","spear","bow","rifle"];
BASIC.forEach(function(id){SKBY[id].basic=1});
function keyOf(id){for(var i=0;i<10;i++)if(slots[i]===id)return KLAB[i];return null}
function assign(i,id){if(!owned[id])return;var j=slots.indexOf(id);if(j>=0&&j!==i){slots[j]=slots[i]}slots[i]=id;saveSlots();buildWin();refreshHud()}
function clearSlot(i){slots[i]=null;saveSlots();buildWin();refreshHud()}
function buildWin(){
  var tabs=$("tabs");tabs.innerHTML="";
  [["all","전체"],["basic","기본공격"],["skill","스킬"]].forEach(function(t){var b=document.createElement("button");b.textContent=t[1];b.className=tab===t[0]?"on":"";b.onclick=function(){tab=t[0];buildWin()};tabs.appendChild(b)});
  var cards=$("cards");cards.innerHTML="";
  var nOwn=SKILLS.filter(function(s){return owned[s.id]}).length;
  $("skwin").querySelector("h2").textContent="스킬창 · 기억 "+nOwn+"/"+SKILLS.length;
  SKILLS.filter(function(s){return tab==="all"||(tab==="basic")===!!s.basic}).forEach(function(s){
    var c=document.createElement("div");
    if(!owned[s.id]){c.className="card locked";c.innerHTML='<b>???</b><span class="tag">잠김</span><small>마을 어딘가에 이 기술의 기억이 남아 있다.</small>';cards.appendChild(c);return}
    c.className="card"+(selCard===s.id?" sel":"");c.draggable=true;var k=keyOf(s.id);
    c.innerHTML="<b>"+s.name+'</b><span class="tag">'+(s.basic?"기본공격 · ":"")+s.tag+"</span><small>"+s.desc+"</small>"+(k?'<span class="on">'+k+"</span>":"");
    c.onclick=function(){selCard=selCard===s.id?null:s.id;buildWin()};
    c.ondblclick=function(){var t=s.basic&&!slots[9]?9:slots.indexOf(null);if(t<0)t=s.basic?9:8;assign(t,s.id);selCard=null;buildWin()};
    c.onmouseenter=function(){hoverCard=s.id};c.onmouseleave=function(){hoverCard=null};
    c.ondragstart=function(e){e.dataTransfer.setData("text/plain","c:"+s.id);selCard=s.id};
    cards.appendChild(c)});
  var kb=$("kbd");kb.innerHTML="";kb.className=selCard?"pick":"";
  [[0,1,2,3],[4,5,6,7],[8,9]].forEach(function(row,ri){var r=document.createElement("div");r.className="row";r.style.marginLeft=(ri*1.3)+"em";
    row.forEach(function(i){var d=document.createElement("div"),id=slots[i];d.className="slot"+(i===9?" basic":"")+(id?"":" empty");d.draggable=!!id;
      d.innerHTML='<span class="k">'+KLAB[i]+"</span>"+(i===9?'<span class="bt">기본공격</span>':"")+'<span class="n">'+(id?SKBY[id].name:"비어 있음")+"</span>"+(id?'<span class="x" title="비우기">×</span>':"");
      d.onclick=function(e){if(e.target.className==="x"){clearSlot(i);return}if(selCard){assign(i,selCard);selCard=null;buildWin()}else if(id){selCard=id;buildWin()}};
      d.oncontextmenu=function(e){e.preventDefault();clearSlot(i)};
      d.onmouseenter=function(){hoverCard=id};d.onmouseleave=function(){hoverCard=null};
      d.ondragstart=function(e){e.dataTransfer.setData("text/plain","s:"+i)};
      d.ondragover=function(e){e.preventDefault();d.classList.add("over")};d.ondragleave=function(){d.classList.remove("over")};
      d.ondrop=function(e){e.preventDefault();var v=(e.dataTransfer.getData("text/plain")||"").split(":");
        if(v[0]==="c"){assign(i,v[1]);selCard=null;buildWin()}else if(v[0]==="s"){var a=+v[1],t=slots[i];slots[i]=slots[a];slots[a]=t;saveSlots();buildWin();refreshHud()}};
      r.appendChild(d)});kb.appendChild(r)});
  var BO=BASIC.filter(function(id){return owned[id]}),bi=BO.indexOf(slots[9]);$("bname").textContent=slots[9]?SKBY[slots[9]].name:"(비어 있음)";
  $("bprev").onclick=function(){assign(9,BO[(bi<0?0:bi+BO.length-1)%BO.length])};
  $("bnext").onclick=function(){assign(9,BO[(bi+1)%BO.length])};
}
$("reset").onclick=function(){slots=defSlots();saveSlots();selCard=null;buildWin();refreshHud()};
function toggleWin(){winOpen=!winOpen;keys={};$("skwin").className=winOpen?"open":"";if(winOpen){selCard=null;buildWin();pvT=0;requestAnimationFrame(pvLoop)}}
$("close").onclick=toggleWin;$("skbtn").onclick=function(){this.blur();toggleWin()};
/* 모션 미리보기 */
var pvT=0,pvc=$("pv").getContext("2d"),pvLast=0;pvc.imageSmoothingEnabled=false;
function previewPose(sk,t){
  var fr=sk.fr,n=fr.length,tt=Math.min(t,n-1),i=Math.floor(tt),u=tt-i;if(i>=n-1){i=n-1;u=0}
  var p=lerpPose(fr[i],fr[Math.min(i+1,n-1)],u);p.thick=.72;p.clip=true;p.x=(p.x||0)-(fr[0].x||0);p.y=0;
  if(sk.fly){var fl=sk.fly;if(t>fl.from){p.x+=Math.min(t,fl.to)-fl.from;p.y=-(Math.min(t,fl.to)-fl.from)*8;p.clip=false}}
  if(sk.plunge){p.x=0;if(t>=1&&t<2)p.y=-24+(t-1)*24;if(t<1)p.y=-24;if(t<1||t>=1&&t<2)p.clip=false}
  return p}
function pvLoop(now){
  if(!winOpen)return;
  var dt=Math.min(.05,((now-(pvLast||now))/1000));pvLast=now;pvT+=dt;
  var id=hoverCard||selCard||slots[9]||"punch",sk=SKBY[id],n=sk.fr.length,len=n/sk.fps+.6,t=(pvT%len)*sk.fps;
  var p=previewPose(sk,Math.min(t,n-1+.001));
  pvc.fillStyle="#171126";pvc.fillRect(0,0,160,110);pvc.fillStyle="#2a2240";pvc.fillRect(0,94,160,16);pvc.fillStyle="#4a3c6a";pvc.fillRect(0,94,160,2);
  var list=pixels(p),ox=(sk.move||sk.fly)?44:60,oy=94+(p.y||0);
  var save=cx;cx=pvc;drawPix(list,ox+p.x,oy,1,1);cx=save;
  if(sk.shoot&&t>=sk.shoot[0].at){var tt=(t-sk.shoot[0].at)*sk.fps/10*30;pvc.fillStyle=sk.id==="bow"?"#e8d6a0":"#ffe27a";pvc.fillRect(Math.round(ox+30+tt),72,sk.id==="bow"?7:5,1)}
  $("pvinfo").innerHTML="<b>"+sk.name+"</b><span>"+(sk.basic?"기본공격 · ":"")+sk.tag+"</span><br>"+sk.desc+"<br><span>쿨타임 "+sk.cd+"초"+(sk.air?" · 공중 전용":"")+(keyOf(id)?" · 배치: "+keyOf(id):"")+"</span>";
  requestAnimationFrame(pvLoop)}
window.addEventListener("keydown",function(e){
  if(!winOpen||!selCard)return;var i=KEYS.indexOf(e.code);if(i>=0){assign(i,selCard);selCard=null;buildWin()}});
$("skwin").addEventListener("keydown",function(e){e.stopPropagation()});

/* ---------- 루프 ---------- */
var last=performance.now(),acc=0;
function frame(now){
  var dt=Math.min(.05,(now-last)/1000);last=now;
  if(!winOpen){
    if(hitstop>0){hitstop-=dt}else{acc+=dt;while(acc>=1/60){update(1/60);acc-=1/60}}
  }
  render();requestAnimationFrame(frame)}

/* ---------- 시작 / 시험용 ---------- */
buildHud();enterTown();
var Q=new URLSearchParams(location.search);
if(Q.get("tpl"))enterTemplate(Q.get("tpl"),!!Q.get("mirror"),(Q.get("on")||"").split(",").filter(Boolean));
if(Q.get("dump")){
  startRun();var rooms=FL.rooms,strips=[],tot=0,mx=0;
  var sv={VW:VW,VH:VH,cx:cx};
  rooms.forEach(function(o){var w=GM.buildRoom(o);w.kind="dungeon";world=w;GY=w.floor;mode="dungeon";
    var c=document.createElement("canvas");c.width=w.W;c.height=w.H;cx=c.getContext("2d");VW=w.W;VH=w.H;camX=camY=0;
    bgDungeon();drawDecor();drawTiles();drawGate();
    w.spawns.forEach(function(sp){rect(sp.x-4,sp.y-(sp.t==="bat"?6:12),8,sp.t==="bat"?6:12,sp.t==="boss"?"#f55":sp.t==="skel"?"#eee":sp.t==="bat"?"#a46ae0":"#6ae07a")});
    cx.fillStyle="#fff";cx.font="10px monospace";cx.fillText(o.id+" "+o.type+(o.style?"/"+o.style:"")+" "+o.sw+"x"+o.sh+" ["+Object.keys(o.doors).join("")+"]",24,16);
    strips.push(c);tot+=c.height+6;mx=Math.max(mx,c.width)});
  document.body.innerHTML="";document.body.style.cssText="margin:0;background:#222;overflow:auto";
  var big=document.createElement("canvas");big.width=mx;big.height=tot;var bc=big.getContext("2d"),yy=0;
  strips.forEach(function(c){bc.drawImage(c,0,yy);yy+=c.height+6});big.style.cssText="image-rendering:pixelated;display:block;width:"+(mx*1.5)+"px";document.body.appendChild(big);
}else if(Q.get("demo")){
  var id=Q.get("demo"),ats=(Q.get("at")||"0.3").split(",").map(Number);
  var tw=GM.buildRoom(GM.testRoom(2));tw.kind="dungeon";setWorld(tw);mode="dungeon";P.x=200;P.y=tw.floor;P.on=true;enemies.length=0;
  var dm=mkEnemy("slime",P.x+46,tw.floor);dm.hp=dm.max=99999;dm.tm=1e9;enemies.push(dm);
  if(Q.get("air")){P.y=tw.floor-70;P.on=false;P.vy=0}
  if(Q.get("left")){P.dir=-1;P.x=300;dm.x=254}
  var idx=SKILLS.findIndex(function(s){return s.id===id});slots[0]=id;cd={};startSkill(0);
  var W=170,strip=document.createElement("canvas");strip.width=W*ats.length;strip.height=VH;var sc=strip.getContext("2d");sc.imageSmoothingEnabled=false;
  var tcur=0;
  ats.forEach(function(a,k){while(tcur<a){update(1/60);tcur+=1/60}render();var px=Math.round(P.x-camX-W/2);sc.drawImage(cv,px,0,W,VH,k*W,0,W,VH);sc.fillStyle="#f55";sc.font="10px monospace";sc.fillText(a.toFixed(2),k*W+3,10)});
  document.body.innerHTML="";document.body.style.cssText="margin:0;background:#000;overflow:auto";strip.style.cssText="image-rendering:pixelated;width:"+(strip.width*3)+"px;display:block";document.body.appendChild(strip);
}else{
  requestAnimationFrame(frame);
  toast("↑ 로 던전 입장 · K 로 스킬 배치");
  if(Q.get("run")){startRun();var rr=FL.rooms[+Q.get("run")];if(rr&&rr.id)enterRoom(rr,Q.get("from")||null)}
  if(Q.get("goto")){P.x=+Q.get("goto");P.dir=1;if(Q.get("act"))tryPortal()}
  if(Q.get("keys"))Q.get("keys").split(",").forEach(function(k){keys[k]=1});
  if(Q.get("sim")){var n=Math.round(+Q.get("sim")*60),log=[];for(var i2=0;i2<n;i2++){update(1/60);if(i2%60===59)log.push((world.room?world.room.id:"t")+":"+Math.round(P.x)+","+Math.round(P.y)+(P.on?"g":"a")+" hp"+P.hp+" e"+enemies.filter(function(e){return!e.gone}).length)}
    var pre=document.createElement("pre");pre.id="dbg";pre.style.cssText="position:fixed;left:0;bottom:0;color:#0f0;font:10px monospace;background:#000a;margin:0;z-index:99";pre.textContent=log.join(" | ");document.body.appendChild(pre)}
  if(Q.get("win"))toggleWin();
  if(Q.get("sel")){selCard=Q.get("sel");buildWin()}
  if(Q.get("tab")){tab=Q.get("tab");buildWin()}
}
window.G={P:P,SK:SKILLS,startSkill:startSkill,floor:function(){return FL},world:function(){return world},go:go};
})();
