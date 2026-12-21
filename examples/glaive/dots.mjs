// node dots.mjs   |   Node 22.2+   |   No source images or packages.
// Coordinates are in native pixels. PNGs are enlarged by integer replication.
import {writeFileSync} from 'node:fs'
import {deflateSync, crc32} from 'node:zlib'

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
function canvas(w,h,lit=false){
  width=w;height=h;pix=new Uint32Array(w*h);seed=347
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const X=x/w,Y=y/h
    const d=(X-.54)**2*1.35+(Y-.55)**2*2.12
    const falloff=lit?1.23-d*2.15+(roll()-.5)*.024:.87-d*.97+(roll()-.5)*.027
    put(x,y,lit?blend(0x15151a,0xd8d5d2,falloff):blend(0x303038,0x63616a,falloff))
  }
}
function shadow(x,y,w){
  oval(0x42414c,x,y,w,4)
  oval(0x373640,x,y,w-6,3)
}
function word(i){const b=Buffer.alloc(4);b.writeUInt32BE(i);return b}
function chunk(id,data){
  const buf=Buffer.concat([Buffer.from(id),data])
  return Buffer.concat([word(data.length),buf,word(crc32(buf))])
}
function save(name,z){
  const w=width*z,h=height*z,row=1+w*3,buf=Buffer.alloc(row*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    buf.writeUIntBE(pix[Math.floor(y/z)*width+Math.floor(x/z)],y*row+1+x*3,3)
  const header=Buffer.concat([word(w),word(h),Buffer.from([8,2,0,0,0])])
  writeFileSync(new URL(name+'.png',import.meta.url),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(buf,{level:9})),chunk('IEND',Buffer.alloc(0))
  ]))
}

// 18 x 17. The broken diagonal line at left separates the flared side lock.
// The two tiny clips follow opposite slopes, with the eyes under the fringe.
function bob(){
  stamp(-9,0,`
........mhhhhhh...
.....hhhhhhhhhhhm.
....hhhmhhhhhhhhh.
...hhhmhhahhhhhhay
...hhmhhhaahhhhaaa
..hhmhhhhoyahhhaoh
..hmhhhhhmohhhhmmh
.hmmhhhhhnmhhmhhnh
hh.hhhmhmnhmhmhmnh
h..hhhnmmunmmhnnmh
....mnhmnesnmnsegh
...hhunmggsfffffgh
....hmnngfffffffsm
...hmmhmngfffffgm.
....hmnhmgggggsmh.
.....mhmhmmssmh...
.......mhhwmm.....`)
}
function shoe(){
  stamp(0,0,`
...ttwk.
..jbbjwk
.dkwwjbk
.bwbkkbk
wwbkbbwk
kwbwwwkk
.kkkkkk.`)
}
function idle(){
  // The rear hem hangs beyond the thigh. The blade passes behind the hips.
  for(let j=0;j<3;j++)line('k',-40,44+j,27,29+j)
  line('a',-40,44,-7,37);line('p',-40,47,-10,40)
  line('o',7,34,16,32);line('a',8,33,16,31)
  path('a',15,30,15,33);path('y',10,31,10,35)
  stamp(-59,40,`
.......................oakk
....................aaabkkk
.................aaakkkoww.
.............Gaaakkkkww....
.........aaakkkkwWww.......
.....aaaakkkkkkkkw.........
..aaakkkkkkkkkkw...........
wwwwwwwwwwwwwww............`)
  stamp(24,24,`
.........wwwwww
.....wwwwkkkkw.
..wwwkkkkkkww..
.okkkkkkkww....
.akkkkkww......
.owwwww........`)
  stamp(-38,40,`...oyb..
..obkoo.
..bobkkw
.kboow..`)
  // Far leg, orange lining, angular cast shadow under skirt
  poly('r',-7,34,9,30,11,49,6,43,-4,43)
  poly('d',5,30,11,31,12,46,10,53,6,48)
  path('o',11,43,11,48,9,51)
  poly('s',1,37,9,38,9,45,10,50,14,56,10,59,5,51,3,45)
  poly('g',3,40,8,40,8,44,10,50,8,52,5,50)
  path('u',8,50,8,51,10,52,11,50)
  line('t',10,56,13,55)
  at(8,56,shoe)
  // weight-bearing leg
  poly('g',-11,35,1,38,-6,48,-12,58,-16,56,-11,46,-9,40)
  poly('f',-9,39,-1,41,-5,48,-12,56,-15,55,-10,46)
  path('w',-4,45,-6,48,-7,48)
  line('t',-16,56,-13,57)
  at(-20,57,shoe)
  stamp(-10,15,`
...........ggss....
........pwbwwkkwk..
.......vwbkkbkwbww.
......ptwwbkwbwwwWw
.....llwwwkwwbwwwWw
....jjlwwtkwtbwwwtj
...dbbltwtkwtbdjjjd
...bdbjlwtkwvbdjjjd
...ddbkjjjkkkbdjddd
..jjdbbkkkkkkbdjdda
..jdbklpwtwwtbdddda
..ddbkddddddbbdddoo
.jdbkllllljjjbdddok
.ddbklllljjjdbddoob
jdbbllllljjddbdda.b
ddbklllljjdddbbbd.b
bbkllllljjdddbbbd..
bbjlllljjjdddkbbd..
bjlllljjjjdddbbbk..
jlllljjjjdddbggbk..
lllljjjjjddbggfgb..
.lljjjjjdddbgfffb..
...jjjjdddkkggff...
.....jddddkkkbbk...
........dddbbkk....`)
  stamp(-13,34,`
.bbb.
.gggg.
ggfffg
.sgfgg
..sg..`)
  bob()
}
canvas(160,96)
shadow(79,79,29)
at(82,16,idle)
save('stance',8)

// Series of cubic segments, traced as hard pixel boundaries (no antialiasing).
function bez(x,y,...segments){
  const a=[x,y]
  for(let i=0;i<segments.length;i+=6){
    const [x1,y1,x2,y2,X,Y]=segments.slice(i,i+6)
    for(let j=1;j<=48;j++){
      const t=j/48,u=1-t
      a.push(u**3*x+3*u*u*t*x1+3*u*t*t*x2+t**3*X,
             u**3*y+3*u*u*t*y1+3*u*t*t*y2+t**3*Y)
    }
    x=X;y=Y
  }
  return a
}
function ribbon(c,...a){poly(c,...bez(...a))}
function stroke(c,...a){path(c,...bez(...a))}
function slash(c,x,y,X,Y,w,tip=.56){
  const l=Math.hypot(X-x,Y-y),a=(Y-y)/l*w/2,b=(x-X)/l*w/2
  const u=x+(X-x)*tip,v=y+(Y-y)*tip
  poly(c,x,y,u+a,v+b,X,Y,u-a,v-b)
}
function sparks(x,y,num,ang,spread,inks,range){
  for(let j=0;j<num;j++){
    const a=ang+(roll()-.5)*spread,cs=Math.cos(a),sn=Math.sin(a)
    const r=roll()**1.6*range+3,l=roll()**4*14
    const u=x+r*cs,v=y+r*sn*.7
    const c=inks[Math.floor(roll()*inks.length)]
    line(c,u,v,u+l*cs,v+l*sn*.7)
    if(roll()<.24)put(u+1,v+1,c)
  }
}
// Low turn, shoulders ahead of hips. Pole crosses the body between two grips.
function turning(){
  // Heel pivot and fully extended trailing leg
  poly('s',119,83,129,83,137,94,152,105,150,109,133,101,120,94)
  poly('g',125,84,130,86,138,95,151,105,148,106,134,98)
  path('f',136,94,140,98,142,99)
  stamp(147,103,`
....tbkk..
...wwbdkk.
..wtkwdbk.
.twkbkwbk.
.tbdbbwwk.
..bkbkwwk.
...kkwbk..
....kwk...`)
  poly('g',108,86,120,91,106,98,100,111,96,110,99,94)
  poly('f',109,89,114,92,103,98,99,108,96,107,99,94)
  path('w',99,94,103,92,104,92)
  stamp(89,108,`
.......ttwk.
......twbbk.
.....dbkbwk.
....kwwbbdk.
..bbwwbkbbk.
.wwkkbkwwwk.
wwwwwwwkkk..`)
  // Black jacket tails with copper reverse, flip out around the pivot
  poly('r',115,81,135,78,149,82,137,83,133,86,141,89,125,89)
  poly('b',113,80,130,76,151,78,136,81,129,85,144,87,133,89,119,85)
  path('a',129,85,136,86,139,86)
  poly('k',108,74,119,70,132,85,133,91,126,95,118,95,115,93,105,89)
  poly('d',111,74,118,73,128,82,132,90,122,94,115,92,104,88)
  poly('l',111,75,116,75,111,89,105,87)
  poly('j',115,75,118,76,120,92,113,91)
  poly('j',118,75,129,89,124,92)
  path('p',106,85,108,83,110,78)
  // torso and near shoulder
  poly('b',96,65,110,59,118,68,121,76,109,83,100,74)
  poly('d',97,67,108,60,115,67,116,75,109,78)
  path('t',108,78,117,73,119,73)
  path('k',108,80,119,74)
  poly('w',97,68,105,61,113,61,113,67,106,74,106,69,102,74)
  poly('t',110,63,108,71,113,67,114,63)
  path('b',107,65,104,70,103,75)
  // bent elbow pointing away and front arm
  poly('k',112,61,125,60,133,65,132,71,128,76,123,73,125,67,113,69)
  poly('d',112,60,125,59,133,64,130,70,126,71,125,66,113,68)
  poly('j',112,61,124,59,129,62,119,63,115,66)
  path('o',127,62,131,65,129,69)
  poly('t',100,66,97,64,93,67,92,71,99,71)
  poly('b',98,68,100,73,94,81,86,84,83,78,91,73,92,69)
  poly('j',94,68,96,71,92,77,85,80,84,78,91,72)
  path('p',86,76,91,72,92,69)
  // angled face with swept-back hair, high view of crown
  stamp(92,49,`
..........h............
.....mhhhhhhhm.........
...mhhhiihhhhhhh.......
..hhhhhhhhhhhhhhhm.....
.hhhhhhhhhhhhmhhhhhh...
.hahhhhhhhhhhmmhhm..hh.
.yaahhhhahhhhhhmhhhh...
.hoyhhhhayhmmhhhm...hh.
.hmhmmhaoyhmnhhmhmm....
.hnhhmmohnhhnmmhhh.....
.mhnmhnmmhmhnnmhhhm....
.mmnuhnmmmnuhmmhh..hh..
..gseumnnsngmhhmm......
..gfgffggngnhhhmm......
...gfffffgmhmhm..m.....
....sfffgmhmhnm........
......ssmhhm..m........
........mm.............`)
  // Straight shaft, two differently ground tips
  for(let i=0;i<3;i++)line(i===2?'b':'k',59,85+i,144,69+i)
  line('a',60,85,83,81);line('o',129,72,144,69)
  poly('w',42,92,54,84,64,84,67,87,59,90)
  poly('k',44,91,55,84,64,84,65,87,58,89)
  path('a',47,89,55,84,61,84,64,86)
  path('t',56,88,60,87,59,85)
  path('y',68,82,69,87);line('o',70,83,70,86)
  poly('W',139,69,149,65,157,65,149,71,140,72)
  poly('k',140,69,148,66,155,66,148,70,140,71)
  line('a',140,68,140,71)
  stamp(83,78,`
..gbbd.
.gffgb.
sgfffg.
sgsgfg.
.sggs..`)
  stamp(123,70,`
...bbk.
.gfgbb.
gfffgb.
sgfggk.
.sgs...`)
}
function cross(){
  canvas(240,144)
  shadow(121,113,38)
  // A broad white hook with tapered split tips, followed by a second quick cut.
  ribbon('x',88,43, 76,20,26,17,29,52, 32,90,84,130,193,118,
       119,120,73,101,57,75, 39,45,65,29,88,43)
  ribbon('x',27,42, 18,81,64,115,119,119, 65,108,35,77,27,42)
  ribbon('x',41,43, 43,70,56,77,74,83, 51,66,54,46,68,36)
  stroke('W',31,67,42,93,77,121,130,122)
  ribbon('I',125,116, 162,120,178,100,213,107, 186,105,176,122,125,116)
  slash('G',146,115,206,109,4)
  sparks(156,111,30,.05,1.6,'YIGW',50)
  ribbon('x',18,121,65,115,129,102,173,79, 148,97,81,115,18,121)
  slash('W',39,114,142,94,3)
  slash('W',72,112,196,104,2)
  turning()
  slash('x',40,84,185,105,3,.27)
  slash('R',22,78,126,122,3,.52)
  slash('R',47,117,135,83,2)
  slash('D',62,95,156,101,1.6)
  sparks(76,102,48,3.2,1.6,'RRD',53)
  sparks(75,103,28,-.12,1.9,'DRR',40)
  sparks(70,101,20,2.9,2.4,'xWI',30)
  slash('I',57,106,114,99,2)
  save('cross',6)
}
cross()

// Backlit rising strike. This pose has a high leading hand and a planted front leg.
function rising(){
  canvas(240,144,true)
  const ink=0x333137, peach=0xd29c81, blush=0xf4bfa1, umber=0x9d6d60
  oval(0x837573,138,120,68,2)
  oval(0x4a4043,160,120,37,1)
  // A wide, broken outside edge, curling inward, ending in a sharp split.
  ribbon(peach,35,120, 43,82,80,11,165,20, 149,21,123,24,115,33,
         118,32,124,30,129,30, 94,49,78,104,145,120)
  stroke(blush,37,112,48,73,87,13,161,20)
  stroke(0xfad6b6,121,35,94,54,91,85,111,100)
  ribbon(peach,80,112, 106,110,139,121,214,119, 177,118,142,115,96,92)
  slash(umber,57,74,137,120,6,.8)
  slash(umber,66,88,116,116,4,.45)
  slash(umber,75,100,97,120,3)
  slash(blush,79,95,154,117,3)
  path(umber,77,105,72,100,74,100,86,106,83,103,108,113)
  // Broken shards thrown up at contact.
  sparks(60,73,66,3.9,2.72,'kbd',47)
  sparks(60,73,32,2.65,2.18,'bdj',19)
  for(let i=0;i<14;i++){
    const x=30+roll()*35,y=40+roll()*31
    slash('k',x,y,x-roll()*15,y-6-roll()*16,roll()*2+.4)
  }
  // Hand-shaped blade and inner black path
  ribbon(ink,114,56, 94,83,99,113,154,120, 115,104,113,77,132,62)
  ribbon(0x503c3c,104,87, 112,107,133,111,166,120, 129,119,108,112,104,87)
  slash(ink,104,85,152,120,6)
  path(0x1e1d24,110,74,105,84,104,89,106,97)
  for(let i=0;i<3;i++)line(ink,114,56+i,184,86+i)
  poly(ink,179,83,193,91,178,87)
  // Folded leading knee, extended far leg
  poly(ink,155,90,167,96,153,103,145,118,140,118,146,99)
  poly(ink,160,94,167,93,179,106,193,116,189,119,172,110,158,102)
  poly(ink,186,115,194,114,198,119,186,119)
  poly(ink,142,114,147,115,146,120,133,120,133,118)
  // Upper body and arm raised over forehead
  poly(ink,151,80,154,75,165,77,165,86,177,95,164,102,148,95,156,87)
  poly(ink,155,85,146,84,144,74,149,68,154,71,151,77,159,78)
  poly(ink,160,84,173,86,177,81,181,84,176,91,155,90)
  poly(ink,162,86,177,91,172,91,181,98,167,96)
  stamp(151,65,`
......ddd.........
...ddddddddd......
..ddddddddddddd...
.ddddddddddddddd..
.ddddddddddddd....
ddddddddddddddddd.
.ddddddddddddd....
.dddddddddddddddd.
.dddddddddddddd...
.ddddddddddddd....
.dddddddddddddd...
..ddddddddddd..dd.
..dddddddddd......
...ddddddddd......
.....dddddd.......`)
  path(0x656068,154,67,157,66,160,66)
  line(0x52484c,151,77,153,79)
  line(0x534749,151,94,160,98)
  line(0x534749,143,116,145,116)
  save('rising',6)
}
rising()

// Elevated view. The distant foot and the trailing jacket sit higher on the
// canvas. The sweep projects onto the floor as a foreshortened ellipse.
function overhead(){
  canvas(240,144)
  oval(0x494852,111,86,31,8)
  oval(0x393943,121,95,16,4)
  oval(0x37363f,74,78,10,3)
  poly(0x494852,73,77,79,74,118,81,103,87)
  // outer hook, hairline follow-through and broken ground trail
  ribbon('x',127,34, 205,36,228,89,164,113, 124,128,58,116,31,87,
      69,109,130,111,155,92, 186,70,173,44,127,34)
  ribbon('x',149,104, 177,92,181,77,174,60, 176,77,163,86,141,91)
  ribbon('W',184,56, 220,92,158,134,81,119, 160,130,210,91,184,56)
  ribbon('x',121,108, 104,112,62,110,39,97, 66,114,96,117,121,112)
  stroke('I',164,43,204,62,204,93,162,111)
  stroke('w',36,94,47,102,51,105,67,111)
  slash('G',42,55,76,76,5)
  slash('Y',28,63,80,78,3)
  slash('I',55,60,79,80,4)
  sparks(68,77,38,3.6,1.65,'GYYIW',29)
  // rear leg
  poly('s',73,72,88,71,108,68,109,79,91,78,73,76)
  poly('g',74,72,89,71,99,72,97,75,86,75,76,75)
  line('f',81,72,88,72)
  stamp(66,69,`
..kkkbb...
.kbwbbbk..
kwbbwbdbk.
kwwwbwwbwt
kbdbkbwwtt
.kbbwwkkt.
..kwbbkk..
...kkkk...`)
  // bent knee, foreshortened shin
  poly('g',105,75,118,71,131,82,127,94,122,94,122,86)
  poly('f',115,72,131,81,130,84,125,86,113,81)
  poly('s',122,86,128,85,125,93,122,93)
  line('w',128,80,130,82)
  stamp(121,91,`
..ttttw..
.bkbttw..
.kbbwwbk.
.bkwbbwk.
.kbbwwbbk
.kbwbkbbk
..kwwwwwk
...kkkkk.`)
  // charcoal jacket flaring up and left
  poly('r',94,57,84,42,102,51,111,68,91,73,92,69,78,70)
  poly('b',114,59,94,49,80,43,89,57,78,51,86,65,77,69,93,70,91,73,103,75)
  path('o',83,46,93,50,98,55)
  poly('j',83,45,105,56,109,62,93,58)
  poly('d',83,56,106,62,102,72,82,68,91,63)
  poly('k',106,57,119,62,122,75,113,84,94,80,96,70)
  poly('j',102,60,114,64,115,75,109,82,94,78)
  poly('l',104,61,109,71,96,76,97,68)
  poly('d',104,79,111,69,108,64,115,72,112,79)
  path('t',106,62,104,67,106,72)
  // extended arm
  poly('b',118,55,126,55,136,66,139,78,133,82,128,69,118,65)
  poly('j',122,56,127,57,135,67,137,76,134,78,130,66)
  path('a',132,64,135,68,136,73)
  poly('b',104,55,118,53,127,62,120,75,105,68)
  poly('t',106,55,119,51,126,59,122,69,118,66,114,73,106,69)
  poly('w',108,55,117,54,118,64,112,70,106,64)
  poly('w',122,55,127,56,125,64,122,66)
  path('b',119,62,117,69,121,75,121,78,118,76,116,69)
  poly('b',106,56,111,64,102,72,103,85,95,87,92,70,97,60)
  poly('j',105,56,108,62,98,71,100,82,95,83,93,70,98,61)
  poly('l',105,56,106,60,97,68,94,68,98,61)
  path('p',94,71,95,77,95,80)
  // crown of the head, clips nearer the lower edge
  stamp(104,43,`
.....mhhhhhhhhm......
..mhhhhhiihhhhhm.....
.mhmhhhiihhhhhhhh....
.hmhmmhhhhhhhhhhhh...
.hhnhhhhhhhhhhhhhhh..
hmnhhhhhhhhhhhhhhhh..
mmhhhhhhhhhhhhhhhha..
.hhhhhhhhhahhhhhhaay.
hhhmmhhhhhahhhhhhaoh.
..hmhhhhmhaayhhhhmmh.
.hmhhhnhhmnohmmhmhnh.
hmhmmmhnhhmhnnhmnhnh.
..hhmhhnmmhnehnhnmeg.
..mhhhnnhhhmsfggggfg.
....hmhhmhmngffffffm.
.....mhhmhmhngfffgm..
........hmhhmmggm....
..........mmm........`)
  // one rigid line between the hands, long edge facing into the sweep
  for(let i=0;i<3;i++)line(i==0?'j':'k',67,88+i,165,75+i)
  line('a',69,88,95,85);line('o',138,79,165,75)
  line('t',106,85,111,84)
  poly('w',54,94,62,88,72,87,72,91,64,93)
  poly('k',56,93,63,89,71,88,71,91)
  path('o',72,87,72,90)
  poly('W',155,76,164,72,183,70,170,78,159,80)
  poly('k',155,76,164,73,180,71,169,77,160,79)
  path('a',155,76,164,72,180,70)
  path('w',159,79,163,75,165,75)
  path('y',153,75,154,79)
  stamp(95,82,`
.bbdbbk.
sggggbk.
gffggfg.
ggfgfgg.
.sgggs..`)
  stamp(133,77,`
..bbkd.
.gbggg.
ggffffg
sggfggg
.sggs..`)
  slash('R',147,55,215,94,3,.47)
  slash('R',129,101,220,56,2.4,.6)
  slash('D',156,96,210,52,1.3)
  slash('I',153,80,217,73,2)
  sparks(184,75,52,-.4,2.6,'DRR',44)
  sparks(184,75,24,-.2,3.3,'YxW',24)
  save('topdown',6)
}
overhead()
