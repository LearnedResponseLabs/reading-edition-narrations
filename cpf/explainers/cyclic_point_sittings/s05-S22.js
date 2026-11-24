/* A compressed skew form on a moving plane in four singular pairs. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual;
const initial=()=>({s0:3,s1:2,s2:1,s3:.5,m:2,angle:.1});
const sliders=[['s0','σ₁ · first pair',0,4,'any'],['s1','σ₂ · second pair',0,4,'any'],['s2','σ₃ · third pair',0,4,'any'],['s3','σ₄ · fourth pair',0,4,'any'],['m','m · selected pairs',1,3,1],['angle','Plane angle / π',0,.5,'any']];
function update(p,key,value){if(key[0]==='s'){const j=Number(key[1]);p[key]=Math.max(j<3?p['s'+(j+1)]:0,Math.min(j?p['s'+(j-1)]:4,value));}else p[key]=value;}
function calculate(p){
 const sig=[p.s0,p.s1,p.s2,p.s3],{m,angle}=p;if(sig.some((s,j)=>!Number.isFinite(s)||s<0||s>4||(j&&s>sig[j-1]))||![1,2,3].includes(m)||angle<0||angle>.5)throw Error('Keep the pair-values in decreasing order and choose an admitted plane.');
 const a=Math.PI*angle,c=Math.cos(a),s=Math.sin(a),prefix=sig.slice(0,m-1).reduce((a,b)=>a*b,1),product=prefix*sig[m-1],evaluation=prefix*(sig[m-1]*c*c+sig[m]*s*s);
 const numbers={...p,product,evaluation,gap:product-evaluation,cutoff:sig[m-1]-sig[m]},geometry=[];
 for(let j=0;j<4;j++)geometry.push({type:'rect',x:290+75*j,y:160-30*sig[j],width:42,height:30*sig[j],opacity:j<m?.9:.3,label:'Singular pair '+(j+1)});
 geometry.push({type:'line',x1:70,y1:140,x2:70+65*c,y2:140-65*s,label:'Turn of the last selected x vector'},{type:'line',x1:170,y1:140,x2:170+65*c,y2:140-65*s,label:'Turn of the last selected y vector'});
 return {numbers,geometry,bars:[...sig.map((_,j)=>({key:'s'+j,label:'σ'+(j+1)})),{key:'evaluation',label:'|Θᵐ/m!|'}, {key:'product',label:'Top product'}],metrics:[['evaluation','Value on the moving unit plane'],['product','Comass · top m pair-values'],['gap','Comass minus value'],['cutoff','Gap after the last selected pair']],exact:{}};
}
const witness=key=>({...initial(),m:key==='s3'?3:2});
const api={witness,initial,sliders,update,calculate,draw:o=>V.labelledDraw(o,5),values:o=>V.values(o,true),height:V.labelledHeight};root.CyclicScene05=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
