"""Draw small scalable touch controls in palette colors."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

out=ASSETS/'sprites'
for name in ['panel','button','joystick','thumb','bar','fill','cursor','inventory']:
    size=128 if name=='inventory' else 64
    y,x=(np.indices((size,size))+.5)*64/size
    rgba=np.zeros((size,size,4),np.uint8)
    def draw(mask,key):rgba[mask]=[*RGB[key],255]
    def rect(cx,cy,w,h,r):
        dx=np.maximum(abs(x-cx)-w/2+r,0);dy=np.maximum(abs(y-cy)-h/2+r,0)
        return dx*dx+dy*dy<=r*r
    if name in ('panel','button','bar','fill'):
        h={'panel':60,'button':48,'bar':20,'fill':14}[name];r=min(h/2,11)
        draw(rect(32,32,62,h,r),'pine')
        draw(rect(32,31,58,h-4,r-2),{'panel':'cream','button':'mint','bar':'ink','fill':'lagoon'}[name])
    elif name in ('joystick','thumb'):
        r=29 if name=='joystick' else 20
        draw(np.hypot(x-32,y-32)<r,'pine')
        draw(np.hypot(x-32,y-31)<r-3,'aqua' if name=='joystick' else 'lagoon')
    elif name=='inventory':
        draw(rect(32,18,26,22,9),'wood');draw(rect(32,17,17,13,6),'cream')
        draw(rect(32,37,47,39,9),'wood');draw(rect(32,34,41,26,7),'lagoon')
        draw(rect(32,42,10,9,3),'butter')
    else:
        draw((x>13)&(y>8)&(y<55)&(x<13+(y-8)*.70)&(x>13+np.maximum(0,(y-35)*.5)),'ink')
    png(out/(name+'.png'),rgba)
