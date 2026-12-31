# python3 capas.py [nuevas] [desde hasta [n,n…]] («nuevas»: solo las que faltan): hace las capas de fotos/capas/ con lo que dice marcas.txt (unos 4 min; necesita opencv y pillow)
import sys,json,os,re
from motor import *
from PIL import Image
LI=json.load(open(S+'platos.json'));OUT=D+'capas/';os.makedirs(OUT,exist_ok=True)
# Por qué se puede cambiar cada cosa: todo lo que encaja y tiene su pila. Cuál es el mejor en cada plato lo decide cambios.js
COCIDO='brocoli judia esparrago coliflor calabacin champinon berenjena zanahoria pimrojo pimverde espinaca maiz'.split()
CRUDO='lechuga rucula escarola tomate cherry pepino zanahoria repollo pimrojo aguacate maiz'.split()
HIDRATO='arroz quinoa cuscus patata boniato'.split();FRUTA='mandarina kiwi manzana fresa naranja pera platano uva pina mango arandano frambuesa'.split()
HOJAS='rucula escarola repollo pepino zanahoria'.split();ENCIMA='pepino zanahoria cherry tomate maiz aguacate pimrojo'.split()   # ensaladas: la hoja y lo de encima
PALITOS={'m-hummus','mm-guacamole','mm-tzatziki'}   # se mojan: nada de hojas
AL_HORNO=lambda r:r[:2]=='a-' or r in{'contramuslo-horno','t-ternasco','salmon-horno'}   # ahí no van espinacas: se secan
CALDO={'w-ramen'}   # en un caldo caliente no va nada crudo
# lo que se pone sin cocinar (la zanahoria cocinada se podría cambiar por calabaza; la cruda, no)
def crudo(k,c,r=''):return bool({'pepino','lechuga'}&set(c)) or k in('pepino','lechuga','tomate','cherry','aguacate') or (k=='zanahoria' and 'calabaza' not in c) or (r,k) in{('a-alitas','zanahoria'),('a-gambas-crujientes','repollo')}
def dibujo(s,de,c,n,r):
    if s=='zanahoria' and crudo(de,c,r):return 'zanahoria_r'
    if s in('patata','boniato') and re.search('frit|crujient|fish|nugget|Tiras|Flamenq|San Jacobo|San jacobo|Cachopo|empanad',n) and de in('patata','boniato'):return s+'_f'
    return s
def pol(t,g=False):return [[((193+7*float(a))/10.8,(59+7*float(b))/8.1) for a,b in (p.split(',') for p in q.replace('!','').split())] for q in t.split('/') if ('!' in q)==g]
def marcas():
    o=[]
    for l in open(S+'marcas.txt'):
        i,r=l.strip().split(' ',1);i=int(i)
        for p in r.split(';'):
            p=p.strip();h,_,t=p.partition(' ');o.append((i,'E' if h[:2]=='E:' else h[0] if h[0] in '^?~' else '=',h[2:].split('+') if h[:2]=='E:' else [h.lstrip('^?~')],pol(t) if t else [],pol(t,True)))
    return o
hojas=lambda k:(['lechuga'] if k=='repollo' else [])+HOJAS
def subs(i,k):
    d=LI[i];c=next((x['c'] for x in d['ks'] if x['k']==k),None)
    if c is None:return []
    tiene={x['k'] for x in d['ks']}|set(ING[d['id']]);r=d['id']
    if k in FRUTA and r not in PALITOS and not (k=='mango' and 'arroz' in ING[r]):v=FRUTA
    elif k in HIDRATO or k in('pasta','mazorca'):v=HIDRATO if set(c)&{'arroz','quinoa'} else ['patata','boniato']   # dentro de un guiso, solo otro tubérculo
    elif k in('mango','papaya'):v='mango pina naranja platano pera kiwi fresa'.split() if 'papaya'==k else 'pina naranja platano pera'.split()
    elif r in PALITOS:v=['pepino','pimrojo','zanahoria','cherry']
    elif crudo(k,c,r) and r not in CALDO:v=CRUDO
    else:v=COCIDO
    return [(s,dibujo(s,k,c,d['n'],r)) for s in v if s not in tiene and not (s=='espinaca' and AL_HORNO(r))]
ING={d['id']:d['ing'] for d in LI}
def capaencima(i,ms,cosas,gu=()):
    im=lee(i);Z=np.logical_or.reduce([m[0] for m in ms]);q=cv2.dilate(Z.astype(np.uint8),E(9))
    f=2;p=cv2.inpaint(cv2.resize(im,(W//f,H//f),interpolation=cv2.INTER_AREA),cv2.resize(q,(W//f,H//f),interpolation=cv2.INTER_NEAREST),6,cv2.INPAINT_TELEA);p=cv2.resize(p,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    L=p.copy();ALF=np.clip(G(q>0,1.5),0,1)
    for k,M in cosas:
        c=cv2.warpAffine(pila(k),M,(W,H),flags=cv2.INTER_AREA);a=c[...,3]/255;c=c[...,:3]
        s=1-(1-.42*G(np.roll(a,(3,2),(0,1)),3))*(1-.30*G(np.roll(a,(9,7),(0,1)),10));s=s*(R<341);T=np.array([.60,.70,.76],np.float32)
        nb=ALF+(1-ALF)*s*.72;Lp=np.where(nb[...,None]>1e-3,(L*ALF[...,None]*(1-s[...,None]*T)+((1-ALF)*s*.72)[...,None]*p*.12)/np.maximum(nb,1e-3)[...,None],L)
        L=Lp*(1-a[...,None])+c;ALF=np.maximum(nb,a);L=np.where((a>.99)[...,None],c/np.maximum(a,1e-3)[...,None],L)
    for p in gu:ALF=ALF*(1-G(poli(p),1.2))
    return np.dstack([L,ALF*255]).clip(0,255).astype(np.uint8)
def llena2(m,k,giros):
    Z,N,_=m;f=8;Zs=cv2.resize(Z.astype(np.float32),(W//f,H//f),interpolation=cv2.INTER_AREA);r=R[f//2::f,f//2::f][:H//f,:W//f];a=pila(k)[...,3]/255
    rad=np.sqrt((Zs>.5).sum()/np.pi);mej=(-1e9,);val=Zs*1.6-np.where(r>322,6,0)-(1-Zs)*.62
    for g in giros:
        for ax in(.85,1,1.25):
            for s in np.linspace(max(.2,rad*f/350),min(.75,rad*f/330*1.7),7):
                t=int(s*max(1,ax)*500*1.45/f)+2;b=cv2.warpAffine(a,mat(s/f,g,t,t,ax),(2*t,2*t),flags=cv2.INTER_AREA);pad=cv2.copyMakeBorder(val.astype(np.float32),t,t,t,t,cv2.BORDER_CONSTANT,value=-9);q=cv2.matchTemplate(pad,b.astype(np.float32),cv2.TM_CCORR);_,v,_,(px,py)=cv2.minMaxLoc(q)
                if v>mej[0]:mej=(v,s,g,px*f,py*f,ax,0)
    return mej
GI={k:(0,30,60,90,120,150) for k in 'judia esparrago patata_f boniato_f zanahoria aguacate pimverde pimrojo'.split()};GG=lambda k:GI.get(k,(0,45,90,135))
NUEVAS='nuevas' in sys.argv
if NUEVAS:sys.argv.remove('nuevas')
falta=lambda n:not NUEVAS or not os.path.exists(OUT+n+'.webp')
def guarda(n,c):
    c=c.copy();c[c[...,3]<3]=0;Image.fromarray(cv2.cvtColor(c,cv2.COLOR_BGRA2RGBA)).save(OUT+n+'.webp','WEBP',quality=62,alpha_quality=60,method=6);return n
def hace(t):
    i,tipo,ks,ps,gu=t;d=LI[i];rid=d['id'];o=[];ba=ks[0]=='arroz' and tipo=='='
    if tipo in'?~':return []
    if len(ps)>1:
        ms=[separa(rid,p,gu,ba) for p in ps];ZZ=np.logical_or.reduce([m[0] for m in ms]);ms=[(m[0],m[1]&~ZZ,m[2]) for m in ms];U=(ZZ,np.logical_and.reduce([m[1] for m in ms])&~ZZ,np.logical_or.reduce([m[2] for m in ms]))
    else:ms=[separa(rid,ps[0],gu,ba)];U=ms[0]
    if tipo=='E':
        for b in [ks[0]]+[x for x in hojas(ks[0]) if x not in ING[rid]]:
            if not falta(f'{rid}-{ks[0]}-{b}'):continue
            cs=[]
            for m in ms:q='zanahoria_r' if b=='zanahoria' else b;v,s,g,x,y,ax,c=llena(m,q,GG(b));cs.append((q,mat(s,g,x,y,ax)))
            o.append(guarda(f'{rid}-{ks[0]}-{b}',capa(rid,U,cs)))
        k=ks[1];tops=[(k,'zanahoria_r' if k=='zanahoria' else 'cherry' if k=='tomate' and 'pizza' in d['n'].lower()+rid else k)]+[(s,'zanahoria_r' if s=='zanahoria' else s) for s in ENCIMA if s not in ING[rid]]
        for s,x in tops:
            if not falta(f'{rid}-{k}-{s}'):continue
            o.append(guarda(f'{rid}-{k}-{s}',capa(rid,U,[],sueltas(U,x,junta=ks[0]=='repollo'),vacia=False)))
    else:
        for s,x in subs(i,ks[0]):
            if not falta(f'{rid}-{ks[0]}-{s}'):continue
            f=llena2 if tipo=='^' else llena;cs=[]
            for m in ms:v,e,g,px,py,ax,_=f(m,x,GG(x));cs.append((x,mat(e,g,px,py,ax)))
            o.append(guarda(f'{rid}-{ks[0]}-{s}',capaencima(rid,ms,cs,gu) if tipo=='^' else capa(rid,U,cs)))
    return o
def lote(t):
    try:return t,hace(t),None
    except Exception as e:
        import traceback;return t,[],traceback.format_exc()[-400:]
if __name__=='__main__':
    from multiprocessing import Pool
    cv2.setNumThreads(1);a,b=map(int,(sys.argv[1:3] or (0,len(LI))));so=set(map(int,sys.argv[3].split(','))) if len(sys.argv)>3 else None;T=[t for t in marcas() if a<=t[0]<b and t[1] not in '?~' and (not so or t[0] in so)]
    with Pool(4) as p:
        n=0
        for t,o,e in p.imap_unordered(lote,T):
            n+=len(o)
            if e:print(t[:3],e)
            elif not o:print('sin cambios posibles',t[:3],LI[t[0]]['n'])
    print(len(T),'zonas',n,'capas')
