import math
import shutil
import subprocess
import sys
import wave
from pathlib import Path
import aud
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

RATE=48000
out=ASSETS/'audio'
out.mkdir(parents=True,exist_ok=True)
CACHE.mkdir(exist_ok=True)
rng=np.random.default_rng(SEED)

sys.path.insert(0,str(Path(__file__).resolve().parent))
from meter import loudness

def encode(name,samples):
    master=CACHE/(name+'.wav')
    with wave.open(str(master),'wb') as wav:
        wav.setparams((1,2,RATE,0,'NONE','not compressed'))
        wav.writeframes(np.rint(samples*32767).astype('<i2').tobytes())
    for ext,container,codec in [('ogg',aud.CONTAINER_OGG,aud.CODEC_VORBIS),('aac',aud.CONTAINER_AAC,aud.CODEC_AAC)]:
        path=out/(name+'.'+ext)
        if shutil.which('ffmpeg'):
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(master),'-map_metadata','-1','-b:a','80k',str(path)],check=True)
        else:
            aud.Sound(str(master)).write(str(path),RATE,1,aud.FORMAT_S16,container,codec,80000,4096)
        if ext=='ogg': normalize_ogg(path)

def normalize_ogg(path):
    # Ogg muxers choose a random stream serial. Recompute each page checksum.
    data=bytearray(path.read_bytes()); i=0
    table=[]
    for j in range(256):
        crc=j<<24
        for _ in range(8): crc=((crc<<1)^(0x04c11db7 if crc&0x80000000 else 0))&0xffffffff
        table.append(crc)
    while i<len(data):
        assert data[i:i+4]==b'OggS'
        n=data[i+26]; end=i+27+n+sum(data[i+27:i+27+n])
        data[i+14:i+18]=SEED.to_bytes(4,'little')
        data[i+22:i+26]=bytes(4); crc=0
        for value in data[i:end]: crc=((crc<<8)&0xffffffff)^table[(crc>>24)^value]
        data[i+22:i+26]=crc.to_bytes(4,'little'); i=end
    path.write_bytes(data)

def pluck(freq,t,decay):
    return (np.sin(2*np.pi*freq*t)+.21*np.sin(4*np.pi*freq*t)+.065*np.sin(6*np.pi*freq*t))*np.minimum(t/.014,1)*np.exp(-t/decay)

track=np.zeros(int(64*RATE))
# 24 bars of 4/4 at 90 BPM make a 64-second loop.
beat=2/3
chords=[(60,64,67,71),(57,60,64,67),(53,57,60,64),(55,59,62,69)]
pent=[72,76,79,81,79,76,74,72]
def note(start,duration,midi,gain,decay):
    t=np.arange(int(duration*RATE))/RATE
    voice=pluck(440*2**((midi-69)/12),t,decay)*gain
    voice*=np.minimum(1,(duration-t)/.05)
    idx=(round(start*RATE)+np.arange(len(t)))%len(track)
    track[idx]+=voice
for bar in range(24):
    start=bar*4*beat
    chord=chords[bar%4]
    note(start,2.4,chord[0]-12,.15,.65)
    for i,pitch in enumerate(chord): note(start+i*.5*beat,2.2,pitch,.09,.7)
    for i in range(2): note(start+(1+i*1.5)*beat,1.42,pent[(bar+i*3)%8],.105,.43)
track*=10**((-16-loudness(track))/20)
assert np.max(np.abs(track))<1
encode('tide-melody',track)
save_json(ROOT/'src/data/music.json',[{'id':'tide-melody','sound':'audio.tide-melody.ogg','fallback':'audio.tide-melody.aac','tempo':90,'key':'C major','bars':24,'seconds':64,'loopSamples':[0,len(track)],'masterLUFS':round(loudness(track),3)}])
for name,duration in [('sand-step',.22),('splash',.52),('collect',.54),('melo-blip',.20),('door',.46)]:
    t=np.arange(round(RATE*duration))/RATE; noise=rng.normal(size=len(t))
    if name=='sand-step': s=np.convolve(noise,np.ones(10)/10,'same')*np.exp(-t*24)
    elif name=='splash': s=np.convolve(noise,np.ones(4)/4,'same')*np.exp(-t*9)+.24*np.sin(2*np.pi*(380*t-220*t*t))*np.exp(-8*t)
    elif name=='collect': s=pluck(784,t,.13)+pluck(1046,np.maximum(0,t-.11),.14)
    elif name=='melo-blip': s=np.sin(2*np.pi*(480*t+950*t*t))*(.5+.5*np.cos(t*42))
    else: s=pluck(147,t,.065)+.3*pluck(214,np.maximum(0,t-.13),.04)
    s*=np.minimum(1,t/.008)*np.minimum(1,(duration-t)/.025)
    encode(name,.52*s/max(abs(s)))
sys.path.insert(0,str(Path(__file__).resolve().parent))
import world
world.generate(sys.modules[__name__])
