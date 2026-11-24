/* The real normal form of a skew matrix (S18, H5, INT6): A, the sign matrix with its diagonals reweighted, beside UᵀAU
   for the U and σ the figure finds (skew.js), with each pair block outlined. Nothing about U or σ is assumed: the figure
   reports how far UᵀU is from the identity and A U from U pairBlock σ. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const initial=()=>({n:4,p:0,q:0,r:0});
const sliders=[['n','n · size',2,6,1],['p','p · first diagonal, 1 + p',-2,2,'any'],['q','q · second diagonal, 1 + q',-2,2,'any'],['r','r · further diagonals, 1 + r',-2,2,'any']];
function update(p,key,value){p[key]=value;}
function calculate({n,p,q,r}){
 if(!Number.isInteger(n)||n<2||n>6||![p,q,r].every(x=>Number.isFinite(x)&&x>=-2&&x<=2))throw Error('Choose n from 2 to 6 and weights from −2 to 2.');
 const A=K.banded(n,p,q,r),{U,sigma}=K.normalForm(A),PB=F.pairBlock(n,a=>sigma[a]),B=F.mul(F.mul(F.tr(U),A),U).map(row=>row.map(F.clean));
 const big=(X,Y)=>Math.max(0,...X.flatMap((row,i)=>row.map((x,j)=>Math.abs(x-Y[i][j]))));
 const I=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
 const numbers={n,p,q,r,pairs:sigma.length,nonzero:sigma.filter(s=>s>1e-9).length,unpaired:n%2,
  orthErr:big(F.mul(F.tr(U),U),I),resid:big(F.mul(A,U),F.mul(U,PB)),blockErr:big(B,PB),
  ordered:sigma.every((s,a)=>s>=-1e-12&&(a===0||s<=sigma[a-1]+1e-12))?1:0};
 sigma.forEach((s,a)=>numbers['sig'+a]=F.clean(s));
 A.forEach((row,i)=>row.forEach((x,j)=>numbers['a'+i+'_'+j]=x));
 B.forEach((row,i)=>row.forEach((x,j)=>numbers['b'+i+'_'+j]=x));
 return {numbers,A,B,sigma,exact:{}};
}
function height(){return 410;}
function draw(o){
 const N=o.numbers,{text,short}=D,n=N.n,side=230,labels=Array.from({length:n},(_,j)=>String(j));let s='<g data-layout="normal-v1">';
 s+=text(20,25,'A skew matrix and its normal form','cp-figure-heading','','geometry-heading');
 const XA=30,XB=380,Y=94,c=side/n,big=Math.max(1e-9,...o.A.flat().map(Math.abs),...o.B.flat().map(Math.abs));
 s+=text(XA-10,54,'A','cp-figure-heading')+D.grid(o.A,{x:XA,y:Y,side,labels,big,group:'matrix'});
 s+=text(XB-10,54,'UᵀAU','cp-figure-heading','','bars-heading')+D.grid(o.B,{x:XB,y:Y,side,labels,big,group:'normal'});
 s+='<path d="M'+(XA+side+22)+' '+(Y+side/2)+'H'+(XB-34)+'M'+(XB-44)+' '+(Y+side/2-7)+'L'+(XB-34)+' '+(Y+side/2)+'L'+(XB-44)+' '+(Y+side/2+7)+'" style="fill:none;stroke:var(--ink);stroke-width:2"/>'+text((XA+side+XB)/2-14,Y+side/2-8,'U','cp-label','text-anchor="middle"');
 for(let a=0;2*a+1<n;a++)s+='<g data-series="pair'+a+'"><rect data-bar="pair'+a+'" data-number="'+N['sig'+a]+'" x="'+(XB+2*a*c-2)+'" y="'+(Y+2*a*c-2)+'" width="'+(2*c+3)+'" height="'+(2*c+3)+'" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-dasharray:5 3"><desc>Pair '+(a+1)+': σ ≈ '+V.escape(short(N['sig'+a]))+'</desc></rect></g>';
 s+=text(XA,Y+side+34,'σ: '+o.sigma.map(x=>short(x)).join(' ≥ ')+(N.unpaired?', and one unpaired zero':''),'cp-label');
 s+=text(XA,Y+side+60,'Dashed: one block per pair, with ± its value σ','cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Pair values σ',o.sigma.map(sh).join(', '))+row('Largest entry of UᵀU − I','≈ '+sh(N.orthErr))
  +row('Largest entry of AU − U·pairBlock','≈ '+sh(N.resid))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,calculate,draw,values,height};root.CyclicSceneNormal=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
