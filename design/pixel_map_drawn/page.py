import json,base64,glob,os
from PIL import Image
D=__import__('os').path.dirname(__import__('os').path.abspath(__file__))
A={os.path.basename(f)[:-4]:f for f in sorted(glob.glob(D+'/assets/*.png'))}
size={n:Image.open(f).size for n,f in A.items()}
def it(s,x,y,**k): return dict(s=s,x=x,y=y,**k)
def base(s,x,bottom,**k): return it(s,x,bottom-size[s][1],**k)
layers=[
 dict(id='wall',name='배경1: 벽돌벽',parallax=.12,tile='bg_wall',y=0),
 dict(id='far',name='배경2: 아치·원경 제단',parallax=.3,tile='bg_arches',y=0,items=[it('far_altar',300,0),it('far_altar',800,0,flip=1)]),
 dict(id='mid',name='배경3: 중경 기둥',parallax=.6,items=[
   base('pillar_broken',312,352),base('stump',390,350),base('pillar_far',574,352),base('pillar_tall',604,352),
   base('column',246,352),base('pillar_far',850,352),base('column',990,352,flip=1),base('pillar_broken',1130,352,flip=1),base('pillar_tall',1300,352)]),
 dict(id='struct',name='구조물',parallax=1,items=[
   base('shrine',4,354),base('banner',104,size['banner'][1]-4),base('gate',666,354),
   base('column',990,354),base('banner',1080,size['banner'][1]-4,flip=1),base('shrine',1200,354,flip=1),
   base('column',1420,354),base('gate',1545,354,flip=1),base('banner',1780,size['banner'][1]-4),base('shrine',1960,354),
   it('altar_ruin',494,218),it('rock0',505,226,bob=1),it('rock1',470,252,bob=1),it('rock2',452,276,bob=1),it('rock3',712,250,bob=1),
   base('mound_left',0,354),base('mound_right',452,354),base('mound_left',830,354,flip=1),base('mound_right',1190,354,flip=1),
   base('mound_left',1630,354),base('mound_right',1900,354)]),
 dict(id='floor',name='바닥',parallax=1,tile='floor',y=349,items=[it('drip',x,354) for x in (96,228,560,900,1180,1510,1870)]),
 dict(id='front',name='전경: 시체 더미',parallax=1.25,tile='front',y=470-size['front'][1]),
]
MAP=dict(id='room1',name='1. 폐허 성당',worldWidth=2200,viewWidth=836,viewHeight=470,layers=layers)
def hang(s,x): return it(s,x,0)
room2=[
 dict(id='wall',name='배경1: 해골 벽',parallax=.12,tile='r2_wall',y=0),
 dict(id='far',name='배경2: 원형 창·원경 시체산',parallax=.3,items=[it('r2_window',268,6),it('r2_window',820,26,flip=1)]
   +[base('r2_farpile',x,360) for x in (0,640,1280)]),
 dict(id='mid',name='배경3: 매달린 철창·시신',parallax=.6,items=[
   hang('r2_hanged_a',150),hang('r2_cage_a',225),hang('r2_hanged_b',590),hang('r2_cage_b',668),hang('r2_hanged_a',880),
   hang('r2_cage_a',1010),hang('r2_hanged_b',1180),hang('r2_cage_b',1340)]),
 dict(id='struct',name='구조물·시체 더미',parallax=1,items=[
   base('r2_pile_b',150,356),base('r2_mountain',250,356),base('r2_sarcophagus',668,354),
   base('r2_candles',630,354),base('r2_pile_a',-40,357),base('r2_stakes',760,354),base('r2_pile_a',790,356,flip=1),
   base('r2_mountain',990,356,flip=1),base('r2_candles',1420,354),base('r2_pile_b',1400,356,flip=1),
   base('r2_stakes',1660,354,flip=1),base('r2_mountain',1700,356),base('r2_sarcophagus',2050,354,flip=1),base('r2_pile_a',1960,357)]),
 dict(id='floor',name='바닥',parallax=1,tile='r2_floor',y=349,items=[]),
 dict(id='front',name='전경: 시체 더미',parallax=1.25,tile='r2_front',y=470-size['r2_front'][1]),
]
MAP2=dict(id='room2',name='2. 시체 구덩이 납골당',worldWidth=2200,viewWidth=836,viewHeight=470,layers=room2)
room3=[
 dict(id='wall',name='배경1: 먹구름',parallax=.08,tile='r3_sky',y=0),
 dict(id='far',name='배경2: 먼 언덕·고목',parallax=.3,tile='r3_far',y=0),
 dict(id='mid',name='배경3: 말뚝·큰 고목',parallax=1,items=[base('r3_tree',0,330),base('r3_cross',176,322),base('r3_cross',452,340),base('r3_cross',736,372),
   base('r3_cross',1010,320),base('r3_tree',1300,345,flip=1),base('r3_cross',1540,350)]),
 dict(id='struct',name='시체 언덕',parallax=1,items=[it('r3_hill_back',0,180),it('r3_hill_back',836,180,flip=1),it('r3_rock',455,232),
   it('r3_hill_front',0,180),it('r3_hill_front',836,180,flip=1)]),
 dict(id='floor',name='진흙 바닥·웅덩이',parallax=1,tile='r3_ground',y=388,items=[]),
]
MAP3=dict(id='room3',name='프롤로그',worldWidth=1672,viewWidth=836,viewHeight=470,layers=room3)
MAPS=[MAP,MAP2,MAP3]
json.dump(MAP3,open(D+'/map3.json','w'),ensure_ascii=False,indent=1)
json.dump(MAP,open(D+'/map.json','w'),ensure_ascii=False,indent=1)
json.dump(MAP2,open(D+'/map2.json','w'),ensure_ascii=False,indent=1)
uri={n:'data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode() for n,f in A.items()}
FL=dict(far_altar=json.load(open(D+'/flames.json')),r2_candles=json.load(open(D+'/flames2.json')))
open(D+'/index.html','w').write(open(D+'/template.html').read().replace('__CSJS__',open(D+'/cutscene.js').read().replace('__CS__',open(D+'/cutscene.json').read())).replace('__CS3__',open(D+'/cs3.js').read().replace('__S3__',open(D+'/scene3.json').read())).replace('__PLAY__',open(D+'/play.js').read().replace('__DARK__',open(D+'/dark.json').read())).replace('__ASSETS__',json.dumps(uri)).replace('__MAPS__',json.dumps(MAPS,ensure_ascii=False)).replace('__FLAMES__',json.dumps(FL)))
