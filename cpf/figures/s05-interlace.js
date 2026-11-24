/* Interlacing for a compression (S19, S20, H6), as the paper's proof of Lemma 6 uses it: H = iA for the sign matrix A
   is Hermitian, Q is r orthonormal columns, K = Qᴴ H Q. Q starts as the first r columns of A's normal form basis and
   turns by θ toward the next ones. Both rows of eigenvalues come from a Hermitian eigensolver (skew.js), not from the
   pair values. Each of K's top values is joined to H's value of the same index, which is never smaller. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const initial=()=>({n:4,r:2,m:1,theta:0});
const sliders=[['n','n · size of A',2,6,1],['r','r · columns of Q',1,6,1],['m','m · top values compared',1,6,1],['theta','θ · degrees Q turns',0,90,'any']];
function update(p,key,value){p[key]=value;p.r=Math.max(1,Math.min(p.r,p.n));p.m=Math.max(1,Math.min(p.m,p.r));}
const ranges=p=>({r:p.n,m:p.r});
function calculate({n,r,m,theta}){
 if(!Number.isInteger(n)||n<2||n>6||!Number.isInteger(r)||r<1||r>n||!Number.isInteger(m)||m<1||m>r||!Number.isFinite(theta)||theta<0||theta>90)
  throw Error('Choose n from 2 to 6, r from 1 to n, m from 1 to r, and θ from 0 to 90 degrees.');
 const A=F.sign(n),{U}=K.normalForm(A),u=j=>U.map(row=>row[j]),a=theta*Math.PI/180;
 // Column j of Q: cos θ u_j + sin θ u_{j+r} while j + r < n, else u_j; the columns stay orthonormal.
 const cols=Array.from({length:r},(_,j)=>j+r<n?u(j).map((x,i)=>Math.cos(a)*x+Math.sin(a)*u(j+r)[i]):u(j)),Q=F.tr(cols);
 const H=K.hermitianOfSkew(A),Kc=K.hermitianOfSkew(F.mul(F.mul(F.tr(Q),A),Q)),h=H.values.map(F.clean),k=Kc.values.map(F.clean);
 const numbers={n,r,m,theta};
 h.forEach((x,j)=>numbers['h'+j]=x);k.forEach((x,j)=>numbers['k'+j]=x);
 numbers.minGap=F.clean(Math.min(...k.map((x,j)=>h[j]-x)));
 let agree=0;while(agree<r&&Math.abs(h[agree]-k[agree])<1e-9)agree++;
 numbers.agree=agree;numbers.topAgree=agree>=m?1:0;
 // How far H's top m eigenvectors are from the span of Q's columns (a complex vector x + iy against the real span):
 // the equality case says they lie in it. Measured only when H's m-th value is apart from the next.
 const Pq=v=>{const w=v.slice();cols.forEach(c=>{const d=K.dot(w,c);for(let i=0;i<n;i++)w[i]-=d*c[i];});return w;};
 const apart=m>=n||h[m-1]-h[m]>1e-9;
 numbers.outside=apart?F.clean(Math.max(...H.vectors.slice(0,2*m).map(v=>Math.hypot(...Pq(v.re),...Pq(v.im))))):-1;
 return {numbers,h,k,exact:{}};
}
function height(){return 410;}
function draw(o){
 const N=o.numbers,{text,short}=D,top=Math.max(1e-9,...o.h.map(Math.abs))*1.08,X0=150,X1=615,xs=v=>(X0+X1)/2+(X1-X0)/2*v/top,YH=130,YK=290;
 let s='<g data-layout="interlace-v1">'+text(20,25,'Interlacing: the compression K = Qᴴ(iA)Q against H = iA','cp-figure-heading','','geometry-heading');
 const line=(y,lab,sub,grp)=>'<g data-geometry-group="'+grp+'"><path d="M'+X0+' '+y+'H'+X1+'" class="cp-axis"/>'+text(20,y-4,lab,'cp-label')+text(20,y+16,sub,'cp-tick','style="text-anchor:start"')+'</g>';
 s+=line(YH,'H = iA','n = '+N.n+', largest first','H')+line(YK,'K = Qᴴ H Q',N.r+' columns, θ = '+short(N.theta)+'°','K');
 s+=text(xs(0),YK+70,'0','cp-tick','style="text-anchor:middle"')+'<path d="M'+xs(0)+' '+(YH+8)+'V'+(YK+56)+'" style="stroke:var(--zero);stroke-dasharray:2 4"/>';
 s+='<g data-geometry-group="links">';
 o.k.forEach((x,j)=>{const col=j<N.m?'var(--value)':'var(--zero)';
  s+='<path d="M'+xs(o.h[j])+' '+YH+'L'+xs(x)+' '+YK+'" style="stroke:'+col+';stroke-width:'+(j<N.m?2.4:1.4)+'"><desc>Index '+j+': '+V.escape(short(x))+' ≤ '+V.escape(short(o.h[j]))+'</desc></path>';});
 s+='</g>';
 // H's dots carry their index above; repeated values fan out so each index stays readable.
 const seen={};o.h.forEach((x,j)=>{const key=x.toFixed(6),nth=seen[key]=(seen[key]||0)+1;
  s+='<g data-series="h'+j+'"><circle data-bar="h'+j+'" data-number="'+x+'" cx="'+xs(x)+'" cy="'+YH+'" r="6" style="fill:var(--reference);stroke:var(--surface);stroke-width:2"><desc>H, index '+j+' ≈ '+V.escape(short(x))+'</desc></circle>'
   +text(xs(x),YH-12-14*(nth-1),String(j),'cp-tick','style="text-anchor:middle"')+'</g>';});
 const seenK={};o.k.forEach((x,j)=>{const key=x.toFixed(6),nth=seenK[key]=(seenK[key]||0)+1;
  s+='<g data-series="k'+j+'"><circle data-bar="k'+j+'" data-number="'+x+'" cx="'+xs(x)+'" cy="'+YK+'" r="6" style="fill:var(--value);stroke:var(--surface);stroke-width:2"><desc>K, index '+j+' ≈ '+V.escape(short(x))+'</desc></circle>'
   +text(xs(x),YK+20+14*(nth-1),String(j),'cp-tick','style="text-anchor:middle"')+'</g>';});
 s+=text(20,392,'Top '+N.m+' compared: '+(N.topAgree?'all equal':'not all equal')+(N.outside>=0?' · H’s top '+N.m+' eigenvectors: '+(N.outside<1e-9?'inside Q’s span':'≈ '+short(N.outside)+' outside Q’s span'):''),'cp-label','','bars-heading');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('Smallest H value − K value, index by index','≈ '+sh(N.minGap))+row('Leading indices where they agree',String(N.agree))
  +row('H’s top '+N.m+' eigenvectors outside Q’s span',N.outside<0?'not measured: a tie at '+N.m:'≈ '+sh(N.outside))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneInterlace=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
