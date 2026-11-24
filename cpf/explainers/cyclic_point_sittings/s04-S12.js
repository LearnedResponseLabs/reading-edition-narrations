/* The full and compressed sign kernels, with one value per singular pair. */
(function(root){
'use strict';
const V=typeof require==='function'?require('./visual.js'):root.CyclicVisual;
const initial=()=>({n:4,mode:0});
const sliders=[['n','n · dimension',2,8,1],['mode','Kernel · 0 = ℝⁿ, 1 = η⊥',0,1,1]];
function update(p,key,value){p[key]=value;}
function calculate({n,mode}){
 if(!Number.isInteger(n)||n<2||n>8||![0,1].includes(mode))throw Error('Choose a dimension and a kernel.');
 const numbers={n,mode},geometry=[],bars=[],matrix=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>(i<j?1:i>j?-1:0)+(mode?2*(i-j)/n:0)));
 const cell=180/n;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=matrix[i][j];numbers['a'+i+'_'+j]=v;geometry.push({type:'rect',x:230+j*cell,y:25+i*cell,width:cell-1,height:cell-1,opacity:.12+.78*Math.abs(v),label:'Kernel entry '+(i+1)+','+(j+1)+' ≈ '+V.fmt(v)});}
 const pairs=Math.floor((n-mode)/2);
 for(let r=0;r<pairs;r++){
  const frequency=mode?r+1:r+.5,cos=Array.from({length:n},(_,j)=>Math.sqrt(2/n)*Math.cos(2*Math.PI*frequency*j/n)),sin=Array.from({length:n},(_,j)=>Math.sqrt(2/n)*Math.sin(2*Math.PI*frequency*j/n));
  let sigma=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++)sigma+=cos[i]*matrix[i][j]*sin[j];
  const angle=mode?(r+1)*Math.PI/n:(2*r+1)*Math.PI/(2*n);
  numbers['sigma'+r]=sigma;numbers['cot'+r]=Math.cos(angle)/Math.sin(angle);bars.push({key:'sigma'+r,reference:'cot'+r,label:(mode?'μ':'λ')+(r+1)});
 }
 numbers.pairs=pairs;numbers.largest=pairs?numbers.sigma0:0;numbers.zeros=n-2*pairs;
 const exact=(n===2&&mode===0)||(n===4&&mode===1)?{largest:'1'}:{};
 return {numbers,geometry,bars,metrics:[['largest','Largest singular pair-value'],['pairs','Number of singular pairs'],['zeros','Zero modes in the displayed matrix'],['mode','Kernel · 0 = ℝⁿ, 1 = η⊥']],exact};
}
const api={initial,sliders,update,calculate,draw:o=>V.labelledDraw(o,4),values:o=>V.values(o,true),height:V.labelledHeight};root.CyclicScene04=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
