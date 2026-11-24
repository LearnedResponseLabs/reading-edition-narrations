/* The kernel M on the frame Q, as the block matrix B = QᵀMQ. Kernel 0: M = A (the sign matrix), Q = evenFourier n or its
   first 2m columns (S11, S38). Kernel 1: M = PAP, Q = oddFourier n or its first 2m columns (S15, S39). One column of
   M·Q is drawn beside the same column of Q·B, and B's 2 × 2 pair blocks are outlined. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const initial=()=>({n:4,mode:0,whole:1,m:1,col:0});
const sliders=[['n','n · dimension',2,8,1],['mode','Kernel · 0 = A, 1 = PAP',0,1,1],['whole','Columns · 0 = first 2m, 1 = all',0,1,1],['m','m · pairs',1,4,1],['col','Column shown',0,7,1]];
const pairsOf=(n,mode)=>Math.floor((n-mode)/2),widthOf=p=>p.whole?(p.mode?p.n-1:p.n):2*p.m;
// m follows n and the kernel; with no pair at all (PAP at n = 2) only the whole frame exists; the column stays in range.
function update(p,key,value){p[key]=value;const P=pairsOf(p.n,p.mode);if(!P)p.whole=1;p.m=Math.max(1,Math.min(p.m,Math.max(1,P)));p.col=Math.max(0,Math.min(p.col,widthOf(p)-1));}
const ranges=p=>({m:Math.max(1,pairsOf(p.n,p.mode)),col:Math.max(0,widthOf(p)-1)});
function calculate(p){
 const {n,mode,whole,m,col}=p,P=pairsOf(n,mode),k=widthOf(p);
 if(!Number.isInteger(n)||n<2||n>8||![0,1].includes(mode)||![0,1].includes(whole)||!Number.isInteger(m)||m<1||(!whole&&m>P)||!Number.isInteger(col)||col<0||col>=k)
  throw Error('Choose n from 2 to 8, a kernel, the columns, m within the pairs, and a column in the frame.');
 const M=mode?F.compressed(n):F.sign(n),Q=F.firstColumns(mode?F.oddFourier(n):F.evenFourier(n),k);
 const MQ=F.mul(M,Q),B=F.mul(F.mul(F.tr(Q),M),Q).map(r=>r.map(F.clean)),QB=F.mul(Q,B);
 const numbers={n,mode,whole,m,col,width:k,pairs:P};
 B.forEach((r,i)=>r.forEach((x,j)=>numbers['b'+i+'_'+j]=x));
 for(let r=0;2*r+1<k;r++)numbers['lam'+r]=B[2*r][2*r+1];
 numbers.resid=Math.max(0,...MQ.flatMap((r,i)=>r.map((x,j)=>Math.abs(x-QB[i][j]))));
 // Lean's pairBlock with Lemma 4's or Lemma 5's values, against B.
 const sigma=mode?F.oddPairs(n):F.evenPairs(n),PB=F.pairBlock(k,sigma);
 numbers.offBlock=Math.max(0,...B.flatMap((r,i)=>r.map((x,j)=>Math.abs(x-PB[i][j]))));
 numbers.det=F.clean(F.det(B));numbers.value=mode?n*numbers.det:numbers.det;
 if(!whole)numbers.cyclic=F.cyclicValue(mode?2*m+1:2*m,n);
 return {numbers,B,Mq:MQ.map(r=>r[col]),QBc:QB.map(r=>r[col]),exact:{}};
}
function height(){return 410;}
function draw(o){
 const N=o.numbers,{text,short}=D,k=N.width,K=N.mode?'PAP':'A',F0=N.mode?'V':'U';let s='<g data-layout="block-v1">';
 s+=text(20,25,K+' on the frame: '+F0+(N.whole?'':' with its first '+k+' columns'),'cp-figure-heading','','geometry-heading');
 s+=text(20,54,K+' times column '+N.col+' of '+F0+' (dots)','cp-label')+text(20,74,'column '+N.col+' of '+F0+'·B (rings)','cp-label');
 const scale=Math.max(1e-9,...o.Mq.map(Math.abs),...o.QBc.map(Math.abs));
 s+=D.stems(o.Mq,{x0:40,x1:280,y:170,amp:62,scale,colour:'var(--c1)',rings:o.QBc,group:'product',label:K+' times column '+N.col});
 s+=text(20,300,'Largest difference ≈ '+short(N.resid),'cp-label');
 const X=360,Y=72,side=250,c=side/k,labels=Array.from({length:k},(_,j)=>String(j));
 const Fm=N.whole?F0:F0+'ₘ';s+=text(X,48,'B = '+Fm+'ᵀ'+K+Fm,'cp-figure-heading','','bars-heading');
 s+=D.grid(o.B,{x:X,y:Y,side,labels,big:Math.max(1e-9,...o.B.flat().map(Math.abs)),group:'block'});
 for(let r=0;2*r+1<k;r++)s+='<g data-series="pair'+r+'"><rect data-bar="pair'+r+'" data-number="'+N['lam'+r]+'" x="'+(X+2*r*c-2)+'" y="'+(Y+2*r*c-2)+'" width="'+(2*c+3)+'" height="'+(2*c+3)+'" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-dasharray:5 3"><desc>Pair '+(r+1)+': ± '+V.escape(short(N['lam'+r]))+'</desc></rect></g>';
 s+=text(X,Y+side+26,'Dashed: one block per pair, with ± its pair value','cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row(N.mode?'n · det B':'det B','≈ '+sh(N.value))+(N.whole?'':row('Product of cot²'+(N.mode?', times n':''),'≈ '+sh(N.cyclic)))
  +row('Largest entry of MQ − QB','≈ '+sh(N.resid))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneBlock=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
