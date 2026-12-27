// 3번 방: 비 + 컷신(깨어남 → 기도 → 바위 → 검은 촉수 → 관통)
const CS3=(()=>{
 const M=__S3__, SWAP=21.4, REVEAL=SWAP+10.3, END=REVEAL+10.5, PAN=REVEAL+4, RIFT=REVEAL+6, HX=309, GY=318, ROCK={x:455,y:232}, ORIGIN=[550,262];
 const freeze=+new URLSearchParams(location.search).get('cs')||0;
 let on=false,t0=0,from=0,T=0,now=0;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), seg=(a,b)=>clamp((T-a)/(b-a)), ease=v=>v*v*(3-2*v);
 // 변이 컷씬: 원본 그림 크기 그대로 게임 화면 위에 겹쳐 그린다
 const ov=document.createElement('canvas');ov.width=1672;ov.height=941;
 ov.style.cssText='position:absolute;pointer-events:none;image-rendering:pixelated;margin:0;display:none';document.body.append(ov);
 const o=ov.getContext('2d'),smooth=v=>ease(clamp(v));
 function spread(image,progress,time){
  if(progress<=0)return;const w=ov.width,h=ov.height;
  if(progress>=1){o.drawImage(image,0,0,w,h);return}
  const edge=h+90-progress*(h+180);o.save();o.beginPath();o.moveTo(0,h);o.lineTo(0,edge);
  for(let x=0;x<=w+12;x+=12)o.lineTo(x,edge+12*Math.sin(x*.031+time*.0023)+6*Math.sin(x*.097-time*.0031)+(x<w*.48?-10:16));
  o.lineTo(w,h);o.closePath();o.clip();o.drawImage(image,0,0,w,h);o.restore()}
 function transform(){
  const show=on&&T>=SWAP&&T<REVEAL;ov.style.display=show?'block':'none';if(!show)return;
  Object.assign(ov.style,{left:cv.offsetLeft+'px',top:cv.offsetTop+'px',width:cv.offsetWidth+'px',height:cv.offsetHeight+'px',
   opacity:Math.min(seg(SWAP,SWAP+.5),1-seg(REVEAL-.6,REVEAL))});
  const t=(T-SWAP)*1000,w=ov.width,h=ov.height,amp=1.2+3.6*Math.sin(Math.PI*smooth(t/8700)),breath=1.013*(1+.002*Math.sin(t*.0038));
  o.fillStyle='#08070a';o.fillRect(0,0,w,h);o.save();
  o.translate(w/2+amp*(Math.sin(t*.041)*.63+Math.sin(t*.093)*.37),h/2+amp*(Math.sin(t*.052)*.48+Math.sin(t*.117)*.24));
  o.scale(breath,breath);o.translate(-w/2,-h/2);
  o.drawImage(img.pro_trans0,0,0,w,h);spread(img.pro_trans1,smooth((t-850)/4300),t);spread(img.pro_trans2,smooth((t-4400)/3650),t);
  o.restore();
  const f=.28*(1-Math.abs(t-890)/230);if(f>0){o.fillStyle=`rgba(23,16,24,${f})`;o.fillRect(0,0,w,h)}
  o.fillStyle='rgba(133,129,141,.05)';for(let y=3;y<h;y+=4)o.fillRect(0,y,w,1);
 }
 // 변이 뒤: 검게 물든 주인공이 서 있다
 function darkHero(){
  const s=img.r3_hero_sheet,x=R(HX-40*M.k-cam),y=R(GY-68*M.k),cx=x+M.w/2,cy=y+M.h*.6;
  const rg=g.createRadialGradient(cx,cy,4,cx,cy,52);rg.addColorStop(0,'rgba(150,130,175,.22)');rg.addColorStop(1,'rgba(150,130,175,0)');
  g.fillStyle=rg;g.fillRect(cx-52,cy-52,104,104);
  const breathe=Math.sin(now*2)>.6?1:0,cut=R(M.h*.5);                 // 숨쉬기: 상체만 1px
  g.drawImage(s,at.dark*M.w,cut,M.w,M.h-cut,x,y+cut,M.w,M.h-cut);
  g.drawImage(s,at.dark*M.w,0,M.w,cut+1,x,y+breathe,M.w,cut+1);
 }
 // 다른 차원으로 가는 균열: 가느다란 금이 그어진 뒤 벌어진다
 function rift(){
  const line=ease(seg(RIFT,RIFT+.6));if(line<=0)return;
  const open=ease(seg(RIFT+.6,RIFT+2.2)),cx=R(1568-cam),top=128,H2=184,mid=top+H2/2,P=2;
  if(cx<-90||cx>W+90)return;
  const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(R(x/P)*P,R(y/P)*P,w,h)};
  const half=y=>{const v=(y-top)/H2,n=Math.floor(y/6);
    return Math.pow(Math.sin(Math.PI*v),.8)*(2+30*open)+(rnd(n)-.5)*11*open+Math.sin(now*5+y*.11)*1.6*open};
  const shift=y=>(rnd(Math.floor(y/14)+40)-.5)*16+Math.sin(y*.05)*5;       // 지그재그 중심선
  const rg=g.createRadialGradient(cx,mid,6,cx,mid,70+40*open);
  rg.addColorStop(0,`rgba(170,110,240,${.38*open})`);rg.addColorStop(1,'rgba(170,110,240,0)');
  g.fillStyle=rg;g.fillRect(cx-120,mid-120,240,240);
  for(let y=top;y<top+H2*line;y+=P){const w=Math.max(1,half(y)),x=cx+shift(y);
    px(x-w-6,y,R(w*2+12),P,'rgba(80,42,120,.75)');px(x-w-3,y,R(w*2+6),P,'#8250b8');px(x-w-1,y,R(w*2+2),P,'#e6d2ff');
    if(w>2){px(x-w+1,y,R(w*2-2),P,'#1a0b2e');if(w>6)px(x-w*.6,y,R(w*1.2),P,'#07030f')}}
  for(let n=0;n<46*open;n++){const a=rnd(n)*6.28+now*(.6+rnd(n+5)),r=(rnd(n+9)+1-(now*.18)%1)%1,   // 안쪽의 소용돌이 별
    y=mid+Math.sin(a)*r*H2*.42,x=cx+shift(y)+Math.cos(a)*r*Math.max(0,half(y)-4);
    if(y>top+6&&y<top+H2-6)px(x,y,P,P,n%5?'#8250b8':'#f2e8ff')}
  for(let n=0;n<9;n++){const side=n%2?1:-1;let y=top+14+rnd(n+70)*(H2-28),x=cx+shift(y)+side*half(y);     // 공간에 번지는 잔금
    for(let k=0;k<(6+rnd(n+80)*14)*open;k++){x+=side*2;y+=(rnd(n*31+k)-.5)*7;px(x,y,P,P,k<5?'#e6d2ff':'#8250b8')}}
  for(let n=0;n<34*open;n++){const p=(now*(.35+rnd(n+200)*.45)+rnd(n+210))%1,a=rnd(n+220)*6.28,d=(1-p)*(46+rnd(n+230)*46);  // 빨려드는 입자
    px(cx+Math.cos(a)*d,mid+Math.sin(a)*d*1.5,P,P,`rgba(197,156,240,${p})`)}
  const fl=seg(RIFT+.6,RIFT+.72)*(1-seg(RIFT+.72,RIFT+1.3));
  if(fl>0){g.fillStyle=`rgba(197,156,240,${.4*fl})`;g.fillRect(cam*0-8,-8,W+16,H+16)}
 }
 const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const at=M.at, IMPACT=16.2;
 // 주인공 그림의 왼쪽 위 좌표
 function heroPos(){
  const u=ease(seg(IMPACT,18.2)), bob=T>18.2?Math.sin(T*1.7)*3:0, jolt=T>IMPACT&&T<16.9?Math.sin(T*70)*3*(1-seg(IMPACT,16.9)):0;
  const x0=HX-40*M.k, y0=GY-68*M.k, x1=318-M.wounds[0][0], y1=232-M.wounds[0][1];
  return[x0+(x1-x0)*u-cam+jolt, y0+(y1-y0)*u+bob]}
 function heroFrame(){
  if(T>=IMPACT)return T<16.6?at.hit:at.float;
  const TL=[[2.2,3.3,at.lie,at.push],[3.9,4.9,at.push,at.crawl],[5.3,6.6,at.crawl,at.kneel],[7.2,8.2,at.kneel,at.pray]];
  let f=at.lie;for(const[a,b,x,y]of TL)if(T>=a)f=Math.round(x+(y-x)*seg(a,b));return f}
 const wound=i=>{const[x,y]=heroPos();const w=T>=IMPACT?M.wounds[i]:M.pray[i];return[x+w[0],y+w[1]]};
 // ── 픽셀 촉수: 곡선을 따라 정수 좌표의 네모를 찍는다 ──
 function bez(p,t){const u=1-t;return[0,1].map(k=>u*u*u*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t*t*t*p[3][k])}
 function tentacle(p,grow,w0,seed,wave){
  if(grow<=0)return;const pts=[],N=130;
  for(let i=0;i<=N*grow;i++){const t=i/N,q=bez(p,t),r=bez(p,Math.min(1,t+.01)),o=bez(p,Math.max(0,t-.01));
    let nx=-(r[1]-o[1]),ny=r[0]-o[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
    const s=Math.sin(t*9-now*4+seed)*wave*Math.sin(t*Math.PI);
    pts.push([q[0]+nx*s,q[1]+ny*s,Math.max(1,w0*Math.min(1,.2+grow*2)*Math.pow(1-t/Math.max(grow,.35)*.82,.9)),nx,ny,i])}
  const dot=(x,y,d,c)=>{g.fillStyle=c;d=Math.max(1,R(d));g.fillRect(R(x-d/2),R(y-d/2),d,d)};
  for(const[x,y,w]of pts){dot(x,y-1,w+2,'#4a2f57');dot(x,y+1,w+2,'#05020a')}
  for(const[x,y,w,nx,ny,i]of pts){dot(x,y,w,'#140a18');
    if(w>3)dot(x-Math.abs(nx)*w*.22,y-Math.abs(ny)*w*.3,w*.3,'#35213c');
    if(i%11===5&&w>2){const side=(i%22<11)?1:-1;for(let k=0;k<w*.9+3;k++)dot(x+side*nx*(w*.4+k)-k*.7,y+side*ny*(w*.4+k)-k*.2,Math.max(1,3-k*.4),'#160b19')}
    if(i%17<3&&w>5)dot(x,y,1,'#8250b8')}
 }
 const ox=()=>ORIGIN[0]-cam;
 function writhing(){
  const g0=ease(seg(13.6,15)),x=ox(),y=ORIGIN[1],s=k=>Math.sin(now*2+k)*16;
  [[[x-20,y],[x-60,y-90+s(1)],[x-150,y-150+s(2)],[x-250+s(3),y-132+s(4)],9],
   [[x+6,y],[x-10,y-80],[x-20+s(5),y-120],[x-92+s(6),y-126+s(7)],8],
   [[x+22,y],[x+52,y-50],[x+20+s(8),y-96],[x+28+s(9),y-124],6],
   [[x+40,y-2],[x+70,y-20],[x+92+s(2),y-40],[x+108+s(5),y-70+s(1)],5],
   [[x-46,y+4],[x-110,y-20+s(3)],[x-170,y+44],[x-215+s(8),y+66+s(6)],6]]
  .forEach((p,i)=>tentacle(p.slice(0,4).map(([a,b])=>[x+(a-x)*.7,y+(b-y)*.7]),ease(clamp(g0*1.3-i*.07)),p[4]*.95,i*2.3,6));
 }
 const AIM=[[-24,-70,-100,-64],[-20,-42,-113,-35],[-40,19,-113,-13]];
 function spears(){
  const reach=ease(seg(15.2,IMPACT));
  AIM.forEach(([ax,ay,bx,by],i)=>{const x=ox()+[-10,0,-20][i],y=ORIGIN[1]+[0,2,4][i],[tx,ty]=wound(i),grow=ease(clamp(seg(13.9+i*.15,15.2)))*.45+reach*.55;
    const sw=(1-reach)*Math.sin(now*3+i*2)*17;
    tentacle([[x,y],[x+ax,y+ay+sw],[tx+(x-tx)*.34,ty+(by+ay)*.12-sw],[tx,ty]],grow,12-i*1.4,i*4,7*(1-reach*.5))});
 }
 function exits(){          // 몸을 뚫고 나온 끝
  if(T<IMPACT)return;const u=ease(seg(IMPACT,IMPACT+.18));
  [[-55,-35],[-52,-4],[-42,30]].forEach(([dx,dy],i)=>{const[x,y]=wound(i);
    tentacle([[x,y],[x+dx*.35,y+dy*.2],[x+dx*.7,y+dy*.6],[x+dx,y+dy]],u,6-i*.7,i*5,2);
    g.fillStyle='#661f30';for(let k=0;k<12*u;k+=2)g.fillRect(R(x+dx*k/30),R(y+dy*k/30)+1,2,2)});
 }
 function blood(){
  if(T<IMPACT)return;const cols=['#560f1c','#7e1626','#a52030','#c8323c'];
  for(let i=0;i<3;i++){const[x,y]=wound(i);
    for(let n=0;n<130;n++){const u=T-IMPACT-rnd(n+i*100)*.12;if(u<0||u>1.5)continue;   // 터지는 순간
      const a=Math.PI+(rnd(n*3+i)-.5)*(n%3?2.2:5.6),v=30+rnd(n*7+i)*130,px=x+Math.cos(a)*v*u,py=y+Math.sin(a)*v*u+170*u*u;
      const d=n%9===0?3:n%3===0?2:1;g.fillStyle=cols[(n+i)%4];g.fillRect(R(px),R(py),d,d);
      if(u<.35)g.fillRect(R(px-Math.cos(a)*4),R(py-Math.sin(a)*4),1,1)}
    for(let n=0;n<14;n++){const p=(now*(.7+rnd(n+i*9)*.6)+rnd(n*5+i))%1,px=x-4+(rnd(n+i*31)-.5)*18,py=y+4+p*p*88;   // 계속 떨어지는 핏방울
      if(T>IMPACT+.5){g.fillStyle=cols[1+n%3];g.fillRect(R(px),R(py),1,n%3?2:4)}}
    const s=ease(seg(IMPACT,IMPACT+.3));                       // 상처에 뻗친 핏줄기
    for(let n=0;n<13;n++){const a=Math.PI+(rnd(n+i*17)-.5)*3.6,l=(5+rnd(n*2+i)*20)*s;g.fillStyle=cols[1+n%2];
      for(let d=4;d<l;d+=1.5)g.fillRect(R(x+Math.cos(a)*d),R(y+Math.sin(a)*d+d*d*.006),d<l*.5?2:1,1)}}
  stains();
 }
 function stains(){
  const st=seg(IMPACT+.5,IMPACT+3);                            // 시신 위에 고이는 피
  g.fillStyle='rgba(92,21,34,.85)';for(let n=0;n<90*st;n++)g.fillRect(R(HX-40-cam+rnd(n)*90),R(314+rnd(n+50)*34),1+n%4,1+n%2);
 }
 function actor(){
  const s=img.r3_hero_sheet,[x,y]=heroPos(),f=heroFrame(),twitch=T>1&&T<2.2?R(Math.sin(T*40)):0;
  g.drawImage(s,f*M.w,0,M.w,M.h,R(x+twitch),R(y),M.w,M.h);
  const c=img.r3_cover,off=ease(seg(2.3,3.8));
  if(off<1){g.globalAlpha=1-seg(3.2,3.8);g.drawImage(c,R(HX-57-cam-off*40)+twitch,R(GY+10-c.height+off*16));g.globalAlpha=1}
 }
 function rockDraw(){
  const k=ease(seg(10.6,13.6));if(k<=0)return;const i=img.r3_rock,sh=k<1?R(Math.sin(T*60)*2):0;
  const rx=R(ROCK.x-cam+sh),ry=R(ROCK.y+(1-k)*150);g.drawImage(i,rx,ry);
  const wake=seg(12.8,13.8);if(wake>0){const p=.75+.25*Math.sin(now*5);       // 눈이 뜨인다
    M.eyes.forEach(([ex,ey])=>{for(const[r,a]of[[14,.07],[9,.12],[5,.2]]){g.fillStyle=`rgba(255,40,40,${a*wake*p})`;g.fillRect(rx+ex-r,ry+ey-R(r*.6),r*2,R(r*1.2))}
      g.fillStyle=`rgba(255,190,130,${wake*p})`;g.fillRect(rx+ex-1,ry+ey,3,1)})}
 }
 function clods(){
  for(let n=0;n<40;n++){const u=T-(10.6+rnd(n)*3.6);if(u<0||u>1.5)continue;
    const side=rnd(n+7)<.5?-1:1,x=ox()+side*(16+rnd(n+2)*56)+side*u*(20+rnd(n+3)*80),y=350-u*(100+rnd(n+4)*130)+u*u*190,d=2+R(rnd(n+5)*5);
    if(y<368){const px=R(x),py=R(y),row=(c,dy,a,b)=>{g.fillStyle=c;g.fillRect(px+a,py+dy,b,1)};     // 모서리가 깎인 돌조각
      for(let q=-1;q<=d;q++){const cut=q<1?2-q-1:q>d-2?q-d+2:0;row('#0b080a',q,cut-1,d+2-cut);if(q>=0&&q<d)row(q<d*.4?'#616064':'#333337',q,cut,Math.max(1,d-cut*2+(q&1)))}}}
 }
 function rain(){
  const P=[[230,260,7,.22],[150,360,11,.34],[50,520,18,.5]];
  P.forEach(([n,v,len,a],k)=>{g.fillStyle=`rgba(170,170,196,${a})`;
    for(let i=0;i<n;i++){const y=((rnd(i+k*999)*(H+40)+now*v)%(H+40))-30,x=((rnd(i*3+k*77)*(W+80)-y*.06-cam*(.3+k*.35))%(W+80)+W+80)%(W+80)-40;
      g.fillRect(R(x),R(y),1,len)}});
  g.fillStyle='rgba(190,190,215,.45)';                        // 바닥에 튀는 빗방울
  for(let i=0;i<60;i++){const p=(now*2.2+rnd(i))%1,cyc=Math.floor(now*2.2+rnd(i));if(p>.3)continue;
    const x=rnd(i*13+cyc)*W,y=395+rnd(i*29+cyc)*70,d=1+R(p*9);g.fillRect(R(x-d),R(y-p*6),1,1);g.fillRect(R(x+d),R(y-p*6),1,1)}
 }
 return{
  play(){on=true;t0=performance.now();from=cam;T=0},
  stop(){on=false;ov.style.display='none'},
  get busy(){return on&&T<END},
  tick(ms){now=ms/1000;if(freeze&&!on)this.play();if(!on)return;T=freeze||(ms-t0)/1000;if(T>=END&&!PL.active)PL.start();
   const lock=T<END;if(lock)cam=T<PAN?from*(1-ease(seg(0,.8))):ease(seg(PAN,RIFT))*(MAP.worldWidth-W);
   const z=lock?1+.55*(T<REVEAL?ease(seg(.2,2))*(1-ease(seg(9.8,11.4))):1-ease(seg(REVEAL+2.2,PAN))):1,fx=HX,fy=320;
   const s=2*seg(RIFT+.5,RIFT+.7)*(1-seg(RIFT+1.8,RIFT+2.6))+seg(10.2,11)*(1-seg(13.4,14))*3+(T>IMPACT?7*(1-seg(IMPACT,IMPACT+.6)):0);
   g.setTransform(z,0,0,z,fx*(1-z)+R(Math.sin(T*53)*s),fy*(1-z)+R(Math.cos(T*71)*s))},
  item(o){if(o.s!=='r3_rock')return false;if(on)rockDraw();return true},
  after(L){if(!on||L.id!=='struct')return;if(T>=REVEAL){stains();if(!PL.active)darkHero();rift();return}clods();if(T>13.6){writhing();spears()}actor();exits();blood()},
  end(){
   rain();g.setTransform(1,0,0,1,0,0);transform();
   if(!on)return;
   if(T>11&&T<REVEAL){g.fillStyle=`rgba(40,0,30,${.16*seg(13.6,15)})`;g.fillRect(0,0,W,H)}
   const f=T>IMPACT?1-seg(IMPACT,IMPACT+.35):0;if(f>0){g.fillStyle=`rgba(150,20,35,${.55*f})`;g.fillRect(0,0,W,H)}
   const dark=T<REVEAL?seg(SWAP-1,SWAP):1-seg(REVEAL,REVEAL+1.6);       // 암전
   if(dark>0){g.fillStyle=`rgba(0,0,0,${dark})`;g.fillRect(0,0,W,H)}
   const bar=R(30*Math.min(seg(0,.8),1-seg(END-1,END)));g.fillStyle='#000';g.fillRect(0,0,W,bar);g.fillRect(0,H-bar,W,bar)}
 }})();
