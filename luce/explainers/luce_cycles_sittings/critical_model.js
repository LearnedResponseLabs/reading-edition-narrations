(function(root) {
  'use strict';
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  function requireDomain(ok, message) { if (!ok) throw Error(message); }
  function partition(s) {
    requireDomain(finite(s.x) && s.x >= .2 && s.x <= 6, 'Positive partition weight required.');
    const weights = [s.x, 1, .5, .5], total = weights.reduce((a,b)=>a+b,0);
    const masses = weights.map(a=>a/total).sort((a,b)=>b-a);
    const square = masses.reduce((a,b)=>a+b*b,0);
    return {masses, numbers:{square, pairProbability:square, totalMass:1, largest:masses[0], benchmark:.5}};
  }
  function dust(s) {
    requireDomain(finite(s.epsilon) && s.epsilon > 0 && s.epsilon <= 1 && [0,1].includes(s.shape), 'Invalid finite dust example.');
    const boundFraction = s.boundFraction === undefined ? .5 : s.boundFraction;
    requireDomain(finite(boundFraction) && boundFraction >= .05 && boundFraction <= .95, 'Invalid target fraction of the bound constant.');
    const lengths = s.shape === 0 ? [8,4,2,1,1] : [4,4,4,4], n = 16;
    const masses = lengths.map(a=>a/n), short = masses.map(p=>p <= s.epsilon);
    const mass = masses.reduce((a,p,i)=>a+(short[i]?p:0),0);
    const countByLength = new Map();
    for (const length of lengths) countByLength.set(length, (countByLength.get(length) || 0) + 1);
    let cumulative = 0;
    const jumps = [...countByLength].sort(([a], [b]) => a - b).map(([length, count]) => {
      const before = cumulative;
      cumulative += length * count;
      return {length, at:length/n, before:before/n, after:cumulative/n};
    });
    const exponent = 1/(64*Math.expm1(8));
    const boundDepth = -Math.log10(boundFraction) / exponent;
    return {lengths,masses,short,n,jumps,boundFraction,boundDepth,numbers:{n,epsilon:s.epsilon,shortMass:mass,largest:masses[0],totalMass:1,
      allShort:short.every(Boolean)?1:0,exponent,power:Math.pow(s.epsilon,exponent)}};
  }
  root.LuceCriticalModel={partition,dust,requireDomain,finite};
  if (typeof module!=='undefined') module.exports=root.LuceCriticalModel;
})(globalThis);

(function(root) {
  'use strict';
  const M=root.LuceCriticalModel||require('./critical_model.js');
  const {requireDomain:ok,finite}=M;
  function permutations(a) {
    if(a.length===0)return [[]];
    return a.flatMap((x,i)=>permutations(a.filter((_,j)=>j!==i)).map(p=>[x,...p]));
  }
  const cache=new Map();
  function perms(n) {if(!cache.has(n))cache.set(n,permutations(Array.from({length:n},(_,i)=>i)));return cache.get(n);}
  function cycles(p) {
    const seen=new Set(),out=[];
    for(let i=0;i<p.length;i++)if(!seen.has(i)){let j=i,c=[];do{ok(!seen.has(j),'Invalid permutation.');seen.add(j);c.push(j);j=p[j];}while(j!==i);out.push(c);}
    return out;
  }
  const same=(p,a,b)=>cycles(p).some(c=>c.includes(a)&&c.includes(b));
  const deadline=(times,S)=>times.filter(t=>t<S).length;
  function deadlines(s) {
    ok(finite(s.shift)&&s.shift>=0&&s.shift<=1&&Number.isInteger(s.cut)&&s.cut>=1&&s.cut<=5&&[0,1].includes(s.parts)&&[0,1].includes(s.query),'Invalid deadline board.');
    const n=5,times=[1,2,3,4,5],seconds=[2.4,3.3,4.2,5.2,5.4].map(t=>t+s.shift);
    const b=seconds.map(S=>deadline(times,S)),part=times.map((_,i)=>s.parts&&i>=3?1:0),rows=part.slice();
    const all=perms(n).filter(p=>p.every((j,i)=>j+1<=b[i]&&part[j]===rows[i]));
    const rowOrder=times.map((_,i)=>i).sort((i,j)=>b[i]-b[j]||i-j),current=s.query?rowOrder[s.cut-1]:s.cut-1;
    const activePart=s.query?rows[current]:part[current];
    const fixed=s.query?rowOrder.slice(0,s.cut-1).filter(i=>rows[i]===activePart).map(i=>[i,i]):times.map((_,i)=>i).filter(j=>j>current&&part[j]===activePart).map(j=>[j,j]);
    const completions=all.filter(p=>fixed.every(([i,j])=>p[i]===j));
    const freeRows=times.map((_,i)=>i).filter(i=>!fixed.some(([r])=>r===i));
    const freeSlots=times.map((_,i)=>i).filter(i=>!fixed.some(([,r])=>r===i));
    const candidates=s.query?freeSlots.filter(j=>part[j]===activePart&&j+1<=b[current]):freeRows.filter(i=>rows[i]===activePart&&b[i]>=current+1);
    const counts=candidates.map(i=>completions.filter(p=>s.query?p[current]===i:p[i]===current).length);
    const factors=b.slice().sort((a,b)=>a-b).map((x,i)=>Math.max(0,x-i));
    return {n,times,seconds,b,part,rows,all,completions,fixed,current,candidates,counts,numbers:{completionCount:all.length,remainingCount:completions.length,candidates:candidates.length,probability:counts.length?counts[0]/completions.length:0,uniform:counts.every(c=>c===counts[0])?1:0,ferrersCount:factors.reduce((a,b)=>a*b,1),cut:s.cut}};
  }
  function switching(s) {
    ok(finite(s.slack)&&s.slack>=0&&s.slack<=5&&Number.isInteger(s.example)&&s.example>=0&&s.example<6&&[0,1].includes(s.omitted),'Invalid switch example.');
    const seconds=[2.3,1.2+s.slack,4.3,6.3,6.4,6.5],b=seconds.map(S=>Math.min(6,Math.max(0,Math.ceil(S)-1))),fixed=[[0,1],[2,3],[4,5]];
    const all=perms(3).map(q=>{const p=[1,0,3,0,5,0];[1,3,5].forEach((h,i)=>p[h]=[0,2,4][q[i]]);return p;});
    const admissible=all.filter(p=>p.every((j,i)=>j+1<=b[i]));
    const p=admissible[s.example%admissible.length],swapped=p.slice();[swapped[1],swapped[3]]=[p[3],p[1]];
    const sameCount=admissible.filter(p=>same(p,1,3)).length,eligible=b[1]>=5&&b[3]>=5;
    return {b,seconds,fixed,p,swapped,admissible,all,numbers:{completionCount:admissible.length,sameCount,differentCount:admissible.length-sameCount,sameProbability:sameCount/admissible.length,eligible:eligible?1:0,swapAdmissible:swapped.every((j,i)=>j+1<=b[i])?1:0,deadline1:b[1],shownSame:same(p,1,3)?1:0,swappedSame:same(swapped,1,3)?1:0}};
  }
  function multiswitch(s) {
    ok(Number.isInteger(s.r)&&s.r>=2&&s.r<=5&&[0,1,2].includes(s.blocks)&&finite(s.slack)&&s.slack>=.1&&s.slack<=2,'Invalid marked-path example.');
    const r=s.r,all=perms(r),block=Array.from({length:r},(_,i)=>s.blocks===0?i:s.blocks===1?(i<2?0:i-1):(i<Math.floor(r/2)?0:1));
    const groups=[...new Set(block)].map(b=>block.map((x,i)=>x===b?i:-1).filter(i=>i>=0));
    const matches=all.filter(p=>block.every((b,i)=>block.every((b2,j)=>same(p,i,j)===(b===b2))));
    const factorial=n=>n<2?1:n*factorial(n-1);
    const numerator=groups.reduce((a,g)=>a*factorial(g.length-1),1);
    return {r,all,block,groups,matches,secondTime:r+s.slack,numbers:{r,total:all.length,matching:matches.length,partitionProbability:matches.length/all.length,formula:numerator/factorial(r),eligible:1,secondTime:r+s.slack}};
  }
  function clocks(s) {
    ok(finite(s.delay)&&s.delay>=.5&&s.delay<=2&&Number.isInteger(s.j)&&s.j>=1&&s.j<=6&&finite(s.u)&&s.u>=-1&&s.u<=3&&[0,1,2,3].includes(s.clause),'Invalid clock sample.');
    const T=[.8,2.6,1.9,4.4,3.5,5.8],F=[1,.7,1.4,.9,1.1,1.3].map(x=>x*Math.SQRT2),S=T.map((t,i)=>t+s.delay*F[i]);
    const times=T.slice().sort((a,b)=>a-b),b=S.map(x=>deadline(times,x)),at=times[s.j-1];
    const active=T.filter((t,i)=>t<=at&&at<S[i]).length,left=b.filter(x=>x<=s.j-1).length;
    const cursor=Math.exp(s.u),cursorActive=T.filter((t,i)=>t<=cursor&&cursor<S[i]).length;
    const noTies=new Set([...T,...S]).size===12;
    return {T,S,times,b,at,cursor,numbers:{n:6,j:s.j,active,deadlineCount:left,identityRight:s.j-active,identityLeft:left,cursorActive,noTies:noTies?1:0,delay:s.delay}};
  }
  function supply(s) {
    ok(finite(s.shift)&&s.shift>=0&&s.shift<=2&&Number.isInteger(s.cut)&&s.cut>=7&&s.cut<=9&&[0,1].includes(s.order)&&[0,1].includes(s.query),'Invalid supply sample.');
    const n=12,near=Array.from({length:n},(_,i)=>i%2===0?i+1:i-1),p=s.order?near.slice().reverse():near;
    const lag=1.2+s.shift,T=p.map(j=>j+1),S=T.map(t=>t+lag),b=S.map(x=>deadline(Array.from({length:n},(_,i)=>i+1),x));
    const part=j=>s.order?(j<6?1:0):0,rows=p.map(part),j=s.cut;
    let fixed=p.flatMap((r,i)=>(part(r)===0&&r+1>j||s.order&&part(r)===1&&b[i]<=n-j)?[[i,r]]:[]);
    let current=j-1,secondary=!!s.order&&!!s.query;
    if(secondary){const owner=p.indexOf(j-1);fixed.push([owner,j-1]);current=b.findIndex((x,i)=>rows[i]===1&&x===n+1-j);ok(current>=0,'Empty secondary batch.');}
    const freeRows=T.map((_,i)=>i).filter(i=>!fixed.some(([u])=>u===i)),freeSlots=T.map((_,i)=>i).filter(i=>!fixed.some(([,v])=>v===i));
    const singleton=i=>freeRows.includes(i)&&freeSlots.includes(i);
    const candidates=secondary?freeSlots.filter(r=>part(r)===1&&r+1<=b[current]):freeRows.filter(i=>rows[i]===0&&b[i]>=j);
    const singletons=candidates.filter(i=>singleton(i)&&(!s.order?i+1<=j-2:i<6)&&(!secondary||(rows[i]===0&&b[i]>=j-1)));
    return {n,p,T,S,b,fixed,current,candidates,singletons,secondary,numbers:{n,candidates:candidates.length,singletons:singletons.length,cut:j,primary:secondary?0:1,lag,w:2,lowerCount:1.9,upperCount:2.1,bandHolds:candidates.length>=1.9&&candidates.length<=2.1?1:0}};
  }
  function twoPaths(s) {
    ok(finite(s.f)&&s.f>=0&&s.f<=1&&[0,1,2].includes(s.stop),'Invalid two-path schematic.');
    return {numbers:{closedProbability:s.f,openProbability:1-s.f,mainBound:(1-s.f)/2,half:.5},stop:s.stop};
  }
  function luceMass(p,d,order) {
    const rates=Array.from({length:p.length},(_,i)=>Math.exp(-d*(order?p.length-1-i:i)));
    const finishing=Array(p.length);p.forEach((j,i)=>finishing[j]=i);
    let mass=1;
    for(let k=0;k<p.length;k++){const remaining=finishing.slice(k).reduce((a,i)=>a+rates[i],0);mass*=rates[finishing[k]]/remaining;}
    return mass;
  }
  const preserves=(p,A)=>A.every(i=>A.includes(p[i]));
  function noCut(s) {
    ok(finite(s.d)&&s.d>=.1&&s.d<=1&&finite(s.epsilon)&&s.epsilon>=.05&&s.epsilon<=.24&&Number.isInteger(s.q)&&s.q>=1&&s.q<=2&&[0,1].includes(s.order),'Invalid cut example.');
    const n=6,p=[2,3,4,5,0,1];
    const set=q=>Array.from({length:n},(_,i)=>i).filter(i=>i<q||(s.order&&i>=n-q));
    const A=set(s.q),bulk=Array.from({length:n-1},(_,i)=>i+1).filter(q=>s.epsilon*n<=q&&q<=(s.order?.5-s.epsilon:1-s.epsilon)*n);
    let mass=0,single=0,any=0;
    for(const sigma of perms(n)){const w=luceMass(sigma,s.d,s.order);mass+=w;if(preserves(sigma,A))single+=w;if(bulk.some(q=>preserves(sigma,set(q))))any+=w;}
    return {n,p,A,bulk,numbers:{n,d:s.d,totalLaw:mass,preservedProbability:single,anyBulkPreserved:any,shownPreserved:preserves(p,A)?1:0,shownCycles:cycles(p).length,q:s.q,bulkCount:bulk.length}};
  }
  function weighted(s) {
    ok(finite(s.a)&&s.a>=.25&&s.a<=4&&finite(s.t)&&s.t>=0&&s.t<=7&&Number.isInteger(s.example)&&s.example>=0&&s.example<6,'Positive weights and nonnegative cutoff required.');
    // The actual controls have a 1/200 weight lattice and 1/100 threshold lattice.
    // Use integer units so an inclusive cutoff never relies on an epsilon fudge.
    const A=Math.round(s.a*200),threshold=Math.round(s.t*200);
    ok(Math.abs(s.a*200-A)<1e-9&&Math.abs(s.t*100-Math.round(s.t*100))<1e-9,'Outside the exact weighted-example control lattice.');
    const weights=[A/200,1,2],units=[A,200,400],all=perms(3),stats=all.map(p=>cycles(p).map(c=>{const massUnits=c.reduce((a,i)=>a+units[i],0);return {nodes:c,mass:massUnits/200,massUnits};}));
    const sums=stats.map(cs=>cs.reduce((a,c)=>a+(c.massUnits<=threshold?c.massUnits:0),0)/200),mean=sums.reduce((a,b)=>a+b,0)/all.length;
    return {weights,all,stats,sums,shown:stats[s.example],numbers:{mean,threshold:s.t,shownShort:sums[s.example],totalWeight:s.a+3,permutations:6}};
  }
  function parts(s) {
    ok(finite(s.t)&&s.t>=0&&s.t<=8&&finite(s.mix)&&s.mix>=0&&s.mix<=1&&[0,1].includes(s.B),'Invalid matching-parts example.');
    const all=[[1,0,3,2,5,4,7,6],[1,2,3,0,5,4,7,6]],B=Array.from({length:s.B?4:8},(_,i)=>i);
    const contributions=all.map(p=>cycles(p).filter(c=>!c.includes(6)&&c.length<=s.t).reduce((a,c)=>a+c.filter(i=>B.includes(i)).length,0));
    const full=all.map(p=>cycles(p).filter(c=>!c.includes(6)&&c.length<=s.t).reduce((a,c)=>a+c.length,0));
    const tv=s.mix/2,mu=[.5+.5*s.mix,.5-.5*s.mix],mean=contributions.reduce((a,x,i)=>a+x*mu[i],0);
    return {all,B,contributions,full,mu,numbers:{r:2,threshold:s.t,uniformFullMean:(full[0]+full[1])/2,uniformBMean:(contributions[0]+contributions[1])/2,perturbedMean:mean,tv,Bsize:B.length,exactBound:2*s.t,approxBound:2*s.t+B.length*tv,alreadyClosed:2}};
  }
  function holdback(s) {
    ok(Number.isInteger(s.k)&&s.k>=1&&s.k<=3&&finite(s.K)&&s.K>=1&&s.K<=3&&[0,1].includes(s.stage)&&[0,1].includes(s.example),'Invalid held-slot example.');
    const held=Array.from({length:s.k},(_,i)=>4-s.k+i),slots=[0,1,2,3].filter(x=>!held.includes(x));
    const all=perms(4).flatMap(a=>perms(2).map(b=>[...a,...b.map(i=>i+4)]));
    const fixedOf=p=>s.stage?slots.map(j=>[p.indexOf(j),j]):[];
    const closed=(p,edges)=>cycles(p).find(c=>c.includes(0)).every(i=>edges.some(([u])=>u===i));
    const closedCount=all.filter(p=>closed(p,fixedOf(p))).length;
    const shown=s.example?[1,2,3,0,4,5]:[0,1,2,3,4,5],fixed=fixedOf(shown);
    return {held,slots,shown,fixed,numbers:{m:4,k:s.k,K:s.K,phaseSteps:s.stage?4-s.k:0,total:all.length,closedCount,closureProbability:closedCount/all.length,bound:s.K/s.k,otherPartUnexposed:1}};
  }
  function region(s) {
    ok(finite(s.logw)&&s.logw>=8&&s.logw<=12&&[0,1,2,3].includes(s.q)&&finite(s.H)&&s.H>=1&&s.H<=20&&[0,1].includes(s.order),'Invalid local-region geometry.');
    const w=Math.exp(s.logw),n=Math.round(w*w),d=1/w,D=(n-1)*d,Q=[2,4,8,16][s.q],L=D/Q;
    ok(Number.isSafeInteger(n)&&Q%2===0&&Q>=2&&L>=20,'DustLayout requires an even Q ≥ 2 and D/Q ≥ 20.');
    const b=Math.floor((L-6)/2),core=L-2*b,r=s.order?2:1,c0=1/Math.expm1(8);
    return {w,n,d,D,Q,L,b,core,r,c0,numbers:{w,n,d,D,Q,L,shells:b,coreLength:core,r,unitBins:2*b*r,exceptionFactor:Math.exp(-c0*s.H),H:s.H,relativeHeldWidth:Math.pow(w,-.75),heldCountScale:Math.pow(w,.25),tvFactor:s.H/Math.sqrt(w),initialFactor:2*Math.pow(w,-8)+Math.exp(-c0*s.H),shellFactor:Math.exp(s.H)*D/(Q*w),holdFactor:Math.exp(s.H)/Math.pow(w,.25),decayPrefactor:L+1,decayScale:Math.pow(w,.25)}};
  }
  function external(s) {const d=region(s);ok(Number.isInteger(s.h)&&s.h>=0&&s.h<=2,'Invalid shell.');return d;}
  function residual(s) {const d=region(s);ok([0,1,2].includes(s.phase),'Invalid residual phase.');return d;}
  function budget(s) {
    const d=region(s);ok(finite(s.epsilon)&&s.epsilon>=.0001&&s.epsilon<=.05,'Invalid dust cutoff.');
    const N=d.numbers;const factors=[d.Q*(d.w*Math.log(d.w)+1)/d.n,Math.pow(d.w,-8),N.exceptionFactor,Math.exp(s.H)*(d.n*d.d*d.d/d.Q+1/Math.pow(d.w,.25)),d.Q*s.epsilon,N.tvFactor];
    return {...d,factors,numbers:{...N,epsilon:s.epsilon,boundaryFactor:factors[0],tinyFactor:factors[1],combinedClosureFactor:factors[3],completionFactor:factors[4],knownFactorSum:factors.reduce((a,b)=>a+b,0),globalDecayPrefactor:d.D+1}};
  }
  Object.assign(M,{perms,cycles,same,deadlines,switching,multiswitch,clocks,supply,twoPaths,luceMass,noCut,weighted,parts,holdback,region,external,residual,budget});
  if(typeof module!=='undefined') module.exports=M;
})(globalThis);
