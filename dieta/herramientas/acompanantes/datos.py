# python3 datos.py: escribe datos/acompana.js a partir de marcas.txt
from capas import *
NOVE='cebolla cebolleta chalota puerro ajo ajete apio tomatetri leche bebidaavena bebidaalmendra bebidasoja yogur griego yogursoja yogurcabra pan barra molde centeno mollete tostado pita untar fresco requeson mascarpone mayonesa ketchup guacamole parmesano semicurado emmental mozzarella provolone fundir jamon york pavococido bacon feta cabra brie azul burrata'.split()
CA={};SN={};DE={};QU={};visto={}
for i,t,ks,ps,_ in marcas():
    r=LI[i]['id'];v=visto.setdefault(i,set())
    if t=='E':
        b=[x for x in('rucula','escarola','repollo') if x not in ING[r]];s=[x for x,_ in subs(i,ks[1]) if x in('pepino','zanahoria','cherry','tomate')];z=f"{'+'.join(ks)}:{' '.join(b)}+{' '.join(s)}";v.update(ks)
    elif t in'=^':
        s=[x for x,_ in subs(i,ks[0])];v.add(ks[0])
        if not s:QU.setdefault(r,[]).append(ks[0]);continue
        z=f"{ks[0]}:{' '.join(s)}"
    elif t=='~':v.add(ks[0]);SN.setdefault(r,[]).append(ks[0]);continue
    else:v.add(ks[0]);QU.setdefault(r,[]).append(ks[0]);continue
    CA.setdefault(r,[]).append(z)
for i,d in enumerate(LI):
    x=[k['k'] for k in d['ks'] if k['k'] not in visto.get(i,())]
    if 'limon' in x:x.remove('limon');SN.setdefault(d['id'],[]).append('limon')
    if x:DE[d['id']]=x
o=lambda n,m,s:'export const '+n+' = {\n'+'\n'.join(f"  '{k}': '{s.join(v)}'," for k,v in m.items())+'\n};\n'
open(S+'../../datos/acompana.js','w').write("""// Qué pasa con cada acompañante cuando a alguien no le gusta. Lo escribe herramientas/acompanantes a partir de marcas.txt.
// A un lado del plato: se cambia, y la foto también, con una capa de fotos/capas/<plato>-<lo que había>-<lo que entra>.webp.
// «lechuga+tomate:…+…» es una ensalada: la hoja y lo de encima, cada una con sus cambios
"""+o('CAPAS',CA,'|')+"// Va dentro del plato: no se cambia. Si no gusta, el plato no sale\n"+o('DENTRO',DE,' ')+"// Apenas se ve (un sofrito, un puré): se cambia y la foto sigue valiendo\n"+o('SIN_NOTAR',SN,' ')+"export const NO_SE_NOTA = new Set('"+' '.join(NOVE)+"'.split(' '));\n")
print(len(CA),'platos con capas',len(DE),'con algo dentro',len(SN),len(QU));fal=[f for r,zs in CA.items() for z in zs for f in ([f"{r}-{z.split(':')[0]}-{s}" for s in z.split(':')[1].split()] if '+' not in z else [f"{r}-{k}-{s}" for k,q in zip(z.split(':')[0].split('+'),z.split(':')[1].split('+')) for s in [k]+q.split()])if not os.path.exists(OUT+f+'.webp')]
print('faltan',len(fal),fal[:5])
