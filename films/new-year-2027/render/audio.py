import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve,sosfiltfilt
from scipy.io import wavfile
SR=48000;D=568/24;N=int(D*SR);t=np.arange(N)/SR;rng=np.random.default_rng(27)
mix=np.zeros((N,2));wet=np.zeros((N,2))
def bp(x,lo,hi,o=2):
    return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def noise(n=N): return rng.standard_normal(n)
def env(keys): k=np.array(keys);return np.interp(t,k[:,0],k[:,1])
def put(sig,at,g=1,pan=0,rv=.3):
    i=int(at*SR); s=sig[max(0,-i):]; i=max(i,0); s=s[:N-i]
    a=(pan+1)*np.pi/4; st=np.stack([s*np.cos(a),s*np.sin(a)],1)*g*1.414
    mix[i:i+len(s)]+=st; wet[i:i+len(s)]+=st*rv
SEA=env([(0,.0),(8,.05),(10.5,.8),(11.8,.45),(15,.45),(15.6,1),(17.9,.8),(D,.9)])
for ch in (0,1):
    w=bp(noise(),180,900)*(.6+.4*np.sin(2*np.pi*.11*t+ch))
    mix[:,ch]+=w*.035*env([(0,1),(8,1),(12,.4),(D,.3)])
    s=lp(noise(),2600)*(.55+.45*np.sin(2*np.pi*.17*t+ch*.7)**2)
    mix[:,ch]+=s*.055*SEA
# arrow: airy rush that follows its speed
rush=env([(0,.1),(1.5,.3),(2.63,1),(3.4,.8),(4.3,.25),(4.8,.06),(6.9,.05),(7.02,1.),(7.6,.8),(10,.75),(11.3,.25),(12.2,.06),(15.0,.06),(15.35,.9),(16.2,.9),(17.95,.5),(19,.1),(D,0)])
n=noise();hi=bp(n,900,5200);lo=bp(n,140,700);pan=env([(0,.3),(2.6,.1),(3.6,-.5),(4.3,.2),(7,.0),(7.4,.7),(10,0),(15.3,0),(15.9,-.5),(17.5,0),(D,0)])
r=(hi*.10+lo*.16)*rush**1.4
mix+=np.stack([r*np.cos((pan+1)*np.pi/4),r*np.sin((pan+1)*np.pi/4)],1);wet+=np.stack([r,r],1)*.15
hum=(np.sin(2*np.pi*73.4*t)+.5*np.sin(2*np.pi*146.8*t+.4*np.sin(2*np.pi*5*t))+.25*np.sin(2*np.pi*220.2*t))*env([(0,0),(3.8,0),(4.8,.05),(6.8,.09),(7.05,0),(11.5,0),(12.4,.05),(15.2,.09),(15.4,0),(D,0)]);mix+=hum[:,None]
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
# D minor -> Bb -> F/C -> lifts to D major when 2027 lights up
H=17.95
pad([m(38),m(45),m(53)],0,4.3,.05);pad([m(34),m(46),m(53),m(57)],4.4,7.0,.055);pad([m(41),m(48),m(57),m(60)],7.0,11.4,.065,.15,1,1500)
pad([m(34),m(46),m(53),m(58)],11.4,13.3,.055);pad([m(36),m(48),m(55),m(60)],13.3,15.35,.055);pad([m(36),m(43),m(52),m(60),m(64)],15.35,H-.05,.075,.2,.15,1800)
pad([m(38),m(50),m(57),m(62),m(66)],H,20.9,.095,.03,.8,2600);pad([m(43),m(50),m(59),m(62),m(67)],20.9,22.2,.08,.3,.8,2200);pad([m(38),m(50),m(57),m(62),m(66)],22.2,D,.09,.3,.6,2200)
for a,k,g in [(.35,69,.5),(.95,65,.4),(1.55,62,.45),(4.75,70,.55),(5.25,65,.4),(5.75,69,.5),(6.25,62,.4),(11.8,65,.55),(12.3,70,.45),(12.8,74,.5),(13.35,67,.55),(13.85,72,.45),(14.35,76,.55)]: put(note(m(k),3.4,.8),a,g*.16,rng.uniform(-.3,.3),1.1)
for i in range(18):
    a=H+i*.3; seq=[62,69,74,78,81,78,74,69] if a<20.9 or a>=22.2 else [67,71,74,79,83,79,74,71]
    if a<D-.6: put(note(m(seq[i%8]),2.6,.9),a,.115,(-1)**i*.4,1.)
put(note(m(50),5,1),H,.2,0,.8);put(note(m(38),5,1),H,.2,0,.8)
# pulse under the flights
for a0,a1 in ((7.0,11.3),(15.35,17.8)):
    a=a0
    while a<a1: put(boom(70,44,.45,22),a,.13,0,.1); a+=.3
put(riser(2.3),2.63-2.3,.35);put(boom(80,40),2.63,.32,0,.5)
for _ in range(70): 
    x=rng.standard_normal(int(.03*SR))*np.exp(-np.arange(int(.03*SR))/SR*200);put(bp(x,2500,9000),2.65+rng.exponential(.5),.08,rng.uniform(-.6,.6),.5)
put(boom(120,30,3,4),4.45,.30,0,.6);put(riser(1.6),7.0-1.6,.45);put(boom(),7.0,.60,0,.5)
put(boom(110,30,3,4),11.5,.28,0,.6);put(riser(1.5),15.35-1.5,.45);put(boom(),15.35,.55,0,.5)
put(riser(2.4,250,8000),H-2.4,.6);put(boom(110,33,3.5,7),H,.85,0,.8)
c=rng.standard_normal(3*SR);xx=np.arange(3*SR)/SR;put(bp(c,3500,12000)*np.exp(-xx*2.2),H,.07,0,.8)
F=[(.35,-.5),(.75,.5),(1.35,0),(1.95,-.6),(2.35,.6),(2.85,-.2),(3.35,.4),(3.8,-.5),(4.3,.1)]
for a,p in F:
    b=H+a+.12;put(boom(130,48,.9,16),b,.22,p*.7,.9)
    for _ in range(60):
        L=int(.018*SR);x=rng.standard_normal(L)*np.exp(-np.arange(L)/SR*350);put(bp(x,1800,8000),b+.25+rng.gamma(2,.28),.07*rng.uniform(.3,1),np.clip(p+rng.uniform(-.3,.3),-1,1),.6)
x=np.arange(int(2.8*SR))/SR
for ch in (0,1):
    ir=lp(rng.standard_normal(len(x)),5200)*np.exp(-x*2.3);ir/=np.sqrt((ir**2).sum());mix[:,ch]+=fftconvolve(wet[:,ch],ir)[:N]*.55
mix=sosfilt(butter(2,28,'high',fs=SR,output='sos'),mix,axis=0)
mix*=(np.clip(t/.25,0,1)*np.clip((D-t)/.7,0,1))[:,None]
mix/=np.percentile(np.abs(mix),99.9)*1.15;mix=np.tanh(mix*1.0)*.92
wavfile.write('track.wav',SR,(mix*32767).astype(np.int16))
for i in range(0,int(D),2): print(i,round(20*np.log10(np.sqrt((mix[i*SR:(i+2)*SR]**2).mean())+1e-9),1),end=' | ')
