// Render with Node.js 22.2+ using node run.mjs
import {writeFileSync, readFileSync} from 'node:fs'

const C={
  // hair, fringe, face, shadow
  h:0xece0d8, i:0xfff2df, m:0xdac6bb, n:0xb79b91, u:0x916f69,
  f:0xf1dbce, g:0xdbc1b1, s:0xc4a999, e:0x795956,
  // orange clips and weapon accents
  a:0xf19a34, o:0xbb6426, y:0xffce76, r:0xa04824,
  // charcoal, gunmetal, ribbon, cotton
  k:0x191921, b:0x25252e, d:0x303039, j:0x383944, l:0x444852,
  p:0x515660, v:0x777887, t:0xb4afaf, w:0xece7e1, W:0xfffdf8,
  x:0xffffff, R:0xff3c23, D:0xcd2820, G:0xffb64b, Y:0xffe598, I:0xfff6d8
}
let width,height,pix,dx=0,dy=0,dir=1,seed
const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const color=c=>typeof c==='number'?c:C[c]
function put(x,y,c){
  x=dx+dir*Math.round(x);y=dy+Math.round(y)
  if(x<0||x>=width||y<0||y>=height)return
  if(color(c)===undefined)throw Error('unknown ink '+c)
  pix[y*width+x]=color(c)
}
function at(x,y,fn,mirror=1){
  const state=[dx,dy,dir]
  dx+=dir*x;dy+=y;dir*=mirror;fn()
  ;[dx,dy,dir]=state
}
function stamp(x,y,s){
  s.trim().split(/\s+/).forEach((row,r)=>{
    for(let i=0;i<row.length;i++)if(row[i]!=='.')put(x+i,y+r,row[i])
  })
}

function line(c,x,y,X,Y){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
  for(let i=0;i<=n;i++)put(x+(X-x)*i/n,y+(Y-y)*i/n,c)
}
function path(c,...a){
  for(let i=2;i<a.length;i+=2)line(c,a[i-2],a[i-1],a[i],a[i+1])
}
// Even-odd scanline fill. Quantise only at rasterisation.
function poly(c,...a){
  const ys=a.filter((_,i)=>i%2)
  for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){
    const xs=[]
    for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
      const Y=y+.5
      if((a[i+1]>Y)!==(a[j+1]>Y))xs.push(a[i]+(a[j]-a[i])*(Y-a[i+1])/(a[j+1]-a[i+1]))
    }
    xs.sort((a,b)=>a-b)
    for(let i=0;i<xs.length;i+=2)
      for(let x=Math.round(xs[i]);x<Math.round(xs[i+1]);x++)put(x,y,c)
  }
}
function oval(c,x,y,w,h){
  for(let j=-h;j<=h;j++){
    const r=Math.round(Math.sqrt(1-(j/h)**2)*w)
    line(c,x-r,y+j,x+r,y+j)
  }
}
function blend(a,b,t){
  t=Math.max(0,Math.min(1,t))
  return [0,8,16].reduce((n,k)=>n|(Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)<<k),0)
}

Object.assign(C,{A:0x562938,B:0x89343a,F:0xc14c36,H:0xed7541,J:0xffac61,
  T:0x14606b,U:0x119896,V:0x45e3c6,Z:0xb4fff0,L:0x95746b,M:0xe8ab86,N:0xffd9a5,
  P:0x283049,Q:0x454768,S:0x70759b,O:0xd5b791,E:0x111426})
width=288;height=176;seed=95;dx=16;dy=30
const nFrames=120, rad=Math.PI/180, {sin,cos,round,hypot}=Math, clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
function bar(c,x,y,u,v,d,end=d){
  const a=Math.atan2(v-y,u-x),i=sin(a),j=-cos(a)
  poly(c,x+i*d,y+j*d,u+i*end,v+j*end,u-i*end,v-j*end,x-i*d,y-j*d)
}
function curve(c,x,y,rx,ry,a,b){
  let prev
  for(let i=a;i<=b;i++){
    const p=[x+rx*cos(i*rad),y+ry*sin(i*rad)]
    if(prev)line(c,...prev,...p)
    prev=p
  }
}
const bg=new Uint32Array(width*height)
pix=bg
for(let y=-dy;y<height-dy;y++)for(let x=-dx;x<width-dx;x++){
  let v=clamp(1-((x-125)/173)**2-((y-79)/109)**2)
  put(x,y,blend(0x181c2a,0x46475b,round(v*20)/20))
}
for(let i=0;i<4;i++){
  curve(0x505163,128,79,101,52,i*90+4,i*90+86)
  curve(0x34374c,128,79,97,49,i*90+4,i*90+86)
  const x=128+101*cos(i*90*rad),y=79+52*sin(i*90*rad)
  poly(0x77758a,x-3,y,x,y-2,x+3,y,x,y+2)
}
for(let i=0;i<160;i++){
  const x=roll()*288-16,y=roll()*176-30
  line(roll()<.5?0x393c52:0x47495e,x,y,x+roll()*3,y)
}
// Hand keyed lower body, shoulder line and grip. Coordinates are rooted at the pelvis.
// frame, x, floor, crouch, lift, lean, split, blade angle, wrist forward, wrist down, ponytail lift
const track=[
[0,85,102,0,0,2,14,-18,5,-2,0],
[8,85,102,1,0,3,14,-16,5,-1,1],
[16,85,102,0,0,2,14,-19,5,-2,0],
[21,82,103,4,0,-2,17,-64,-3,-9,4],
[26,79,104,10,0,4,20,-152,-7,-16,9],
[28,81,104,10,0,8,21,-143,-3,-15,10],
[30,106,102,8,3,12,21,-79,17,-20,19],
[32,136,98,9,0,12,24,-15,21,-6,21],
[33,141,98,10,0,13,24,14,22,0,19],
[36,141,98,10,0,13,24,14,22,0,18],
[40,145,97,7,0,9,22,33,14,0,16],
[44,145,97,3,0,4,17,57,2,-5,9],
[47,139,99,8,0,-3,21,142,-8,-1,6],
[49,132,100,10,0,-6,23,185,-11,-3,10],
[51,121,104,7,1,8,22,270,14,-9,15],
[53,118,105,9,0,12,24,351,18,-3,16],
[56,118,105,9,0,12,24,351,18,-3,14],
[60,124,104,11,0,12,22,378,14,6,8],
[63,126,104,12,0,9,21,379,8,5,3],
[65,133,101,5,3,4,18,348,14,-6,3],
[67,143,97,1,13,-1,14,307,15,-15,0],
[69,147,94,2,18,-5,13,269,5,-16,2],
[71,148,94,2,19,-6,13,250,3,-16,3],
[75,148,94,4,10,-2,15,204,0,-13,17],
[79,148,94,12,0,12,22,159,7,-2,24],
[82,148,94,11,0,9,21,165,4,0,13],
[87,146,95,3,0,1,17,170,3,-3,3],
[92,139,96,7,0,4,17,157,10,-8,5],
[96,108,98,2,10,7,14,123,9,-9,7],
[99,89,101,4,5,4,15,55,10,-12,8],
[102,85,102,9,0,6,18,-3,8,-3,16],
[106,85,102,6,0,5,17,-12,6,-1,6],
[114,85,102,0,0,2,14,-19,5,-2,1],
[120,85,102,0,0,2,14,-18,5,-2,0]]
function pose(f){
  const i=track.findIndex(row=>row[0]>f),a=track[i-1],b=track[i]
  const t=(f-a[0])/(b[0]-a[0])
  return a.map((q,j)=>mix(q,b[j],t))
}
function knight(f){
  const [,x,y,b,h,l,s,deg,m,n,lift]=pose(f)
  const a=deg*rad, vx=cos(a),vy=sin(a)
  const Y=round(y-29+b-h),X=round(x),air=clamp(h/14)
  at(X,Y,()=>{
    const front=[s-air*6,27-b-air*8],back=[-s+air*5,26-b-air*3]
    function leg([u,v],far){
      const kx=u*.55+3+b*.42+(far?0:air*5),ky=v*.48-(far?0:b*.3)-air*5
      bar('E',0,0,kx,ky,5.5,4.5)
      bar('E',kx,ky,u,v,4.4,2.5)
      oval('E',kx,ky,4,4)
      bar(far?'P':'Q',0,-1,kx,ky,4.3,3.6)
      oval(far?'P':'Q',kx,ky,3,3)
      bar('P',kx,ky,u,v-2,3.6,2.2)
      bar(far?'j':'S',kx-3,ky-1,kx+2,ky-3,1.1,1)
      bar(far?'T':'U',mix(kx,u,.52),mix(ky,v,.52),mix(kx,u,.67),mix(ky,v,.67),3)
      stamp(round(u)-3,round(v)-4,`
.Ebbbk....
.EbPPk....
.kdbbkk...
.kbbPwwk..
.kbbbkkbk.
.wwwwwwwt.
.kkkkkkkk.`)
    }
    leg(back,true)
    leg(front,false)
    const cx=round(l),cy=round(-17+Math.abs(l)*.38)
    const wind=sin(f*Math.PI/10)
    // Cropped ivory jacket, sash, two ribbons
    for(let j=0;j<2;j++){
      let r=-3,q=-3
      for(let i=0;i<20;i++){
        const p=-4-i*(1+lift/40),z=-3+(i/20)*(11+j*5-lift*.85)+2*sin(i*.34-f*.43+j)
        bar(j?'T':'U',r,q,p,z,2.4-i*.09,2.4-i*.09)
        r=p;q=z
      }
    }
    bar('k',0,2,cx,cy,7.5,7)
    bar('O',-1,-2,cx-1,cy,6.7,7)
    bar('w',-3,-4,cx-3,cy,2.8,4.7)
    bar('b',3,-3,cx+3,cy,1.7,2.5)
    bar('T',-7,0,6,-2,2.2)
    line('V',-7,-1,6,-3)
    stamp(0,-4,`aaay
ayky
oaaa`)
    const grips=[-11,11].map(d=>[m+vx*d,n+vy*d])
    for(let j=1;j>=0;j--){
      const [u,v]=grips[j],p=cx+(j?4:-4),q=cy+2
      const dist=hypot(u-p,v-q)||1
      const bend=Math.sqrt(Math.max(0,11**2-dist**2*.25))*(j?-1:1)
      const ex=(p+u)/2-(v-q)/dist*bend,ey=(q+v)/2+(u-p)/dist*bend
      bar('b',p,q,ex,ey,5,3.8);bar('b',ex,ey,u,v,4,2.6)
      oval('b',ex,ey,3,3)
      bar(j?'L':'O',p,q,ex,ey,4.3,3)
      oval(j?'L':'O',ex,ey,3,3)
      bar(j?'O':'w',p-1,q-1,ex-1,ey-1,3,1.4)
      bar('P',ex,ey,u,v,3,2.3)
      bar(j?'T':'V',mix(ex,u,.7),mix(ey,v,.7),mix(ex,u,.82),mix(ey,v,.82),2.8)
    }
    at(cx,cy,()=>{
      // A tied, flame-red ponytail with delayed secondary motion
      for(let j=0;j<2;j++){
        let rx=-6,ry=-13
        for(let i=1;i<=21;i++){
          const z=i/21,ax=-6-(.4+lift*.04)*i-4*sin(z*3.9+wind*.7)-j*2*z,
          ay=-13-6*sin(z*3.14)+(14-lift+wind*4+j*5)*z
          const w=(1-z)*3+sin(z*Math.PI)*2+.3
          oval(j?'B':'A',ax,ay,round(w),round(w*.75+.3))
          if(j)bar('F',rx,ry-1,ax,ay-1,w*.62,w*.6)
          rx=ax;ry=ay
        }
      }
      stamp(-10,-17,`
...........FFH....
...BA...BFFHHFFF..
..FFBA.BFHHFFFFFB.
..ABVUBFFHHHFFHHFB
...ATUBFHFHHFFFHFFB
.....ABFFHFFFFBFFFBB
....ABFFFBFFBBNFBFFB
....ABFFBBBBMNNBBFB.
.....ABFBABMNNEENB..
.....AABMMNMNNGENN..
......ABLBMMNNNMMN..
......AABAMMMNNNN...
.......AAAALMMMML...
.......TVVVUUTTTT...
.....TVVVUUUUUVVUT..
....TUUTTTTTUUUUT...
......TTTTTTTTT.....`)
      if(f===9||f===10)line('M',4,-8,6,-8)
      path('V',-5,-3,-11,wind*2-4,-19,round(wind*3-4-lift*.25))
      path('U',-6,-2,-11,wind*2-3,-20,round(wind*3-3-lift*.25))
    })
    function pt(q,t){return [m+vx*q-vy*t,n+vy*q+vx*t]}
    function shape(c,...coords){let a=[];for(let i=0;i<coords.length;i+=2)a.push(...pt(coords[i],coords[i+1]));poly(c,...a)}
    bar('E',...pt(-37,0),...pt(38,0),1.7)
    line('p',...pt(-35,-1),...pt(35,-1))
    for(const side of [-1,1]){
      const k=side===1?1:.83
      const blade=(c,...co)=>shape(c,...co.map((q,j)=>q*side*(j?j%2?1:k:1)))
      blade('W',29,-2,38,-4,55,-5,45,1,36,4,29,2)
      blade('E',29,-2,37,-4,53,-5,43,0,36,2,29,2)
      bar('a',...pt(side*26,0),...pt(side*29,0),3.3,2.6)
      line('Y',...pt(side*29,-side),...pt(side*40,-side*3))
      line('V',...pt(side*32,0),...pt(side*40,-side))
      line('o',...pt(side*14,0),...pt(side*23,0))
    }
    for(const [x,y] of grips)stamp(round(x)-2,round(y)-2,`
.bkkk.
bssggk
bggfgk
.bggsk
..kkk.`)
  })
}

// Curved, asymmetric trails. Outer and inner edge are sampled independently.
function arc(c,x,y,rx,ry,begin,end,w,phase=0){
  const left=[],right=[]
  for(let i=0;i<=96;i++){
    const t=i/96,a=mix(begin,end,t)*rad, z=w*Math.pow(sin(Math.PI*t),.74)*(.34+t)
    const t1=x+rx*cos(a),t2=y+ry*sin(a)+phase*cos(a)
    left.push(t1,t2)
    right.unshift(t1-z*cos(a),t2-z*sin(a))
  }
  poly(c,...left,...right)
}
function streak(c,x,y,X,Y,b){
  const dx=X-x,dy=Y-y,S=hypot(dx,dy)||1,i=b*dy/S,j=-b*dx/S
  poly(c,x,y,x+.61*dx+i,y+.61*dy+j,X,Y,x+.61*dx-i,y+.61*dy-j)
}
function wake(f){
  for(const [lo,hi,x,y,sign] of [[28,44,76,102,-1],[48,60,152,96,1],[64,76,122,104,-1],[78,90,147,94,1],[101,113,86,102,1]]){
    if(f<lo||f>hi)continue
    const u=(f-lo)/(hi-lo)
    seed=lo*128
    for(let i=0;i<25;i++){
      const r=(4+roll()*41)*u,px=x+(i<20?sign:-sign)*r,py=y-(4+roll()*13)*4*u*(1-u)+roll()*3
      const size=(roll()*2.6+.4)*(1-u)
      if(size>.32)bar(i%5===0?'Y':i%3===0?'w':'v',px,py,px-sign*size*3,py,size,size*.2)
    }
  }
}
function fx(f){
  if(f>=29&&f<43){
    const t=clamp((f-29)/4),fade=clamp((43-f)/7)
    const a=-153+(1-fade)*179,b=-120+t*155+(1-fade)*25
    arc('G',146,82,76,68,a+10,b-6,16*fade)
    arc('x',146,82,75,66,a,b,21*fade**2)
    arc('W',146,82,79,70,a+40,b+5,2.8*fade)
    arc('I',146,82,60,60,a+10,b-10,3*fade)
  }
  if(f>=49&&f<=62){
    const u=clamp((f-49)/4),fade=clamp((62-f)/6)
    const a=155+(1-fade)*184,b=182+224*u+(1-fade)*45
    arc('x',128,76,94,42,a,b,16*fade*fade,-6)
    arc('W',128,76,97,46,a+18,b-20,2*fade,-6)
    arc('V',128,76,89,39,a+100,b-28,4*fade,-6)
  }
  if(f>=64&&f<77){
    const t=clamp((f-64)/5),fade=clamp((77-f)/6)
    const a=72-(1-fade)*125,b=40-t*144
    arc('a',144,65,79,59,a,b,30*fade)
    arc('I',144,65,78,59,a-3,b-3,24*fade**2)
    arc('W',144,65,82,62,a+6,b+5,3*fade)
    arc('G',144,65,56,55,a,b-8,7*fade)
  }
}
function strikes(f){
  for(const [first,hold,x,y,sign] of [[32,36,203,84,1],[53,56,181,83,1],[67,70,201,47,1]]){
    if(f<first||f>hold+10)continue
    const t=Math.max(0,f-hold)/10, q=1-t, r=(f-first)*.03+t
    seed=9034+first
    if(f<=hold+2){
      for(const [a,w,c] of [[-.34,1.9,'R'],[.41,1.5,'R'],[.12,1,'x'],[-.6,.8,'G']]){
        streak(c,x-60*q,y-a*60*q,x+48*q,y+a*48*q,w*q)
      }
      for(let i=0;i<9;i++){
        const a=i*2.4,sz=roll()*22*q
        streak(i%2?'x':'Y',x+sz*cos(a),y+sz*sin(a),x,y,2*q)
      }
    }
    for(let i=0;i<38;i++){
      const a=roll()*6.28,h=(roll()*38+14)*r+2,
       X=x+cos(a)*h+sign*r*9,Y=y+sin(a)*h*.72-18*r+23*r*r,
       len=roll()**3*14*q+1
      line(['W','G','R','Y','R'][i%5],X,Y,X+len*cos(a),Y+len*sin(a)*.75)
    }
  }
}
function render(f){
  pix=bg.slice();seed=97
  const [,x,y,b,h,l,s]=pose(f)
  if([32,53,68].includes(f))pix.fill(0x232836)
  oval(0x34364a,x,y+1,round(s+10-h*.4),5)
  oval(0x26283b,x,y+1,round(s+3-h*.45),3)
  wake(f)
  if(f>=29&&f<=32 || f>=50&&f<=53 || f>=65&&f<=68){
    for(const t of [3,2]){
      const layer=pix.slice()
      knight(f-t)
      for(let j=0;j<pix.length;j++)if(pix[j]!==layer[j])pix[j]=t===3?0x46546a:0x53767e
    }
  }
  fx(f);knight(f)
  if(f>=52&&f<61){
    const v=clamp((61-f)/6)
    arc('W',128,76,94,42,407,407+105*v,7*v,-6)
    arc('x',128,76,94,45,429,429+70*v,2*v,-6)
  }
  strikes(f)
  return pix
}


// 16 drawings per stride. Shoe positions in ground coordinates, not body coordinates.
// During stance the sole travels left exactly six dots per frame, as does the track.
// ankle X, ankle Y, knee X, knee Y, shoe pitch
const steps=[
 [ 11,-4, 11,-18,-8], [  5,-4, 11,-17, 0], [ -1,-4, 9,-14,0], [ -7,-4, 6,-13,0],
 [-13,-6,  1,-12,20], [-18,-10,-4,-15,39],[-21,-15,-7,-18,60],[-21,-19,-7,-18,77],
 [-17,-21,-4,-15,91], [-12,-21, 2,-13,98], [ -6,-20, 8,-13,89], [ 0,-18,13,-17,76],
 [  6,-16,14,-23,55], [ 13,-14,15,-28,27], [ 18,-10,14,-25, 2], [16,-7,13,-21,-14]
]
const rise=[28,25,24,25,27,29,31,31]
function boot(x,y,angle,far){
  const a=rad*angle
  const p=(u,v)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
  function cut(c,...pts){
    let out=[]
    for(let i=0;i<pts.length;i+=2)out.push(...p(pts[i],pts[i+1]))
    poly(c,...out)
  }
  cut('E',-3,-3,2,-3,4,0,8,1,8,3,6,4,-3,4)
  cut(far?'l':'w',-3,1,7,1,7,3,-3,3)
  cut('b',-3,-2,2,-2,6,1,0,2,-3,1)
  line(far?'p':'w',...p(1,-1),...p(3,0))
  line(far?'T':'V',...p(-3,-1),...p(-2,-1))
}
function stride(i,hip,far,up){
  let [u,v,k,q,pitch]=steps[i]
  if(up){
    const tuck=far?[-19,-22,-6,-17,78]:[10,-14,15,-28,39]
    ;[u,v,k,q,pitch]=steps[i].map((val,j)=>mix(val,tuck[j],up))
  }
  const a=far?'P':'Q'
  bar('E',0,-hip,k,q,5.3,4.4)
  oval('E',k,q,4,4)
  bar('E',k,q,u,v,4.2,2.5)
  bar(a,0,-hip,k,q,4.4,3.4)
  oval(a,k,q,3,3)
  bar(far?'b':'P',k,q,u,v,3.4,1.8)
  bar(far?'l':'S',k-2,q-1,k+2,q-2,1)
  bar(far?'T':'U',mix(k,u,.5),mix(q,v,.5),mix(k,u,.68),mix(q,v,.68),3)
  boot(u,v,pitch,far)
}
function ribbonRun(x,y,len,b,ph,c,shade){
  let ax=x,ay=y
  for(let i=1;i<=len;i++){
    const t=i/len
    const u=x-i,v=y+b*t+sin(ph-i*.21)*t*3+sin(ph*.5-t*4)*t*2
    const h=2*(1-t)+.45
    bar(c,ax,ay,u,v,h)
    line(shade,ax,ay-h,u,v-h)
    ax=u;ay=v
  }
}
function arm(sx,sy,ex,ey,hx,hy,far){
  bar('E',sx,sy,ex,ey,4.9,3.9)
  bar('E',ex,ey,hx,hy,4,2.6)
  oval('E',ex,ey,4,4)
  bar(far?'L':'O',sx,sy,ex,ey,4.1,3.1)
  oval(far?'L':'O',ex,ey,3,3)
  bar(far?'O':'w',sx-1,sy-1,ex-1,ey-1,3,1.7)
  bar('P',ex,ey,hx,hy,3.1,2.2)
  bar(far?'T':'V',mix(ex,hx,.68),mix(ey,hy,.68),mix(ex,hx,.85),mix(ey,hy,.85),2.9)
  oval(far?'s':'g',hx,hy,2,2)
}
function runWeapon(u,v,deg){
  const vx=cos(deg*rad),vy=sin(deg*rad),m=u+2*vx,n=v+2*vy
    function pt(q,t){return [m+vx*q-vy*t,n+vy*q+vx*t]}
    function shape(c,...coords){let a=[];for(let i=0;i<coords.length;i+=2)a.push(...pt(coords[i],coords[i+1]));poly(c,...a)}
    bar('E',...pt(-37,0),...pt(38,0),1.7)
    line('p',...pt(-35,-1),...pt(35,-1))
    for(const side of [-1,1]){
      const k=side===1?1:.83
      const blade=(c,...co)=>shape(c,...co.map((q,j)=>q*side*(j?j%2?1:k:1)))
      blade('W',29,-2,38,-4,55,-5,45,1,36,4,29,2)
      blade('E',29,-2,37,-4,53,-5,43,0,36,2,29,2)
      bar('a',...pt(side*26,0),...pt(side*29,0),3.3,2.6)
      line('Y',...pt(side*29,-side),...pt(side*40,-side*3))
      line('V',...pt(side*32,0),...pt(side*40,-side))
      line('o',...pt(side*14,0),...pt(side*23,0))
    }

  stamp(round(u)-2,round(v)-2,`
.kggg.
bssggk
bggfgk
.bggsk
..kkk.`)
}
// The free arm swings in opposition to the far knee. The near hand carries the glaive.
function runner(f,leap){
  const i=f%16,k=i%8,ph=i*Math.PI/8,cycle=ph*2
  const w=leap?clamp((f-12)/20):0,arc=4*w*(1-w)
  const load=leap?Math.max(0,1-Math.abs(f-10)/3,1-Math.abs(f-34)/3):0
  const jump=round(arc*37)
  const hip=round(mix(rise[k],27,arc)-load*3),x=116+round(6*sin(f*Math.PI/24)),floor=98
  const swing=cos(ph+.54), lean=round(8+sin(cycle-.3)-arc*4+load*4)
  const bob=round(-14+sin(cycle+.25)+arc*-1)
  oval(0x31344a,x-1,floor+1,round(23-arc*7),3)
  oval(0x242838,x-1,floor+1,round(16-arc*10),2)
  // Dust kicked up on toe-off; the previous step is still dissipating.
  for(let j=0;j<2;j++){
    const age=(f+4)%8+8*j,born=f-age
    if(age>12||leap&&born>12&&born<32)continue
    seed=90+((born+48)%48)
    const px=116+round(6*sin(born*Math.PI/24))-11-6*age
    for(let n=0;n<10;n++){
      const a=age/13,rx=px-roll()*(age*1.7+3),ry=floor+roll()*2-4*a*(1-a)*roll()*9
      const r=round(roll()*(1-a)*2)
      if(r)oval(n%3?'v':'t',rx,ry,r,Math.max(0,r-1))
      else if(a<.7)put(rx,ry,'v')
    }
  }
  at(x,floor-jump,()=>{
    stride((i+8)%16,hip,true,arc)
    at(0,-hip,()=>{
      const sh=lean+3
      arm(sh,bob,sh+8*swing,bob+9,sh+9+9*swing,bob+5-8*swing,true)
    })
    stride(i,hip,false,arc)
    at(0,-hip,()=>{
      const cx=lean,cy=bob
      ribbonRun(-4,0,23,5,cycle,'T','U')
      ribbonRun(-3,-1,28,-1,cycle+.65,'U','V')
      bar('E',0,1,cx,cy,7.5,7)
      bar('O',-1,-2,cx-1,cy,6.5,7)
      bar('w',-3,-3,cx-4,cy-1,2.7,4.2)
      bar('b',4,-3,cx+4,cy,1.8,2.5)
      bar('T',-7,-2,6,0,2.3)
      line('V',-6,-3,6,-1)
      stamp(2,-3,`aaay
ayky
oaaa`)
      const handX=round(4-10*swing),handY=round(-3+3*swing+arc*2)
      arm(cx-3,cy+1,cx-10-8*swing,cy+9+3*swing,handX,handY,false)
      at(cx,cy,()=>{
        ribbonRun(-4,-1,33,-3+sin(cycle)*1.2,cycle+.6,'U','V')
        for(let j=0;j<2;j++){
          let ax=-6,ay=-13
          for(let h=1;h<=26;h++){
            const t=h/26,u=-6-h-j*t,v=-13-4*sin(t*3.45)+t*(3+j*3+sin(cycle-t*3.5)*5+sin(ph-t)*2)
            const r=(1-t)*3+sin(t*3.14)*2+.25
            oval(j?'B':'A',u,v,round(r),round(.7*r))
            if(j)bar('F',ax,ay-1,u,v-1,r*.72,r*.68)
            ax=u;ay=v
          }
        }
      stamp(-10,-17,`
...........FFH....
...BA...BFFHHFFF..
..FFBA.BFHHFFFFFB.
..ABVUBFFHHHFFHHFB
...ATUBFHFHHFFFHFFB
.....ABFFHFFFFBFFFBB
....ABFFFBFFBBNFBFFB
....ABFFBBBBMNNBBFB.
.....ABFBABMNNEENB..
.....AABMMNMNNGENN..
......ABLBMMNNNMMN..
......AABAMMMNNNN...
.......AAAALMMMML...
.......TVVVUUTTTT...
.....TVVVUUUUUVVUT..
....TUUTTTTTUUUUT...
......TTTTTTTTT.....`)

      })
      runWeapon(handX,handY,-13+sin(ph+.2)*4+2*sin(cycle)+arc*15)
    })
  })
}

const lane=bg.slice()
for(let y=-dy;y<height-dy;y++){
  for(let x=-dx;x<width-dx;x++){
    let val=clamp(1-((x-125)/210)**2-((y-63)/111)**2)
    lane[(y+dy)*width+x+dx]=blend(0x181c2a,0x46475b,round(val*16)/16)
  }
}
const marks=[]
seed=765
for(let j=0;j<92;j++)marks.push([round(roll()*288),round(roll()*174)-30,round(roll()*6),j%3?0x414458:0x535368])
function sprint(f,leap=false){
  pix=lane.slice()
  const drift=round(6*sin(f*Math.PI/24)), pos=(x,ratio=1)=>(x+720-ratio*f*6+drift)%288-16
  for(const [x,y,w,c] of marks){
    const u=pos(x)
    line(c,u,y,u+w,y)
  }
  for(const y of [30,116]){
    const c=y===30?0x414358:0x47485e
    for(let i=0;i<6;i++){
      const x=pos(48*i)
      line(c,x-18,y,x+16,y)
      line(c,x-8,y+2,x+4,y+2)
      poly(0x6a687a,x+21,y,x+24,y-2,x+27,y,x+24,y+2)
    }
  }
  for(let i=0;i<3;i++){
    let x=pos(i*96)
    path(0x56576c,x-4,108,x,106,x-4,104)
    path(0x56576c,x,108,x+4,106,x,104)
  }
  runner(f,leap)
  return pix
}

// EXPORTS
const pal=new Map()
const sequence=jump=>Array.from({length:48},(_,f)=>Uint8Array.from(sprint(f,jump),c=>{
  if(!pal.has(c))pal.set(c,pal.size)
  return pal.get(c)
}))
const running=sequence(false),jumping=sequence(true)
if(pal.size>256)throw Error('Too many colours')
const le=n=>Buffer.from([n&255,n>>8])
function compress(raster){
  const dict=new Map(),out=[]
  let size=9,next=258,acc=0,bits=0
  function emit(k){
    acc|=k<<bits;bits+=size
    while(bits>=8){out.push(acc&255);acc>>>=8;bits-=8}
  }
  emit(256)
  let prefix=raster[0]
  for(let i=1;i<raster.length;i++){
    const s=raster[i],key=prefix*256+s,entry=dict.get(key)
    if(entry!==undefined){prefix=entry;continue}
    emit(prefix)
    if(next===(1<<size)&&size<12)size++
    if(next<4096)dict.set(key,next++)
    else{emit(256);size=9;next=258;dict.clear()}
    prefix=s
  }
  emit(prefix)
  if(next===(1<<size)&&size<12)size++
  emit(257)
  if(bits)out.push(acc&255)
  const bytes=[8]
  for(let i=0;i<out.length;i+=255)bytes.push(Math.min(255,out.length-i),...out.slice(i,i+255))
  bytes.push(0)
  return Buffer.from(bytes)
}
function gif(z,frames,file){
  const table=Buffer.alloc(768)
  for(const [rgb,i] of pal)table.writeUIntBE(rgb,i*3,3)
  const out=[Buffer.from('GIF89a'),le(width*z),le(height*z),Buffer.from([247,0,0]),table,
    Buffer.from([33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])]
  for(let i=0;i<frames.length;i++){
    const cur=frames[i],prev=frames[i-1]
    let x0=width,y0=height,x1=0,y1=0
    for(let j=0;j<cur.length;j++)if(!prev||cur[j]!==prev[j]){
      const x=j%width,y=Math.floor(j/width)
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
    }
    if(x0===width)x0=y0=0
    const w=(x1-x0+1)*z,h=(y1-y0+1)*z
    const raster=new Uint8Array(w*h)
    for(let y=0;y<h;y++){
      const k=(Math.floor(y/z)+y0)*width+x0
      for(let x=0;x<w;x++)raster[y*w+x]=cur[k+Math.floor(x/z)]
    }
    out.push(Buffer.from([33,249,4,4,4,0,0,0,44]),le(x0*z),le(y0*z),le(w),le(h),Buffer.from([0]),compress(raster))
  }
  out.push(Buffer.from([59]))
  writeFileSync(new URL(file,import.meta.url),Buffer.concat(out))
}
gif(4,running,'run.gif')
gif(4,jumping,'jump.gif')
const src=readFileSync(import.meta.url.startsWith('file:')?new URL(import.meta.url):'', 'utf8')
const core=src.slice(src.indexOf('const C='),src.indexOf('// EXPORTS'))
const page=`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>양날창 · 도트 모션</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#10121c;color:#f7f5f3;font:15px system-ui}
main{width:min(96vw,1152px,136vh)}canvas{width:100%;display:block;image-rendering:pixelated;border-radius:8px;cursor:pointer}
nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0}
button,select{font:inherit;color:inherit;background:#292e43;border:0;border-radius:8px;min-height:40px;padding:0 14px;cursor:pointer}
button:hover{background:#384159}#toggle{background:#89f1d9;color:#101b25;font-weight:650;min-width:90px}
input{width:100%;accent-color:#83ecda;margin:18px 0 0}output{font-variant-numeric:tabular-nums;margin-left:auto;color:#b0c1d8}
</style><main>
<canvas width="288" height="176" aria-label="달리기와 점프, 양날창 연속 공격"></canvas>
<input aria-label="재생 위치" type="range" min="0" max="119" step="1" value="0">
<nav><select id="mode" aria-label="동작"><option value="run">달리기</option><option value="jump">달리기 + 점프</option><option value="attack">연속 공격</option></select><button id="toggle">일시정지</button><button id="prev" aria-label="이전 프레임">◀</button><button id="next" aria-label="다음 프레임">▶</button>
<select id="speed" aria-label="재생 속도"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select>
<output></output></nav></main>
<script>
${core}
const $=s=>document.querySelector(s),screenCanvas=$('canvas'),ctx=screenCanvas.getContext('2d'),slider=$('input'),toggle=$('#toggle')
let imgs=[], count=0
function choose(){
 const mode=$('#mode').value; count=mode==='attack'?nFrames:48; slider.max=count-1
 imgs=Array.from({length:count},(_,i)=>{
 const img=ctx.createImageData(width,height)
 const frame=mode==='attack'?render(i):sprint(i,mode==='jump')
 frame.forEach((c,j)=>{const k=4*j;img.data[k]=c>>16;img.data[k+1]=(c>>8)&255;img.data[k+2]=c&255;img.data[k+3]=255})
 return img
})
 pos=0;old=-1;last=performance.now();run(true);draw()
}
let pos=0,last=performance.now(),playing=true,old=-1
function draw(){
 const i=Math.floor(pos)
 if(i===old)return
 ctx.putImageData(imgs[i],0,0);old=i;slider.value=i
 $('output').textContent=String(i+1).padStart(3,'0')+' / '+count
}
function run(on){playing=on;toggle.textContent=playing?'일시정지':'재생'}
function jump(i){run(false);pos=(i+count)%count;draw()}
function tick(now){
 if(playing)pos=(pos+Math.max(0,now-last)/40*Number($('#speed').value))%count
 last=now;draw();requestAnimationFrame(tick)
}
toggle.onclick=screenCanvas.onclick=()=>run(!playing)
slider.oninput=()=>jump(+slider.value)
$('#prev').onclick=()=>jump(Math.floor(pos)-1)
$('#next').onclick=()=>jump(Math.floor(pos)+1)
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT')return
 if(e.code==='Space'){e.preventDefault();run(!playing)}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(Math.floor(pos)+(e.key==='ArrowLeft'?-1:1))}
}
$('#mode').onchange=choose;choose();requestAnimationFrame(tick)
</script></html>`
writeFileSync(new URL('run.html',import.meta.url),page)
