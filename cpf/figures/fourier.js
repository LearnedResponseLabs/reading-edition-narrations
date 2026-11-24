/* The sign matrix, its compression and the Fourier frames, built as the Lean defines them (CyclicPoint.signMatrix,
   Layer3.compressed, Layer6.evenFourier and oddFourier, Layer3.lineFrame, Layer3.pairBlock), with the little linear
   algebra the figures need. Indices are from 0, as in the Lean. */
(function(root){
'use strict';
const sign=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i<j?1:i>j?-1:0));
const mul=(X,Y)=>X.map(row=>Y[0].map((_,j)=>row.reduce((s,x,k)=>s+x*Y[k][j],0)));
const tr=X=>X[0].map((_,j)=>X.map(row=>row[j]));
// P = I − ηηᵀ/n projects away from η = (1, …, 1); compressed = P A P.
const projection=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>(i===j?1:0)-1/n));
const compressed=n=>{const P=projection(n);return mul(mul(P,sign(n)),P);};
const wave=(n,c,f)=>Array.from({length:n},(_,j)=>Math.sqrt(2/n)*(c%2===0?Math.cos:Math.sin)(f*2*Math.PI*j/n));
const alternating=n=>Array.from({length:n},(_,j)=>(j%2?-1:1)/Math.sqrt(n));
// Columns 2a, 2a+1: cos, sin of (a + 1/2)θ_j; for odd n the last column is the zero mode.
function evenFourier(n){const cols=Array.from({length:n},(_,c)=>n%2===1&&c+1===n?alternating(n):wave(n,c,Math.floor(c/2)+.5));return tr(cols);}
// Columns 2a, 2a+1: cos, sin of (a + 1)θ_j; for even n the last column is the zero mode.
function oddFourier(n){const cols=Array.from({length:n-1},(_,c)=>n%2===0&&c+2===n?alternating(n):wave(n,c,Math.floor(c/2)+1));return n>1?tr(cols):Array.from({length:n},()=>[]);}
// η/√n in front of Q's columns.
const lineFrame=(n,Q)=>Q.map(row=>[1/Math.sqrt(n),...row]);
const firstColumns=(Q,k)=>Q.map(row=>row.slice(0,k));
const cot=x=>Math.cos(x)/Math.sin(x);
const evenPairs=n=>a=>cot((2*a+1)*Math.PI/(2*n)),oddPairs=n=>a=>cot((a+1)*Math.PI/n);
function pairBlock(k,sigma){return Array.from({length:k},(_,i)=>Array.from({length:k},(_,j)=>i%2===0&&i+1===j?sigma(i/2):j%2===0&&j+1===i?-sigma(j/2):0));}
// Determinant by elimination with partial pivoting.
function det(X){const M=X.map(r=>r.slice()),k=M.length;let d=1;
 for(let c=0;c<k;c++){let p=c;for(let r=c+1;r<k;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  if(Math.abs(M[p][c])<1e-300)return 0;if(p!==c){[M[p],M[c]]=[M[c],M[p]];d=-d;}d*=M[c][c];
  for(let r=c+1;r<k;r++){const f=M[r][c]/M[c][c];for(let j=c;j<k;j++)M[r][j]-=f*M[c][j];}}
 return d;}
// cyclicValue k n: the even product of cot² over the first k/2 even pair values, or n times the odd one.
const cyclicValue=(k,n)=>{let p=1;const s=k%2===0?evenPairs(n):oddPairs(n);for(let r=0;r<Math.floor(k/2);r++)p*=s(r)**2;return k%2===0?p:n*p;};
// Floating-point dust below 1e-12 is the zero it is.
const clean=x=>Math.abs(x)<1e-12?0:x;
const api={sign,mul,tr,projection,compressed,evenFourier,oddFourier,lineFrame,firstColumns,cot,evenPairs,oddPairs,pairBlock,det,cyclicValue,clean};
root.CyclicFourier=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
