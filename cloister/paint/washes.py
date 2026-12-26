"""Generate the three Mortuary pigments. Set PYTHONPATH to claude-drawing-skill/lib."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from watercolor import Watercolor, hexc

N = 768
root = Path(__file__).parent
for i, name in enumerate(["limestone", "ivory", "flax"]):
    p = Watercolor(N, N, seed=624+i, paper_tone=['#fffdf6','#fffcf5','#fffaf6'][i])
    p.paper()
    rng = p.rng
    u = rng.uniform
    y, x = p.YY, p.XX
    p.glaze(np.ones_like(x), hexc(['#555762','#94572e','#492537'][i]), .19, gran=.96)
    for j in range(3):
        mask = p.blobs([(u(0,N), u(0,N), u(24,173), u(12,106)) for _ in range(9)],
                       rough=.36, soft=[24,10,5][j], ragged=.22)
        p.glaze(mask, hexc([['#434757','#9e795a','#61584f'],
                            ['#b57935','#835430','#7a3e17'],
                            ['#7d2625','#683530','#4e2839']][i][j]),
                [.18,.14,.14][i], edge=.15, gran=.83, variation=.44, bloom=4)
    # Strata and pores. Vary line width, pigment and run length separately.
    marks = Image.new('L',(N,N))
    pen = ImageDraw.Draw(marks)
    if i == 0:
        for _ in range(70):
            a,b=u(-100,N),u(0,N)
            for j in range(rng.integers(1,6)):
                offset=u(-7,7)
                pts=[(a+t,b+offset+.032*t+2*np.sin(t/41)+u(-.75,.75)) for t in range(0,int(u(10,224)),5)]
                pen.line(pts,int(u(9,94)),int(rng.choice([1,1,1,2])))
    if i == 1:
        for _ in range(7):
            a,b=u(0,N),u(0,N)
            for j in range(18):
                t=(a+u(-4,11),b+u(1,10))
                pen.line([(a,b),t],int(u(25,105)))
                a,b=t
    if i != 2:
        for _ in range([2400,1200][i]):
            a,b=u(0,N),u(0,N)
            d=u()**5*2
            pen.ellipse((a,b,a+1.6*d,b+d), int(u(15,135)))
        p.img *= 1-np.array(marks)[...,None]/300
    else:
        # Irregular over-under weave, grouped threads, occasional long slubs.
        a = x * np.pi/3 + .4*p.noise(18) + .25*np.sin(y/32)
        b = y * np.pi/3 + .5*p.noise(13)
        warp = np.cos(a)*np.cos(b)
        p.img *= (1+.105*warp+.08*np.cos(2*a)+.063*np.sin(2*b)+
                  rng.normal(0,.061,(1,N))+rng.normal(0,.039,(N,1)))[...,None]
    Image.fromarray(np.uint8(np.clip(p.img,0,1)*255)).save(root/(name+'.webp'), quality=92)
