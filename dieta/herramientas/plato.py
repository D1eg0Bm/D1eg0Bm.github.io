# Recorta platos redondos y los deja a todos con el mismo fondo, tamaño y sombra
import sys,json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
AFINA=.02 # cuánto puede moverse el círculo respecto a lo indicado
BG=(236,235,231);SAL=str(Path(__file__).resolve().parent.parent/'fotos')+'/'
def ajusta(g,cx,cy,r):
    # el borde del plato es el círculo con mayor salto de luz (dentro claro, fuera sombra o fondo)
    a=np.linspace(0,2*np.pi,180,endpoint=False);c,s=np.cos(a),np.sin(a);H,W=g.shape
    def v(x,y,q):return g[np.clip((y+q*s).astype(int),0,H-1),np.clip((x+q*c).astype(int),0,W-1)]
    lim=r*AFINA;m=(-1e9,cx,cy,r);X,Y,Q=cx,cy,r
    for paso,n in((lim/3,3),(lim/9,3)):
        _,x0,y0,r0=m
        m=max((float(np.minimum(v(x,y,q-4)-v(x,y,q+4),40).mean()),x,y,q) for x in x0+paso*np.arange(-n,n+1) for y in y0+paso*np.arange(-n,n+1) for q in r0+paso*np.arange(-n,n+1) if max(abs(x-X),abs(y-Y),abs(q-Q))<=lim+1e-6)
    return m[1:]
def saca(f,cx,cy,r,rid,sobre=False):
    im=Image.open(f).convert('RGB')
    if r<250: # imagen pequeña: se amplía para afinar el borde igual que en las grandes
        k=350/r;im=im.crop([int(v) for v in(cx-1.4*r,cy-1.4*r,cx+1.4*r,cy+1.4*r)]);cx,cy=cx-int(cx-1.4*r),cy-int(cy-1.4*r);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);cx,cy,r=cx*k,cy*k,r*k
    g=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(1.5))).astype(float)
    cx,cy,r=ajusta(g,cx,cy,r);R=int(r*1.16);a0,b0=int(cx-R),int(cy-R);c=im.crop((a0,b0,a0+2*R,b0+2*R))
    N=c.width;M=Image.new('L',(N*2,N*2),0);q=r*.986*2;ImageDraw.Draw(M).ellipse((N-q,N-q,N+q,N+q),fill=255);M=M.resize((N,N),Image.LANCZOS)
    if sobre: # comida que asoma fuera del plato: color más vivo que el fondo (sobre = umbral; por debajo de 60, para tortillas claras) y unida al plato
        h=np.asarray(c.filter(ImageFilter.GaussianBlur(2)).convert('HSV')).astype(int);S=Image.fromarray((((h[...,1]>sobre)&(h[...,2]>(90 if sobre>=60 else 212)))*255).astype('uint8')).filter(ImageFilter.MedianFilter(7))
        tope=np.asarray(S);U=np.asarray(M)
        for _ in range(40):U=np.maximum(U,np.minimum(np.asarray(Image.fromarray(U).filter(ImageFilter.MaxFilter(5))),tope))
        U=np.asarray(Image.fromarray(U).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31))) # sin mellas
        M=Image.fromarray(np.maximum(np.asarray(M),np.asarray(Image.fromarray(U).filter(ImageFilter.GaussianBlur(1)))))
    d=700;t=int(N*d/(2*r));c=c.resize((t,t),Image.LANCZOS);M=M.resize((t,t),Image.LANCZOS)
    L=Image.new('RGB',(1080,810),BG);px,py=540-t//2,405-t//2
    for dx,dy,b,o in((14,20,26,.26),(4,6,7,.16)):
        s=Image.new('L',L.size,0);s.paste(M,(px+dx,py+dy));s=s.filter(ImageFilter.GaussianBlur(b)).point(lambda v:int(v*o));L.paste((70,64,54),(0,0),s)
    L.paste(c,(px,py),M);L.save(SAL+rid+'.webp',quality=80,method=6);L.resize((480,360),Image.LANCZOS).save(SAL+rid+'-480.webp',quality=78,method=6);print(rid,round(cx),round(cy),round(r))
if __name__=='__main__':
    C={}
    for f,x,y,r,i,*s in json.load(open(sys.argv[1])):
        k=C.setdefault(f,Image.open(f).width/750);saca(f,x*k,y*k,r*k,i,s[0] if s else 0)
