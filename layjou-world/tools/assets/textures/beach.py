import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

out = ASSETS / "textures"
for index,zone in enumerate(('beach','forest','mountain','park')):
    rng = np.random.default_rng(SEED+index)
    atlas = np.zeros((512,512,3),np.uint8)
    pairs = [('sand','cream'),('sage','mint'),('wood','bark'),('stone','lavender'),('wood','drift'),('foam','aqua'),('coral','peach'),('cream','dune'),('lagoon','aqua'),('sage','pine')]
    if index:
        pairs[0]=[('cream','sand'),('sage','mint'),('foam','sky'),('dune','stone')][index]
        pairs[3]=[('stone','lavender'),('pine','sage'),('lavender','foam'),('plum','stone')][index]
    y,x = np.indices((64,64))
    for i, key in enumerate(TILES):
        tile = atlas[i//8*64:i//8*64+64,i%8*64:i%8*64+64]
        if i < len(PALETTE):
            tile[:] = RGB[key]
        else:
            j = i-len(PALETTE)
            a,b = pairs[j]
            tile[:] = RGB[a]
            signal = fbm(64,rng)
            masks = [rng.random(x.shape)>.96, (x+2*y)%13==0, signal>.28, signal>.2, np.sin(y*.6+signal*5)>.84, (x%5==0)&(y%5==0), signal>.3, (x%16==0)|(y%16==0), np.sin(y*.4+np.sin(x*.15))>.92, signal>0]
            tile[masks[j]] = RGB[b]
    png(out/f'{zone}-atlas.png',atlas)
    n=256
    y,x=np.indices((n,n))/(n-1)*2-1
    noise=fbm(n,rng)
    height=np.clip((1-np.sqrt((x*1.04)**2+(y*.94)**2)+(.22+.12*index)*noise)*1.25,0,1)
    png(out/f'{zone}-height.png',np.rint(height*65535).astype(np.uint16))
    weights=np.stack([np.maximum(0,1-abs(height-c)/w) for c,w in [(0,.32),(.28,.35),(.62,.42),(1,.42)]],axis=2)
    weights/=weights.sum(axis=2,keepdims=True)
    splat=np.floor(weights*255).astype(np.uint8)
    np.put_along_axis(splat,weights.argmax(axis=2)[:,:,None],np.take_along_axis(splat,weights.argmax(axis=2)[:,:,None],axis=2)+(255-splat.sum(axis=2))[:,:,None],axis=2)
    png(out/f'{zone}-splat.png',splat)
png(out/'toon-ramp.png',np.array([[RGB[k] for k in ('plum','drift','cream','porcelain')]],np.uint8))
png(out/'outline.png',np.array([[RGB['ink']]],np.uint8))
png(out/'sky.png',np.linspace(RGB['sky'],RGB['cream'],128).astype(np.uint8)[:,None,:])
for key,mask in {'cloud':((x/.85)**2+(y/.46)**2<1)|(((x+.17)/.44)**2+((y+.2)/.48)**2<1),'bubble':abs(np.hypot(x,y)-.7)<.065,'leaf':(abs(x+y)*.85+(x-y)**2*.52<.7),'spark':abs(x)**.55+abs(y)**.55<.92,'star':np.hypot(x,y)<.55+.21*np.cos(5*np.arctan2(x,-y)),'heart':(x*x+(-y)**2-.48)**3-x*x*(-y)**3*.48<0}.items():
    rgba=np.zeros((n,n,4),np.uint8)
    rgba[:,:,:3]=RGB[{'heart':'candy','leaf':'mint','star':'butter'}.get(key,'foam')]
    rgba[:,:,3]=mask*255
    png(out/(key+'.png'),rgba)
