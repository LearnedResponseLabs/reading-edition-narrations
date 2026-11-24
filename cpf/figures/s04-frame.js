/* A Fourier frame Q and its Gram matrix QᵀQ. Kernel 0: Q = evenFourier n (S10). Kernel 1: Q = lineFrame η (oddFourier n),
   η/√n in front of oddFourier's columns (S14). Two chosen columns are drawn as stems, with their dot product. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const initial=()=>({n:4,mode:0,a:0,b:1});
const sliders=[['n','n · dimension',2,8,1],['mode','Frame · 0 = U, 1 = [η/√n | V]',0,1,1],['a','First column',0,7,1],['b','Second column',0,7,1]];
function update(p,key,value){p[key]=value;p.a=Math.min(p.a,p.n-1);p.b=Math.min(p.b,p.n-1);}
const ranges=p=>({a:p.n-1,b:p.n-1});
// Column labels: U's columns 0 to n − 1; in the second frame, η and then V's columns 0 to n − 2.
const names=(n,mode)=>Array.from({length:n},(_,j)=>mode?(j?String(j-1):'η'):String(j));
function calculate({n,mode,a,b}){
 if(!Number.isInteger(n)||n<2||n>8||![0,1].includes(mode)||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=n||b>=n)throw Error('Choose n from 2 to 8, a frame, and two columns from 0 to n − 1.');
 const Q=mode?F.lineFrame(n,F.oddFourier(n)):F.evenFourier(n),G=F.mul(F.tr(Q),Q),col=j=>Q.map(r=>r[j]);
 const numbers={n,mode,a,b,dot:F.clean(G[a][b])};
 G.forEach((r,i)=>r.forEach((x,j)=>numbers['g'+i+'_'+j]=F.clean(x)));
 numbers.offIdentity=Math.max(...G.flatMap((r,i)=>r.map((x,j)=>Math.abs(x-(i===j?1:0)))));
 numbers.sumA=F.clean(col(a).reduce((s,x)=>s+x,0));numbers.sumB=F.clean(col(b).reduce((s,x)=>s+x,0));
 // In the second frame, the sums of V's columns (columnsPerp): the largest in size.
 if(mode)numbers.perp=Math.max(0,...Array.from({length:n-1},(_,c)=>Math.abs(F.clean(col(c+1).reduce((s,x)=>s+x,0)))));
 return {numbers,Q,G,colA:col(a),colB:col(b),labels:names(n,mode),exact:{}};
}
function height(){return 410;}
function draw(o){
 const N=o.numbers,L=o.labels,{text,short}=D;let s='<g data-layout="frame-v1">';
 s+=V.info(text(20,25,N.mode?'The frame [η/√n | V] and its Gram matrix':'The frame U and its Gram matrix','cp-figure-heading','','geometry-heading'),'Row '+L[N.a]+', column '+L[N.b]+' of the Gram matrix is the dot product of those two columns.');
 const scale=Math.max(...o.Q.flat().map(Math.abs));
 s+=text(20,54,N.mode&&N.a===0?'The column η/√n':'Column '+L[N.a],'cp-label')+D.stems(o.colA,{x0:40,x1:280,y:105,amp:38,scale,colour:'var(--c1)',group:'columnA',label:'Column '+L[N.a]});
 s+=text(20,184,N.mode&&N.b===0?'The column η/√n':'Column '+L[N.b],'cp-label')+D.stems(o.colB,{x0:40,x1:280,y:235,amp:38,scale,colour:'var(--c2)',group:'columnB',label:'Column '+L[N.b]});
 s+=text(20,318,'Their dot product ≈ '+short(N.dot)+(N.a===N.b?': a unit vector':': orthogonal'),'cp-label');
 if(N.mode)s+=text(20,342,'Entries of column '+L[N.a]+' sum to ≈ '+short(N.sumA),'cp-label');
 const X=360,Y=72,side=250,c=side/N.n;
 s+=text(X,48,N.mode?'[η/√n | V]ᵀ[η/√n | V]':'UᵀU','cp-figure-heading','','bars-heading');
 s+=D.grid(o.G,{x:X,y:Y,side,labels:L,big:1,group:'gram'});
 s+='<g data-series="dot"><rect data-bar="dot" data-number="'+N.dot+'" x="'+(X+N.b*c-2)+'" y="'+(Y+N.a*c-2)+'" width="'+(c+3)+'" height="'+(c+3)+'" style="fill:none;stroke:var(--ink);stroke-width:3"><desc>Row '+L[N.a]+', column '+L[N.b]+' ≈ '+V.escape(short(N.dot))+'</desc></rect></g>';
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Dot product of the two columns','≈ '+sh(N.dot))+row('Largest entry of QᵀQ − I','≈ '+sh(N.offIdentity))
  +(N.mode?row('Largest column sum of V','≈ '+sh(N.perp)):'')+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneFrame=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
