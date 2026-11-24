/* The regular minors under the signed cyclic shift. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual;
const C=typeof require==='function'?require('./core.js'):root.CyclicSittingCore;
const initial=()=>({n:4,k:2,shift:0});
const sliders=[['n','n · columns',3,8,1],['k','k · rows',1,4,1],['shift','Twisted shifts',0,3,1]];
function ranges(p){return {k:p.n,shift:p.n-1};}
function update(p,key,value){p[key]=value;p.k=Math.min(p.k,p.n);p.shift=Math.min(p.shift,p.n-1);}
function shiftedEntry(a,j,n,k,shift){const jj=(j+shift)%n,sign=(j+shift>=n?(-1)**(k-1):1),theta=2*Math.PI*jj/n;return sign*(k%2===0?(a%2===0?Math.cos:Math.sin)((Math.floor(a/2)+.5)*theta):a===0?1:(a%2===1?Math.cos:Math.sin)((Math.floor((a-1)/2)+1)*theta));}
function shiftedMinor(I,n,k,shift){const shifted=I.map(j=>(j+shift)%n),wraps=I.filter(j=>j+shift>=n).length;let inversions=0;for(let a=0;a<k;a++)for(let b=a+1;b<k;b++)if(shifted[a]>shifted[b])inversions++;return (-1)**(wraps*(k-1)+inversions)*C.regularMinor(shifted.slice().sort((a,b)=>a-b),n,k);}
function calculate(p){
 const {n,k,shift}=p;if(!Number.isInteger(n)||n<3||n>8||!Number.isInteger(k)||k<1||k>n||!Number.isInteger(shift)||shift<0||shift>=n)throw Error('Choose an admitted column count, rank and shift.');
 const numbers={n,k,shift},geometry=[],bars=[];
 for(let j=0;j<n;j++){
  const a=2*Math.PI*(j+shift)/n;
  if(k===2){const x=shiftedEntry(0,j,n,k,shift),y=shiftedEntry(1,j,n,k,shift);geometry.push({type:'line',x1:320,y1:135,x2:320+80*x,y2:135-80*y,label:'Column '+(j+1)});}
  else geometry.push({type:'circle',cx:320+85*Math.cos(a),cy:120-85*Math.sin(a),r:5,label:'Angle of column '+(j+1)});
 }
 for(const I of C.choose(n,k)){const key='d'+I.join('_'),ref='r'+I.join('_');numbers[key]=shiftedMinor(I,n,k,shift);numbers[ref]=C.regularMinor(I,n,k);bars.push({key,reference:ref,label:'Δ'+I.map(j=>j+1).join('')});}
 numbers.minimum=Math.min(...bars.map(b=>numbers[b.key]));numbers.maximum=Math.max(...bars.map(b=>numbers[b.key]));numbers.part=C.part(bars.map(b=>numbers[b.key]));
 const exact={};if(k===2&&n===3){exact.minimum='sin(π/3) = √3/2';exact.maximum='sin(π/3) = √3/2';}
 return {numbers,geometry,bars,metrics:[['minimum','Smallest minor'],['maximum','Largest minor'],['part','Part'],['shift','Twisted shifts']],exact};
}
const witness=()=>({n:4,k:2,shift:1});
const api={witness,initial,sliders,ranges,update,shiftedEntry,shiftedMinor,calculate,draw:o=>V.labelledDraw(o,2),values:o=>V.values(o,true),height:V.labelledHeight};root.CyclicScene02=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
