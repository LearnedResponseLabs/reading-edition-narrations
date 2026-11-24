/* Skew matrices for sitting 5's figures: the sign matrix with reweighted diagonals, a symmetric eigensolver, the real
   normal form (Layer8.SkewNormalForm: orthonormal U and nonincreasing σ ≥ 0 with A U = U pairBlock σ), the Pfaffian by
   Lean's first-row recursion (PG.LinearAlgebra.pf), Plücker minors and the eigenvalues of a Hermitian iM. */
(function(root){
'use strict';
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
// The sign matrix with its first diagonal, second diagonal and the rest scaled by 1 + p, 1 + q, 1 + r.
function banded(n,p,q,r){return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>{
 if(i===j)return 0;const d=Math.abs(j-i),w=1+(d===1?p:d===2?q:r);return i<j?w:-w;}));}
// Cyclic Jacobi rotations on a symmetric matrix: eigenvalues in decreasing order, each with a unit eigenvector.
function jacobi(S){
 const n=S.length,A=S.map(r=>r.slice()),V=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
 for(let sweep=0;sweep<100;sweep++){
  let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=A[i][j]**2;if(off<1e-30)break;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){if(A[p][q]===0)continue;
   const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=(th<0?-1:1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
   for(let k=0;k<n;k++){const x=A[k][p],y=A[k][q];A[k][p]=c*x-s*y;A[k][q]=s*x+c*y;}
   for(let k=0;k<n;k++){const x=A[p][k],y=A[q][k];A[p][k]=c*x-s*y;A[q][k]=s*x+c*y;}
   for(let k=0;k<n;k++){const x=V[k][p],y=V[k][q];V[k][p]=c*x-s*y;V[k][q]=s*x+c*y;}}}
 const order=[...Array(n).keys()].sort((a,b)=>A[b][b]-A[a][a]);
 return {values:order.map(i=>A[i][i]),vectors:order.map(i=>V.map(r=>r[i]))};
}
// Real normal form: walk AᵀA's eigenvectors from the top; each one not yet covered, x, opens the pair x, −Ax/σ with
// σ = |Ax|. Its eigenspace is A-invariant, so the pair stays orthogonal to the pairs before it. What is left is A's
// kernel, completed orthonormally; its pairs have σ = 0, and for odd n the last column is unpaired.
function normalForm(A){
 const n=A.length,P=Math.floor(n/2),{vectors}=jacobi(F.mul(F.tr(A),A)),cols=[],sigma=[];
 const off=v=>{let w=v.slice();for(let pass=0;pass<2;pass++)for(const c of cols){const d=dot(w,c);w=w.map((x,i)=>x-d*c[i]);}return w;};
 const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
 for(const v of vectors){if(sigma.length===P)break;const w=off(v);if(Math.hypot(...w)<1e-6)continue;
  const x=unit(w),Ax=A.map(row=>dot(row,x)),s=Math.hypot(...Ax);if(s<1e-9)break;
  cols.push(x);cols.push(unit(off(Ax.map(t=>-t/s))));sigma.push(s);}
 for(const v of vectors){if(cols.length===n)break;const w=off(v);if(Math.hypot(...w)>1e-6)cols.push(unit(w));}
 while(sigma.length<P)sigma.push(0);
 return {U:F.tr(cols),sigma};
}
// Lean's pf: the empty matrix gives 1; otherwise Σ_j (−1)^j M[0][j+1] pf(M without rows and columns 0 and j + 1).
function pf(M){
 const k=M.length;if(k===0)return 1;let s=0;
 for(let j=0;j<k-1;j++){const keep=[...Array(k).keys()].filter(i=>i!==0&&i!==j+1);
  s+=(j%2?-1:1)*M[0][j+1]*pf(keep.map(a=>keep.map(b=>M[a][b])));}
 return s;
}
// The k-subsets of 0 … n − 1, in increasing order; a subset's minor of the k × n matrix Z keeps those columns.
function subsets(n,k){const out=[],go=(start,acc)=>{if(acc.length===k){out.push(acc.slice());return;}
 for(let i=start;i<n;i++){acc.push(i);go(i+1,acc);acc.pop();}};go(0,[]);return out;}
const minor=(Z,I)=>F.det(Z.map(row=>I.map(i=>row[i])));
const principal=(M,I)=>I.map(a=>I.map(b=>M[a][b]));
// The eigenvalues of the Hermitian i·M for a real skew M, in decreasing order, from its real form [[0, −M], [M, 0]],
// which has each of them twice; and its top eigenvectors as complex vectors x + i y.
function hermitianOfSkew(M){
 const n=M.length,E=Array.from({length:2*n},(_,i)=>Array.from({length:2*n},(_,j)=>i<n&&j>=n?-M[i][j-n]:i>=n&&j<n?M[i-n][j]:0));
 const {values,vectors}=jacobi(E);
 return {values:values.filter((_,i)=>i%2===0),vectors:vectors.map(v=>({re:v.slice(0,n),im:v.slice(n)}))};
}
// Rows k, k + 1 turned by θ, for k = 0 … n − 2 in turn: an orthogonal matrix that is the identity at θ = 0.
function turned(n,theta){const R=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0)),c=Math.cos(theta),s=Math.sin(theta);
 for(let k=0;k<n-1;k++)for(let j=0;j<n;j++){const x=R[k][j],y=R[k+1][j];R[k][j]=c*x-s*y;R[k+1][j]=s*x+c*y;}return R;}
const api={dot,banded,jacobi,normalForm,pf,subsets,minor,principal,hermitianOfSkew,turned};
root.CyclicSkew=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
