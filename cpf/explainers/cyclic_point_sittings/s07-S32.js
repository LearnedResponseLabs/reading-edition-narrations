/* The even and odd comass products and their squared participation bounds. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual,C=typeof require==='function'?require('./core.js'):root.CyclicSittingCore;
const initial=()=>({n:6,m:1});
const sliders=[['n','n · dimension',3,8,1],['m','m · factors in each product',1,2,1]];
const ranges=p=>({m:Math.floor((p.n-1)/2)});
const witness=key=>key==='m'?{n:7,m:2}:initial();
function update(p,key,value){p[key]=value;p.m=Math.min(p.m,Math.floor((p.n-1)/2));}
function calculate({n,m}){
 if(!Number.isInteger(n)||n<3||n>8||!Number.isInteger(m)||m<1||2*m+1>n)throw Error('Keep both degrees within the dimension.');
 const numbers={n,m},geometry=[];let evenComass=1,oddComass=Math.sqrt(n);
 for(let r=1;r<=m;r++){
  const x=(2*r-1)*Math.PI/(2*n),y=r*Math.PI/n,e=Math.cos(x)/Math.sin(x),o=Math.cos(y)/Math.sin(y);numbers['evenFactor'+r]=e;numbers['oddFactor'+r]=o;evenComass*=e;oddComass*=o;
  geometry.push({type:'rect',x:80+160*(r-1),y:100-12*e,width:48,height:12*e,label:'Even cotangent factor '+r},{type:'rect',x:100+160*(r-1),y:205-12*o,width:48,height:12*o,label:'Odd cotangent factor '+r});
 }
 Object.assign(numbers,{evenComass,oddComass,evenSquare:evenComass**2,oddSquare:oddComass**2,evenBound:C.bound(2*m,n),oddBound:C.bound(2*m+1,n)});
 const exact={};const e=C.exactBound(2*m,n),o=C.exactBound(2*m+1,n);if(e)exact.evenBound=e;if(o)exact.oddBound=o;if(n===3&&m===1)exact.evenComass='√3';
 return {numbers,geometry,bars:[{key:'evenComass',label:'‖Φ₂ₘ‖*'},{key:'oddComass',label:'‖Φ₂ₘ₊₁‖*'},{key:'evenSquare',reference:'evenBound',label:'Even square'},{key:'oddSquare',reference:'oddBound',label:'Odd square'}],metrics:[['evenComass','Even comass · k = 2m'],['oddComass','Odd comass · k = 2m + 1'],['evenBound','Even participation bound'],['oddBound','Odd participation bound']],exact};
}
const api={witness,initial,sliders,ranges,update,calculate,draw:o=>V.labelledDraw(o,7),values:o=>V.values(o,true),height:o=>V.labelledHeight(o)+20};root.CyclicScene07=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
