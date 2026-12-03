"""Generate the remaining seven scores, thirty-five effects and five soundscapes."""
import numpy as np
import json

def generate(b):
    tracks=json.loads((b.ROOT/'src/data/music.json').read_text())
    tracks[0].update(biome='beach',period='day',contexts=['beach-day','menu'])
    scores=[
        ('moon-tide','beach','night',80,2,'D','cabin'),
        ('spore-waltz','forest','day',88,5,'F','kitchen'),
        ('lantern-glen','forest','night',72,-3,'A','cabin'),
        ('kite-path','mountain','day',84,7,'G','menu'),
        ('star-summit','mountain','night',76,4,'E','cabin'),
        ('painted-wheel','park','day',94,2,'D','menu'),
        ('quiet-midway','park','night',78,-2,'Bb','kitchen')]
    for j,(name,zone,period,bpm,transpose,key,context) in enumerate(scores):
        beat=60/bpm
        bars=24
        length=round(4*bars*beat*b.RATE)
        b.track=np.zeros(length)
        for bar in range(bars):
            chord=b.chords[(bar+j//2)%4]
            start=bar*4*beat
            b.note(start,beat*2.8,chord[0]-12+transpose,.14,.53+.035*j)
            for k in range(4):
                pitch=chord[(k+j)%4]+transpose
                b.note(start+(k*.5+.25*(j%2))*beat,beat*2.2,pitch,.095,.34+.04*j)
            for k in range(1 if period=='night' else 3):
                pitch=b.pent[(bar*(1+j%2)+2*k+j)%8]+transpose
                b.note(start+(k+(.75 if j%2 else .5))*beat,1.3,pitch,.084,.3+.03*j)
        b.track*=10**((-16-b.loudness(b.track))/20)
        assert np.max(np.abs(b.track))<1
        b.encode(name,b.track)
        tracks.append(dict(id=name,sound='audio.'+name+'.ogg',fallback='audio.'+name+'.aac',biome=zone,period=period,contexts=[zone+'-'+period,context],key=key+' major',tempo=bpm,bars=bars,seconds=length/b.RATE,loopSamples=[0,length],masterLUFS=round(b.loudness(b.track),3)))
    b.save_json(b.ROOT/'src/data/music.json',tracks)
    families={
        'noise':'grass-step stone-step timber-step glide cast reel dig pour chop sweep sizzle boil stir',
        'chime':'jump land nibble catch craft hammer recipe-ready menu-open menu-close menu-focus menu-confirm success puzzle-solved gift equip unlock',
        'voice':'sivelle-blip nuvin-blip orlune-blip pibou-blip',
        'knock':'latch creak'}
    effects=['sand-step','splash','collect','melo-blip','door']
    for family,names in families.items():
        for i,name in enumerate(names.split()):
            t=np.arange(round(b.RATE*(.18+.045*(i%7))))/b.RATE
            freq=160+25*i
            if family=='noise':
                noise=b.rng.normal(size=len(t))
                s=np.convolve(noise,np.ones(3+i)/(3+i),'same')*(.72+.28*np.cos(t*(45+i*6)))+b.pluck(freq,t,.034)*.18
            elif family=='chime':
                s=b.pluck(freq*2,t,.11)+.54*b.pluck(freq*(2.5+.25*(i%3)),np.maximum(0,t-.058),.14)
            elif family=='voice':
                s=np.sin(2*np.pi*(freq*2.3*t+(i+1)*430*t*t))*(.64+.36*np.cos((41+8*i)*t))
            else:s=b.pluck(freq,t,.047)+.44*b.pluck(freq*1.7,np.maximum(t-.07,0),.043)
            s*=np.minimum(1,t/.009)*np.exp(-t*7)*np.minimum(1,(t[-1]-t)/.026)
            b.encode(name,s*.52/np.max(np.abs(s)));effects.append(name)
    ambiences=[]
    for j,name in enumerate(['waves','wind','birds','crickets','rain']):
        t=np.arange(b.RATE*12)/b.RATE
        noise=b.rng.normal(size=len(t))
        frequencies=np.fft.rfftfreq(len(t),1/b.RATE)
        noise=np.fft.irfft(np.fft.rfft(noise)/(1+(frequencies/(480+520*j))**2))
        if j<2:s=noise*(.58+.42*np.cos(t*np.pi*(1+j)/3))
        elif j==2:s=np.sin(2*np.pi*(1640*t+38*np.sin(t*np.pi*2)))*np.maximum(0,np.cos(t*np.pi*2/3))**18
        elif j==3:s=np.sin(2*np.pi*3420*t)*(.52+.48*np.cos(2*np.pi*37*t))*np.maximum(0,np.cos(t*np.pi*2))**3
        else:s=noise*(.70+.30*np.cos(t*np.pi/3))
        b.encode(name,s*.38/np.max(np.abs(s)));ambiences.append(name)
    b.save_json(b.ROOT/'src/data/soundscape.json',{'effects':['audio.'+n+'.ogg' for n in effects],'ambiences':['audio.'+n+'.ogg' for n in ambiences]})
