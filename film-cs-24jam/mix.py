import sys, numpy as np, soundfile as sf
LIB = sys.argv[1]; sys.path.insert(0, LIB + '/core/audio')
import sfx
from sfx import SR, add, t_, env_exp, lp, hp, noise
DUR = 16.0
buf = np.zeros((int(DUR * SR) + SR, 2))
B = 0.5                                   # 120 bpm
def sine(f, d, a=.3):  return np.sin(2*np.pi*f*t_(d)) * env_exp(d, a)
def kick():
    d=.28; tt=t_(d); return np.sin(2*np.pi*(52+90*np.exp(-tt*28))*tt) * env_exp(d,.09)
def hat(v=1): d=.05; return hp(noise(d),7000) * env_exp(d,.012) * v
def pluck(f, d=.5):
    tt=t_(d); return (np.sin(2*np.pi*f*tt)+.35*np.sin(2*np.pi*2*f*tt)*env_exp(d,.12)+.15*np.sin(2*np.pi*3*f*tt)*env_exp(d,.05))*env_exp(d,.16)
def bass(f, d=.4): tt=t_(d); return (np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*2*f*tt)+.2*np.sin(2*np.pi*3*f*tt))*env_exp(d,.25)

# --- 1. hook 0-3.5: type hits, no music
add(buf, sfx.thump(1,60), .45, .9)            # 02:17 lands
add(buf, sfx.clack(1.0,1), 1.45, .6)          # "Admin tidur."
add(buf, sfx.pop(1), 1.95, .6)                # orange square
add(buf, sfx.click(.8,1), 2.45, .35)          # label
add(buf, sfx.whoosh(.25,1), 3.0, .5, .2)      # knife line
add(buf, sfx.click(1.6,1), 3.28, .7)          # snick: collapse
# --- 2. grid 3.5-6.5: motorik pulse; every bar a click
for k in range(int((6.5-3.5)/B)):
    t=3.5+k*B
    add(buf, kick(), t, .8)
    add(buf, bass(55 if k%2==0 else 65.4), t, .35)
for k in range(int((6.5-3.5)/(B/2))):
    add(buf, hat(.8 if k%2 else .5), 3.5+k*B/2, .22, .3)
for i in range(24):
    add(buf, sfx.click(.75+i*.025,1), 3.5+i*.125-.01, .22, -.4+.8*i/23)
add(buf, sfx.clack(1.0,1), 4.0, .4)           # header lands
add(buf, sfx.click(1.2,1), 5.5, .4)           # caption
# --- 3. hard stop at 6.5, silence until 7.5 (nothing scheduled)
# --- 4. the exception: only a sine glide + ticks, no drums
def glide(t0, t1, f0, f1):
    d=t1-t0; n=int(d*SR); f=np.linspace(f0,f1,n); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph) * np.minimum(1, np.minimum(np.arange(n)/(.03*SR), (n-np.arange(n))/(.08*SR)))
add(buf, glide(7.5,9.0,420,760), 7.5, .22)
add(buf, glide(9.25,10.5,760,1180), 9.25, .22)
add(buf, sfx.whoosh(.35,1), 7.45, .35, -.3)
for i in range(24):
    tt = 7.5 + (i+.5)/24/.5*1.5 if (i+.5)/24<=.5 else 9.25 + ((i+.5)/24-.5)/.5*1.25
    add(buf, sfx.click(1.0+i*.03,1), tt, .16, .5)
add(buf, sfx.click(2.0,1), 9.0, .4)           # pause
add(buf, sfx.ding(1), 10.5, .30)              # all answered
# --- 5. rhythm returns 10.5-14.5
for k in range(int((14.5-10.5)/B)):
    t=10.5+k*B
    add(buf, kick(), t, .8); add(buf, bass(55 if k%2==0 else 73.4), t, .35)
for k in range(int((14.5-10.5)/(B/2))):
    add(buf, hat(.8 if k%2 else .5), 10.5+k*B/2, .22, -.3)
for k,(f) in enumerate([392,494,587,494,392,330,392,494]):   # pentatonic-ish pluck
    add(buf, pluck(f,.5), 11.5+k*B/2*1, .20, .35)
add(buf, sfx.thump(1,55), 11.0, .8)           # merge
add(buf, sfx.whoosh(.5,1), 11.9, .5)          # block -> frame
add(buf, sfx.thump(1,48), 12.5, 1.0)          # "Dibalas." lands
add(buf, sfx.ding(1), 12.5, .30)
add(buf, sfx.clack(1.0,1), 13.0, .5); add(buf, sfx.clack(1.2,1), 13.5, .5)
# --- 6. ending: wipe, word, dot (echo)
add(buf, sfx.whoosh(.5,1), 14.5, .5, .1)
add(buf, sfx.thump(1,60), 15.0, .8)
add(buf, sfx.pop(1), 15.5, .7)
add(buf, sfx.ding(1), 15.5, .12)
out = np.zeros_like(buf)
for c in (0,1): out[:,c] = sfx.limit(sfx.compress(buf[:,c], .35, 2.5), .88)
import os; os.makedirs('out', exist_ok=True)
sf.write('out/mix.wav', out[:int(DUR*SR)].astype('float32'), SR)
print('mix ok', out.shape)
