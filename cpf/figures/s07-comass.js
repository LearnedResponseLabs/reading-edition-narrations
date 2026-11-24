/* The comass of the all-ones form (S32, S33, H9). Φ_k is allOnes n k, coefficient 1 on every k-subset of the n
   coordinates (Layer8b.allOnes), evaluated by formEval (forms.js). c is the Lean's value: for k = 2m the product over
   r in range m of cot((2r + 1)π/(2n)), for k = 2m + 1 √n times the product of cot((r + 1)π/n) (fourier.js evenPairs,
   oddPairs). The plane Z has as rows the first k columns of a Fourier frame: evenFourier for even k, η/√n in front of
   oddFourier for odd k (fourier.js, as the Lean defines them). θ turns Z's last row toward the frame's next column;
   f turns it toward Z's first row, so at f = 90 the rows are dependent. For k > n the k rows repeat the frame's n
   columns. 150 matrices with Gaussian entries (a fixed seed per n and k) give the strip of sample values. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const W=typeof require==='function'?require('./forms.js'):root.CyclicForms;
const initial=()=>({n:7,deg:4,theta:0,fold:0});
const sliders=[['n','n · coordinates',2,8,1],['deg','k · the degree, up to n + 2',0,10,1],
 ['theta','θ · degrees the last row turns off the plane',0,90,'any'],['fold','f · degrees the last row turns toward the first',0,90,'any']];
function update(p,key,value){p[key]=value;p.deg=Math.max(0,Math.min(p.deg,p.n+2));}
const ranges=p=>({deg:p.n+2});
const lin=(a,x,b,y)=>x.map((v,i)=>a*v+b*y[i]);
const binom=(n,k)=>{if(k<0||k>n)return 0;let b=1;for(let i=1;i<=k;i++)b=b*(n-k+i)/i;return Math.round(b);};
// The Lean's c, factor by factor, with the Lean's index r = 0 … m − 1.
function leanValue(n,k){const m=Math.floor(k/2),odd=k%2===1,pair=odd?F.oddPairs(n):F.evenPairs(n),factors=[];let c=odd?Math.sqrt(n):1;
 for(let r=0;r<m;r++){const x=pair(r);factors.push(x);c*=x;}return {m,odd,c,factors};}
// The paper's formula, with its index r = 1 … m.
function paperValue(n,k){const m=Math.floor(k/2),odd=k%2===1;let c=odd?Math.sqrt(n):1;
 for(let r=1;r<=m;r++)c*=odd?F.cot(r*Math.PI/n):F.cot((2*r-1)*Math.PI/(2*n));return c;}
function frameRows(n,k){return F.tr(k%2===1?F.lineFrame(n,F.oddFourier(n)):F.evenFourier(n));}
function plane(R,n,k,theta,fold){
 if(k===0)return [];
 if(k>n)return Array.from({length:k},(_,i)=>R[i%n].slice());
 const Z=R.slice(0,k).map(r=>r.slice()),T=theta*Math.PI/180,f=fold*Math.PI/180;
 let z=k<n?lin(Math.cos(T),Z[k-1],Math.sin(T),R[k]):Z[k-1];
 z=k>=2?lin(Math.cos(f),z,Math.sin(f),Z[0]):z.map(v=>Math.cos(f)*v);Z[k-1]=z;return Z;
}
const perVol=(al,Z)=>{const g=F.clean(W.gram(Z));return g>1e-12?Math.abs(W.formEval(al,Z))/Math.sqrt(g):0;};
const cache={};
function samples(n,k,al){
 const key=n+','+k;if(cache[key])return cache[key];if(k>n)return cache[key]=[];
 let s=(n*131+k*17+7)>>>0;
 const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());
 const out=[];for(let i=0;i<150;i++)out.push(perVol(al,Array.from({length:k},()=>Array.from({length:n},gauss))));
 return cache[key]=out;
}
function calculate({n,deg,theta,fold}){
 if(!Number.isInteger(n)||n<2||n>8||!Number.isInteger(deg)||deg<0||deg>n+2||![theta,fold].every(Number.isFinite)||theta<0||theta>90||fold<0||fold>90)
  throw Error('Choose n from 2 to 8, k from 0 to n + 2, and θ and f from 0 to 90 degrees.');
 const k=deg,L=leanValue(n,k),al=W.form(n,k,()=>1),R=frameRows(n,k),Z=plane(R,n,k,theta,fold);
 const value=F.clean(W.formEval(al,Z)),gram=F.clean(W.gram(Z)),fullRank=gram>1e-12?1:0,c=F.clean(L.c);
 const numbers={n,k,m:L.m,odd:L.odd?1:0,theta,fold,c,paperC:F.clean(paperValue(n,k)),count:al.subsets.length,binom:binom(n,k),
  value,gram,fullRank,perVol:fullRank?Math.abs(value)/Math.sqrt(gram):0,valueSq:F.clean(value**2),boundSq:F.clean(c**2*gram),
  cSq:F.clean(c**2),cyclic:F.clean(F.cyclicValue(k,n)),sqrtn:L.odd?Math.sqrt(n):0,nonneg:c>=-1e-12?1:0,
  inLean:k<=n?1:0,inPaper:k>=1&&k<=n?1:0};
 numbers.cDiff=Math.abs(numbers.c-numbers.paperC);
 numbers.gap=F.clean(numbers.boundSq-numbers.valueSq);
 numbers.squaresEqual=Math.abs(numbers.gap)<1e-9?1:0;
 numbers.attains=fullRank&&numbers.squaresEqual?1:0;
 L.factors.forEach((x,r)=>{numbers['factor'+r]=F.clean(x);});
 numbers.topValue=k<=n?F.clean(perVol(al,plane(R,n,k,0,0))):0;
 const S=samples(n,k,al);numbers.sampleCount=S.length;numbers.sampleMax=S.length?Math.max(...S):0;
 numbers.below=S.every(v=>v<=Math.abs(c)+1e-9)?1:0;
 const curve=k<=n?Array.from({length:46},(_,i)=>[2*i,perVol(al,plane(R,n,k,2*i,0))]):[];
 return {numbers,factors:L.factors,curve,samples:S,exact:{}};
}
function height(){return 540;}
function draw(o){
 const N=o.numbers,{text,short}=D;
 let s='<g data-layout="comass-v1">'+text(20,25,'Φ'+(N.k<10?'₀₁₂₃₄₅₆₇₈₉'[N.k]:'₁₀')+', the all-ones '+N.k+'-form on ℝ'+'⁰¹²³⁴⁵⁶⁷⁸⁹'[N.n]+', and its comass c','cp-figure-heading','','geometry-heading');
 // The factors of c, with the paper's index above the Lean's.
 const bars=[];if(N.odd)bars.push({key:'sqrtn',v:N.sqrtn,top:'√n',low:'',cls:'--c3'});
 o.factors.forEach((x,r)=>bars.push({key:'factor'+r,v:x,top:'r = '+(r+1),low:'Lean '+r,cls:'--value'}));
 bars.push({key:'c',v:N.c,top:'c',low:N.m===0&&!N.odd?'empty product':'product',cls:'--reference'});
 const YB=158,amp=60,big=Math.max(1e-9,...bars.map(b=>Math.abs(b.v))),bw=30,step=Math.min(56,280/bars.length),y=v=>YB-amp*v/big,fmt=bars.length>4?D.two:short;
 s+=text(20,62,'c from its factors','cp-figure-heading')+'<g data-geometry-group="factors"><path d="M26 '+YB+'H'+(48+step*bars.length)+'" class="cp-axis"/>';
 bars.forEach((b,i)=>{const x=36+i*step+(b.key==='c'?14:0);
  s+='<g data-series="'+b.key+'"><rect data-bar="'+b.key+'" data-number="'+b.v+'" x="'+x+'" y="'+Math.min(y(b.v),YB)+'" width="'+bw+'" height="'+Math.max(b.v===0?0:1.5,Math.abs(y(b.v)-YB))+'" style="fill:var('+b.cls+')"><desc>'+V.escape(b.top)+' ≈ '+V.escape(short(b.v))+'</desc></rect>'
   +text(x+bw/2,b.v>=0?y(b.v)-6:y(b.v)+14,fmt(b.v),'cp-bar-number','style="text-anchor:middle"')
   +text(x+bw/2,252,b.top,'cp-tick','style="text-anchor:middle"')+(b.low?text(x+bw/2,267,b.low,'cp-tick','style="text-anchor:middle"'):'')+'</g>';});
 s+='</g>';
 // Values per unit volume: the turned plane against θ, and the sample strip.
 const x0=352,x1=540,yb=214,yt=96,X=a=>x0+(x1-x0)*a/90,top=Math.max(1e-9,Math.abs(N.c),N.sampleMax,...o.curve.map(q=>q[1]))*1.15,Yv=v=>yb-(yb-yt)*v/top;
 s+=text(338,62,'|Φ(Z)| per unit volume, against c','cp-figure-heading','','planes-heading');
 s+='<g data-geometry-group="planes"><path d="M'+x0+' '+yb+'H'+x1+'M'+x0+' '+yb+'V'+(yt-8)+'" class="cp-axis"/>';
 [0,45,90].forEach(a=>{s+=text(X(a),yb+17,a+'°','cp-tick','style="text-anchor:middle"');});
 s+=V.info(text((x0+x1)/2,yb+33,'θ','cp-tick','style="text-anchor:middle"'),'θ: the last row turned off the plane');
 if(N.inLean){
  s+='<path d="M'+x0+' '+Yv(N.c)+'H624" style="stroke:var(--reference);stroke-width:2;stroke-dasharray:6 4"><desc>c ≈ '+V.escape(short(N.c))+'</desc></path>'+text(x0-6,Yv(N.c)+4,'c','cp-tick','style="text-anchor:end"');
  s+='<path d="'+o.curve.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Yv(q[1]).toFixed(1)).join('')+'" style="fill:none;stroke:var(--value);stroke-width:2.4"/>';
  s+='<circle data-bar="turnDot" data-number="'+N.perVol+'" cx="'+X(N.theta)+'" cy="'+Yv(N.perVol)+'" r="6" style="fill:var(--value);stroke:var(--surface,#fff);stroke-width:2"><desc>This plane ≈ '+V.escape(short(N.perVol))+'</desc></circle>';
 }else s+=text(x0+8,(yt+yb)/2,'No k × n matrix has independent rows','cp-label')+text(x0+8,(yt+yb)/2+20,'when k > n: Φ is 0 and every Gram is 0','cp-label');
 s+='</g><g data-geometry-group="samples">';
 o.samples.forEach((v,i)=>{s+='<circle cx="'+(572+((i*37)%41))+'" cy="'+Yv(v).toFixed(1)+'" r="2.2" style="fill:var(--c7);fill-opacity:.7"/>';});
 s+=text(592,yb+17,N.sampleCount?N.sampleCount+' random':'','cp-tick','style="text-anchor:middle"')+text(592,yb+31,N.sampleCount?'matrices':'','cp-tick','style="text-anchor:middle"')+'</g>';
 // On this plane: the squares IsComass compares.
 const YS=412,ampS=70,sc=Math.max(1e-9,N.valueSq,N.boundSq),ys=v=>YS-ampS*v/sc;
 s+=text(20,306,'On this plane, as IsComass compares them','cp-figure-heading','','square-heading')+'<g data-geometry-group="square"><path d="M28 '+YS+'H'+(150+50)+'" class="cp-axis"/>';
 const sq=(key,x,v,l,cls)=>'<g data-series="'+key+'"><rect data-bar="'+key+'" data-number="'+v+'" x="'+x+'" y="'+Math.min(ys(v),YS)+'" width="50" height="'+Math.max(v===0?0:1.5,Math.abs(ys(v)-YS))+'" style="fill:var('+cls+')"><desc>'+V.escape(l)+' ≈ '+V.escape(short(v))+'</desc></rect>'
  +text(x+25,ys(v)-7,short(v),'cp-bar-number','style="text-anchor:middle"')+text(x+25,YS+18,l,'cp-tick','style="text-anchor:middle"')+'</g>';
 s+=sq('valueSq',40,N.valueSq,'Φ(Z)²','--value')+sq('boundSq',140,N.boundSq,'c² · Gram','--reference')+'</g>';
 s+=text(250,340,N.inLean?N.count+(N.count===1?' subset':' subsets')+' of '+N.k+(N.k===1?' coordinate':' coordinates')+', coefficient 1 on each':'No '+N.k+' of the '+N.n+' coordinates: Φ has no terms','cp-label');
 s+=text(250,364,'Gram det(Z Zᵀ) ≈ '+short(N.gram)+(N.fullRank?' · the rows are independent':' · the rows are dependent'),'cp-label');
 s+=text(250,388,N.attains?'This plane attains c':N.squaresEqual?'The squares are equal, but the rows are dependent':'Below c by '+short(Math.abs(N.c)-N.perVol)+' per unit volume','cp-label');
 // The degrees: the paper's range 1 ≤ k ≤ n and the range hm admits, 0 ≤ k ≤ n.
 const K0=60,K1=600,top2=N.n+2,KX=j=>K0+(K1-K0)*j/top2,YR=494;
 s+=text(20,454,'Degrees k','cp-figure-heading','','range-heading')+'<g data-geometry-group="range">';
 s+='<rect x="'+(KX(1)-9)+'" y="'+(YR-13)+'" width="'+(KX(N.n)-KX(1)+18)+'" height="26" rx="6" style="fill:var(--c4);fill-opacity:.35"><desc>The paper: 1 ≤ k ≤ n</desc></rect>';
 s+='<path d="M'+KX(0)+' '+(YR+20)+'H'+KX(N.n)+'" style="stroke:var(--c3);stroke-width:3"><desc>hm admits 0 ≤ k ≤ n</desc></path>';
 for(let j=0;j<=top2;j++)s+=text(KX(j),YR+5,String(j),'cp-tick','style="text-anchor:middle"');
 s+='<circle data-bar="degree" data-number="'+N.k+'" cx="'+KX(N.k)+'" cy="'+YR+'" r="12" style="fill:none;stroke:var(--value);stroke-width:2.6"><desc>k = '+N.k+'</desc></circle>';
 s+=text(KX(1)-9,YR-19,'the paper: 1 ≤ k ≤ n','cp-tick','style="text-anchor:start"')+text(KX(0)-6,YR+38,'hm admits 0 ≤ k ≤ n','cp-tick','style="text-anchor:start"')+'</g>';
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('c, the Lean’s product','≈ '+sh(N.c))+row('The paper’s product','≈ '+sh(N.paperC))+row('|Φ(Z)| per unit volume','≈ '+sh(N.perVol))
  +row('Largest over the random matrices',N.sampleCount?'≈ '+sh(N.sampleMax):'none')+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneComass=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
