/* Wedging with a one-form, row by row (S27): α = Θᵐ/m! for the sign matrix on n coordinates (degree d = 2m), η the
   one-form with coefficients (1 + w, 1, …, 1), and Z the first d + 1 rows of the identity turned by θ (skew.js). One bar
   per row i of Z: (−1)ⁱ times η on row i times α on Z without row i. Beside them, their sum and the value of
   wedgeOne η α on Z computed from its own coefficients (forms.js). */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const W=typeof require==='function'?require('./forms.js'):root.CyclicForms;
const initial=()=>({n:4,m:1,w:0,theta:0});
const sliders=[['n','n · coordinates',3,6,1],['m','m · α has degree 2m',1,2,1],['w','w · η = (1 + w, 1, …, 1)',-1,2,'any'],['theta','θ · degrees the plane turns',0,90,'any']];
function update(p,key,value){p[key]=value;p.m=Math.max(1,Math.min(p.m,Math.floor((p.n-1)/2)));}
const ranges=p=>({m:Math.floor((p.n-1)/2)});
function calculate({n,m,w,theta}){
 if(!Number.isInteger(n)||n<3||n>6||!Number.isInteger(m)||m<1||2*m+1>n||!Number.isFinite(w)||w<-1||w>2||!Number.isFinite(theta)||theta<0||theta>90)
  throw Error('Choose n from 3 to 6, m with 2m + 1 at most n, w from −1 to 2 and θ from 0 to 90 degrees.');
 const d=2*m,eta=Array.from({length:n},(_,j)=>j===0?1+w:1),alpha=W.powerForm(F.sign(n),m),Z=K.turned(n,theta*Math.PI/180).slice(0,d+1);
 const rows=Z.map((z,i)=>{const sg=i%2?-1:1,e=F.clean(K.dot(z,eta)),rest=F.clean(W.formEval(alpha,Z.filter((_,t)=>t!==i)));return {i,sg,e,rest,term:F.clean(sg*e*rest)};});
 const numbers={n,m,d,w,theta,sum:F.clean(rows.reduce((s,t)=>s+t.term,0)),direct:F.clean(W.formEval(W.wedgeOne(eta,alpha),Z))};
 numbers.diff=Math.abs(numbers.sum-numbers.direct);
 eta.forEach((x,j)=>{numbers['eta'+j]=x;});
 rows.forEach(t=>{numbers['sign'+t.i]=t.sg;numbers['etaZ'+t.i]=t.e;numbers['rest'+t.i]=t.rest;numbers['term'+t.i]=t.term;});
 return {numbers,rows,exact:{}};
}
function height(){return 440;}
function draw(o){
 const N=o.numbers,{text,short}=D,k=o.rows.length,X0=50,X1=420,Y0=200,amp=110,w=(X1-X0)/k;
 const scale=Math.max(1e-9,...o.rows.map(t=>Math.abs(t.term)),Math.abs(N.sum),Math.abs(N.direct)),ys=v=>Y0-amp*v/scale;
 let s='<g data-layout="laplace-v1">'+V.info(text(20,25,'η ∧ α on the rows of Z: one term per row','cp-figure-heading','','geometry-heading'),'Term i: (−1)ⁱ × η(row i) × α(Z without row i).');
 
 s+='<g data-geometry-group="terms"><path d="M'+(X0-6)+' '+Y0+'H'+(X1+6)+'" class="cp-axis"/>';
 o.rows.forEach((t,i)=>{const bw=Math.min(54,w-14),x=X0+i*w+(w-bw)/2,y=ys(t.term);
  s+='<g data-series="term'+i+'"><rect data-bar="term'+i+'" data-number="'+t.term+'" x="'+x+'" y="'+Math.min(y,Y0)+'" width="'+bw+'" height="'+Math.max(t.term===0?0:1.5,Math.abs(y-Y0))+'" class="'+(t.term>0?'cp-pos':t.term<0?'cp-neg':'cp-nil')+'"><desc>Row '+i+': sign '+(t.sg>0?'+':'−')+', η ≈ '+V.escape(short(t.e))+', α ≈ '+V.escape(short(t.rest))+', term ≈ '+V.escape(short(t.term))+'</desc></rect>'
   +text(x+bw/2,Y0+amp+22,'row '+i,'cp-tick','style="text-anchor:middle"')
   +text(x+bw/2,Y0+amp+41,'sign '+(t.sg>0?'+':'−'),'cp-tick','style="text-anchor:middle"')
   +text(x+bw/2,Y0+amp+60,'η: '+short(t.e),'cp-tick','style="text-anchor:middle"')
   +text(x+bw/2,Y0+amp+79,'α: '+short(t.rest),'cp-tick','style="text-anchor:middle"')+'</g>';});
 s+='</g>';
 const XS=480,XP=560,bw=46;s+=text(XS-10,50,'Sum and η ∧ α','cp-figure-heading','','bars-heading')+'<path d="M'+(XS-8)+' '+Y0+'H'+(XP+bw+8)+'" class="cp-axis"/>';
 const bar=(key,x,v,label,cls)=>'<g data-series="'+key+'"><rect data-bar="'+key+'" data-number="'+v+'" x="'+x+'" y="'+Math.min(ys(v),Y0)+'" width="'+bw+'" height="'+Math.max(v===0?0:1.5,Math.abs(ys(v)-Y0))+'" style="fill:var('+cls+')"><desc>'+V.escape(label)+' ≈ '+V.escape(short(v))+'</desc></rect>'
  +text(x+bw/2,(v>=0?ys(v)-8:ys(v)+18),short(v),'cp-bar-number','style="text-anchor:middle"')+text(x+bw/2,Y0+amp+22,label,'cp-tick','style="text-anchor:middle"')+'</g>';
 s+=bar('sum',XS,N.sum,'sum','--value')+bar('direct',XP,N.direct,'η ∧ α','--reference');
 s+=text(20,428,'η = ('+Array.from({length:N.n},(_,j)=>short(N['eta'+j])).join(', ')+') · α = Θ'+(N.m>1?'²/2!':'')+' of the sign matrix · θ = '+short(N.theta)+'°','cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Sum of the row terms','≈ '+sh(N.sum))+row('η ∧ α on Z','≈ '+sh(N.direct))+row('Difference','≈ '+sh(N.diff))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneLaplace=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
