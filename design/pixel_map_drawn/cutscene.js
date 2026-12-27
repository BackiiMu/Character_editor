// 컷신: 깨어남 → 일어섬 → 기도 → 제단 솟음
const CS=(()=>{
 const META=__CS__, HX=272, FLOOR=354, AX=355, MX=250;
 const freeze=+new URLSearchParams(location.search).get('cs')||0;   // 디버그: ?cs=12 → 12초 장면 정지
 let on=false,t0=0,from=0,T=0;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), seg=(a,b)=>clamp((T-a)/(b-a)), ease=v=>v*v*(3-2*v);
 const at=META.hero.at, N=META.hero.count;
 // [시작시각, 끝시각, 시작프레임, 끝프레임]
 const TL=[[0,2.2,at.lie,at.lie],[2.2,3.2,at.lie,at.push],[3.2,3.9,at.push,at.push],[3.9,4.8,at.push,at.crawl],
  [5.2,6.2,at.crawl,at.rise],[6.2,7.2,at.rise,at.stand],[7.2,8.6,at.stand,at.stand2],[8.8,10,at.stand2,at.kneel],[10,11,at.kneel,N-1]];
 function heroFrame(){let f=at.lie;for(const[a,b,x,y]of TL)if(T>=a)f=Math.round(x+(y-x)*seg(a,b));return f}
 const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const rise=()=>ease(seg(13,18));
 function puff(x,y,r,a){g.fillStyle=`rgba(150,128,140,${a})`;for(let j=-2;j<=2;j++){const w=R(Math.sqrt(1-(j/2.5)**2)*r);g.fillRect(R(x-w),R(y+j*r/3),w*2,Math.max(1,R(r/3)))}}
 function mountain(o,x){
  const i=img[o.s],k=rise(),open=ease(seg(12.6,17)),half=i.width>>1;
  // 제단: 바닥 아래에서 올라온다
  if(k>0){const a=img.r2_altar,ax=AX-cam,y=R(FLOOR-a.height*k),sh=k<1?R(Math.sin(T*60)*1.5):0;
   g.save();g.beginPath();g.rect(0,0,W,FLOOR);g.clip();
   const glow=g.createLinearGradient(0,0,0,FLOOR);glow.addColorStop(0,'rgba(130,80,184,0)');glow.addColorStop(1,`rgba(130,80,184,${.45*(1-seg(18,21)*.6)})`);
   g.fillStyle=glow;for(let k2=0;k2<6;k2++){g.globalAlpha=.28;g.fillRect(ax+25+k2*13,0,a.width-50-k2*26,FLOOR)}g.globalAlpha=1;
   g.drawImage(a,ax+sh,y);
   META.flames.forEach(([fx,fy],n)=>{if(T<18+n*.25)return;const px=ax+fx,py=y+fy,f=Math.sin(T*9+n*2.4)+Math.sin(T*5.3+n*7);
    g.fillStyle=f>0?'#ffd9a0':'#d98a55';g.fillRect(px,py-(f>.7?2:1),1,f>.7?4:3);g.fillStyle='rgba(255,160,90,.1)';g.fillRect(px-4,py-5,9,11)});
   g.restore()}
  // 시체 산: 가운데부터 무너지며 좌우로 밀려난다
  for(let c=0;c<i.width;c+=3){const d=(c+1.5-half)/half,u=Math.min(1,Math.abs(d)),side=d<0?-1:1;
    const sink=open*(.1+.8*Math.pow(1-u,.8))+(open>0&&open<1?rnd(c)*.06:0),h=R(i.height*(1-sink));
    g.drawImage(i,c,0,3,i.height,x+c+R(side*105*open*(1-u*.55)),FLOOR+2-h,3,h)}
 }
 function actor(){
  const s=img.r2_hero_sheet,hx=HX-cam,M=META.hero,f=heroFrame();
  // 주인공이 묻히지 않도록 뒤에 은은한 빛
  const lit=seg(2.4,4);if(lit>0){const rg=g.createRadialGradient(hx+40,FLOOR-24,4,hx+40,FLOOR-24,54);
   rg.addColorStop(0,`rgba(196,170,196,${.42*lit})`);rg.addColorStop(1,'rgba(196,170,196,0)');g.fillStyle=rg;g.fillRect(hx-20,FLOOR-80,120,80)}
  if(T>9.6){const a=seg(9.6,12.5);for(let n=0;n<34;n++){const p=(T*(.5+rnd(n))+rnd(n+9))%1;
    g.fillStyle=`rgba(${n%3?'130,80,184':'197,156,240'},${a*(1-p)})`;
    g.fillRect(R(hx+22+rnd(n+3)*34+Math.sin(T*3+n)*3),R(FLOOR-6-p*(34+40*a)),1,n%4?2:4)}}
  const twitch=T>1&&T<2.2?R(Math.sin(T*40)):0;
  g.drawImage(s,f*M.w,0,M.w,M.h,hx+twitch,FLOOR+3-M.h,M.w,M.h);
  // 덮고 있던 시체가 흘러내린다
  const c=img.r2_cover,off=ease(seg(2.2,3.6));
  if(off<1){g.globalAlpha=1-seg(3,3.6);g.drawImage(c,R(hx-12-off*34)+twitch,R(FLOOR+3-c.height+off*18));g.globalAlpha=1}
 }
 function overlay(){
  const rumble=seg(11.4,13)*(1-seg(17.6,18.6));
  // 바닥 균열
  const cr=seg(11.4,13);
  if(cr>0)for(let n=0;n<14;n++){const side=n%2?1:-1,len=R(cr*(40+rnd(n)*120));let x=AX+105-cam,y=FLOOR-2+n%5;
    g.fillStyle=n%3?'#8250b8':'#c59cf0';for(let d=0;d<len;d+=3){g.fillRect(R(x),R(y),3,1);x+=3*side;y+=(rnd(n*50+d)-.5)*2;y=clamp(y,FLOOR-3,FLOOR+12)}}
  if(rumble>0){for(let n=0;n<70;n++){const p=(T*(.35+rnd(n)*.5)+rnd(n+1))%1,x=AX-70+rnd(n+2)*350-cam;
     puff(x+(rnd(n+4)-.5)*50*p,FLOOR-p*55,4+p*14*rnd(n+5),.16*rumble*(1-p))}}
  // 튀어오르는 돌조각
  for(let n=0;n<22;n++){const u=T-(12.8+rnd(n)*3.6);if(u<0||u>1.6)continue;
    const side=rnd(n+7)<.5?-1:1,x=AX+105+side*(30+rnd(n+2)*60)+side*u*(30+rnd(n+3)*90)-cam,y=FLOOR-20-u*(150+rnd(n+4)*120)+u*u*190;
    if(y<FLOOR)g.drawImage(img['rock'+n%4],R(x),R(y))}
  const flash=seg(12.9,13.05)*(1-seg(13.05,13.8));
  if(flash>0){g.fillStyle=`rgba(197,156,240,${flash*.5})`;g.fillRect(-8,-8,W+16,H+16)}
  g.setTransform(1,0,0,1,0,0);
  const bar=R(30*Math.min(seg(0,.8),1-seg(21,22)));
  g.fillStyle='#000';g.fillRect(-8,-8,W+16,bar+8);g.fillRect(-8,H-bar,W+16,bar+8);
 }
 return{
  play(){on=true;t0=performance.now();from=cam;T=0},
  stop(){on=false},
  get busy(){return on&&T<22},
  tick(ms){if(freeze&&!on&&!PL.active&&MAP.id==='room2'){this.play()}if(!on||MAP.id!=='room2')return;T=freeze||(ms-t0)/1000;if(T>=22)return;cam=from*(1-ease(seg(0,.8)));
   const z=1+1.2*ease(seg(.2,2))*(1-ease(seg(11.2,13.2))),fx=HX+40,fy=340;
   const s=seg(11.4,13)*(1-seg(17.6,18.6))*3;g.setTransform(z,0,0,z,fx*(1-z)+R(Math.sin(T*53)*s),fy*(1-z)+R(Math.cos(T*71)*s))},
  item(o,x){if(!on||o.s!=='r2_mountain'||o.x!==MX)return false;mountain(o,R(x));return true},
  after(L){if(on&&L.id==='struct')actor()},
  end(){if(on&&MAP.id==='room2')overlay()}
 }})();
