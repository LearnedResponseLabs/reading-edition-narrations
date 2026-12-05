(function(root){
  'use strict';
  // Finite PL sums, deterministic positive waits, and analytic scales only. No sampler.
  function number(v,min,max,integer=false){
    if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v))) throw Error('Outside model domain.');
    return v;
  }
  function cycles(p){
    const seen=new Set(), out=[];
    for(let i=0;i<p.length;i++) if(!seen.has(i)){
      const c=[];let j=i;
      while(!seen.has(j)){seen.add(j);c.push(j);j=p[j];}out.push(c);
    }
    return out;
  }
  function rank(keys){const order=keys.map((_,i)=>i).sort((a,b)=>keys[a]-keys[b]||a-b),p=Array(keys.length);order.forEach((i,j)=>p[i]=j);return p;}
  function preserves(p,S){return [...S].every(i=>S.has(p[i]));}
  function cutMask(p,folded=false,final=false){
    let mask=0;const n=p.length,limit=folded?Math.floor(n/2):n-1;
    for(let q=1;q<=limit;q++){
      const S=new Set(Array.from({length:n},(_,i)=>i).filter(i=>folded?i<q||i>=n-q:final?i>=n-q:i<q));
      if(preserves(p,S))mask|=1<<(q-1);
    }return mask;
  }
  const cache=new Map();
  function law(n,d,order=0){
    number(n,3,7,true);number(d,0.05,1);number(order,0,1,true);
    const key=[n,d,order].join(':');if(cache.has(key))return cache.get(key);
    const theta=Array.from({length:n},(_,i)=>Math.exp(-d*(order?n-1-i:i)));
    const rows=[];let total=0;
    function walk(left,finish,mass){
      if(!left.length){
        const p=Array(n);finish.forEach((i,j)=>p[i]=j);
        const cs=cycles(p),lengths=Array(n);cs.forEach(c=>c.forEach(i=>lengths[i]=c.length));
        const odd=cs.filter(c=>c.length%2), row={p,mass,cs,lengths,largest:Math.max(...lengths),O:odd.length,Omega:odd.reduce((s,c)=>s+c.length,0),initial:cutMask(p),final:cutMask(p,false,true),folded:cutMask(p,true)};
        rows.push(row);total+=mass;return;
      }
      const sum=left.reduce((s,i)=>s+theta[i],0);
      for(const i of left)walk(left.filter(j=>j!==i),finish.concat(i),mass*theta[i]/sum);
    }
    walk(Array.from({length:n},(_,i)=>i),[],1);
    const out={rows,total};if(cache.size>=24)cache.delete(cache.keys().next().value);cache.set(key,out);return out;
  }
  function finite(s,oddMass=false){
    const {n,d,order,x}=s;number(x,1,6);const L=law(n,d,oddMass?1:order),hist=Array(n+1).fill(0);
    const chosen=2;
    for(const r of L.rows)hist[oddMass?r.Omega:r.lengths[chosen]]+=r.mass;
    const threshold=x/(d*d),tail=hist.reduce((a,p,k)=>a+(k>threshold?p:0),0);
    return {hist,threshold,numbers:{n,d,x,w2:1/(d*d),threshold,tail,total:L.total,permutations:L.rows.length,selectedLabel:chosen+1}};
  }
  function tail(s){return finite(s);}
  function oddTail(s){return finite(s,true);}
  function directional(s){
    const {d,H}=s;number(H,0,5,true);const L=law(6,d,0),histUp=Array(6).fill(0),histDown=Array(6).fill(0);
    for(const r of L.rows){const c=r.cs.find(c=>c.includes(2));histUp[Math.max(...c)-2]+=r.mass;histDown[2-Math.min(...c)]+=r.mass;}
    const up=histUp.reduce((a,p,k)=>a+(k>=H?p:0),0),down=histDown.reduce((a,p,k)=>a+(k>=H?p:0),0);
    return {histUp,histDown,numbers:{d,H,up,down,normalized:H*d*d,total:L.total}};
  }
  function bounded(s){
    const {d,H,kind}=s;number(H,0,3,true);number(kind,0,2,true);const L=law(6,d,kind===1?1:0),run=(1<<H)-1;
    let probability=0;
    if(kind<2){for(const r of L.rows)if(((kind===1?r.folded:r.initial)&run)===0)probability+=r.mass;}
    else{
      const A=Array(32).fill(0),B=Array(32).fill(0);
      for(const r of L.rows){A[r.initial]+=r.mass;B[r.final]+=r.mass;}
      A.forEach((a,i)=>B.forEach((b,j)=>{if((i&j&run)===0)probability+=a*b;}));
    }
    const p=[1,0,2,4,3,5],v=[0,2,1,3,5,4];
    return {p,v,mask:kind===1?cutMask(p,true):kind===2?cutMask(p)&cutMask(v,false,true):cutMask(p),numbers:{d,H,kind,probability,w:1/d,total:L.total}};
  }
  function frequency(s){
    const {N,w,delta}=s;number(N,12,48,true);number(w,1,8);number(delta,.1,1);
    const flags=Array.from({length:N},(_,i)=>i%7===1||i%11===3),J=flags.filter(Boolean).length;
    return {flags,numbers:{N,w,delta,J,threshold:delta*N/w,normalized:N/(w*w),exceeds:+(J>delta*N/w)}};
  }
  // A declared finite positive vector, not an independent exponential sample.
  const waits=[.25,1.6,.7,2.4,.12,.9,1.9,.4,1.2,.08,2.1,.6,1.4,.3,2.8,.55,1.1,.18,1.7,.8,2.2,.45,1.3,.2,1.5];
  const noise=i=>waits[((i+12)%waits.length+waits.length)%waits.length];
  function centered(m,d,odd){
    number(m,2,6,true);number(d,.05,1);const a=odd?0:.5,lo=odd?-m:1-m,hi=m;
    const labels=Array.from({length:hi-lo+1},(_,k)=>lo+k),keys=labels.map(i=>d*i+Math.log(noise(i))),p=rank(keys);
    const tau=labels.map(i=>p[(2*a-i)-lo]);
    const cs=cycles(tau).map(c=>c.map(i=>labels[i])),oddCycles=cs.filter(c=>c.length%2),boundary=cs.filter(c=>c.includes(lo)||c.includes(hi));
    return {a,lo,hi,labels,keys,p,tau,cs,oddCycles,boundary,O:oddCycles.length,Omega:oddCycles.reduce((s,c)=>s+c.length,0)};
  }
  function parity(s){
    number(s.cursor,0,1);const odd=centered(s.m,s.d,true),even=centered(s.m,s.d,false);
    return {odd,even,numbers:{m:s.m,d:s.d,cursor:s.cursor,oddN:2*s.m+1,evenN:2*s.m,oddO:odd.O,oddOmega:odd.Omega,evenO:even.O,evenOmega:even.Omega,parityRate:s.d**3*Math.exp(-4/s.d)/16896}};
  }
  function freezingProbability(n,d){
    number(n,1,256,true);number(d,0,10);if(d===0){let log=0;for(let m=1;m<=n;m++)log-=Math.log(m);return Math.exp(log);}
    let log=0;for(let m=1;m<=n;m++)log+=Math.log(-Math.expm1(-d))-Math.log(-Math.expm1(-m*d));return Math.exp(log);
  }
  function freezing(s){
    const {n,d,order}=s;number(n,2,24,true);number(d,.001,8);number(order,0,1,true);
    const E=Array.from({length:n},(_,i)=>waits[i]),G=E.map(Math.log),threshold=Math.max(0,...G.slice(0,-1).map((g,i)=>g-G[i+1]));
    const p=rank(G.map((g,i)=>d*i+g)),shown=order?p.map((_,i)=>p[n-1-i]):p;
    let error=0;for(let h=1;h<n;h++)error+=(n-h)/(1+Math.exp(d*h));
    const x=d-Math.log(n);
    const curve=Array.from({length:101},(_,i)=>{const z=.001+7.999*i/100;return {d:z,p:freezingProbability(n,z)};});
    return {p:shown,G,curve,numbers:{n,d,order,probability:freezingProbability(n,d),errorSum:error,geometricBound:n*Math.exp(-d)/(-Math.expm1(-d)),threshold,frozen:+(d>threshold),x,gumbel:Math.exp(-Math.exp(-x))}};
  }
  function scale(s){
    const {d,logR}=s;number(d,.05,1);number(logR,1,12);
    return {numbers:{d,logR,w2:1/(d*d),R:Math.exp(logR),analyticN:Math.exp(logR)/(d*d),logScale:logR/(d*d)}};
  }
  function prescribed(s){
    number(s.ell,2,12,true);number(s.d,.05,1);number(s.order,0,1,true);
    const seq=[];for(let i=1;i<=s.ell;i+=2)seq.push(i);for(let i=s.ell-(s.ell%2);i>=2;i-=2)seq.push(i);
    const p=Array(s.ell);seq.forEach((i,k)=>p[i-1]=seq[(k+1)%seq.length]-1);
    const intervals=p.map(j=>({lo:s.d*(j-.25),hi:s.d*(j+.25)}));
    return {p,seq,intervals,numbers:{ell:s.ell,d:s.d,w:1/s.d,cycleLength:s.order?2*s.ell:s.ell,maxStep:Math.max(...p.map((j,i)=>Math.abs(j-i))),intervalWidth:s.d/2}};
  }
  function local(s){
    number(s.d,.05,1);number(s.h,1,4,true);const n=18,q0=4,q=10;
    const keys=Array.from({length:n},(_,i)=>s.d*i+Math.log(waits[i])),p=rank(keys),localP=rank(keys.slice(q0,q0+q));
    const owners=Array(n);p.forEach((j,i)=>owners[j]=i+1);
    const localOwners=Array(q);localP.forEach((j,i)=>localOwners[j]=q0+i+1);
    const central=Array.from({length:q-2*s.h},(_,i)=>q0+s.h+1+i),mismatch=central.filter(j=>owners[j-1]!==localOwners[j-q0-1]);
    return {keys,owners,localOwners,central,mismatch,numbers:{d:s.d,h:s.h,n,q0,q,centralSize:central.length,mismatches:mismatch.length,hOverW:s.h*s.d}};
  }
  function trials(s){
    number(s.q,8,32,true);number(s.d,.05,1);number(s.cursor,0,1);const h=Math.floor(s.q/4),count=8,success=[true,false,true,true,false,true,false,true],spoiled=[false,false,true,false,true,false,false,true];
    const exposed=Math.floor(s.cursor*count),good=success.slice(0,exposed).filter((v,i)=>v&&!spoiled[i]).length;
    return {h,success,spoiled,numbers:{q:s.q,d:s.d,w2:1/(s.d*s.d),h,centralSize:s.q-2*h,boxOverW2:s.q*s.d*s.d,exposed,good}};
  }
  function hypothesis(s){
    number(s.q,8,32,true);number(s.x,1,6);const h=Math.floor(s.q/4),lo=h+1,hi=s.q-h;
    const vertices=s.sparse?[lo,hi]:Array.from({length:hi-lo+1},(_,i)=>lo+i);
    number(s.sparse,0,1,true);
    return {vertices,h,lo,hi,numbers:{q:s.q,x:s.x,h,vertices:vertices.length,span:hi-lo,centralSize:hi-lo+1}};
  }
  function reduction(s){number(s.logU,1,12);number(s.exponent,.05,.95);const u=Math.exp(s.logU),trialFactor=Math.pow(u,1-s.exponent)/s.logU;return {numbers:{logU:s.logU,exponent:s.exponent,u,trialFactor}};}
  const api={number,cycles,rank,preserves,cutMask,law,tail,oddTail,directional,bounded,frequency,noise,centered,parity,freezingProbability,freezing,scale,prescribed,local,trials,hypothesis,reduction};root.LuceTailsModel=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
