"""Rebuild EasyDebut's original short audio cues using Python 3 and FFmpeg."""
import math, random, struct, subprocess
from pathlib import Path
random.seed(317)
sr=44100
def tap(t,f=1):
    if not 0<=t<.18:return 0
    body=sum(a*math.exp(-t/d)*math.sin(2*math.pi*f*r*t) for r,a,d in
      [(308,.41,.026),(591,.18,.018),(922,.26,.014),(1450,.24,.009),(2221,.25,.006),(3350,.13,.004),(4936,.08,.003)])
    return (body+.39*random.uniform(-1,1)*math.exp(-t/.003))*min(1,t/.00032)
def note(t,f):
    if t<0:return 0
    return min(t/.006,1)*math.exp(-t/.094)*(math.sin(2*math.pi*t*f)+.19*math.sin(2*math.pi*t*f*2.01))
def make(name,fn,length,gain):
    data=[fn(i/sr)*min(1,(length-i/sr)/.026) for i in range(int(sr*length))]
    peak=max(map(abs,data))
    pcm=b''.join(struct.pack('<h',int(30500*gain*x/peak)) for x in data)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',str(Path(__file__).with_name(name+'.ogg'))],input=pcm,check=True)
make('place',lambda t:tap(t)+.15*tap(t-.014,.93),.165,.86)
make('take',lambda t:tap(t,1.52)*.64+tap(t-.037,.79),.20,.95)
make('castle',lambda t:tap(t,.86)+.77*tap(t-.106,1.06),.265,.87)
make('miss',lambda t:note(t,206)*.68+note(t-.059,155)*.78,.245,.31)
make('finish',lambda t:sum(note(t-i*.079,f) for i,f in enumerate((660,831,988,1320))),.62,.26)
