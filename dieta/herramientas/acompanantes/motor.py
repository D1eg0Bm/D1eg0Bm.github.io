# Cambia el acompañante de una foto de plato: lo recorta, repone el plato vacío y coloca encima otro de pilas/
import cv2,numpy as np,functools,os
S=os.path.dirname(os.path.abspath(__file__))+'/';D=S+'../../fotos/'
H,W=810,1080;Y,X=np.mgrid[0:H,0:W];R=np.hypot(X-543,Y-409);E=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def _base():
    v=cv2.imread(S+'vacio.webp').astype(np.float32);ok=(R>262)&(R<300);f=lambda x,y:np.stack([np.ones_like(x),x,y,x*x+y*y,x*y,x*x-y*y],-1).astype(float)
    a,b=(X-543)/300,(Y-409)/300;k=np.linalg.lstsq(f(a[ok],b[ok]),v[ok],rcond=None)[0];w=np.clip((R-250)/35,0,1)[...,None];return ((f(a,b)@k)*(1-w)+v*w).astype(np.float32)
V=_base();RUIDO=G(np.random.default_rng(1).normal(0,1.6,(H,W,3)),.6)
@functools.lru_cache(None)
def lee(i):return cv2.imread(D+i+'.webp')
def poli(p):m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array([(x*10.8,y*8.1) for x,y in p],np.int32)],1);return m>0   # puntos en % de la foto
def grandes(m,mn):
    k,l,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8));return np.isin(l,[i for i in range(1,k) if st[i,4]>=mn])
def plato2(i):
    """lo mismo que plato() para las fotos con el plato liso y luz de lado (LISOS): la luz se ajusta con una curva y no con un plano"""
    im=lee(i).astype(np.float32);h=cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV);l=im.mean(-1);tx=G(np.abs(l-G(l,3)),4)
    bl=cv2.erode(((h[...,1]<44)&(h[...,2]>140)&(tx<1.7)&(R<333)).astype(np.uint8),E(9))>0;a,b=(X-540)/340,(Y-405)/340;r=a*a+b*b
    f=lambda m:np.stack([np.ones_like(a[m]),a[m],b[m],a[m]**2,a[m]*b[m],b[m]**2,a[m]**3,a[m]**2*b[m],a[m]*b[m]**2,b[m]**3,r[m]**2,r[m]**3],-1).astype(float)
    ys,xs=np.nonzero(bl);s=slice(None,None,max(1,len(ys)//20000));m=np.zeros((H,W),bool);m[ys[s],xs[s]]=True;A=f(m);q=im[m].astype(float);w=np.ones(len(q))
    for _ in range(25):
        k=np.linalg.solve(A.T@(A*w[:,None])+np.eye(A.shape[1])*.05,A.T@(q*w[:,None]));e=q-A@k;c=np.abs(e-e.mean(-1,keepdims=True)).max(-1);w=1/(1+(e.mean(-1)/6)**2+(c/3)**2)**2
    u=np.minimum(1,.94/np.maximum(np.sqrt(r),1e-6));a,b=a*u,b*u;r=a*a+b*b   # en el canto la curva se dispara: se sigue con lo último bueno
    P=(f(np.ones((H,W),bool))@k).reshape(H,W,3).clip(0,255)+RUIDO;d=im-P;c=d-d.mean(-1,keepdims=True);c=np.abs(np.dstack([G(c[...,j],1) for j in range(3)])).sum(-1)
    com=((c>24)|(np.abs(d).max(-1)>58)|((tx>4)&(c>9)))&(R<336)|((R>=336)&(R<470)&(h[...,1]>70));com=cv2.morphologyEx(com.astype(np.uint8),cv2.MORPH_CLOSE,E(5))>0
    return P.astype(np.float32),grandes(com,90)
LISOS=set("""prep-lentejas prep-tortilla v-cottage-huevos k-ramsay k-nosrat t-conejo t-trucha t-migas w-caprese-burrata w-salmon-remolacha t-bacalao-pilpil t-butifarra h-huevos-rellenos h-judias-gambas h-pollo-limon h-tabla-quesos l2-pomelo-gambas dd-bacon dd-labneh dd-besan h2-perrito l2-melocoton-burrata l2-higos-cabra l2-melon-jamon w2-souvlaki w2-lahmacun w2-wakame w2-cobb v2-pasta-sardinas w2-saltimbocca w2-brie-pera w2-chucrut h-prep-fabada l-hojaldre-calabaza x-hummus-pollo v2-bigmac p-bravas p-empanada p-helado a-costillas a-falafel a-bagel-yogur p-croquetas p-tequenos a-patatas-huevos a-perrito a-sandwich a-padron a-lubina a-pulpo a-calamar a-bacaladillas mm-mousse-aguacate a-muslos a-solomillo a-entrecot""".split())
@functools.lru_cache(None)
def plato(i):
    if i in LISOS:return plato2(i)
    im=lee(i).astype(np.float32);h=cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV);col=(h[...,1]>60)|(h[...,2]<120)
    bl=(h[...,1]<34)&(h[...,2]>150)&(R<335)&(R>120)&~(cv2.dilate(col.astype(np.uint8),E(27))>0)
    if bl.sum()<4000:bl=(h[...,1]<34)&(h[...,2]>150)&(R<335)&(R>250)
    f=lambda x,y:np.stack([np.ones_like(x),x,y],-1).astype(float);a,b=(X-543)/300,(Y-409)/300;q=im/V
    k=np.linalg.lstsq(f(a[bl],b[bl]),q[bl],rcond=None)[0];r=np.abs(q-(f(a,b)@k)).max(-1);bl&=r<.09;k=np.linalg.lstsq(f(a[bl],b[bl]),q[bl],rcond=None)[0]
    P=V*(f(a,b)@k)+RUIDO;d=np.abs(im-P);croma=np.abs((im[...,2]-im[...,0])-(P[...,2]-P[...,0]))+np.abs((im[...,1]-im[...,0])-(P[...,1]-P[...,0]))
    com=(((croma>17)|(d.max(-1)>58))&(R<352))|((R>=352)&(R<470)&(h[...,1]>70));l=im.mean(-1);liso=(R>255)&(h[...,1]<62)&(G(np.abs(l-G(l,3)),5)<1.5);com&=~(cv2.morphologyEx(liso.astype(np.uint8),cv2.MORPH_OPEN,E(9))>0);com=cv2.morphologyEx(com.astype(np.uint8),cv2.MORPH_CLOSE,E(5))>0
    return P.astype(np.float32),grandes(com,90)
@functools.lru_cache(None)
def pelado(i):
    # plato a la vista: liso, sin color y no más oscuro de lo que toca (eso sería sombra). No hay nada que tapar
    im=lee(i).astype(np.float32);P,_=plato(i);l=im.mean(-1);s=cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV)[...,1];d=G((P-im).max(-1),2)
    tx=G(np.abs(l-G(l,3)),4);m=G((P-im).mean(-1),2)
    return cv2.morphologyEx((((s<46)&(tx<1.4)&(d<16)&(d>-60)&(R<345))|((R>262)&(R<345)&(s<104)&(tx<.9)&(m<12)&(m>-40))).astype(np.uint8),cv2.MORPH_OPEN,E(9))>0
def funde(i,tapa):
    # el parche del plato toma el tono exacto de lo que lo rodea
    im=lee(i).astype(np.float32);P,com=plato(i);pe=pelado(i);com=com&~pe;tapa=tapa&~pe;ok=(~(cv2.dilate((com|tapa).astype(np.uint8),E(11))>0)&(R<338)).astype(np.float32);d=(im-P)*ok[...,None];num=np.zeros_like(P);den=np.zeros((H,W),np.float32)
    f=4;ds=cv2.resize(d,(W//f,H//f),interpolation=cv2.INTER_AREA);os=cv2.resize(ok,(W//f,H//f),interpolation=cv2.INTER_AREA);n=np.zeros_like(ds);q=np.zeros_like(os)
    for sg,w in((2,1),(4,.12),(8,.02),(16,.003),(32,.0005),(64,.00005)):n+=w*G(ds,sg);q+=w*G(os,sg)
    r=np.clip(n/(q[...,None]+1e-7),-40,40);return P+cv2.resize(r,(W,H),interpolation=cv2.INTER_CUBIC)
def rellena(m):
    c,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);o=np.zeros((H,W),np.uint8);cv2.drawContours(o,c,-1,1,-1);return o>0
def blanco(i,com,z,Z):
    # lo blanco de al lado (yogur, huevo, cuencos) casi no se distingue del plato: se protege por su brillo y por lo que lo rodea
    im=lee(i).astype(np.float32);P,_=plato(i);e=G((im-P).mean(-1),2);bl=grandes((e>6)&(R<330)&~z,400);n=(com&~Z)|bl
    c=cv2.morphologyEx(n.astype(np.uint8),cv2.MORPH_CLOSE,E(17))>0;h=rellena(c);hue=h&~c;k,l,st,_=cv2.connectedComponentsWithStats(hue.astype(np.uint8));ok=np.isin(l,[j for j in range(1,k) if st[j,4]<30000])
    return (c|ok)&~Z&~z&~(cv2.dilate(z.astype(np.uint8),E(5))>0)
def borde(i,m):
    # el canto del plato, que a veces parece comida
    return R[m].mean()>318 and cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV)[...,1][m].mean()<62
def islas(a,N):
    # puntas que quedan sueltas al otro lado de lo que hay al lado: fuera
    k,l,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8));ce=cv2.dilate(N.astype(np.uint8),E(13))>0;T=(a>.35).sum();q=np.zeros(a.shape,bool)
    for j in range(1,k):
        if st[j,4]<T*.05 and (st[j,4]<T*.004 or (ce&(l==j)).any()):q|=l==j
    return a*~(cv2.dilate(q.astype(np.uint8),E(5))>0) if q.any() else a
def separa(i,zona,guarda=(),blancoarroz=False):
    """zona: lo que se quita (polígono). Devuelve Z (comida que se va) y N (lo de al lado, que se queda)"""
    im=lee(i);P,com=plato(i);z=poli(zona);d=cv2.distanceTransform(z.astype(np.uint8),cv2.DIST_L2,5);fu=cv2.distanceTransform((~z).astype(np.uint8),cv2.DIST_L2,5);t=max(6,min(22,d.max()*.3))
    g=np.full((H,W),cv2.GC_BGD,np.uint8);g[com&z]=cv2.GC_PR_FGD;g[com&~z&((fu<14)|((fu<45)&(R>265)))]=cv2.GC_PR_BGD;g[com&(d>t)]=cv2.GC_FGD
    x0,x1,y0,y1=[f(v) for v,f in((np.nonzero(z)[1],lambda a:max(0,a.min()-70)),(np.nonzero(z)[1],lambda a:min(W,a.max()+70)),(np.nonzero(z)[0],lambda a:max(0,a.min()-70)),(np.nonzero(z)[0],lambda a:min(H,a.max()+70)))]
    r=(slice(y0,y1),slice(x0,x1));gg=g[r].copy();lab=cv2.cvtColor(im[r],cv2.COLOR_BGR2LAB)
    try:
        cv2.grabCut(lab,gg,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK);Z=np.zeros((H,W),bool);Z[r]=(gg==1)|(gg==3)
    except cv2.error:Z=com&z
    Z&=com;Z|=com&(d>t)
    # trocitos sueltos que se quedarían flotando al lado: también se van
    k,l,st,_=cv2.connectedComponentsWithStats((com&~Z).astype(np.uint8));cer=cv2.dilate((Z|z).astype(np.uint8),E(61))>0
    for j in range(1,k):
        if st[j,4]<2600 and (cer&(l==j)).any() and not borde(i,l==j):Z|=l==j
    N=com&~Z;N=grandes(cv2.morphologyEx(N.astype(np.uint8),cv2.MORPH_OPEN,E(7))>0,700);N|=blanco(i,Z|N,z,Z);Z=com&~N&((cv2.dilate((Z|z).astype(np.uint8),E(9))>0)|Z);
    if blancoarroz:
        l=lee(i).astype(np.float32).mean(-1);tx=G(np.abs(l-G(l,3)),4);Z|=z&~N&(tx>1.6)&(R<335);Z=cv2.morphologyEx(Z.astype(np.uint8),cv2.MORPH_CLOSE,E(15))>0;Z&=~N
    k,l,st,_=cv2.connectedComponentsWithStats(Z.astype(np.uint8))
    for j in range(1,k):
        if borde(i,l==j):Z&=l!=j
    if not blancoarroz:Z&=~pelado(i)
    # la sombra oscura que dejaba sobre el plato: también se va, salvo la que es del vecino
    f=lee(i).astype(np.float32);l=f.mean(-1);h=cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV)[...,1];sh=com&~Z&(h<48)&((P-f).mean(-1)>14)&(G(np.abs(l-G(l,3)),3)<3.2)&(R<340);nf=N&~sh
    dz,dn=(cv2.distanceTransform((~m).astype(np.uint8),cv2.DIST_L2,5) if m.any() else np.full((H,W),999.,np.float32) for m in(Z,nf));sh&=(dz<62)&(dz<dn*1.1);sh=cv2.dilate(sh.astype(np.uint8),E(7))>0;sh&=~nf;Z|=sh;N&=~sh
    if i in LISOS:Z,N=restos(i,Z,N)
    for p in guarda:q=poli(p);N|=q;Z&=~q
    return Z,N,z
ESC={'arroz':(.36,.62),'quinoa':(.34,.62),'cuscus':(.36,.62),'maiz':(.34,.5),'patata_f':(.42,.62),'boniato_f':(.42,.62),'tomate':(.38,.6),'lechuga':(.42,.66),'cherry':(.4,.62)}
@functools.lru_cache(None)
def pila(k):p=cv2.imread(S+'pilas/'+k+'.webp',-1).astype(np.float32);n=1000;t=np.zeros((n,n,4),np.float32);a,b=(n-p.shape[0])//2,(n-p.shape[1])//2;t[a:a+p.shape[0],b:b+p.shape[1]]=p;t[...,:3]*=t[...,3:]/255;return t
def mat(s,ang,cx,cy,ax=1,esp=False):
    c,q=np.cos(np.radians(ang)),np.sin(np.radians(ang));A=np.array([[c,-q],[q,c]])@np.diag([s*ax*(-1 if esp else 1),s]);return np.hstack([A,np.array([[cx],[cy]])-A@np.array([[500.],[500.]])])
def llena(m,k,giros,smax=.72):
    """busca sitio, tamaño y giro para que la pila tape Z y se meta por debajo de N"""
    Z,N,_=m;f=8;Zs=cv2.resize(Z.astype(np.float32),(W//f,H//f),interpolation=cv2.INTER_AREA);Ns=cv2.resize(N.astype(np.float32),(W//f,H//f),interpolation=cv2.INTER_AREA);r=R[f//2::f,f//2::f][:H//f,:W//f]
    a=pila(k)[...,3]/255;ys,xs=np.nonzero(Zs>.5);cx,cy=xs.mean(),ys.mean();rad=np.sqrt(len(xs)/np.pi);lo,hi=ESC.get(k,(.38,.62));lo=min(lo,max(.28,rad*f/330));hi=min(max(hi,rad*f/330*1.15),smax)
    coste=np.where(r>306,6,0)+np.clip(1-Zs-Ns,0,1)*.42+Ns*.05;mej=(-1e9,)
    borde=Zs*(1+1.2*(cv2.dilate(Ns,E(5))>.3))  # tapar lo que toca al vecino importa más
    for g in giros:
        for ax in(1,1.22):
            for s in np.linspace(lo,hi,6):
                M=mat(s/f,g,0,0,ax);t=int(s*ax*500*1.45/f)+2;b=cv2.warpAffine(a,mat(s/f,g,t,t,ax),(2*t,2*t),flags=cv2.INTER_AREA)
                val=borde-coste;pad=cv2.copyMakeBorder(val.astype(np.float32),t,t,t,t,cv2.BORDER_CONSTANT,value=-9);q=cv2.matchTemplate(pad,b.astype(np.float32),cv2.TM_CCORR);_,v,_,(px,py)=cv2.minMaxLoc(q)
                if v>mej[0]:mej=(v,s,g,px*f,py*f,ax,v/max(borde.sum(),1))
    return mej
UNI={'tomate':(148,.30),'cherry':(79.7,.36),'pepino':(107.6,.37)}  # una rodaja suelta: radio y tamaño
def unidad(k):return pila('rodaja-'+k)
def sueltas(m,k,sem=0,junta=False):
    # reparte rodajas por la ensalada, separadas entre sí y lejos del borde
    Z,N,z=m;d=cv2.distanceTransform((Z|((cv2.dilate(Z.astype(np.uint8),E(15))>0)&~N)).astype(np.uint8),cv2.DIST_L2,5);rg=np.random.default_rng(7+sem)
    if k not in UNI:
        junta=junta or k!='zanahoria_r';n=2 if not junta and Z.sum()>30000 else 1;e=.15 if not junta else float(np.clip(d.max()/350*1.12,.2,.36));rr=350*e
    else:e=UNI[k][1];rr=UNI[k][0]*e;n=int(np.clip(Z.sum()/(np.pi*rr*rr)*.30,2,7))
    d=np.where(d>rr*(.75 if k in UNI or not junta else .5),d,0);o=[]
    for _ in range(n):
        q=d*(1+.35*rg.random(d.shape));y,x=np.unravel_index(q.argmax(),q.shape)
        if q[y,x]<=0:break
        o.append(((k+'*') if k in UNI else k,mat(e*rg.uniform(.92,1.06),rg.uniform(0,360) if k in UNI else 0,x,y)));w=np.hypot(X-x,Y-y);d=d*np.clip((w-rr*1.55)/(rr*1.1),0,1)
    return o
def restos(i,Z,N):
    """puntitas, sombras y reflejos de color de lo que se quita, que quedaban alrededor: también se van. Lo de al lado no se toca"""
    im=lee(i).astype(np.float32);P,com=plato(i);d=lambda m:cv2.distanceTransform((~m).astype(np.uint8),cv2.DIST_L2,5) if m.any() else np.full((H,W),999.,np.float32)
    h=cv2.cvtColor(lee(i),cv2.COLOR_BGR2HSV);l=im.mean(-1);tx=G(np.abs(l-G(l,3)),2);ab=cv2.cvtColor(lee(i),cv2.COLOR_BGR2LAB)[...,1:].astype(np.float32);nu=cv2.erode(Z.astype(np.uint8),E(9))>0
    if not nu.any():return Z,N
    so=com&~cv2.dilate(Z.astype(np.uint8),E(7)).astype(bool)&((h[...,1]>92)|(h[...,2]<115)|(tx>3.2));so=cv2.morphologyEx(so.astype(np.uint8),cv2.MORPH_OPEN,E(3))
    an=lambda v:np.arctan2(v[...,1]-128,v[...,0]-128);q=ab[nu];q=q[np.hypot(q[:,0]-128,q[:,1]-128)>14];e=np.exp(1j*an(q)).mean() if len(q) else 1;g=np.angle(np.exp(1j*an(q))/e) if len(q) else np.zeros(1);lo,hi=np.percentile(g,4)-.22,np.percentile(g,96)+.22
    dz=d(Z);an2=np.angle(np.exp(1j*an(ab))/e);so[(dz<24)&(an2>lo)&(an2<hi)&(tx<3)&(h[...,1]<135)&(h[...,2]>125)]=0   # sombra teñida pegada a lo de al lado
    k,l,st,_=cv2.connectedComponentsWithStats(so);so=np.zeros((H,W),bool)
    for j in range(1,k):
        m=l==j
        if st[j,4]<120:continue
        v=np.median(ab[m],0);cr=np.hypot(*(v-128));gr=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5).max()
        if cr<9 and gr<7 and h[...,2][m].mean()>150:continue   # el escalón del plato
        if dz[m].min()<16 and lo<np.angle(np.exp(1j*an(v))/e)<hi and (st[j,4]<3500 or np.median(tx[m])<2.4):continue
        so|=m
    ds=d(so);N=(N&((ds<4)|(ds<dz)))|(so&~Z);c=im-P;c=np.hypot(G(c[...,2]-c[...,0],1.5),G(c[...,1]-c[...,0],1.5));s=((c>4.5)|((P-im).mean(-1)>9))&(dz<60)&(dz<ds)&(R<322)&~N;s=cv2.dilate(s.astype(np.uint8),E(5))>0
    return Z|(s&~N&(R<322)),N
def capa(i,m,cosas,arriba=None,vacia=True):
    """capa transparente (BGRA) que, puesta encima de la foto, cambia el acompañante"""
    Z,N,z=m;im=lee(i).astype(np.float32);P,com=plato(i);com=com&~pelado(i)
    q=cv2.dilate(Z.astype(np.uint8),E(5))>0;som=(cv2.dilate((Z|z).astype(np.uint8),E(41))>0)&~com&(R<(322 if i in LISOS else 340))&((P-im).max(-1)>3);lej=cv2.distanceTransform((~Z).astype(np.uint8),cv2.DIST_L2,5);som=som*np.clip((62-lej)/40,0,1)   # la sombra que dejaba también se va
    P=funde(i,Z|(z&(R<322))) if vacia else P
    ns=G(N,1.0);A=np.clip(G(q,1.3)+G(som*~(cv2.dilate(N.astype(np.uint8),E(15))>0),4),0,1)*(1-ns*.98)*vacia;L=P.copy();ALF=A.copy();so=np.zeros((H,W),np.float32)
    for k,M in cosas+(arriba or []):
        p=unidad(k[:-1]) if k[-1]=='*' else pila(k);c=cv2.warpAffine(p,M,(W,H),flags=cv2.INTER_AREA);a=c[...,3]/255;c=c[...,:3]
        a0=a;a=islas(a*(1-ns),N);c=c*(a/np.maximum(a0,1e-3))[...,None];s=1-(1-.42*G(np.roll(a,(3,2),(0,1)),3))*(1-.34*G(np.roll(a,(11,8),(0,1)),12));s=s*(R<341)*(1-ns*.9)
        # sombra sobre lo que haya debajo
        T=np.array([.60,.70,.76],np.float32);Lb=L*ALF[...,None];nb=ALF+(1-ALF)*s*.72;fr=(1-s[...,None]*T);Lp=np.where(nb[...,None]>1e-3,(Lb*fr+((1-ALF)*s*.72)[...,None]*P*.12)/np.maximum(nb,1e-3)[...,None],L)
        L=Lp*(1-a[...,None])+c;ALF=np.maximum(nb,a)+0;L=np.where((a>.99)[...,None],c/np.maximum(a,1e-3)[...,None],L)
    if N.any(): # sombra de contacto del vecino sobre lo nuevo
        s=.22*G(np.roll(N,(4,3),(0,1)),5)*(1-ns);L=L*(1-s*(ALF>.5))[...,None]
    return np.dstack([L,ALF*255]).clip(0,255).astype(np.uint8)
def pon(i,c):a=c[...,3:].astype(np.float32)/255;return (lee(i)*(1-a)+c[...,:3]*a).clip(0,255).astype(np.uint8)
GIROS={k:(0,30,60,90,120,150) for k in 'judia esparrago patata_f boniato_f zanahoria aguacate'.split()}
