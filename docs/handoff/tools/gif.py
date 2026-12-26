# python3 -I gif.py in.webp out.gif [width] [colours] [hold ms at the end] : a clip as a moving picture whose bright colours survive
import sys, math, os
from PIL import Image, ImageChops
src,out=sys.argv[1:3]; W=int(sys.argv[3]) if len(sys.argv)>3 else 270; N=int(sys.argv[4]) if len(sys.argv)>4 else 128; HOLD=int(sys.argv[5]) if len(sys.argv)>5 else 1000
im=Image.open(src); n=im.n_frames; F=[]; D=[]
for i in range(n):
    im.seek(i); f=im.convert('RGB'); F.append(f.resize((W,round(f.height*W/f.width)),Image.LANCZOS)); D.append(im.info.get('duration',40) or 40)
tot={}
for f in F[::3]:
    for c,v in f.getcolors(1<<24):
        k=(v[0]>>3,v[1]>>3,v[2]>>3); tot[k]=tot.get(k,0)+c
cand=sorted(tot.items(),key=lambda q:-q[1])[:4000]; cols=[tuple((v<<3)+4 for v in k) for k,c in cand]; w=[c**0.42 for k,c in cand]; pick=[cols[0]]; near=[sum((a-b)**2 for a,b in zip(c,pick[0])) for c in cols]
while len(pick)<min(N,len(cols)):
    j=max(range(len(cols)),key=lambda i: near[i]*w[i]); pick.append(cols[j])
    for i,c in enumerate(cols): near[i]=min(near[i],sum((a-b)**2 for a,b in zip(c,cols[j])))
P=Image.new('P',(1,1)); P.putpalette([v for c in pick for v in c]+[0,0,0]*(256-len(pick)))
O=[F[0]]
for f in F[1:]:
    r,g,b=ImageChops.difference(f,O[-1]).split(); d=ImageChops.lighter(ImageChops.lighter(r,g),b).point(lambda v:255 if v>3 else 0); q=O[-1].copy(); q.paste(f,mask=d); O.append(q)
G=[f.quantize(palette=P,dither=Image.Dither.NONE) for f in O]; D[-1]+=HOLD
G[0].save(out,save_all=True,append_images=G[1:],duration=D,loop=0,optimize=True,disposal=1); print(n,sum(D),'ms',round(os.path.getsize(out)/1e6,2),'MB')
