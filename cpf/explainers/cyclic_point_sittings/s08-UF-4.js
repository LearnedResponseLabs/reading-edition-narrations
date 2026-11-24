/* An abstract concentration model beside the shares of a positive plane. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual,C=typeof require==='function'?require('./core.js'):root.CyclicSittingCore;
const initial=()=>({n:4,t:.3,share:1});
const sliders=[['n','n · columns of the plane',3,8,1],['t','t · plane deformation',-1,1,.01],['share','First abstract weight · others are 1',.1,4,'any']];
function update(p,key,value){p[key]=value;}
function calculate({n,t,share}){
 if(!Number.isFinite(share)||share<.1||share>4)throw Error('Choose a positive abstract weight.');
 const plane=C.calculate({n,k:2,t}),N=plane.minors.length,raw=Array.from({length:N},(_,i)=>i===0?share:1),total=raw.reduce((a,b)=>a+b,0),mass=plane.minors.reduce((a,m)=>a+m.value,0);
 const abstract=raw.map(x=>x/total),weights=plane.minors.map(m=>m.value/mass);
 const numbers={n,t,share,N,abstractPart:1/abstract.reduce((s,w)=>s+w*w,0),planePart:1/weights.reduce((s,w)=>s+w*w,0),planeBound:plane.bound};
 const bars=[];
 abstract.forEach((w,i)=>{numbers['abstract'+i]=w;bars.push({key:'abstract'+i,label:'Share '+(i+1)});});
 weights.forEach((w,i)=>{numbers['plane'+i]=w;bars.push({key:'plane'+i,label:'w'+plane.minors[i].I.map(j=>j+1).join('')});});
 bars.push({key:'abstractPart',reference:'N',label:'Abstract count'},{key:'planePart',reference:'planeBound',label:'Plane Part'});
 return {numbers,geometry:[],bars,metrics:[['abstractPart','Abstract effective count · at most N'],['planePart','Part of the positive plane'],['planeBound','Cotangent bound · plane only'],['N','N · number of shares']],exact:{...(share===1?{abstractPart:String(N)}:{}),...(n===3&&t===0?{planePart:'3',planeBound:'3'}:{})}};
}
function height(o){return 410+Math.max(0,Math.ceil(o.numbers.N/7)-1)*100;}
function draw(o){
 const {numbers:q}=o,N=q.N,rows=Math.ceil(N/7),cols=Math.min(N,7),scale=Math.max(...o.bars.slice(0,2*N).map(b=>q[b.key]));
 const label=(id,x,y,s,cls='')=>'<text id="'+id+'" x="'+x+'" y="'+y+'" class="'+cls+'">'+V.escape(s)+'</text>';
 const short=x=>Number(x.toPrecision(4)).toString();
 let svg='';
 for(let side=0;side<2;side++){
  const x0=side*320+12,prefix=side?'plane':'abstract',caption=side?'Weights of a plane':'Abstract concentration model';
  svg+=label(prefix+'-heading',x0,27,caption,'cp-s8-heading');
  svg+=label(prefix+'-definition',x0,51,side?'w = Δ / ΣΔ · positive 2 × n matrix':'w = weight / Σweight · N shares','cp-s8-note');
  for(let row=0;row<rows;row++){
   const y=80+100*row,base=y+70,axis=prefix+'-axis-'+row;
   svg+='<g id="'+axis+'" data-numeric-axis="vertical" data-min="0" data-max="'+scale+'" aria-labelledby="'+prefix+'-definition"><path d="M'+(x0+36)+' '+(base-54)+'V'+base+'H'+(x0+290)+'" class="cp-axis" aria-labelledby="'+prefix+'-definition"/>'+label(axis+'-zero',x0+31,base+3,'0','cp-s8-tick')+label(axis+'-top',x0+31,base-50,short(scale),'cp-s8-tick')+'</g>';
  }
  for(let i=0;i<N;i++){
   const b=o.bars[side*N+i],key=b.key,id=key+'-label',cell=250/cols,x=x0+40+(i%cols)*cell,base=150+100*Math.floor(i/cols),h=54*q[key]/scale;
   svg+='<g data-series="'+key+'"><desc>'+V.escape(b.label)+' ≈ '+V.fmt(q[key])+' (floating point)</desc><rect data-value="'+key+'" data-bar="'+key+'" data-number="'+q[key]+'" data-axis="'+prefix+'-axis-'+Math.floor(i/cols)+'" x="'+x+'" y="'+(base-h)+'" width="'+(cell*.65)+'" height="'+h+'" class="cp-bar" aria-labelledby="'+id+'"/>'+(side?label(id,x+cell*.325,base+19,b.label,'cp-s8-subset'):'<text id="'+id+'" x="'+(x+cell*.325)+'" y="'+(base+19)+'" class="cp-s8-subset"><tspan x="'+(x+cell*.325)+'">Share </tspan><tspan x="'+(x+cell*.325)+'" dy="12">'+(i+1)+'</tspan></text>')+'</g>';
  }
  const b=o.bars[2*N+side],base=280+100*(rows-1),h=54*q[b.key]/q.N,r=54*q[b.reference]/q.N,id=prefix+'-count',value=prefix+'-count-value';
  svg+=label(id,x0,base-78,side?'Plane Part · cotangent outline':'Effective count · outline at N','cp-s8-note');
  svg+='<g data-series="'+b.key+'"><desc>'+V.escape(b.label)+' ≈ '+V.fmt(q[b.key])+' (floating point)</desc><rect data-reference="'+b.reference+'" x="'+(x0+85)+'" y="'+(base-r)+'" width="110" height="'+r+'" class="cp-outline" aria-labelledby="'+id+'"/><rect data-value="'+b.key+'" data-bar="'+b.key+'" data-number="'+q[b.key]+'" data-value-label="'+value+'" x="'+(x0+103)+'" y="'+(base-h)+'" width="74" height="'+h+'" class="cp-bar" aria-labelledby="'+id+'"/>'+label(value,x0+140,base+26,short(q[b.key]),'cp-s8-value')+'</g>';
  svg+=label(prefix+'-bound',x0,base+58,(side?'Cotangent bound ≈ ':'N = ')+short(q[b.reference]),'cp-s8-note');
 }
 svg+=label('s8-shares',12,height(o)-35,'Equal abstract shares reach N. Plane shares also obey the Plucker relations.','cp-s8-note');
 svg+=label('s8-family',12,height(o)-12,'Column j: exp(t(2j/(n − 1) − 1)) (cos(πj/n), sin(πj/n)), j = 0,…,n − 1.','cp-s8-note');
 return svg;
}
const api={initial,sliders,update,calculate,draw,values:o=>V.values(o,true),height};root.CyclicScene08=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
