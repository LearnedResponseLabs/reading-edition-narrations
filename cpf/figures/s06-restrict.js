/* Restriction (S24, S25, S26, H8): Θᵐ/m! for the sign matrix A on n coordinates, restricted along a frame S of d columns
   (Layer8b.pullback, forms.js). S is the first d columns of the identity turned by φ (skew.js), with its column 0 scaled
   by s, so S is orthonormal exactly when s = 1. Y is a 2m-plane in the d coordinates of S, the first 2m rows of the
   identity turned by θ. The figure compares the restricted form's coefficients with those of powerForm (SᵀAS) m, its
   value on Y with Θᵐ/m! on Y·Sᵀ, and the Gram determinants of Y and Y·Sᵀ. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const W=typeof require==='function'?require('./forms.js'):root.CyclicForms;
const initial=()=>({n:4,d:3,m:1,phi:30,s:1,theta:0});
const sliders=[['n','n · coordinates of A',2,6,1],['d','d · columns of S',2,6,1],['m','m · the form’s degree is 2m',1,3,1],
 ['phi','φ · degrees the frame turns',0,90,'any'],['s','s · length of S’s column 0',0,2,'any'],['theta','θ · degrees Y turns',0,90,'any']];
function update(p,key,value){p[key]=value;p.d=Math.max(2,Math.min(p.d,p.n));p.m=Math.max(1,Math.min(p.m,Math.floor(p.d/2)));}
const ranges=p=>({d:p.n,m:Math.floor(p.d/2)});
function calculate({n,d,m,phi,s,theta}){
 if(![n,d,m].every(Number.isInteger)||n<2||n>6||d<2||d>n||m<1||2*m>d||![phi,s,theta].every(Number.isFinite)||phi<0||phi>90||s<0||s>2||theta<0||theta>90)
  throw Error('Choose n from 2 to 6, d from 2 to n, m with 2m at most d, φ and θ from 0 to 90 degrees and s from 0 to 2.');
 const A=F.sign(n),R=K.turned(n,phi*Math.PI/180),S=R.map(row=>row.slice(0,d).map((x,j)=>j===0?s*x:x));
 const Y=K.turned(d,theta*Math.PI/180).slice(0,2*m),YS=F.mul(Y,F.tr(S)),SAS=F.mul(F.mul(F.tr(S),A),S).map(r=>r.map(F.clean));
 const theta2=W.powerForm(A,m),pull=W.pullback(theta2,S),restricted=W.powerForm(SAS,m);
 const STS=F.mul(F.tr(S),S),I=(i,j)=>i===j?1:0;
 const numbers={n,d,m,phi,s,theta,count:pull.subsets.length,
  pullEval:F.clean(W.formEval(pull,Y)),imageEval:F.clean(W.formEval(theta2,YS)),restrEval:F.clean(W.formEval(restricted,Y)),
  coefDiff:W.maxDiff(pull,restricted),gramY:F.clean(W.gram(Y)),gramImage:F.clean(W.gram(YS)),
  orthErr:Math.max(...STS.flatMap((r,i)=>r.map((x,j)=>Math.abs(x-I(i,j)))))};
 numbers.evalDiff=Math.abs(numbers.pullEval-numbers.imageEval);
 numbers.perVolY=numbers.gramY>1e-12?Math.abs(numbers.pullEval)/Math.sqrt(numbers.gramY):0;
 numbers.perVolImage=numbers.gramImage>1e-12?Math.abs(numbers.imageEval)/Math.sqrt(numbers.gramImage):0;
 numbers.orthonormal=numbers.orthErr<1e-9?1:0;
 const rows=pull.subsets.map(J=>({J,pull:F.clean(W.at(pull,J)),pf:F.clean(W.at(restricted,J))}));
 rows.forEach(t=>{numbers['pull'+W.name(t.J)]=t.pull;numbers['pf'+W.name(t.J)]=t.pf;});
 SAS.forEach((r,i)=>r.forEach((x,j)=>{numbers['sas'+i+'_'+j]=x;}));
 return {numbers,rows,SAS,exact:{}};
}
function height(){return 490;}
function draw(o){
 const N=o.numbers,{text,short}=D;let s='<g data-layout="restrict-v1">';
 s+=text(20,25,'Θ'+(N.m>1?'²³'[N.m-2]+'/'+N.m+'!':'')+' restricted to the columns of S','cp-figure-heading','','geometry-heading');
 const labels=Array.from({length:N.d},(_,j)=>String(j)),big=Math.max(1e-9,...o.SAS.flat().map(Math.abs));
 s+=text(20,62,'SᵀAS','cp-figure-heading')+D.grid(o.SAS,{x:34,y:92,side:210,labels,big,group:'SAS',fmt:N.d>=5?D.two:D.short,small:N.d>=5});
 const k=o.rows.length,X0=292,X1=620,Y0=192,amp=70,w=(X1-X0)/k,scale=Math.max(1e-9,...o.rows.flatMap(t=>[Math.abs(t.pull),Math.abs(t.pf)])),ys=v=>Y0-amp*v/scale;
 s+=text(282,62,'On each '+2*N.m+'-subset of S’s columns','cp-figure-heading','','bars-heading');
 s+=text(282,84,'Filled: the restriction · outlined: powerForm (SᵀAS)','cp-label');
 s+='<g data-geometry-group="coefs"><path d="M'+(X0-6)+' '+Y0+'H'+(X1+6)+'" class="cp-axis"/>';
 o.rows.forEach((t,i)=>{const lab=W.name(t.J),bw=Math.max(4,Math.min(26,w*.6)),x=X0+i*w+(w-bw)/2,rect=v=>'x="'+x+'" y="'+Math.min(ys(v),Y0)+'" width="'+bw+'" height="'+Math.max(v===0?0:1.5,Math.abs(ys(v)-Y0))+'"';
  s+='<g data-series="pull'+lab+'"><rect data-bar="pull'+lab+'" data-number="'+t.pull+'" '+rect(t.pull)+' class="'+(t.pull>0?'cp-pos':t.pull<0?'cp-neg':'cp-nil')+'"><desc>Restriction on {'+V.escape(t.J.join(', '))+'} ≈ '+V.escape(short(t.pull))+'</desc></rect></g>';
  s+='<g data-series="pf'+lab+'"><rect data-bar="pf'+lab+'" data-number="'+t.pf+'" '+rect(t.pf)+' style="fill:none;stroke:var(--reference);stroke-width:2.2"><desc>pf(SᵀAS on {'+V.escape(t.J.join(', '))+'}) ≈ '+V.escape(short(t.pf))+'</desc></rect></g>';
  s+=text(X0+i*w+w/2,Y0+amp+20+(k>8&&i%2?13:0),lab,'cp-tick','style="text-anchor:middle"');});
 s+='</g>';
 const YB=428,ampB=50,bw=50;s+=text(20,340,'On the plane of Y','cp-figure-heading');
 s+='<g data-geometry-group="plane"><path d="M28 '+YB+'H'+(170+bw)+'M300 '+YB+'H'+(440+bw)+'" class="cp-axis"/>';
 const pair=(k1,v1,l1,k2,v2,l2,x,cls1,cls2)=>{const sc=Math.max(1e-9,Math.abs(v1),Math.abs(v2)),y=v=>YB-ampB*v/sc;
  const bar=(key,v,l,xx,cls)=>'<g data-series="'+key+'"><rect data-bar="'+key+'" data-number="'+v+'" x="'+xx+'" y="'+Math.min(y(v),YB)+'" width="'+bw+'" height="'+Math.max(v===0?0:1.5,Math.abs(y(v)-YB))+'" style="fill:var('+cls+')"><desc>'+V.escape(l)+' ≈ '+V.escape(short(v))+'</desc></rect>'
   +text(xx+bw/2,v>=0?y(v)-7:y(v)+16,short(v),'cp-bar-number','style="text-anchor:middle"')+text(xx+bw/2,YB+20,l,'cp-tick','style="text-anchor:middle"')+'</g>';
  return bar(k1,v1,l1,x,cls1)+bar(k2,v2,l2,x+120,cls2);};
 s+=pair('pullEval',N.pullEval,'restriction on Y','imageEval',N.imageEval,'Θ'+(N.m>1?'²³'[N.m-2]+'/'+N.m+'!':'')+' on Y·Sᵀ',40,'--value','--reference');
 s+=pair('gramY',N.gramY,'Gram of Y','gramImage',N.gramImage,'Gram of Y·Sᵀ',312,'--value','--reference');
 s+='</g>';
 s+=text(20,480,'S is '+(N.orthonormal?'orthonormal':'not orthonormal (s ≠ 1)')+' · value per unit volume: '+short(N.perVolY)+' on Y, '+short(N.perVolImage)+' on Y·Sᵀ','cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Restriction on Y','≈ '+sh(N.pullEval))+row('Θ on Y·Sᵀ','≈ '+sh(N.imageEval))+row('Largest coefficient difference','≈ '+sh(N.coefDiff))
  +row('Largest entry of SᵀS − I','≈ '+sh(N.orthErr))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneRestrict=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
