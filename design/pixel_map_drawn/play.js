// 컷신 뒤 조작: 걷기 → 균열 → 납골당 시체 산 위로 낙하
const PL=(()=>{
 const M=__DARK__, RIFTX=1540, DROPX=430;
 // 3번 방 시체 언덕의 윗선 (뒤쪽 절반은 좌우 반전)
 const TOP=[[0,275],[60,281],[130,300],[200,312],[330,312],[420,314],[480,328],[560,323],[700,341],[780,360],[836,367]];
 let mode=null,T=0,x=309,y=318,vy=0,face=1,phase=0,last=0,ground2=null,demo=false;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 function ground3(wx){const v=clamp(wx<836?wx:1672-wx,0,836);let i=1;while(i<TOP.length-1&&TOP[i][0]<v)i++;
  const[a,b]=TOP[i-1],[c,d]=TOP[i];return b+(d-b)*(v-a)/(c-a)+6}
 // 2번 방: 시체 더미 그림의 불투명한 윗선을 읽어 지면 높이를 만든다
 function buildGround2(){
  const W2=MAPS[1].worldWidth,h=new Float32Array(W2).fill(354);
  for(const o of MAPS[1].layers.find(l=>l.id==='struct').items){if(!/mountain|pile/.test(o.s))continue;
   const i=img[o.s],c=document.createElement('canvas');c.width=i.width;c.height=i.height;const q=c.getContext('2d');q.drawImage(i,0,0);
   const d=q.getImageData(0,0,i.width,i.height).data;
   for(let cx=0;cx<i.width;cx++){const wx=Math.round(o.x+(o.flip?i.width-1-cx:cx));if(wx<0||wx>=W2)continue;
    for(let cy=0;cy<i.height;cy++)if(d[(cy*i.width+cx)*4+3]>0){h[wx]=Math.min(h[wx],o.y+cy+12);break}}}
  // 뻗은 팔 때문에 튀는 값을 중앙값으로 누른다
  return Array.from(h,(_,i)=>{const s=Array.from(h.slice(Math.max(0,i-12),i+13)).sort((a,b)=>a-b);return Math.min(354,s[s.length*.6|0])});
 }
 const ground=wx=>mode&&MAP.id==='room2'?ground2[clamp(Math.round(wx),0,ground2.length-1)]:ground3(wx);
 const follow=(dt,k=3)=>{const t=clamp(x-W/2,0,MAP.worldWidth-W);cam+=(t-cam)*clamp(dt*k)};
 function move(dt){
  const dir=(demo||keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);
  if(dir){face=dir;const sp=(keys.shift?170:95);x=clamp(x+dir*sp*dt,30,MAP.worldWidth-30);phase+=dt*(keys.shift?14:9)}else phase=0;
  y+=(ground(x)-y)*clamp(dt*14);
 }
 function update(dt){
  if(!mode)return;T+=dt;
  if(mode==='walk3'){move(dt);follow(dt);if(x>=RIFTX){mode='warp';T=0}}
  else if(mode==='warp'){const k=clamp(T/1.1);x+=(1568-x)*clamp(dt*5);y+=(222+30-y)*clamp(dt*4);follow(dt);
   if(k>=1){select(1);mode='fall';T=0;x=DROPX;y=-20;vy=0;face=1;ground2=ground2||buildGround2();cam=clamp(x-W/2,0,MAP.worldWidth-W)}}
  else if(mode==='fall'){if(T>.7){vy+=620*dt;y+=vy*dt}else y=40+Math.sin(T*9)*3-(1-T/.7)*30;follow(dt);
   if(y>=ground(x)){y=ground(x);mode='land';T=0}}
  else if(mode==='land'){follow(dt);if(T>2.9){mode='walk2';T=0}}
  else if(mode==='walk2'){move(dt);follow(dt)}
 }
 function sprite(name,f,px,py,flip,scale=1,rot=0){
  const m=M[name],s=img[name+'_sheet'],w=m.w*scale,h=m.h*scale;
  g.save();g.translate(Math.round(px),Math.round(py-h*.45));g.rotate(rot);g.scale(flip<0?-1:1,1);
  g.drawImage(s,f*m.w,0,m.w,m.h,Math.round(-w/2),Math.round(-h*.5),Math.round(w),Math.round(h));g.restore();
 }
 // 빈 곳에 찢어진 작은 균열 (도착 지점)
 function tear(cx,cy,o){if(o<=0)return;for(let j=-26;j<=26;j+=2){const w=Math.round((1-(j/28)**2)*15*o+(rnd(j+60)-.5)*5*o);if(w<1)continue;
   const sx=Math.round(cx+j*1.4+(rnd(j+9)-.5)*4);g.fillStyle='#8250b8';g.fillRect(sx-3,cy+j/2-w/2,2,w+4);g.fillStyle='#e6d2ff';g.fillRect(sx-1,cy+j/2-w/2+1,2,w+2);g.fillStyle='#0a0414';g.fillRect(sx-1,cy+j/2-w/2+3,2,Math.max(0,w-2))}}
 function draw(){
  const sx=x-cam, name=MAP.id==='room2'?'dark2':'dark3', m=M[name], foot=m.h*.07;
  if(mode==='walk3'||mode==='walk2'){
   const moving=phase>0,f=moving?Math.floor(phase)%6:6;
   const gx=Math.round(sx),gy=Math.round(y);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(gx-12,gy-1,24,3);
   const rg=g.createRadialGradient(gx,gy-28,4,gx,gy-28,46);rg.addColorStop(0,'rgba(150,130,175,.2)');rg.addColorStop(1,'rgba(150,130,175,0)');
   g.fillStyle=rg;g.fillRect(gx-46,gy-74,92,92);
   sprite(name,f,sx,y+foot,face);
  }else if(mode==='warp'){const k=clamp(T/1.1);sprite(name,7,sx,y+foot,face,1-k*.85,k*k*9);}
  else if(mode==='fall'){tear(Math.round(DROPX-cam),34,clamp(T/.3)*(1-clamp((T-.8)/.5)));
   sprite(name,7,sx,y+foot,face,clamp(.2+T*1.6),Math.sin(T*5)*.5);
   g.fillStyle='rgba(197,156,240,.6)';if(vy>120)for(let n=0;n<8;n++)g.fillRect(Math.round(sx+(rnd(n)-.5)*26),Math.round(y-50-rnd(n+3)*40),1,Math.round(vy/28))}
  else if(mode==='land'){const f=T<1.1?8:T<1.6?9:T<2.2?10:6,sink=T<.25?Math.sin(T/.25*Math.PI)*7:0;
   sprite(name,f,sx,y+foot+sink,face);
   // 착지 충격: 먼지와 튀는 파편
   if(T<1.2){for(let n=0;n<44;n++){const side=n%2?1:-1,d=rnd(n)*70*Math.sqrt(T),r=2+rnd(n+5)*7*(1-T/1.2);
       g.fillStyle=`rgba(150,128,140,${.3*(1-T/1.2)})`;g.fillRect(Math.round(sx+side*d-r),Math.round(y-rnd(n+9)*20*T-r/2),Math.round(r*2),Math.round(r))}
     for(let n=0;n<26;n++){const side=rnd(n+40)<.5?-1:1,px=sx+side*(6+rnd(n+41)*90*T),py=y-6-(90+rnd(n+42)*120)*T+260*T*T;
       if(py<y+8){g.fillStyle=n%3?'#5a4c52':'#411827';g.fillRect(Math.round(px),Math.round(py),2+n%3,2+n%2)}}}}
 }
 function overlay(){
  g.setTransform(1,0,0,1,0,0);
  if(mode==='warp'){const k=clamp((T-.45)/.65);g.fillStyle=`rgba(24,8,44,${k})`;g.fillRect(0,0,W,H)}
  if(mode==='fall'&&T<.6){g.fillStyle=`rgba(24,8,44,${1-T/.6})`;g.fillRect(0,0,W,H)}
  if(mode==='walk3'&&T<7){g.globalAlpha=clamp(T/.5)*clamp(7-T);g.font='13px sans-serif';g.textAlign='center';
   g.fillStyle='#000';g.fillText('← → 로 걸어서 균열로 들어가세요',W/2+1,H-17);g.fillStyle='#e6d2ff';g.fillText('← → 로 걸어서 균열로 들어가세요',W/2,H-18);g.globalAlpha=1}
 }
 return{
  get active(){return !!mode},
  get warping(){return mode==='warp'},
  start(){if(mode)return;mode='walk3';T=0;x=309;y=318;face=1;phase=0},
  stop(){if(mode!=='warp')mode=null},
  tick(ms){const dt=Math.min(.05,last?(ms-last)/1000:0);last=ms;update(dt);
   if(mode==='land'&&T<.5){const s=6*(1-T/.5);g.setTransform(1,0,0,1,Math.round(Math.sin(T*90)*s),Math.round(Math.cos(T*120)*s))}},
  after(L){if(mode&&L.id==='struct'&&MAP.id!=='room1')draw()},
  end(){if(mode)overlay()},
  shake(){return mode==='land'&&T<.5},
  sim(sec){this.start();demo=true;for(let i=0;i<sec*60;i++)update(1/60);demo=false}
 }})();
