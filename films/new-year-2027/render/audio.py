import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve,sosfiltfilt
from scipy.io import wavfile
SR=48000;D=489/24;N=int(D*SR);t=np.arange(N)/SR;rng=np.random.default_rng(27)
mix=np.zeros((N,2));wet=np.zeros((N,2))
def bp(x,lo,hi,o=2):
    return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def noise(n=N): return rng.standard_normal(n)
def env(keys): k=np.array(keys);return np.interp(t,k[:,0],k[:,1])
def put(sig,at,g=1,pan=0,rv=.3):
    i=int(at*SR)
    if i>=N: return
    s=sig[max(0,-i):]; i=max(i,0); s=s[:N-i]
    a=(pan+1)*np.pi/4; st=np.stack([s*np.cos(a),s*np.sin(a)],1)*g*1.414
    mix[i:i+len(s)]+=st; wet[i:i+len(s)]+=st*rv
D_=D;H=14.80;L1=5.46;S2=9.16;L2=12.34;LG=16.98
SEA=env([(0,0),(6.5,.05),(8.2,.8),(9.4,.4),(12.1,.4),(12.6,1),(14.8,.7),(D,.6)])
for ch in (0,1):
    w=bp(noise(),180,900)*(.6+.4*np.sin(2*np.pi*.11*t+ch));mix[:,ch]+=w*.03*env([(0,1),(6,1),(9.5,.4),(D,.2)])
    s=lp(noise(),2600)*(.55+.45*np.sin(2*np.pi*.17*t+ch*.7)**2);mix[:,ch]+=s*.05*SEA
rush=env([(0,.3),(.8,.6),(1.29,1.1),(2.1,.8),(3.0,.25),(3.4,.06),(5.3,.05),(5.48,1.1),(6.1,.8),(8.0,.75),(9.1,.25),(9.8,.06),(12.2,.06),(12.36,1.05),(13.4,.95),(H,.5),(H+1,.05),(D,0)])
n=noise();hi=bp(n,900,5200);lo=bp(n,140,700);pan=env([(0,.3),(1.3,.1),(2.4,-.5),(3.1,.2),(5.4,0),(5.8,.7),(8,0),(12.3,0),(12.9,-.5),(14.4,0),(D,0)])
r=(hi*.10+lo*.16)*rush**1.4;mix+=np.stack([r*np.cos((pan+1)*np.pi/4),r*np.sin((pan+1)*np.pi/4)],1);wet+=np.stack([r,r],1)*.15
hum=(np.sin(2*np.pi*73.4*t)+.5*np.sin(2*np.pi*146.8*t+.4*np.sin(2*np.pi*5*t))+.25*np.sin(2*np.pi*220.2*t))*env([(0,0),(2.6,0),(3.4,.05),(5.3,.09),(5.5,0),(9.2,0),(10,.05),(12.2,.09),(12.4,0),(D,0)]);mix+=hum[:,None]
def boom(f0=95,f1=36,d=2.2,k=9):
    x=np.arange(int(d*SR))/SR;ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-x*k))/SR
    return (np.sin(ph)*np.exp(-x*2.4)+lp(rng.standard_normal(len(x)),420)*np.exp(-x*9)*.8)*np.minimum(x/.004,1)
def riser(d,lo=300,hi=5200):
    x=np.arange(int(d*SR))/SR;u=x/d;a=rng.standard_normal(len(x));bands=np.geomspace(lo,hi,7);o=0
    for i,b in enumerate(bands): o=o+bp(a,b*.8,b*1.25)*np.exp(-((u*6-i)/1.3)**2)
    return o*u**1.6
def note(f,d=3.2,br=1.):
    x=np.arange(int(d*SR))/SR;o=0
    for k in range(1,9): o=o+np.sin(2*np.pi*f*k*np.sqrt(1+.0004*k*k)*x)*np.exp(-x*(1.0+.75*k))*br**(k-1)/k**1.35
    return o*np.minimum(x/.006,1)
def pad(fs,a,b,g,at=.8,re=1.2,bright=900):
    n0=int((b-a+re)*SR);x=np.arange(n0)/SR;e=np.minimum(x/at,1)*np.clip((b-a+re-x)/re,0,1);e=e*e*(3-2*e)
    for ch in (0,1):
        o=0
        for f in fs:
            for dt in (-.0035,.0015,.004):
                ph=2*np.pi*f*(1+dt*(1 if ch else -1))*x+rng.uniform(0,6.28);o=o+sum(np.sin(ph*k)/k**1.5 for k in range(1,7))
        s=lp(o,bright)*e*g/len(fs);i=int(a*SR);s=s[:N-i];mix[i:i+len(s),ch]+=s;wet[i:i+len(s),ch]+=s*.5
m=lambda k:440*2**((k-69)/12)

pad([m(38),m(45),m(53)],0,3.0,.075,.1);pad([m(34),m(46),m(53),m(57)],3.1,L1,.06);pad([m(41),m(48),m(57),m(60)],L1,S2,.08,.05,.8,1900)
pad([m(34),m(46),m(53),m(58)],S2,10.8,.06);pad([m(36),m(48),m(55),m(60)],10.8,L2,.06);pad([m(36),m(43),m(52),m(60),m(64)],L2,H-.05,.095,.08,.15,2300)
pad([m(38),m(50),m(57),m(62),m(66)],H,LG,.11,.03,.6,3000);pad([m(43),m(50),m(59),m(62),m(67)],LG,18.7,.10,.05,.6,2700);pad([m(38),m(50),m(57),m(62),m(66)],18.7,D,.11,.1,.6,2700)
for a_,k_,g_ in [(3.15,70,.55),(3.65,65,.4),(4.15,69,.5),(4.65,62,.45),(9.2,65,.6),(9.75,70,.5),(10.3,74,.5),(10.85,67,.6),(11.4,72,.5),(11.9,76,.6)]: put(note(m(k_),3.2,.85),a_,g_*.17,rng.uniform(-.3,.3),1.)
BT=.2727                                                          # 110 bpm, eighths
i=0
while H+i*BT<D-.5:
    x0=H+i*BT;seq=[62,69,74,78,81,78,74,69] if x0<LG or x0>=18.7 else [67,71,74,79,83,79,74,71];put(note(m(seq[i%8]),2.4,.9),x0,.11,(-1)**i*.4,1.);i+=1
for k_ in (38,50): put(note(m(k_),5,1),H,.22,0,.8)
def tom(g=1,f=88): return (boom(f,f*.52,.7,16)+np.pad(bp(rng.standard_normal(int(.06*SR)),900,4500)*np.exp(-np.arange(int(.06*SR))/SR*90)*.5,(0,int(.7*SR)-int(.06*SR))))*g
def drums(a0,a1,g,dense):
    i=0
    while a0+i*BT<a1-.02:
        b=i%8;v={0:1,3:.7,6:.8}.get(b,.28 if dense else 0)
        if v: put(tom(v,88 if b in(0,3,6) else 150),a0+i*BT,g,0 if b in(0,3,6) else (-1)**i*.5,.35)
        if b==4: put(bp(rng.standard_normal(int(.22*SR)),700,7500)*np.exp(-np.arange(int(.22*SR))/SR*20),a0+i*BT,g*.45,0,.7)
        i+=1
drums(L1,S2-.2,.22,1);drums(L2,H-.35,.26,1);drums(H,D-1.5,.25,1)
put(boom(90,38,1.5),0.02,.4,0,.6);put(riser(1.2),1.29-1.2,.4);put(boom(),1.29,.6,0,.6)
for _ in range(110):
    q=int(.03*SR);x=rng.standard_normal(q)*np.exp(-np.arange(q)/SR*200);put(bp(x,2500,9000),1.32+rng.exponential(.45),.09,rng.uniform(-.6,.6),.5)
put(boom(120,30,3,4),3.12,.34,0,.6);put(riser(1.5),L1-1.5,.5);put(boom(),L1,.7,0,.5)
put(boom(110,30,3,4),S2,.32,0,.6);put(riser(1.5),L2-1.5,.5);put(boom(),L2,.66,0,.5)
put(riser(2.1,250,8000),H-2.1,.65);put(boom(110,33,3.5,7),H,.95,0,.8)
c=rng.standard_normal(3*SR);xx=np.arange(3*SR)/SR;put(bp(c,3500,12000)*np.exp(-xx*2.2),H,.08,0,.8)
F=[(.18,-.4),(.32,.4),(.85,0),(1.25,-.6),(1.5,.6),(2.0,-.2),(2.25,.3),(2.7,-.5),(3.0,.6),(3.35,0),(3.75,-.6),(4.0,.5),(4.35,-.2),(4.6,.5),(4.8,-.5)]
for a_,p in F:
    b=H+a_+.08;put(boom(130,48,.9,16),b,.18,p*.7,.9)
    for _ in range(45):
        q=int(.018*SR);x=rng.standard_normal(q)*np.exp(-np.arange(q)/SR*350);put(bp(x,1800,8000),b+.2+rng.gamma(2,.25),.06*rng.uniform(.3,1),np.clip(p+rng.uniform(-.3,.3),-1,1),.6)
# logo: the clapper shuts
q=int(.09*SR);x=rng.standard_normal(q)*np.exp(-np.arange(q)/SR*75);put(bp(x,700,6500),LG,.75,0,.5);put(boom(100,42,1.6,12),LG,.5,0,.5)
for k_ in (74,81,86): put(note(m(k_),3,.9),LG,.10,0,1.)
x=np.arange(int(2.8*SR))/SR
for ch in (0,1):
    ir=lp(rng.standard_normal(len(x)),5200)*np.exp(-x*2.3);ir/=np.sqrt((ir**2).sum());mix[:,ch]+=fftconvolve(wet[:,ch],ir)[:N]*.55
mix=sosfilt(butter(2,28,'high',fs=SR,output='sos'),mix,axis=0)
mix*=(np.clip(t/.25,0,1)*np.clip((D-t)/.7,0,1))[:,None]
mix/=np.percentile(np.abs(mix),99.9)*1.15;mix=np.tanh(mix*1.0)*.92
wavfile.write('track.wav',SR,(mix*32767).astype(np.int16))
for i in range(0,int(D)-1,2): print(i,round(20*np.log10(np.sqrt((mix[i*SR:(i+2)*SR]**2).mean())+1e-9),1),end=' | ')
