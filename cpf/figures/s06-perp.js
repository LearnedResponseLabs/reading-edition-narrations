/* Only Θ on η⊥ survives the wedge (S31): A the sign matrix on n coordinates, η = (1 + w, 1, …, 1), P = perpProj of
   η/‖η‖, and B = P A P, the two-form restricted to η⊥. Left: A and B. Below: on each (2m + 1)-subset J, the
   coefficient of η ∧ powerForm A m (filled) and of η ∧ powerForm B m (outlined), both from wedgeOne (forms.js). */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const W=typeof require==='function'?require('./forms.js'):root.CyclicForms;
const initial=()=>({n:4,m:1,w:0});
const sliders=[['n','n · coordinates',3,6,1],['m','m · Θ to the power m',1,2,1],['w','w · η = (1 + w, 1, …, 1)',-1,2,'any']];
function update(p,key,value){p[key]=value;p.m=Math.max(1,Math.min(p.m,Math.floor((p.n-1)/2)));}
const ranges=p=>({m:Math.floor((p.n-1)/2)});
function calculate({n,m,w}){
 if(!Number.isInteger(n)||n<3||n>6||!Number.isInteger(m)||m<1||2*m+1>n||!Number.isFinite(w)||w<-1||w>2)
  throw Error('Choose n from 3 to 6, m with 2m + 1 at most n, and w from −1 to 2.');
 const A=F.sign(n),eta=Array.from({length:n},(_,j)=>j===0?1+w:1),len=Math.hypot(...eta),P=W.perpProj(eta.map(x=>x/len));
 const B=F.mul(F.mul(P,A),P).map(r=>r.map(F.clean)),fA=W.powerForm(A,m),fB=W.powerForm(B,m),left=W.wedgeOne(eta,fA),right=W.wedgeOne(eta,fB);
 const rows=left.subsets.map(J=>({J,a:F.clean(W.at(left,J)),b:F.clean(W.at(right,J))}));
 const numbers={n,m,w,etaNorm:len,count:rows.length,coefDiff:W.maxDiff(left,right),formDiff:W.maxDiff(fA,fB),
  Peta:Math.max(...P.map(r=>Math.abs(r.reduce((s,x,j)=>s+x*eta[j],0))))};
 eta.forEach((x,j)=>{numbers['eta'+j]=x;});
 rows.forEach(t=>{numbers['wa'+W.name(t.J)]=t.a;numbers['wb'+W.name(t.J)]=t.b;});
 A.forEach((r,i)=>r.forEach((x,j)=>{numbers['a'+i+'_'+j]=x;numbers['b'+i+'_'+j]=B[i][j];}));
 return {numbers,rows,A,B,exact:{}};
}
function height(){return 480;}
function draw(o){
 const N=o.numbers,{text,short}=D,labels=Array.from({length:N.n},(_,j)=>String(j)),big=Math.max(1e-9,...o.A.flat().map(Math.abs),...o.B.flat().map(Math.abs));
 const pw=N.m>1?'²':'';let s='<g data-layout="perp-v1">'+text(20,25,'Only the part of Θ on η⊥ survives η ∧ Θ'+pw,'cp-figure-heading','','geometry-heading');
 s+=text(20,58,'A','cp-figure-heading')+D.grid(o.A,{x:34,y:80,side:150,labels,big,group:'A'});
 s+=text(208,58,'P A P, on η⊥','cp-figure-heading')+D.grid(o.B,{x:222,y:80,side:216,labels,big,group:'PAP',fmt:N.n>=5?D.two:D.short,small:N.n>=5});
 s+=text(456,98,'η = ('+Array.from({length:N.n},(_,j)=>short(N['eta'+j])).join(', ')+')','cp-label');
 s+=text(456,124,'P = 1 − η ηᵀ/‖η‖²','cp-label');
 s+=text(456,150,'Θ'+pw+' changes: by up to '+short(N.formDiff),'cp-label');
 s+=text(456,176,'η ∧ Θ'+pw+' changes: by '+short(N.coefDiff),'cp-label');
 const k=o.rows.length,X0=40,X1=620,Y0=392,amp=46,wd=(X1-X0)/k,scale=Math.max(1e-9,...o.rows.flatMap(t=>[Math.abs(t.a),Math.abs(t.b)])),ys=v=>Y0-amp*v/scale;
 s+=text(20,328,'Coefficient of η ∧ Θ'+pw+' on each '+(2*N.m+1)+'-subset: filled from A, outlined from P A P','cp-figure-heading','','bars-heading');
 s+='<g data-geometry-group="coefs"><path d="M'+(X0-6)+' '+Y0+'H'+(X1+6)+'" class="cp-axis"/>';
 o.rows.forEach((t,i)=>{const lab=W.name(t.J),bw=Math.max(4,Math.min(26,wd*.6)),x=X0+i*wd+(wd-bw)/2,rect=v=>'x="'+x+'" y="'+Math.min(ys(v),Y0)+'" width="'+bw+'" height="'+Math.max(v===0?0:1.5,Math.abs(ys(v)-Y0))+'"';
  s+='<g data-series="wa'+lab+'"><rect data-bar="wa'+lab+'" data-number="'+t.a+'" '+rect(t.a)+' class="'+(t.a>0?'cp-pos':t.a<0?'cp-neg':'cp-nil')+'"><desc>η ∧ Θ'+pw+' from A on {'+V.escape(t.J.join(', '))+'} ≈ '+V.escape(short(t.a))+'</desc></rect></g>';
  s+='<g data-series="wb'+lab+'"><rect data-bar="wb'+lab+'" data-number="'+t.b+'" '+rect(t.b)+' style="fill:none;stroke:var(--reference);stroke-width:2.2"><desc>η ∧ Θ'+pw+' from P A P on {'+V.escape(t.J.join(', '))+'} ≈ '+V.escape(short(t.b))+'</desc></rect></g>';
  s+=text(X0+i*wd+wd/2,Y0+amp+20+(k>10&&i%2?13:0),lab,'cp-tick','style="text-anchor:middle"');});
 return s+'</g></g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Largest change of Θ'+(N.m>1?'²/2!':'')+'’s coefficients','≈ '+sh(N.formDiff))+row('Largest change after wedging with η','≈ '+sh(N.coefDiff))+row('‖η‖','≈ '+sh(N.etaNorm))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicScenePerp=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
