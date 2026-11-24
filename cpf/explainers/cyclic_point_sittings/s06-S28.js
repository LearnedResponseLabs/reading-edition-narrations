/* A unit line, its complement, and scaling a wedge. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual;
const initial=()=>({angle:.2,amplitude:1.2,length:1.5});
const sliders=[['angle','Direction of u / π',0,2,'any'],['amplitude','Residual form scale a',0,2,'any'],['length','‖η‖ · line length',.1,2,'any']];
function update(p,key,value){p[key]=value;}
function calculate(p){
 const {angle,amplitude:a,length:L}=p;if(!Object.values(p).every(Number.isFinite)||angle<0||angle>2||a<0||a>2||L<.1||L>2)throw Error('Choose an admitted line and residual form.');
 const c=Math.cos(Math.PI*angle),s=Math.sin(Math.PI*angle),numbers={...p,alphaX:-a*s,alphaY:a*c,perpComass:a,unitWedge:a,scaledWedge:L*a,etaNorm:L};
 const geometry=[{type:'line',x1:100,y1:120,x2:100+45*c,y2:120-45*s,label:'Unit vector u'},{type:'line',x1:320,y1:120,x2:320+45*L*c,y2:120-45*L*s,label:'η = length times u'},{type:'line',x1:530,y1:120,x2:530-45*a*s,y2:120-45*a*c,label:'α = a times the perpendicular unit covector'}];
 return {numbers,geometry,bars:[{key:'perpComass',label:'‖α‖*'},{key:'unitWedge',reference:'perpComass',label:'‖u*∧α‖*'},{key:'scaledWedge',label:'‖η∧α‖*'}],metrics:[['perpComass','Comass of α on u⊥'],['unitWedge','Comass after wedging with unit u'],['scaledWedge','Comass after wedging with η'],['etaNorm','‖η‖']],exact:{}};
}
const api={initial,sliders,update,calculate,draw:o=>V.labelledDraw(o,6),values:o=>V.values(o,true),height:V.labelledHeight};root.CyclicScene06=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
