/* Drawing pieces shared by the figures: stems of a vector, and a small matrix as a grid of signed cells with values. */
(function(root){
'use strict';
const V=typeof require==='function'?require('../../series_explainers/cyclic_point_sittings/visual.js'):root.CyclicVisual;
const short=x=>{const s=Number((Math.abs(x)<1e-12?0:x).toPrecision(3)).toString();return s.replace('-','−');};
const two=x=>{const s=Number((Math.abs(x)<1e-12?0:x).toPrecision(2)).toString();return s.replace('-','−');};
const text=(x,y,s,cls='cp-label',extra='',id)=>'<text'+(id?' id="'+id+'"':'')+' x="'+x+'" y="'+y+'" class="'+cls+'" '+extra+'>'+V.escape(s)+'</text>';
// Stems of v from a zero line at y, between x0 and x1, scaled so |entry| = scale reaches amp; rings (optional) mark a second
// vector at the same places.
function stems(v,{x0,x1,y,amp,scale,colour='var(--ink)',rings=null,group,label}){
 const n=v.length,step=n>1?(x1-x0)/(n-1):0;let s='<g data-geometry-group="'+group+'"><desc>'+V.escape(label)+'</desc><path d="M'+(x0-12)+' '+y+'H'+(x1+12)+'" class="cp-axis"/>';
 v.forEach((t,j)=>{const X=x0+j*step,Y=y-amp*t/scale;
  s+='<path d="M'+X+' '+y+'V'+Y+'" style="stroke:'+colour+';stroke-width:2.4"/><circle cx="'+X+'" cy="'+Y+'" r="4.5" style="fill:'+colour+'"><desc>Entry '+j+' ≈ '+V.escape(short(t))+'</desc></circle>';
  if(rings)s+='<circle cx="'+X+'" cy="'+(y-amp*rings[j]/scale)+'" r="8.5" style="fill:none;stroke:var(--reference);stroke-width:2"/>';
  s+=text(X,y+amp+(rings?28:16),String(j),'cp-tick','style="text-anchor:middle"');});
 return s+'</g>';
}
// A k × k matrix at (x, y) in a square of side `side`: blue positive, red negative, grey zero, deeper for larger
// magnitude relative to `big`; each cell shows its value (written by `fmt`, three significant digits by default, in
// smaller type when `small` or k ≥ 7); labels name the rows and columns.
function grid(M,{x,y,side,labels,big,group,fmt=short,small:tiny=false}){
 const k=M.length,c=side/k,small=tiny||k>=7?' cp-kernel-small':'';let s='<g data-geometry-group="'+group+'">';
 M.forEach((row,i)=>row.forEach((v,j)=>{const z=Math.abs(v)<1e-9,cls=z?'cp-nil':v>0?'cp-pos':'cp-neg';
  s+='<rect x="'+(x+j*c)+'" y="'+(y+i*c)+'" width="'+(c-1)+'" height="'+(c-1)+'" class="'+cls+'" style="fill-opacity:'+(z?1:.25+.7*Math.min(1,Math.abs(v)/big))+'"><desc>Row '+labels[i]+', column '+labels[j]+' ≈ '+V.escape(short(v))+'</desc></rect>';
  s+=text(x+j*c+c/2-.5,y+i*c+c/2+4.5,fmt(v),'cp-kernel-value'+small+(!z&&Math.abs(v)/big>.55?' cp-strong':''),'text-anchor="middle"');}));
 labels.forEach((l,j)=>{s+=text(x+j*c+c/2,y-9,l,'cp-tick','style="text-anchor:middle"')+text(x-7,y+j*c+c/2+4,l,'cp-tick','style="text-anchor:end"');});
 return s+'</g>';
}
// What a CLH slider shows beside its name, for the keys many figures share (author, 2026-11-20: "for 'cell' you should
// just have the affine permutation f as label, the others should be the actual numeric value"): the cell as f̄, the
// window of its affine permutation f in the paper's labels; pt as which θ; t as the tilt 0.05·t of
// θₓ = πx/n + 0.05·t·sin(x + 1), unused at the paper's point. null: the figure decides, or the slider's own value shows.
const SUBS='₀₁₂₃₄₅₆₇₈₉';
function clhShared(key,P,o){
 if(key==='cell')return o&&o.fbar?'('+o.fbar.join(',')+')':null;
 if(key==='pt')return P.pt?'paper’s':'tilted';
 if(key==='t')return P.pt===1?'unused':short(0.05*P.t);
 return null;}
const clhSet=S=>'{'+S.join(',')+'}',clhE=y=>'e'+String(y).split('').map(c=>SUBS[+c]).join('');
const api={short,two,text,stems,grid,clhShared,clhSet,clhE};root.CyclicFigDraw=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
