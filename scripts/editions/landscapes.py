"""Regenerate the illustrated entry screens. No external art or fonts."""
from pathlib import Path
from math import sin,cos,pi
from random import Random

games = Path(__file__).resolve().parents[2]/'gamesWeb'
palette = {
    'ecoArk': ('102935','ffd7a1','ffffcc',['648883','395e5a','1d4745','122f34']),
    'inkSaga': ('c2c9bc','fff5d5','ae321d',['9eaaa1','728581','4b605e','203639']),
    'lastBroadcast': ('131933','f37b50','ffe3a6',['664454','45394e','26273e','101727']),
    'netime': ('11152f','6a569c','ffd5ce',['563865','342951','24244a','0e1633']),
    'unlit': ('050713','353046','ffca6f',['242339','161626','0d101b','080810']),
    'lingua': ('ece1bf','f5eaca','bc6039',['bba986','887353','594630','392e21']),
}
for name,(sky,ground,sun,tones) in palette.items():
    rng=Random(name)
    art=[]
    add=art.append
    def shape(d,fill='none',stroke='none',width=1,opacity=1):
        add(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>')
    def dot(x,y,r,color,alpha=1):
        add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{color}" opacity="{alpha}"/>')
    def line(points,color,w=1,alpha=1):
        shape('M'+' '.join(f'{round(x)},{round(y)}' for x,y in points),stroke=color,width=w,opacity=alpha)
    add(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 960"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#{sky}"/><stop offset=".71" stop-color="#{ground}"/><stop offset="1" stop-color="#{tones[-2]}"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h1600v960H0z"/>')
    if name=='lingua':
        for r in range(155,535,42):
            add(f'<circle cx="1140" cy="480" r="{r}" fill="none" stroke="#926c41" stroke-opacity=".22" stroke-dasharray="3 6"/>')
        def branch(x,y,a,size,depth):
            u,v=x+cos(a)*size,y+sin(a)*size
            shape(f'M{x:.1f} {y:.1f} Q{x+cos(a-.22)*size*.6:.1f} {y+sin(a-.22)*size*.6:.1f} {u:.1f} {v:.1f}',stroke='#624930',width=round(1+depth**2*.36,1))
            if depth:
                for angle in [-.54,.46]:
                    branch(u,v,a+angle+rng.uniform(-.24,.24),size*rng.uniform(.65,.82),depth-1)
            else:
                dot(u,v,rng.uniform(2,10),rng.choice(['#a84326','#507865','#be9148']),.83)
        branch(1130,835,-1.6,181,7)
        line([(870,836),(1390,836)],'#967957')
    else:
        for _ in range(135):
            dot(rng.randrange(1600),rng.randrange(460),rng.uniform(.4,2),'#fff8d7',.55)
        if name!='unlit':
            for r in [200,161,133]:
                dot(1130,350,r,'#'+sun,.08)
            dot(1130,350,115 if name!='inkSaga' else 76,'#'+sun)
        for i,t in enumerate(tones):
            c='#'+t
            h=456+i*113
            if name in ('inkSaga','ecoArk'):
                pts=[]
                for x in range(0,1611,7):
                    y=h+(85-i*12)*sin(x*.008+i*3.3)+27*sin(x*.023-i)+12*sin(x*.057)+rng.randrange(-6,7)
                    if name=='inkSaga':y-=123*abs(cos(x*.012+i))**9
                    pts.append((x,y))
                shape('M'+' '.join(f'{x},{int(y)}' for x,y in pts)+'V960H0Z',c)
                for x,y in pts:
                    if i==0 or rng.random()>.58: continue
                    height=int(rng.uniform(6,14+i*i*13))
                    y=round(y+9)
                    shape(f'M{x} {y-height}l{-height//7} {height}h{height*2//7}Z',c)
                if i==2 and name=='ecoArk':
                    shape('M865 688Q1130 671 1466 681L1590 806H855Z','#659388')
                    for k in range(56):
                        x=rng.randrange(940,1440);y=rng.randrange(688,766)
                        line([(x,y),(x+rng.randrange(8,97),y)],'#ffdda2',1,.46)
            else:
                x=0
                while x<1600:
                    width=rng.randrange(36,99)
                    y=h+rng.randrange(-110,68)
                    shape(f'M{x} 960V{y}h{width}V960Z',c)
                    if rng.random()<.4:shape(f'M{x+6} {y}v-16h20v16z',c)
                    for col in range(x+8,x+width-9,15):
                        for row in range(y+13,min(y+146,955),20):
                            if rng.random()<.15:shape(f'M{col} {row}h6v9h-6Z','#'+sun,opacity=.6)
                    x+=width
        if name=='lastBroadcast':
            for r in (69,109,158,220):
                for side in (-1,1):
                    line([(1140+side*r*cos(a/24),182+r*sin(a/24)) for a in range(-17,18)],'#ffdcab',2,.5)
            for side in (-1,1):
                line([(1140,131),(1140+side*72,808)],'#141829',8)
                line([(1140,265),(1140+side*280,765)],'#1d1e33',2)
            for i in range(12):
                line([(1140-(i+1)*5.4,186+51*i),(1140+(i+2)*5.4,237+51*i),(1140-(i+2)*5.4,237+51*i)],'#181b2d',5)
            dot(1140,130,19,'#ff5129',.4);dot(1140,130,7,'#ffd797')
        if name=='unlit':
            for r in range(45,412,42):
                line([(1140+cos(a/62)*r,525+sin(a/62)*r*.76) for a in range(391)],'#fad387',1,.36)
            for x in range(740,1570,8):
                h=int((cos(x*.029)**2*86+5)*rng.random())
                line([(x,525-h),(x,525+h)],'#ffda8f',3,.9)
        if name=='netime':
            shape('M0 671H1600V960H0Z','#141432')
            for x in range(-1900,4300,142):
                line([(1130+(x-1130)*.022,671),(x,960)],'#7d87d0',1,.7)
            for k in range(15):
                line([(0,671+k*k*1.5),(1600,671+k*k*1.5)],'#bb7fd7',1,.55)
            shape('M925 355h410v279H925Z','#151a41','#ffcec0',3)
            shape('M925 395h410M925 355l205 158 205-158M925 634l154-162M1335 634l-154-162',stroke='#ffcec0',width=3)
        if name in ('inkSaga','ecoArk'):
            for j in range(12):
                x=rng.randrange(970,1370);y=rng.randrange(225,394)
                shape(f'M{x} {y}q11 0 16 9q3-12 15-14',stroke='#213537',width=rng.randrange(1,4))
    folder=games/name/('public' if name=='inkSaga' else '')/'css'
    (folder/'horizon.svg').write_text('\n'.join(art+['</svg>'])+'\n',encoding='utf8')
