/* A unit plane in R3 and its value under the all-ones two-form. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual;
const initial=()=>({angle:.1});
const sliders=[['angle','Plane angle / π',0,.5,'any']];
function update(p,key,value){p[key]=value;}
function calculate({angle}){
 if(!Number.isFinite(angle)||angle<0||angle>.5)throw Error('Choose an angle from 0 to π/2.');
 const a=Math.PI*angle,c=Math.cos(a),s=Math.sin(a),phi=Math.sqrt(3)*c;
 const numbers={angle,phi,gram:1,part:phi*phi,comassSquared:3};
 const geometry=[{type:'line',x1:320,y1:135,x2:400,y2:135,label:'Equality plane normal'},{type:'line',x1:320,y1:135,x2:320+80*c,y2:135-80*s,label:'Moving plane normal'}];
 return {numbers,geometry,bars:[{key:'part',label:'Part±'},{key:'comassSquared',label:'‖Φ₂‖*²'}],metrics:[['part','Signed participation Part±'],['comassSquared','Squared comass of Φ₂ on ℝ³'],['phi','Φ₂ on the unit plane'],['gram','Gram determinant']],exact:{comassSquared:'3',...(angle===0?{part:'3'}:{})}};
}
const api={initial,sliders,update,calculate,draw:o=>V.labelledDraw(o,3),values:o=>V.values(o,true),height:V.labelledHeight};root.CyclicScene03=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
