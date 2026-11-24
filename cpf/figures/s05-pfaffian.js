/* The form Θᵐ/m! on a plane as a Pfaffian (S21): powerForm A m puts pf(A on I) on each 2m-subset I, formEval adds
   those coefficients times the plane's minors det Z_I, and the theorem says the sum is pf(Z A Zᵀ). A is the sign
   matrix; Z is the first 2m rows of the identity, turned by θ in each pair of neighbouring coordinates (skew.js). */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const initial=()=>({n:4,m:1,theta:0});
const sliders=[['n','n · size of A',2,6,1],['m','m · the form’s degree is 2m',1,3,1],['theta','θ · degrees the plane turns',0,90,'any']];
function update(p,key,value){p[key]=value;p.m=Math.max(1,Math.min(p.m,Math.floor(p.n/2)));}
const ranges=p=>({m:Math.floor(p.n/2)});
const name=I=>I.join('');
function calculate({n,m,theta}){
 if(!Number.isInteger(n)||n<2||n>6||!Number.isInteger(m)||m<1||2*m>n||!Number.isFinite(theta)||theta<0||theta>90)
  throw Error('Choose n from 2 to 6, m with 2m at most n, and θ from 0 to 90 degrees.');
 const A=F.sign(n),Z=K.turned(n,theta*Math.PI/180).slice(0,2*m),subsets=K.subsets(n,2*m);
 const rows=subsets.map(I=>{const coef=K.pf(K.principal(A,I)),det=K.minor(Z,I);return {I,coef,det,term:F.clean(coef*det)};});
 const numbers={n,m,theta,count:rows.length,formEval:F.clean(rows.reduce((s,t)=>s+t.coef*t.det,0)),pfZAZ:F.clean(K.pf(F.mul(F.mul(Z,A),F.tr(Z))))};
 numbers.diff=Math.abs(numbers.formEval-numbers.pfZAZ);numbers.nonzero=rows.filter(t=>t.term!==0).length;
 rows.forEach(t=>{numbers['coef'+name(t.I)]=t.coef;numbers['det'+name(t.I)]=F.clean(t.det);numbers['term'+name(t.I)]=t.term;});
 return {numbers,rows,exact:{}};
}
function height(){return 410;}
function draw(o){
 const N=o.numbers,{text,short}=D,k=o.rows.length,X0=40,X1=430,Y0=200,amp=118,w=(X1-X0)/k;
 const scale=Math.max(1e-9,...o.rows.map(t=>Math.abs(t.term)),Math.abs(N.formEval),Math.abs(N.pfZAZ)),ys=v=>Y0-amp*v/scale;
 let s='<g data-layout="pfaffian-v1">'+text(20,25,'Θ'+(N.m>1?'²³'[N.m-2]+'/'+N.m+'!':'')+' on the plane of Z: one term per '+2*N.m+'-subset','cp-figure-heading','','geometry-heading');
 s+=text(20,50,'Each bar: pf(A on I) × det(Z on columns I)','cp-label');
 s+='<g data-geometry-group="terms"><path d="M'+(X0-6)+' '+Y0+'H'+(X1+6)+'" class="cp-axis"/>';
 o.rows.forEach((t,i)=>{const x=X0+i*w+2,y=ys(t.term),lab=name(t.I);
  s+='<g data-series="term'+lab+'"><rect data-bar="term'+lab+'" data-number="'+t.term+'" x="'+x+'" y="'+Math.min(y,Y0)+'" width="'+Math.max(2,w-4)+'" height="'+Math.max(t.term===0?0:1.5,Math.abs(y-Y0))+'" class="'+(t.term>0?'cp-pos':t.term<0?'cp-neg':'cp-nil')+'"><desc>I = {'+V.escape(t.I.join(', '))+'}: pf ≈ '+V.escape(short(t.coef))+', det ≈ '+V.escape(short(t.det))+', term ≈ '+V.escape(short(t.term))+'</desc></rect>'
   +text(x+(w-4)/2,Y0+amp+22+(k>10&&i%2?13:0),lab,'cp-tick','style="text-anchor:middle"')+'</g>';});
 s+='</g>';
 const XS=480,XP=560,bw=46;s+=text(XS-10,50,'Sum and Pfaffian','cp-figure-heading','','bars-heading')+'<path d="M'+(XS-8)+' '+Y0+'H'+(XP+bw+8)+'" class="cp-axis"/>';
 const bar=(key,x,v,label,cls)=>'<g data-series="'+key+'"><rect data-bar="'+key+'" data-number="'+v+'" x="'+x+'" y="'+Math.min(ys(v),Y0)+'" width="'+bw+'" height="'+Math.max(1.5,Math.abs(ys(v)-Y0))+'" style="fill:var('+cls+')"><desc>'+V.escape(label)+' ≈ '+V.escape(short(v))+'</desc></rect>'
  +text(x+bw/2,(v>=0?ys(v)-8:ys(v)+18),short(v),'cp-bar-number','style="text-anchor:middle"')+text(x+bw/2,Y0+amp+22,label,'cp-tick','style="text-anchor:middle"')+'</g>';
 s+=bar('sum',XS,N.formEval,'sum','--value')+bar('pf',XP,N.pfZAZ,'pf(ZAZᵀ)','--reference');
 s+=text(20,395,N.count+' subsets, '+N.nonzero+' with a nonzero term · θ = '+short(N.theta)+'°','cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('formEval: the sum of the terms','≈ '+sh(N.formEval))+row('pf(Z A Zᵀ)','≈ '+sh(N.pfZAZ))+row('Difference','≈ '+sh(N.diff))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicScenePfaffian=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
