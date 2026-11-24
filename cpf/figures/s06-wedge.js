/* Wedging with a line (S29, S30, H4, INT8): in five coordinates, an orthonormal basis u, x₁, y₁, x₂, y₂ (the identity
   turned by φ, skew.js); α the two-form σ₁ x₁∧y₁ + σ₂ x₂∧y₂ on u⊥, as powerForm of its skew matrix with m = 1; its
   comass on u⊥ is c = σ₁ (sitting 5, m = 1); η = L·u. The unit 3-plane Z has rows q₁ = cos t·u + sin t·w with
   w = −sin θ·x₁ + cos θ·x₂, q₂ = cos θ·x₁ + sin θ·x₂ and q₃ = cos θ·y₁ + sin θ·y₂: t tilts the line part away from u,
   θ turns the plane in u⊥ off the top pair. Every value is formEval of wedgeOne η α (forms.js) on Z. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const D=typeof require==='function'?require('./figdraw.js'):root.CyclicFigDraw;
const W=typeof require==='function'?require('./forms.js'):root.CyclicForms;
const initial=()=>({s1:1.5,s2:.5,phi:20,t:0,theta:0,L:1});
const sliders=[['s1','σ₁ · top pair value of α',0,2,'any'],['s2','σ₂ · second pair value (at most σ₁)',0,2,'any'],['phi','φ · degrees the basis turns',0,90,'any'],
 ['t','t · degrees the line part tilts from u',0,90,'any'],['theta','θ · degrees the plane turns in u⊥',0,90,'any'],['L','L · length of η = L·u',.1,2,'any']];
function update(p,key,value){p[key]=value;if(key==='s1'&&p.s2>p.s1)p.s2=p.s1;if(key==='s2'&&p.s2>p.s1)p.s2=p.s1;}
const lin=(a,x,b,y)=>x.map((v,i)=>a*v+b*y[i]);
function setup({s1,s2,phi,L}){
 const [u,x1,y1,x2,y2]=K.turned(5,phi*Math.PI/180),outer=(a,b)=>a.map(p=>b.map(q=>p*q));
 const Aw=outer(x1,y1).map((r,i)=>r.map((v,j)=>s1*(v-outer(y1,x1)[i][j])+s2*(outer(x2,y2)[i][j]-outer(y2,x2)[i][j])));
 const alpha=W.powerForm(Aw,1),eta=u.map(v=>L*v);return {u,x1,y1,x2,y2,alpha,eta,wedge:W.wedgeOne(eta,alpha)};
}
function plane(b,t,theta){const T=t*Math.PI/180,H=theta*Math.PI/180,c=Math.cos(H),s=Math.sin(H),w=lin(-s,b.x1,c,b.x2);
 return [lin(Math.cos(T),b.u,Math.sin(T),w),lin(c,b.x1,s,b.x2),lin(c,b.y1,s,b.y2)];}
const perVol=(b,Z)=>{const g=W.gram(Z);return g>1e-12?W.formEval(b.wedge,Z)/Math.sqrt(g):0;};
function calculate(p){
 const {s1,s2,phi,t,theta,L}=p;
 if(![s1,s2,phi,t,theta,L].every(Number.isFinite)||s1<0||s1>2||s2<0||s2>s1||phi<0||phi>90||t<0||t>90||theta<0||theta>90||L<.1||L>2)
  throw Error('Choose σ₁ from 0 to 2, σ₂ from 0 to σ₁, φ, t and θ from 0 to 90 degrees, and L from 0.1 to 2.');
 const b=setup(p),Z=plane(b,t,theta),P=W.perpProj(b.u),c=s1;
 const tests=[Z.slice(0,2),Z.slice(1),[b.u,b.x1],[Z[0],b.y2]];
 const numbers={s1,s2,phi,t,theta,L,c,etaNorm:L,bound:L*c,value:F.clean(W.formEval(b.wedge,Z)),gram:F.clean(W.gram(Z)),
  uq1:F.clean(K.dot(b.u,Z[0])),alphaPart:F.clean(W.formEval(b.alpha,Z.slice(1))),alphaTop:F.clean(W.formEval(b.alpha,[b.x1,b.y1])),
  onPerp:Math.max(...tests.map(T=>Math.abs(W.formEval(b.alpha,T)-W.formEval(b.alpha,F.mul(T,P))))),alphaZero:s1===0?1:0};
 numbers.perVol=numbers.gram>1e-12?numbers.value/Math.sqrt(numbers.gram):0;
 numbers.gap=F.clean(numbers.bound-Math.abs(numbers.perVol));
 numbers.attains=numbers.gram>1e-12&&Math.abs(numbers.value**2-numbers.bound**2*numbers.gram)<1e-9?1:0;
 b.u.forEach((v,j)=>{numbers['u'+j]=F.clean(v);});
 const grid=Array.from({length:46},(_,i)=>2*i);
 return {numbers,tilt:grid.map(a=>[a,perVol(b,plane(b,a,theta))]),turn:grid.map(a=>[a,perVol(b,plane(b,t,a))]),exact:{}};
}
function height(){return 420;}
function draw(o){
 const N=o.numbers,{text,short}=D,top=Math.max(1e-9,N.bound,...o.tilt.map(q=>q[1]),...o.turn.map(q=>q[1]))*1.18;
 let s='<g data-layout="wedge-v1">'+text(20,25,'Wedging with a line: η ∧ α on a unit 3-plane','cp-figure-heading','','geometry-heading');
 const plot=(group,pts,x0,title,dotKey,at)=>{const x1=x0+235,yb=236,yt=92,X=a=>x0+(x1-x0)*a/90,Y=v=>yb-(yb-yt)*v/top;
  let g='<g data-geometry-group="'+group+'">'+text(x0-8,62,title,'cp-label');
  g+='<path d="M'+x0+' '+yb+'H'+x1+'M'+x0+' '+yb+'V'+(yt-8)+'" class="cp-axis"/>';
  [0,45,90].forEach(a=>{g+=text(X(a),yb+18,a+'°','cp-tick','style="text-anchor:middle"');});
  g+='<path d="M'+x0+' '+Y(N.bound)+'H'+x1+'" style="stroke:var(--reference);stroke-width:2;stroke-dasharray:6 4"><desc>‖η‖·c ≈ '+V.escape(short(N.bound))+'</desc></path>'+text(x1+4,Y(N.bound)+4,'‖η‖c','cp-tick');
  g+='<path d="'+pts.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')+'" style="fill:none;stroke:var(--value);stroke-width:2.4"/>';
  const v=N.perVol;g+='<circle data-bar="'+dotKey+'" data-number="'+v+'" cx="'+X(at)+'" cy="'+Y(v)+'" r="6" style="fill:var(--value);stroke:var(--surface,#fff);stroke-width:2"><desc>This plane ≈ '+V.escape(short(v))+'</desc></circle>';
  return g+'</g>';};
 s+=plot('tilt',o.tilt,52,'Tilt the line part away from u (t)','tiltDot',N.t);
 s+=plot('turn',o.turn,350,'Turn the plane in u⊥ off the top pair (θ)','turnDot',N.theta);
 const YB=392,amp=80,bw=50,sc=Math.max(1e-9,N.bound,Math.abs(N.value)),y=v=>YB-amp*v/sc;
 s+=text(20,290,'On this plane','cp-figure-heading','','bars-heading')+'<g data-geometry-group="bars"><path d="M28 '+YB+'H'+(140+bw)+'" class="cp-axis"/>';
 const bar=(key,x,v,l,cls)=>'<g data-series="'+key+'"><rect data-bar="'+key+'" data-number="'+v+'" x="'+x+'" y="'+Math.min(y(v),YB)+'" width="'+bw+'" height="'+Math.max(v===0?0:1.5,Math.abs(y(v)-YB))+'" style="fill:var('+cls+')"><desc>'+V.escape(l)+' ≈ '+V.escape(short(v))+'</desc></rect>'
  +text(x+bw/2,v>=0?y(v)-7:y(v)+16,short(v),'cp-bar-number','style="text-anchor:middle"')+text(x+bw/2,YB+20,l,'cp-tick','style="text-anchor:middle"')+'</g>';
 s+=bar('value',40,N.value,'η ∧ α on Z','--value')+bar('bound',130,N.bound,'‖η‖·c','--reference')+'</g>';
 s+=text(250,318,'⟨u, q₁⟩ = cos t ≈ '+short(N.uq1),'cp-label');
 s+=text(250,344,'α on q₂, q₃ ≈ '+short(N.alphaPart)+' · comass of α on u⊥: c = σ₁ = '+short(N.c),'cp-label');
 s+=text(250,370,N.attains?'This plane attains ‖η‖·c':'Below ‖η‖·c by '+short(N.gap),'cp-label');
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>',sh=D.short;
 return '<dl>'+row('η ∧ α on the unit plane Z','≈ '+sh(N.value))+row('‖η‖ times c','≈ '+sh(N.bound))+row('α on q₂, q₃','≈ '+sh(N.alphaPart))
  +row('Largest change of α under perpProj u','≈ '+sh(N.onPerp))+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,calculate,draw,values,height};root.CyclicSceneWedge=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
