/* Despeje: board logic. Generation, grading by technique and step-by-step deduction.
   Pure functions with no outside state: the page also runs them inside a Worker.
   Cell state st[i]: 0 unknown, 1 open, 2 known mine.
   Technique levels: 1 one number; 2 two numbers compared; 3 cases over a whole zone; 4 total mine count. */

function nbs(r,c,i){const y=Math.floor(i/c),x=i%c,o=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dy&&!dx)continue;const Y=y+dy,X=x+dx;if(Y>=0&&Y<r&&X>=0&&X<c)o.push(Y*c+X)}return o}
function rngF(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function counts(r,c,mine){const n=r*c,num=new Array(n);for(let i=0;i<n;i++){let s=0;for(const j of nbs(r,c,i))s+=mine[j];num[i]=s}return num}
function mkCtx(r,c,m){const N=[];for(let i=0;i<r*c;i++)N.push(nbs(r,c,i));return {r,c,m,n:r*c,N}}
function bestZero(r,c,mine,num){
  const n=r*c,seen=new Uint8Array(n);let best=-1,bs=0;
  for(let i=0;i<n;i++){if(mine[i]||num[i]||seen[i])continue;let cnt=0;const st=[i];seen[i]=1;
    while(st.length){const j=st.pop();cnt++;for(const k of nbs(r,c,j))if(!seen[k]&&!mine[k]&&!num[k]){seen[k]=1;st.push(k)}}
    if(cnt>bs){bs=cnt;best=i}}
  return best>=0?best:mine.indexOf(0);
}

/* Every solution of one zone: cells and the numbers around them. Returns {k:{n,cnt}} by mine count, or null past the cap. */
function enumZone(cells,cons,cap){
  const idx=new Map();cells.forEach((x,j)=>idx.set(x,j));
  const cc=cons.map(q=>({k:q.k,cur:0,left:q.u.length}));
  const by=cells.map(()=>[]);cons.forEach((q,qi)=>{for(const x of q.u)by[idx.get(x)].push(qi)});
  const L=cells.length,asg=new Int8Array(L),sols={};let nodes=0,dead=false;
  const rec=(j,mines)=>{
    if(++nodes>cap){dead=true;return}
    if(j===L){let e=sols[mines];if(!e)e=sols[mines]={n:0,cnt:new Float64Array(L)};e.n++;for(let t=0;t<L;t++)if(asg[t])e.cnt[t]++;return}
    for(let v=0;v<2;v++){
      let ok=true;
      for(const qi of by[j]){const q=cc[qi],cur=q.cur+v;if(cur>q.k||cur+q.left-1<q.k){ok=false;break}}
      if(!ok)continue;
      for(const qi of by[j]){cc[qi].cur+=v;cc[qi].left--}
      asg[j]=v;rec(j+1,mines+v);
      for(const qi of by[j]){cc[qi].cur-=v;cc[qi].left++}
      if(dead)return;
    }
    asg[j]=0;
  };
  rec(0,0);
  return dead?null:sols;
}

/* The simplest deduction available, or null. */
function deduce(X,st,num,maxLvl){
  maxLvl=maxLvl||4;
  const N=X.N,cons=[];
  for(let i=0;i<X.n;i++){
    if(st[i]!==1||!num[i])continue;
    const u=[];let f=0;for(const k of N[i]){if(st[k]===0)u.push(k);else if(st[k]===2)f++}
    if(u.length)cons.push({i,u,k:num[i]-f,n:num[i],f});
  }
  for(const q of cons){
    if(q.k===0)return {lvl:1,safe:q.u,mines:[],a:q};
    if(q.k===q.u.length)return {lvl:1,safe:[],mines:q.u,a:q};
  }
  if(maxLvl<2)return null;
  const by=new Map();
  cons.forEach((q,j)=>{q.j=j;q.s=new Set(q.u);for(const k of q.u){let l=by.get(k);if(!l)by.set(k,l=[]);l.push(q)}});
  for(const A of cons){
    const seen=new Set([A]);
    for(const k of A.u)for(const B of by.get(k)){
      if(seen.has(B))continue;seen.add(B);
      const oB=B.u.filter(x=>!A.s.has(x)),oA=A.u.filter(x=>!B.s.has(x));
      if(B.k-A.k===oB.length&&(oB.length||oA.length))return {lvl:2,safe:oA,mines:oB,a:A,b:B};
    }
  }
  if(maxLvl<3)return null;
  // zones: numbers linked through shared unknown cells
  const par=cons.map((_,j)=>j),find=j=>{while(par[j]!==j)j=par[j]=par[par[j]];return j};
  for(const l of by.values())for(let t=1;t<l.length;t++)par[find(l[t].j)]=find(l[0].j);
  const groups=new Map();
  for(const q of cons){const g=find(q.j);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(q)}
  const zones=[];
  for(const zc of groups.values()){
    // order cells along the zone so that the search prunes early
    const cells=[],seenC=new Set(),seenQ=new Set([zc[0]]),qq=[zc[0]];
    for(let h=0;h<qq.length;h++){for(const x of qq[h].u){if(seenC.has(x))continue;seenC.add(x);cells.push(x);for(const B of by.get(x))if(!seenQ.has(B)){seenQ.add(B);qq.push(B)}}}
    zones.push({cells,cons:zc,sols:undefined});
  }
  zones.sort((a,b)=>a.cells.length-b.cells.length);
  const solve=z=>{if(z.sols===undefined)z.sols=enumZone(z.cells,z.cons,60000);return z.sols};
  for(const z of zones){
    if(!solve(z))continue;
    let tot=0;const mc=new Float64Array(z.cells.length);
    for(const k in z.sols){const e=z.sols[k];tot+=e.n;for(let t=0;t<mc.length;t++)mc[t]+=e.cnt[t]}
    const safe=[],mines=[];
    z.cells.forEach((x,t)=>{if(mc[t]===0)safe.push(x);else if(mc[t]===tot)mines.push(x)});
    if(safe.length||mines.length)return {lvl:3,safe,mines,zone:z};
  }
  if(maxLvl<4||zones.some(z=>!solve(z)))return null;
  let known=0,U=0;const inZone=new Uint8Array(X.n);
  for(const z of zones)for(const x of z.cells)inZone[x]=1;
  const interior=[];
  for(let i=0;i<X.n;i++){if(st[i]===2)known++;else if(st[i]===0&&!inZone[i]){U++;interior.push(i)}}
  const M=X.m-known,ok=T=>M-T>=0&&M-T<=U;
  const ks=zones.map(z=>Object.keys(z.sols).map(Number));
  const sums=skip=>{let s=new Set([0]);ks.forEach((arr,t)=>{if(t===skip)return;const ns=new Set();for(const a of s)for(const b of arr)ns.add(a+b);s=ns});return s};
  const safe=[],mines=[];
  zones.forEach((z,j)=>{
    const ex=[...sums(j)],valid=ks[j].filter(k=>ex.some(s=>ok(k+s)));
    z.cells.forEach((x,t)=>{
      if(valid.every(k=>z.sols[k].cnt[t]===0))safe.push(x);
      else if(valid.every(k=>z.sols[k].cnt[t]===z.sols[k].n))mines.push(x);
    });
  });
  const validT=[...sums(-1)].filter(ok);
  let inner='';
  if(U&&validT.length){
    if(validT.every(T=>M-T===0)){safe.push(...interior);inner='safe'}
    else if(validT.every(T=>M-T===U)){mines.push(...interior);inner='mines'}
  }
  if(safe.length||mines.length)return {lvl:4,safe,mines,M,U,validT,inner,zones};
  return null;
}

/* Solve from the first opening with the simplest technique each time; count the techniques needed.
   Single numbers are propagated with a worklist; the full search runs only when they are stuck. */
function grade(X,mine,num,start){
  const N=X.N,st=new Int8Array(X.n),goal=X.n-X.m,q=[],inq=new Uint8Array(X.n);let opened=0,bad=false;
  const touch=x=>{for(const k of N[x])if(st[k]===1&&num[k]&&!inq[k]){inq[k]=1;q.push(k)}};
  const open=i=>{const s=[i];while(s.length){const j=s.pop();if(st[j])continue;if(mine[j]){bad=true;return}st[j]=1;opened++;if(num[j]&&!inq[j]){inq[j]=1;q.push(j)}touch(j);if(!num[j])for(const k of N[j])if(!st[k])s.push(k)}};
  const flag=x=>{if(st[x])return;st[x]=2;touch(x)};
  open(start);
  const g={ok:false,l1:0,l2:0,l3:0,l4:0,open:0};
  while(opened<goal&&!bad){
    while(q.length&&!bad){
      const i=q.pop();inq[i]=0;
      const u=[];let f=0;for(const k of N[i]){if(st[k]===0)u.push(k);else if(st[k]===2)f++}
      if(!u.length)continue;
      const k=num[i]-f;
      if(k===0){g.l1++;for(const x of u)open(x)}
      else if(k===u.length){g.l1++;for(const x of u)flag(x)}
    }
    if(opened>=goal||bad)break;
    const d=deduce(X,st,num,4);
    if(!d){
      g.open=opened/goal;g.stuck=[];
      for(let x=0;x<X.n;x++)if(st[x]===0&&mine[x]){for(const k of N[x])if(st[k]===1){g.stuck.push(x);break}}
      return g;
    }
    if(d.lvl===1){g.l1++}else g['l'+d.lvl]++;
    for(const x of d.mines)flag(x);
    for(const x of d.safe)if(!st[x])open(x);
  }
  if(bad){g.open=0;return g}
  g.ok=true;g.open=1;return g;
}

function meets(g,q){
  const deep=g.l3+g.l4;
  return g.ok&&!(q.minL2!=null&&g.l2<q.minL2)&&!(q.maxL2!=null&&g.l2>q.maxL2)&&!(q.minDeep!=null&&deep<q.minDeep)&&!(q.maxDeep!=null&&deep>q.maxDeep)&&!(q.minL4!=null&&g.l4<q.minL4);
}
function gap(g,q){
  const deep=g.l3+g.l4,p=(a,b)=>Math.max(0,a-b);
  return p(q.minL2||0,g.l2)+(q.maxL2!=null?p(g.l2,q.maxL2):0)+10*(p(q.minDeep||0,deep)+(q.maxDeep!=null?p(deep,q.maxDeep):0))+10*p(q.minL4||0,g.l4);
}

/* o: {r,c,m,start(-1 = pick),seed?,noguess,req?,budget?(ms),maxIter?}
   Random boards rarely need deep reasoning, so the board is improved by moving one mine at a time
   and keeping moves that bring it closer to what the level asks for (annealing with restarts). */
function genBoard(o){
  const r=o.r,c=o.c,m=o.m,n=r*c,t0=Date.now(),rng=o.seed!=null?rngF(o.seed):Math.random,X=mkCtx(r,c,m),req=o.req||{};
  const fresh=()=>{
    const mine=new Array(n).fill(0);
    const ban=new Uint8Array(n);if(o.start>=0){ban[o.start]=1;for(const k of X.N[o.start])ban[k]=1}
    let pool=[];for(let i=0;i<n;i++)if(!ban[i])pool.push(i);
    if(pool.length<m){pool=[];ban.fill(0);if(o.start>=0)ban[o.start]=1;for(let i=0;i<n;i++)if(!ban[i])pool.push(i)}
    for(let k=0;k<m;k++){const j=k+Math.floor(rng()*(pool.length-k));const t=pool[k];pool[k]=pool[j];pool[j]=t;mine[pool[k]]=1}
    return {mine,ban};
  };
  const evalB=b=>{
    const num=counts(r,c,b.mine);
    let start=o.start;
    if(start<0){start=bestZero(r,c,b.mine,num);if(start<0||num[start])return {g:{ok:false,open:0},s:-2000,start}}
    const g=grade(X,b.mine,num,start);
    return {g,start,s:g.ok?-gap(g,req)+0.001*(g.l2+3*g.l3+3*g.l4):-200+100*g.open+10*(g.l3+g.l4)};
  };
  let b=fresh(),e=evalB(b),first={mine:b.mine.slice(),start:e.start},best=null,bestGap=1e9,stall=0;
  const done=(bb,ee,exact)=>({mine:bb.slice(),start:ee.start,ok:true,exact,g:ee.g,tries:it});
  let it=0;
  if(!o.noguess)return {mine:b.mine,start:e.start,ok:true,exact:true,g:null,tries:1};
  for(;;){
    it++;
    if(e.g.ok){if(meets(e.g,req))return done(b.mine,e,true);const d=gap(e.g,req);if(d<bestGap){bestGap=d;best={mine:b.mine.slice(),e}}}
    if(o.maxIter?it>=o.maxIter:Date.now()-t0>(o.budget||4000))break;
    if(++stall>1500){b=fresh();e=evalB(b);stall=0;continue}
    // move one mine
    let from,to,guard=0;
    const st=e.g.stuck;
    if(!e.g.ok&&st&&st.length&&rng()<0.8)from=st[Math.floor(rng()*st.length)];
    else do{from=Math.floor(rng()*n)}while(!b.mine[from]&&++guard<1000);
    guard=0;
    do{to=Math.floor(rng()*n)}while((b.mine[to]||b.ban[to])&&++guard<1000);
    if(!b.mine[from]||b.mine[to]||b.ban[to])continue;
    b.mine[from]=0;b.mine[to]=1;
    const e2=evalB(b);
    if(e2.s>e.s){e=e2;stall=0}
    else if(e2.s===e.s||rng()<0.002){e=e2}
    else{b.mine[to]=0;b.mine[from]=1}
  }
  if(best)return {mine:best.mine,start:best.e.start,ok:true,exact:false,g:best.e.g,tries:it};
  return {mine:first.mine,start:first.start,ok:false,exact:false,g:null,tries:it};
}

/* Everything that can be proven from the current view: st values 2 = mine, 3 = safe.
   lv[i] is the hardest technique used up to the step that proved cell i. */
function closure(X,st0,num,maxLvl){
  const st=Int8Array.from(st0),lv=new Int8Array(X.n);let run=1;
  for(let g=0;g<X.n;g++){
    const d=deduce(X,st,num,maxLvl||4);if(!d)break;
    run=Math.max(run,d.lvl);
    for(const x of d.mines){st[x]=2;lv[x]=run}
    for(const x of d.safe){st[x]=3;lv[x]=run}
  }
  return {st,lv};
}

/* Training positions: a real mid-game view where the next step needs the technique being practised. */
function posSpec(k){return {
  l1safe:{r:8,c:8,m:10,req:{}},l1mine:{r:8,c:8,m:10,req:{}},
  p11:{r:9,c:9,m:14,req:{minL2:1}},p12:{r:9,c:9,m:14,req:{minL2:1}},
  cases:{r:9,c:9,m:16,req:{minDeep:1}},count:{r:7,c:7,m:9,req:{minDeep:1}},
  t1:{r:14,c:12,m:28,req:{minL2:3}},t2:{r:18,c:12,m:42,req:{minDeep:2}},t3:{r:22,c:12,m:54,req:{minDeep:4}}
}[k]}
function matchPos(kind,d){
  switch(kind){
    case 'l1safe':return d.lvl===1&&d.safe.length>0&&d.a.f>0;
    case 'l1mine':return d.lvl===1&&d.mines.length>1;
    case 'p11':return d.lvl===2&&!d.mines.length&&d.a.n===1&&d.b.n===1&&!d.a.f&&!d.b.f;
    case 'p12':return d.lvl===2&&d.mines.length===1&&d.a.n===1&&d.b.n===2&&!d.a.f&&!d.b.f;
    case 'cases':return d.lvl===3;
    case 'count':return d.lvl===4&&d.inner==='safe';
    case 't1':return d.lvl===2;
    case 't2':return d.lvl===3&&d.zone.cells.length<=9;
    case 't3':return d.lvl===3&&d.zone.cells.length>9;
  }
  return false;
}
/* Assume cell t is a mine (or safe) and apply single-number rules until a number breaks.
   Returns {bad,over,chain,cm,cmines} (cmines: the chain cells forced to be mines) or null. */
function assumeBreak(X,st0,num,t,asMine){
  const st=Int8Array.from(st0),chain=[],cmines=[];let cm=0;st[t]=asMine?2:3;
  for(let it=0;it<40;it++){
    let ch=false;
    for(let i=0;i<X.n;i++){
      if(st[i]!==1||!num[i])continue;
      const u=[];let f=0;for(const k of X.N[i]){if(st[k]===0)u.push(k);else if(st[k]===2)f++}
      const k=num[i]-f;
      if(k<0)return {bad:i,over:true,chain,cm,cmines};
      if(k>u.length)return {bad:i,over:false,chain,cm,cmines};
      if(!u.length)continue;
      if(k===0){for(const x of u){st[x]=3;chain.push(x)}ch=true}
      else if(k===u.length){for(const x of u){st[x]=2;chain.push(x);cmines.push(x);cm++}ch=true}
    }
    if(!ch)break;
  }
  return null;
}
/* What the player of a cropped puzzle can use: hidden cells become unknown, and numbers at the
   crop edge (touching hidden cells) are left out, so every deduction uses only what is on screen. */
function cropView(X,st,num,crop){
  const vis=new Uint8Array(X.n);
  for(let y=0;y<crop.h;y++)for(let x=0;x<crop.w;x++)vis[(crop.r0+y)*X.c+crop.c0+x]=1;
  const sv=Int8Array.from(st),nv=Array.from(num),ne=Array.from(num);
  for(let i=0;i<X.n;i++)if(!vis[i]){sv[i]=0;nv[i]=0;ne[i]=0}
  for(let i=0;i<X.n;i++)if(vis[i]&&sv[i]===1&&nv[i]&&X.N[i].some(k=>!vis[k]))nv[i]=0;
  return {st:sv,num:nv,edge:ne,vis};
}
function cropFor(X,d){
  let cells=[],nums=[];
  if(d.lvl===2){nums=[d.a.i,d.b.i];cells=d.a.u.concat(d.b.u)}
  else if(d.zone){nums=d.zone.cons.map(q=>q.i);cells=d.zone.cells}
  else return null;
  const all=new Set(cells.concat(nums));
  for(const i of nums)for(const k of X.N[i])all.add(k);
  let r0=1e9,r1=-1,c0=1e9,c1=-1;
  for(const i of all){const y=Math.floor(i/X.c),x=i%X.c;if(y<r0)r0=y;if(y>r1)r1=y;if(x<c0)c0=x;if(x>c1)c1=x}
  r0=Math.max(0,r0-1);r1=Math.min(X.r-1,r1+1);c0=Math.max(0,c0-1);c1=Math.min(X.c-1,c1+1);
  const grow=(a,b,min,max)=>{while(b-a+1<min&&(a>0||b<max-1)){if(a>0)a--;if(b-a+1<min&&b<max-1)b++}return [a,b]};
  [r0,r1]=grow(r0,r1,8,X.r);[c0,c1]=grow(c0,c1,8,X.c);
  if(r1-r0+1>13)return null;
  return {r0,c0,h:r1-r0+1,w:c1-c0+1};
}
function findPositions(o){
  const sp=posSpec(o.kind),out=[],t0=Date.now(),want=o.count||3;
  if(!sp)return out;
  const X=mkCtx(sp.r,sp.c,sp.m);
  while(out.length<want&&Date.now()-t0<(o.budget||3000)){
    const b=genBoard({r:sp.r,c:sp.c,m:sp.m,start:-1,noguess:true,req:sp.req,budget:700});
    if(!b.ok||b.start<0)continue;
    const num=counts(sp.r,sp.c,b.mine),st=new Int8Array(X.n);
    const open=i=>{const s=[i];while(s.length){const j=s.pop();if(st[j])continue;st[j]=1;if(!num[j])for(const k of X.N[j])if(!st[k])s.push(k)}};
    open(b.start);
    let took=0;
    for(let g=0;g<X.n;g++){
      const d=deduce(X,st,num,4);if(!d)break;
      if(matchPos(o.kind,d)&&(o.kind[0]!=='l'||Math.random()<0.3)){
        const goal=(o.kind==='l1mine'||o.kind==='p12')?'mine':'safe',key=goal==='safe'?'safe':'mines';
        // the first step itself must give a cell of the kind asked for, so the hint is one step of this technique
        let ok=false,crop=null;
        if(o.kind[0]==='t'){
          crop=cropFor(X,d);
          if(crop){
            // judged only on what is visible: same technique, and the edge numbers add nothing
            const v=cropView(X,st,num,crop),vd=deduce(X,v.st,v.num,3);
            if(vd&&matchPos(o.kind,vd)&&vd[key].length&&(vd.lvl!==3||vd.safe.some(x=>assumeBreak(X,v.st,v.num,x,true)))){
              const a=closure(X,v.st,v.num,3).st,e=closure(X,v.st,v.edge,3).st;
              ok=true;for(let i=0;i<X.n;i++)if(v.vis[i]&&!v.st[i]&&(a[i]>1)!==(e[i]>1)){ok=false;break}
            }
          }
        }else ok=d[key].length>0&&(o.kind!=='cases'||d.safe.some(x=>assumeBreak(X,st,num,x,true)));
        if(ok){
          const mines=[];b.mine.forEach((v,i)=>{if(v)mines.push(i)});
          out.push({kind:o.kind,goal,r:sp.r,c:sp.c,m:sp.m,mines,st:Array.from(st).join(''),crop,lvl:d.lvl});
          if(++took>=2||out.length>=want)break;
        }
      }
      for(const x of d.mines)st[x]=2;
      for(const x of d.safe)if(!st[x])open(x);
    }
  }
  return out;
}
function workerJob(o){return o&&o.job==='pos'?findPositions(o):genBoard(o)}

/* 3BV: the minimum number of clicks that clears the board (one per opening plus each lone number). */
function threeBV(r,c,mine,num){
  const n=r*c,seen=new Uint8Array(n);let v=0;
  for(let i=0;i<n;i++){if(mine[i]||num[i]||seen[i])continue;v++;const st=[i];seen[i]=1;while(st.length){const j=st.pop();for(const k of nbs(r,c,j)){if(seen[k]||mine[k])continue;seen[k]=1;if(!num[k])st.push(k)}}}
  for(let i=0;i<n;i++)if(!seen[i]&&!mine[i])v++;
  return v;
}
