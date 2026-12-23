/* 맵 생성: 방 그래프(격자) + 방 타일 만들기. 게임 로직과 섞이지 않는 순수 함수만 둔다. */
(function(){
"use strict";
var T=8,SCW=40,SCH=23;      // 타일 8px, 화면 1장 = 40x23 타일 (320x184)
var GW=6,GH=4;              // 한 층의 격자
var EMPTY=0,SOLID=1,ONEWAY=2,SPIKE=3,BARRIER=4;
function RNG(seed){var s=Math.floor(seed)%2147483647;if(s<=0)s+=2147483646;return function(){s=s*16807%2147483647;return(s-1)/2147483646}}
function pickW(r,arr){var t=0,i;for(i=0;i<arr.length;i++)t+=arr[i].w;var v=r()*t;for(i=0;i<arr.length;i++){v-=arr[i].w;if(v<=0)return arr[i]}return arr[arr.length-1]}

/* ---------- 층(방 그래프) ---------- */
function makeFloor(seed){
  var r=RNG(seed),rooms,map,N=7;
  function key(x,y){return x+","+y}
  function add(gx,gy,type){var o={id:rooms.length,gx:gx,gy:gy,type:type,doors:{},col:{},visited:false,cleared:false,depth:0};rooms.push(o);map[key(gx,gy)]=o;return o}
  function link(a,b){
    var dx=b.gx-a.gx,dy=b.gy-a.gy,f=.3+r()*.4;
    if(dx===1){a.doors.R=b;b.doors.L=a}else if(dx===-1){a.doors.L=b;b.doors.R=a}
    else if(dy===-1){a.doors.U=b;b.doors.D=a;a.col.U=f;b.col.D=f}
    else{a.doors.D=b;b.doors.U=a;a.col.D=f;b.col.U=f}}
  for(var attempt=0;attempt<300;attempt++){
    rooms=[];map={};
    var cur=add(0,Math.floor(r()*GH),"start"),ok=true;
    while(rooms.length<N){
      var opts=[];
      [[1,0,5],[0,-1,1.7],[0,1,1.7],[-1,0,.3]].forEach(function(d){var nx=cur.gx+d[0],ny=cur.gy+d[1];if(nx<0||ny<0||nx>=GW||ny>=GH||map[key(nx,ny)])return;opts.push({gx:nx,gy:ny,w:d[2]})});
      if(!opts.length){ok=false;break}
      var p=pickW(r,opts),nr=add(p.gx,p.gy,rooms.length===N-1?"boss":"combat");nr.depth=rooms.length-1;link(cur,nr);cur=nr}
    if(ok)break}
  // 곁가지 (보물, 휴식)
  var kinds=["treasure","rest"],made=0;
  for(var tries=0;tries<80&&made<2;tries++){
    var base=rooms[1+Math.floor(r()*(N-2))],dirs=[[1,0],[-1,0],[0,-1],[0,1]],d=dirs[Math.floor(r()*4)],nx=base.gx+d[0],ny=base.gy+d[1];
    if(nx<0||ny<0||nx>=GW||ny>=GH||map[key(nx,ny)])continue;
    var br=add(nx,ny,kinds[made]);br.depth=base.depth;link(base,br);made++}
  // 크기와 모양
  rooms.forEach(function(o){
    var vert=!!(o.doors.U||o.doors.D),t=o.type,sw=1,sh=1;
    if(t==="start"||t==="rest"||t==="treasure")sw=r()<.4?2:1;
    else if(t==="boss")sw=2;
    else sw=[1,2,2,3][Math.floor(r()*4)];
    if(vert||(t==="combat"&&r()<.12))sh=2;
    if(t==="combat"&&vert&&r()<.3)sh=3;
    o.sw=sw;o.sh=sh;o.seed=Math.floor(r()*1e9);
    if(t==="combat"){var st=["arena","tiers","pillars"];if(sw>=2)st.push("pit");o.style=st[Math.floor(r()*st.length)]}
    else o.style="flat"});
  return{rooms:rooms,start:rooms[0],boss:rooms[N-1],GW:GW,GH:GH}
}

/* ---------- 방 타일 ---------- */
function buildRoom(o){
  var r=RNG(o.seed||1),cols=o.sw*SCW,rows=o.sh*SCH,W=cols*T,H=rows*T,rf=rows-3,g=new Uint8Array(cols*rows);
  function set(x,y,v){if(x>=0&&y>=0&&x<cols&&y<rows)g[y*cols+x]=v}
  function get(x,y){return(x<0||y<0||x>=cols||y>=rows)?SOLID:g[y*cols+x]}
  function rect(x0,y0,x1,y1,v){for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)set(x,y,v)}
  function plat(x0,x1,y){for(var x=x0;x<=x1;x++)if(get(x,y)===EMPTY)set(x,y,ONEWAY)}
  function ri(a,b){return a+Math.floor(r()*(b-a+1))}
  rect(0,0,cols-1,1,SOLID);rect(0,0,1,rows-1,SOLID);rect(cols-2,0,cols-1,rows-1,SOLID);rect(0,rf,cols-1,rows-1,SOLID);
  var st=o.style,levels=Math.floor((rf-6)/4);
  if(st==="arena"){
    for(var lv=1;lv<=Math.min(levels,o.sh===1?2:levels);lv++){
      var n=ri(1,1+o.sw),y=rf-lv*4;
      for(var k=0;k<n;k++){var w=ri(5,9),x=ri(5,cols-6-w);plat(x,x+w,y)}}
  }else if(st==="tiers"){
    var h=3;for(var x0=6;x0<cols-12;x0+=ri(8,10)){h=Math.max(3,Math.min(levels*4-1,h+[-3,0,3,3][ri(0,3)]));plat(x0,x0+6,rf-h)}
  }else if(st==="pillars"){
    for(var x1=10;x1<cols-12;x1+=ri(13,18)){var ph=ri(3,4);rect(x1,rf-ph,x1+1,rf-1,SOLID)}
    for(var lv2=2;lv2<=Math.min(levels,o.sh===1?2:levels);lv2+=2){plat(ri(6,cols-14),0,rf-lv2*4);}
    for(var yy=rf-8;yy>6;yy-=8){var xx=ri(6,cols-16);plat(xx,xx+7,yy)}
  }else if(st==="pit"){
    var gw=ri(7,10),gx=ri(Math.floor(cols*.3),Math.floor(cols*.6));
    for(var c=gx;c<gx+gw;c++)set(c,rf,SPIKE);
    plat(gx+Math.floor(gw/2)-2,gx+Math.floor(gw/2)+2,rf-4);
    for(var q=1;q<=Math.min(2,levels-1);q++){var xq=ri(6,cols-14);plat(xq,xq+6,rf-4-q*4)}
  }else if(st==="flat"&&o.type==="boss"){
    plat(6,13,rf-4);plat(cols-14,cols-7,rf-4);
    if(o.sh>1)plat(Math.floor(cols/2)-4,Math.floor(cols/2)+4,rf-9)
  }
  // 위아래 문
  var doorX={};
  if(o.doors.U){var cu=Math.max(8,Math.min(cols-9,Math.round((o.col.U||.5)*cols)));rect(cu-1,0,cu+1,1,BARRIER);rect(cu-1,2,cu+1,rf-1,EMPTY);doorX.U=cu;
    // 천장 구멍까지 오르는 발판 계단
    var i=0;for(var yy2=rf-4;yy2>=6;yy2-=4,i++){var side=i%2?1:-1,c0=cu+side*5;plat(c0-3,c0+3,yy2)}}
  if(o.doors.D){var cd=Math.max(8,Math.min(cols-9,Math.round((o.col.D||.5)*cols)));if(doorX.U!==undefined&&Math.abs(cd-doorX.U)<12)cd=Math.min(cols-9,Math.max(8,doorX.U+(doorX.U<cols/2?14:-14)));
    rect(cd-1,rf,cd+1,rows-1,BARRIER);rect(cd-1,rf-1,cd+1,rf-1,EMPTY);doorX.D=cd}
  // 서 있을 수 있는 자리
  var spots=[];
  for(var c2=4;c2<cols-4;c2++)for(var y2=2;y2<rows-1;y2++){
    var tt=get(c2,y2);
    if((tt===SOLID||tt===ONEWAY)&&get(c2,y2-1)===EMPTY&&get(c2,y2-2)===EMPTY&&get(c2,y2-3)===EMPTY){
      var near=false;for(var d=-1;d<=1;d++)if(get(c2+d,y2-1)===SPIKE||get(c2+d,y2)===BARRIER)near=true;
      if(!near)spots.push({x:c2*T+4,y:y2*T});break}}
  var spawns=[],props=[];
  if(o.type==="combat"||o.type==="boss"){
    if(o.type==="boss"){spawns.push({t:"boss",x:W-120,y:rf*T})}
    else{
      var n=2+o.sw*2+(o.sh-1)*2+Math.floor(o.depth/2);
      var pool=spots.filter(function(s){return s.x>90&&s.x<W-90||o.sw===1});
      var guard=0;
      while(spawns.length<n&&guard++<300){
        var sp=pool[Math.floor(r()*pool.length)];if(!sp)break;
        var far=spawns.every(function(e){return Math.abs(e.x-sp.x)+Math.abs(e.y-sp.y)>36});if(!far)continue;
        var tp=pickW(r,[{t:"slime",w:4},{t:"skel",w:3},{t:"bat",w:3}]).t;
        spawns.push({t:tp,x:sp.x,y:tp==="bat"?Math.max(40,sp.y-44):sp.y})}}
  }
  if(o.type==="treasure")props.push({k:"chest",x:W/2,y:rf*T});
  if(o.type==="rest")props.push({k:"fountain",x:W/2,y:rf*T});
  var torches=[];for(var tx=70+ri(0,40);tx<W-40;tx+=ri(110,160))torches.push({x:tx,y:H-24-ri(48,70)});
  return{type:o.type,style:st,cols:cols,rows:rows,W:W,H:H,T:T,g:g,floor:rf*T,doors:o.doors,doorX:doorX,spawns:spawns,props:props,torches:torches,room:o,locked:false,
    tile:function(x,y){return(x<0||x>=cols||y<0)?SOLID:y>=rows?EMPTY:g[y*cols+x]}}
}
/* ---------- 방 틀(rooms/*.json → rooms_bundle.js) 을 게임 월드로 바꾼다 (시험용) ---------- */
function fromTemplate(t,o){
  o=o||{};var cols=t.cols,rows=t.rows,W=cols*T,H=rows*T,rf=t.rf,mir=!!(o.mirror&&t.mirror);
  var arr=t.grid.map(function(s){return s.split("")});
  function R(c,x0,y0,x1,y1){for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)if(x>=0&&y>=0&&x<cols&&y<rows)arr[y][x]=c}
  (o.on||[]).forEach(function(gr){(t.opt[gr]||[]).forEach(function(op){R(op[0],op[1],op[2],op[3],op[4])})});
  t.doors.forEach(function(d){var y=d.y==null?rf-5:d.y,h=d.h==null?5:d.h;
    if(d.side==="L")R(".",0,y,1,y+h-1);else if(d.side==="R")R(".",cols-2,y,cols-1,y+h-1);else if(d.side==="U")R(".",d.x,0,d.x+d.w-1,1);else R(".",d.x,rf,d.x+d.w-1,rows-1)});
  if(mir)arr.forEach(function(r){r.reverse()});
  var mx=function(x){return mir?cols-1-x:x};
  var g=new Uint8Array(cols*rows),CODE={"#":SOLID,"~":SOLID,"-":ONEWAY,"^":SPIKE};
  for(var y=0;y<rows;y++)for(var x=0;x<cols;x++)g[y*cols+x]=CODE[arr[y][x]]||EMPTY;
  var spawns=[];
  t.spawns.forEach(function(s){var px=mx(s.x)*T+4;
    if(s.k==="g")spawns.push({t:Math.random()<.55?"slime":"skel",x:px,y:s.y*T});
    else if(s.k==="a")spawns.push({t:"bat",x:px,y:s.y*T+4});
    else if(s.k==="e")spawns.push({t:"skel",x:px,y:s.y*T,elite:1});
    else if(s.k==="b")spawns.push({t:"boss",x:px,y:s.y*T})});
  var props=[];
  t.props.forEach(function(p){if(p.k==="chest")props.push({k:"chest",x:mx(p.x)*T+4,y:p.y*T});else if(p.k==="campfire"||p.k==="fountain")props.push({k:"fountain",x:mx(p.x)*T+4,y:p.y*T})});
  var d0=t.doors[0],side=mir?(d0.side==="L"?"R":d0.side==="R"?"L":d0.side):d0.side,sy=((d0.y==null?rf-5:d0.y)+(d0.h==null?5:d0.h))*T;
  var torches=[];for(var tx=70;tx<W-40;tx+=140)torches.push({x:tx,y:Math.min(H-24-56,rf*T-40)});
  var room={id:-3,type:t.type,sw:t.size[0],sh:t.size[1],style:"flat",doors:{},col:{},seed:7,depth:3,used:{},built:null};
  return{type:t.type,style:"flat",cols:cols,rows:rows,W:W,H:H,T:T,g:g,floor:rf*T,doors:{},doorX:{},spawns:spawns,props:props,torches:torches,room:room,locked:false,
    entry:{x:side==="R"?W-26:26,y:sy},tpl:t,mirrored:mir,
    tile:function(x,y){return(x<0||x>=cols||y<0)?SOLID:y>=rows?EMPTY:g[y*cols+x]}}
}
function townRoom(){return{id:-1,type:"town",sw:2,sh:1,style:"flat",doors:{},col:{},seed:3,depth:0}}
function testRoom(sw){return{id:-2,type:"test",sw:sw||2,sh:1,style:"flat",doors:{},col:{},seed:5,depth:0}}
window.GM={makeFloor:makeFloor,buildRoom:buildRoom,fromTemplate:fromTemplate,townRoom:townRoom,testRoom:testRoom,T:T,SCW:SCW,SCH:SCH,EMPTY:EMPTY,SOLID:SOLID,ONEWAY:ONEWAY,SPIKE:SPIKE,BARRIER:BARRIER};
})();
