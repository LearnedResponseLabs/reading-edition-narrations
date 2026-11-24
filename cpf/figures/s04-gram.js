/* The Gram matrix G = MᵀM of the sign kernel (M = A) or its compression (M = PAP), and the Rayleigh quotient
   vᵀGv/vᵀv of a unit vector v = cos φ · y + sin φ · x turned from the top span toward the rest of ℝⁿ.
   y is the cosine column of pair m, the lowest pair inside the span of the first m pairs; x is the cosine column of
   pair m + 1, or a zero mode when there is no further pair. Every number is computed from G itself. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const initial=()=>({n:4,mode:0,m:1,phi:0});
const sliders=[['n','n · dimension',3,8,1],['mode','Kernel · 0 = ℝⁿ, 1 = η⊥',0,1,1],['m','m · pairs in the span',1,4,1],['phi','φ · degrees from y toward x',0,90,'any']];
const pairsOf=(n,mode)=>Math.floor((n-mode)/2);
// m follows n and the kernel down to the number of pairs; the drive refuses a requested m that would move.
function update(p,key,value){p[key]=value;p.m=Math.max(1,Math.min(p.m,pairsOf(p.n,p.mode)));}
const ranges=p=>({m:pairsOf(p.n,p.mode)});
function calculate({n,mode,m,phi}){
 const P=pairsOf(n,mode);
 if(!Number.isInteger(n)||n<3||n>8||![0,1].includes(mode)||!Number.isInteger(m)||m<1||m>P||!Number.isFinite(phi)||phi<0||phi>90)
  throw Error('Choose n from 3 to 8, a kernel, m from 1 to the number of pairs, and φ from 0 to 90 degrees.');
 const M=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>(i<j?1:i>j?-1:0)+(mode?2*(i-j)/n:0)));
 const G=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>M.reduce((s,row)=>s+row[i]*row[j],0)));
 // Rounding below 1e-12 is shown as the zero it is (a zero mode's quotient).
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),quad=v=>dot(v,G.map(row=>dot(row,v))),rq=v=>{const q=quad(v)/dot(v,v);return Math.abs(q)<1e-12?0:q;};
 const column=r=>{const f=mode?r+1:r+.5;return Array.from({length:n},(_,j)=>Math.sqrt(2/n)*Math.cos(2*Math.PI*f*j/n));};
 const numbers={n,mode,m,phi,pairs:P,outside:n-2*m};
 for(let r=0;r<P;r++)numbers['sq'+r]=rq(column(r));
 const y=column(m-1);
 // The zero modes: η for the compressed kernel, the alternating vector for A at odd n.
 const x=m<P?column(m):mode?Array(n).fill(1/Math.sqrt(n)):n%2?Array.from({length:n},(_,j)=>(j%2?-1:1)/Math.sqrt(n)):null;
 const at=deg=>{const a=deg*Math.PI/180;return x?y.map((t,j)=>Math.cos(a)*t+Math.sin(a)*x[j]):y.slice();};
 const v=at(phi);
 numbers.quotient=rq(v);numbers.insideHigh=numbers.sq0;numbers.insideLow=numbers['sq'+(m-1)];
 if(x){numbers.outsideHigh=rq(x);numbers.outsideLow=n>2*P?0:numbers['sq'+(P-1)];}
 const curve=Array.from({length:46},(_,i)=>[2*i,rq(at(2*i))]);
 return {numbers,vector:v,curve,inside:y,outsideVector:x,exact:{}};
}
const short=x=>Number(x.toPrecision(4)).toString().replace('-','−');
const text=(id,x,y,s,cls='cp-label',extra='')=>'<text'+(id?' id="'+id+'"':'')+' x="'+x+'" y="'+y+'" class="'+cls+'" '+extra+'>'+V.escape(s)+'</text>';
function height(){return 410;}
function draw(o){
 const N=o.numbers,n=N.n;let s='<g data-layout="gram-v1">';
 s+=V.info(text('geometry-heading',20,25,'Rayleigh quotient of v = cos φ · y + sin φ · x','cp-figure-heading'),'φ = 0: v = y, the lowest pair inside the span.'+(o.outsideVector?(N.m<N.pairs?' φ = 90: v = x, the next pair, outside it.':' φ = 90: v = x, a zero mode, outside it.'):''));
 if(!o.outsideVector)s+=text(null,20,250,'No nonzero vector is outside the span','cp-label');  // why the curve is missing: state, so shown
 // Left: v's entries as stems around a zero line.
 const L=34,R=286,base=125,amp=58,big=Math.max(...o.vector.map(Math.abs),1e-9),step=(R-L)/(n-1);
 s+=text('vector-key',20,52,'Entries of v, 1 to n','cp-label');
 s+='<g data-geometry-group="vector"><path d="M'+(L-12)+' '+base+'H'+(R+12)+'" class="cp-axis"/>';
 o.vector.forEach((t,j)=>{const X=L+j*step,Y=base-amp*t/big;
  s+='<path d="M'+X+' '+base+'V'+Y+'" style="stroke:var(--ink);stroke-width:2.4"/><circle cx="'+X+'" cy="'+Y+'" r="5" style="fill:var(--ink)"><desc>Entry '+(j+1)+' of v ≈ '+V.escape(short(t))+'</desc></circle>';
  s+=text(null,X,base+amp+22,String(j+1),'cp-tick','style="text-anchor:middle"');});
 s+='</g>';
 s+=text(null,20,302,'Inside the span: '+(2*N.m)+' dimensions · outside: '+N.outside,'cp-label');
 // Right: quotient against φ, over the band of inside quotients and the band of outside ones.
 const X0=360,X1=620,Y0=360,Y1=70,top=Math.min(N.insideHigh,1.6*N.insideLow)*1.12,ys=q=>Y0-(Y0-Y1)*Math.min(q,top)/top,xs=d=>X0+(X1-X0)*d/90;
 s+=text('bars-heading',340,52,'Quotient as φ turns','cp-figure-heading');
 // A band too thin for its name carries it just above. The inside band is named at the right and the outside band at
 // the left, away from the curve, which starts high on the left and ends low on the right.
 const band=(group,lo,hi,colour,label,more,left)=>'<g data-geometry-group="'+group+'"><rect x="'+X0+'" y="'+ys(hi)+'" width="'+(X1-X0)+'" height="'+Math.max(2,ys(lo)-ys(hi))+'" style="fill:var('+colour+');fill-opacity:.18;stroke:var('+colour+');stroke-width:1"/>'+text(null,left?X0+6:X1-6,ys(lo)-ys(hi)>24?ys(hi)+16:ys(hi)-7,label,'cp-label','style="text-anchor:'+(left?'start':'end')+'"')+(more||'')+'</g>';
 s+=band('inside',N.insideLow,N.insideHigh,'--value','inside quotients',N.insideHigh>top?text(null,X1-6,ys(top)+34,'up to '+short(N.insideHigh),'cp-tick'):'');
 if(o.outsideVector)s+=band('outside',N.outsideLow,N.outsideHigh,'--reference','outside quotients','',true);
 s+='<g data-numeric-axis="vertical"><path d="M'+X0+' '+Y1+'V'+Y0+'H'+X1+'" class="cp-axis"/>'+text(null,X0-6,Y0+4,'0','cp-tick');
 // Tick values at the band edges, each dropped when it would overprint one already placed.
 const placed=[Y0];for(const q of [N.insideLow,o.outsideVector?N.outsideHigh:null])if(q!==null&&!placed.some(Y=>Math.abs(Y-ys(q))<14)){placed.push(ys(q));s+=text(null,X0-6,ys(q)+4,short(q),'cp-tick');}
 s+=text(null,X0,Y0+20,'0','cp-tick','style="text-anchor:middle"')+text(null,X1,Y0+20,'90','cp-tick','style="text-anchor:middle"')+text(null,(X0+X1)/2,Y0+20,'φ in degrees','cp-tick','style="text-anchor:middle"')+'</g>';
 if(o.outsideVector)s+='<g data-geometry-group="curve"><path d="M'+o.curve.map(([d,q])=>xs(d).toFixed(1)+' '+ys(q).toFixed(1)).join('L')+'" style="fill:none;stroke:var(--ink);stroke-width:2"/></g>';
 // Near φ = 90 the curve runs flat at the dot's height, so the value sits higher there.
 s+='<g data-series="quotient"><circle data-bar="quotient" data-number="'+N.quotient+'" cx="'+xs(N.phi)+'" cy="'+ys(N.quotient)+'" r="7" style="fill:var(--ink);stroke:var(--surface);stroke-width:2"><desc>Quotient of v ≈ '+V.escape(short(N.quotient))+'</desc></circle>'
  +text(null,Math.min(xs(N.phi)+12,X1-40),ys(N.quotient)-(N.phi>45?24:12),short(N.quotient),'cp-bar-number')+'</g>';
 return s+'</g>';
}
function values(o){
 const N=o.numbers,row=(l,v)=>'<div><dt>'+V.escape(l)+'</dt><dd>'+V.escape(v)+'</dd></div>';
 return '<dl>'+row('Quotient of v','≈ '+short(N.quotient))+row('Inside the span','≈ '+short(N.insideLow)+' to '+short(N.insideHigh))
  +row('Outside it',N.outside?'≈ '+short(N.outsideLow)+' to '+short(N.outsideHigh):'nothing nonzero')+row('φ','≈ '+short(N.phi)+'°')+'</dl><p class="cp-small">Floating-point values</p>';
}
const api={initial,sliders,update,ranges,calculate,draw,values,height};root.CyclicSceneGram=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
