/* Forms with subset coefficients for sitting 6's figures, built as Layer8 and Layer8b define them. A k-form on n
   coordinates is a coefficient on each k-subset (an increasing list of indices); formEval α Z adds α(I) times the minor
   of Z on the columns I (Layer8.formEval); powerForm A m puts pf(A on I) on each 2m-subset (Layer8.powerForm);
   wedgeOne η α puts Σᵢ (−1)ⁱ η(Jᵢ) α(J without Jᵢ) on each (k + 1)-subset J (Layer8b.wedgeOne); pullback α S puts α's
   value on the columns I of S, taken as rows, on each k-subset I of S's columns (Layer8b.pullback); perpProj u is
   1 − u uᵀ (Layer8b.perpProj). */
(function(root){
'use strict';
const F=typeof require==='function'?require('./fourier.js'):root.CyclicFourier;
const K=typeof require==='function'?require('./skew.js'):root.CyclicSkew;
const key=I=>I.join(',');
const name=I=>I.length?I.join(''):'∅';
function form(n,k,f){const subsets=K.subsets(n,k),coef={};subsets.forEach(I=>{coef[key(I)]=f(I);});return {n,k,subsets,coef};}
const at=(al,I)=>al.coef[key(I)];
const formEval=(al,Z)=>al.subsets.reduce((s,I)=>s+at(al,I)*K.minor(Z,I),0);
const powerForm=(A,m)=>form(A.length,2*m,I=>K.pf(K.principal(A,I)));
const wedgeOne=(eta,al)=>form(al.n,al.k+1,J=>J.reduce((s,j,i)=>s+(i%2?-1:1)*eta[j]*at(al,J.filter((_,t)=>t!==i)),0));
const columnsAsRows=(S,I)=>I.map(c=>S.map(row=>row[c]));
const pullback=(al,S)=>form(S[0].length,al.k,I=>formEval(al,columnsAsRows(S,I)));
const perpProj=u=>u.map((x,i)=>u.map((y,j)=>(i===j?1:0)-x*y));
const gram=Z=>Z.length?F.det(F.mul(Z,F.tr(Z))):1;
const maxDiff=(a,b)=>Math.max(0,...a.subsets.map(I=>Math.abs(at(a,I)-at(b,I))));
const api={key,name,form,at,formEval,powerForm,wedgeOne,columnsAsRows,pullback,perpProj,gram,maxDiff};
root.CyclicForms=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
