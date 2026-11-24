/* Increasing column subsets and the sine-product minors of the cyclic matrix. */
(function(root){
'use strict';
const E=root.SeriesExact||(typeof require==='function'?require('./common/exact.js'):null);
function choose(n,k,start=0){if(k===0)return [[]];const out=[];for(let j=start;j<=n-k;j++)for(const tail of choose(n,k-1,j+1))out.push([j,...tail]);return out;}
function domain(n,k,t){if(!Number.isInteger(n)||n<3||n>8||!Number.isInteger(k)||k<1||k>n||!Number.isFinite(t)||t< -1||t>1||Math.abs(t*100-Math.round(t*100))>1e-8)throw Error('Choose n from 3 to 8, k from 1 to n, and t from −1 to 1 in steps of 0.01.');}
function velocity(j,n){return 2*j/(n-1)-1;}
function columnScale(j,n,t){return Math.exp(t*velocity(j,n));}
function regularMinor(I,n,k){let value=2**(k*(k-1)/2-Math.floor(k/2));for(let a=0;a<k;a++)for(let b=a+1;b<k;b++)value*=Math.sin(Math.PI*(I[b]-I[a])/n);return value;}
// Angles are measured in turns: theta_j = 2 pi q_j.
function regularAngles(n){return Array.from({length:n},(_,j)=>j/n);}
// Totally nonnegative (author, 2026-11-13: "can we extend the sitting 1 example to totally nonnegative?"): a column may
// meet its neighbour, and the last may reach a full turn past the first. Columns at one direction (angles equal up to
// whole turns) are parallel, so every minor using two of them is 0. At least k directions keep rank k.
// One direction is a class of angles chained by gaps of at most 1e-9 turn between neighbours in the input (each gap
// measured between the original angles), so that "the same direction" is an equivalence (a fixed tolerance alone is
// not transitive; reviews of 2026-11-13). canonAngles moves each class onto its first angle; the first and last
// classes move to 0 and 1 when their representatives are each within 1e-9 of 0 and of 1. This happens before any
// rank, minor or matrix is computed; after it, two columns share a direction exactly when their angles are equal or
// 0 and 1.
function canonAngles(angles){const q=angles.slice();for(let j=1;j<q.length;j++){const d=angles[j]-angles[j-1];if(d>=0&&d<=1e-9)q[j]=q[j-1];}
 if(q.length>1&&q[0]<=1e-9&&q.at(-1)>=1-1e-9&&q.at(-1)<=1){const a=q[0],b=q.at(-1);for(let j=0;j<q.length;j++)q[j]=q[j]===a?0:q[j]===b?1:q[j];}return q;}
function directions(angles){const q=canonAngles(angles);let d=1;for(let j=1;j<q.length;j++)if(q[j]!==q[j-1])d++;return d>1&&q.at(-1)-q[0]===1?d-1:d;}
// Column j moves between its neighbours (the first's lower one is the last, a turn back). It may land on a neighbour
// only while the other columns keep k directions; otherwise it stops 0.01 short, or where it is if already closer.
function angleBounds(angles,j,k){const n=angles.length,q=angles[j],gap=directions(angles.filter((_,i)=>i!==j))>=k?0:0.01;
 return [Math.max(0,Math.min(q,(j?angles[j-1]:angles[n-1]-1)+gap)),Math.min(1,Math.max(q,(j<n-1?angles[j+1]:angles[0]+1)-gap))];}
function clampAngle(angles,j,value,k){if(!Number.isFinite(value))throw Error('Choose a finite angle.');const [lo,hi]=angleBounds(angles,j,k);const out=angles.slice();out[j]=Math.max(lo,Math.min(hi,value));return directions(out)>=k?out:angles.slice();}
function angleDomain(angles,n,k){if(angles.length!==n||angles.some(q=>!Number.isFinite(q)||q<0||q>1)||angles.some((q,j)=>j&&q<angles[j-1])||angles.at(-1)-angles[0]>1||directions(angles)<k)throw Error('Keep the angles in order within one turn, with at least k different directions.');}
function angleMinor(I,n,k,angles){const q=canonAngles(angles);let value=2**(k*(k-1)/2-Math.floor(k/2));for(let a=0;a<k;a++)for(let b=a+1;b<k;b++){const d=q[I[b]]-q[I[a]];value*=d===0||d===1?0:Math.sin(Math.PI*(d<=0.5?d:(1-q[I[b]])+q[I[a]]));}return value;}
function regularState(o){return o.t===0&&o.angles.every((q,j)=>q===j/o.n);}
function samePlane(o){const a=o.minors.map(m=>m.value),b=o.minors.map(m=>m.regular),an=Math.hypot(...a),bn=Math.hypot(...b);return Math.hypot(...a.map((v,i)=>v/an-b[i]/bn));}
function bound(k,n){let value=k%2?n:1;for(let r=1;r<=Math.floor(k/2);r++){const angle=k%2?r*Math.PI/n:(2*r-1)*Math.PI/(2*n);value*=(Math.cos(angle)/Math.sin(angle))**2;}return value;}
// Part is unchanged by scaling every minor, so it is computed on the minors divided by the largest: squares of minors
// near 1e-150 would underflow to 0 (review of 2026-11-13: Part ≈ NaN on clustered angles).
function part(values){const scale=Math.max(...values.map(Math.abs));if(!Number.isFinite(scale)||scale===0)throw Error('Choose finite minors with positive norm.');const a=values.map(v=>v/scale),s=a.reduce((x,y)=>x+y,0),q=a.reduce((x,y)=>x+y*y,0);return s*s/q;}
function calculate({n,k,t,angles=regularAngles(n),selected=1}){
 domain(n,k,t);angleDomain(angles,n,k);angles=canonAngles(angles);
 const scales=Array.from({length:n},(_,j)=>columnScale(j,n,t));
 const minors=choose(n,k).map(I=>({I,regular:regularMinor(I,n,k),value:angleMinor(I,n,k,angles)*I.reduce((p,j)=>p*scales[j],1)}));
 const p=part(minors.map(m=>m.value)),b=bound(k,n);
 const columns=k===2?scales.map((s,j)=>[s*Math.cos(Math.PI*angles[j]),s*Math.sin(Math.PI*angles[j])]):[];
 if(!minors.every(m=>Number.isFinite(m.value))||![p,b,b-p].every(Number.isFinite))throw Error('These angles give a value that floating point cannot hold.');
 return {n,k,t,angles,selected,scales,columns,minors,part:p,bound:b,gap:b-p};
}
function exactBound(k,n){if(k===n)return '1';if(k===1)return String(n);if(k===2&&n===3)return 'cot²(π/6) = 3';if(k===2&&n===4)return 'cot²(π/8) = 3 + 2√2';if(k===3&&n===4)return '4 cot²(π/4) = 4';return '';}
function exactExamples(){const a=[['1','2','3'],['4','5','6']],minors=choose(3,2).map(I=>E.det(a.map(r=>I.map(j=>r[j]))));const total=E.sum(minors),sq=E.sum(minors.map(v=>v.mul(v)));return {rankOne:'n',square:'1',k2n3:'cot²(π/6) = 3',k2n4:'cot²(π/8) = 3 + 2√2',k3n4:'4 cot²(π/4) = 4',regularMinors:'sin(π/3) = √3/2',signedMinors:minors.map(String),signedPart:total.mul(total).div(sq).toString()};}
// The matrix whose minors the bars show: Karp's rows (Lean `karp k n`, eq:fourier-karp-rows) at the current angles,
// each column times its scale. Even k: rows cos, sin of (r + 1/2)θ; odd k: a row of ones, then cos, sin of rθ.
function harmonic(k,a){return k%2===0?{fn:a%2?'sin':'cos',h:Math.floor(a/2)+0.5}:a===0?{fn:'one',h:0}:{fn:a%2?'cos':'sin',h:Math.floor((a-1)/2)+1};}
function matrix(o){return Array.from({length:o.k},(_,a)=>{const {fn,h}=harmonic(o.k,a);return o.angles.map((q,j)=>(fn==='one'?1:Math[fn](h*2*Math.PI*q))*o.scales[j]);});}
function rowLabel(k,a){const {fn,h}=harmonic(k,a);if(fn==='one')return '1';const m=h===0.5?'θ/2':h%1?(2*h)+'θ/2':h===1?'θ':h+'θ';return fn+'('+m+')';}
const matrixHeight=o=>80+24*o.k;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Math.abs(x)<5e-13?'0.000000000':x.toFixed(9);
// Rows of minor bars keep a readable height; the figure grows with them instead (review W2, 2026-11-11).
const rowHeight=rows=>Math.max(56,125/rows);
function arrowLayout(o){
 const xs=o.columns.map(c=>c[0]).concat(o.angles.map((_,j)=>Math.cos(Math.PI*j/o.n))),ys=o.columns.map(c=>c[1]).concat(o.angles.map((_,j)=>Math.sin(Math.PI*j/o.n)));
 const lo=Math.min(0,...xs),hi=Math.max(0,...xs),u=Math.min(165/Math.max(1e-10,...ys),520/Math.max(1e-10,hi-lo));
 return {ox:(640-u*(hi+lo))/2,oy:255,u};
}
function height(o){const count=o.minors.length,rows=Math.ceil(count/Math.min(14,count));return Math.max(500,Math.ceil(350+matrixHeight(o)+rows*rowHeight(rows)+16));}
const markNumber=x=>Number(x.toPrecision(4)).toString();
function draw(o){
 const text=(x,y,s,cls='',id='')=>`<text x="${x}" y="${y}" class="${cls}"${id?' id="'+id+'"':''}>${escape(s)}</text>`;
 // A heading's explanation is a hover on an ⓘ after it, not a line of its own (author, 2026-11-19: "remove extraneous text
 // from explainers. if truly needed, have hovers or links to footnotes").
 const noted=(x,y,s,note,id)=>`<text x="${x}" y="${y}" class="" id="${id}">${escape(s)}<tspan class="cp-info" dx="6">ⓘ<title>${escape(note)}</title></tspan></text>`;
 let s=text(20,28,'Column angles · circle · selected '+(o.selected+1),'','columns-heading')+text(20,53,'Solid: current · dashed: regular','cp-label','column-reference');
 // Every k draws the circle of angles (author, 2026-11-12: "for k=2 we should just show the angle circle to be consistent
 // with the other k"); arrowLayout stays in the API for older scripts.
 // The circle of angles: its boundary, its centre, the ray at angle 0, the regular positions dashed, and one spoke per column.
 const cx=320,cy=173,R=85;
 s+=`<circle cx="${cx}" cy="${cy}" r="${R}" class="cp-ring" aria-labelledby="columns-heading"/><path d="M${cx} ${cy}H${cx+R+14}" class="cp-zero-ray" aria-labelledby="columns-heading"/><circle cx="${cx}" cy="${cy}" r="3.5" class="cp-centre" aria-labelledby="columns-heading"/>`;
 o.angles.forEach((_,j)=>{const a=2*Math.PI*j/o.n;s+=`<circle cx="${cx+R*Math.cos(a)}" cy="${cy-R*Math.sin(a)}" r="9" class="cp-outline" aria-labelledby="column-${j}"/>`;});
 // Chords (author, 2026-11-12: "ok let's do 1 and 3"). Each minor is the product of the chords among its k points, times
 // the column scales, over 2^⌊k/2⌋: a chord is 2 sin(half the angle between its ends), and angleMinor is that product.
 // Every chord is drawn once and shown when a minor using both ends is lit; those through the turned column are heavier.
 // At k = 3 each minor's triangle is drawn too (a minor is twice its area, times the scales), and every minor has a
 // note that works its value out, shown while it is lit.
 const P=o.angles.map(q=>[cx+R*Math.cos(2*Math.PI*q),cy-R*Math.sin(2*Math.PI*q)]),unit=o.angles.map(q=>[Math.cos(2*Math.PI*q),Math.sin(2*Math.PI*q)]);
 const chord=(a,b)=>Math.hypot(unit[a][0]-unit[b][0],unit[a][1]-unit[b][1]),f3=x=>(Math.abs(x)<5e-4?0:x).toFixed(3).replace('-','−');
 if(o.k===3)for(const m of o.minors){const [a,b,c]=m.I;s+=`<path d="M${P[a][0]} ${P[a][1]}L${P[b][0]} ${P[b][1]}L${P[c][0]} ${P[c][1]}Z" class="cp-tri" data-tri="${m.I}" aria-hidden="true"/>`;}
 if(o.k>=2)for(let a=0;a<o.n;a++)for(let b=a+1;b<o.n;b++)s+=`<path d="M${P[a][0]} ${P[a][1]}L${P[b][0]} ${P[b][1]}" class="cp-chord${a===o.selected||b===o.selected?' cp-turned':''}" data-chord="${a},${b}" aria-hidden="true"/>`;
 for(const m of o.minors){const I=m.I,S=I.reduce((p,j)=>p*o.scales[j],1);let lines;
  if(o.k===1)lines=['Δ = its column scale','= '+f3(S)];
  else if(o.k===2)lines=['Δ = ½ × chord × scales','= ½ × '+f3(chord(I[0],I[1]))+' × '+f3(S)];
  else if(o.k===3){const [a,b,c]=I.map(j=>unit[j]),area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;lines=['Δ = 2 × triangle area × scales','= 2 × '+f3(area)+' × '+f3(S)];}
  else{let c=1;for(let x=0;x<o.k;x++)for(let y=x+1;y<o.k;y++)c*=chord(I[x],I[y]);lines=['Δ = '+o.k*(o.k-1)/2+' chords × scales / '+2**Math.floor(o.k/2),'= '+f3(c)+' × '+f3(S)+' / '+2**Math.floor(o.k/2)];}
  lines.unshift('Minor '+I.map(j=>j+1).join(' '));lines.push('= '+f3(m.value));
  s+=`<g class="cp-note" data-note="${I}">`+lines.map((l,i)=>text(20,84+i*17,l,'cp-label'+(i?'':' cp-note-head'))).join('')+'</g>';
 }
 // Columns that meet share a dot; their numbers stack outward so each stays readable.
 const same=(p,q)=>p===q||Math.abs(p-q)===1;
 o.angles.forEach((q,j)=>{const a=2*Math.PI*q,x=cx+R*Math.cos(a),y=cy-R*Math.sin(a),L=R+20+16*o.angles.slice(0,j).filter(p=>same(p,q)).length;s+=`<path d="M${cx} ${cy}L${x} ${y}" class="cp-spoke" data-col="${j}" aria-labelledby="column-${j}"/><circle data-angle="${j}" cx="${x}" cy="${y}" data-col="${j}" r="${j===o.selected?8:6.5}" class="cp-dot${j===o.selected?' cp-selected':''}" aria-labelledby="column-${j}"/>`+text(cx+L*Math.cos(a),cy-L*Math.sin(a),j+1,'cp-label cp-num','column-'+j).replace('<text ','<text data-col="'+j+'" text-anchor="middle" dominant-baseline="central" ');});
 // The matrix band (author, 2026-11-12: the explainer was "missing an example matrix view").
 const X=matrix(o),mw=Math.min(64,490/o.n),mx=130,my=298;
 s+=noted(20,my+8,'Matrix X · '+o.k+' × '+o.n,'Column j is the rows at angle θⱼ, times its scale; any '+o.k+' columns give one minor.','matrix-heading');
 for(let j=0;j<o.n;j++){
  s+=`<g data-cols="${j}" data-matrix-col="${j}" tabindex="0"><desc>Column ${j+1} of X</desc>`+text(mx+(j+.5)*mw,my+52,j+1,'cp-label cp-num'+(j===o.selected?' cp-selected-col':''),'matrix-col-'+j).replace('<text ','<text data-col="'+j+'" text-anchor="middle" ');
  for(let a=0;a<o.k;a++){const y=my+60+a*24,v=X[a][j];
   s+=`<rect x="${mx+j*mw+2}" y="${y}" width="${mw-4}" height="21" rx="3" class="cp-cell" data-col="${j}" aria-labelledby="matrix-row-${a}"/>`+text(mx+(j+.5)*mw,y+15,(Math.abs(v)<5e-4?0:v).toFixed(3).replace('-','−'),'cp-entry','').replace('<text ','<text data-col="'+j+'" text-anchor="middle" ');}
  s+='</g>';
 }
 for(let a=0;a<o.k;a++)s+=text(mx-8,my+75+a*24,rowLabel(o.k,a),'cp-label','matrix-row-'+a).replace('<text ','<text text-anchor="end" ');
 const dy=matrixHeight(o);
 s+=`<g transform="translate(0 ${dy})">`;
 s+=noted(20,307,`${o.minors.length} maximal minors · increasing column sets`,'Every row of bars shares one vertical scale.','minors-heading');
 const count=o.minors.length,cols=Math.min(14,count),rows=Math.ceil(count/cols),cell=560/cols,rowH=rowHeight(rows);
 const top=Math.max(...o.minors.flatMap(m=>[m.regular,m.value]));
 for(let row=0;row<rows;row++){
  const base=350+(row+1)*rowH-18,axis='minor-axis-'+row;
  s+=`<g id="${axis}" data-numeric-axis="vertical" data-min="0" data-max="${top}" aria-labelledby="minor-scale"><path d="M57 ${base-rowH+20}V${base}H620" class="cp-axis" aria-labelledby="minor-scale"/>`+text(50,base,0,'cp-tick')+text(50,base-rowH+25,markNumber(top),'cp-tick')+'</g>';
 }
 o.minors.forEach((m,i)=>{const x=60+(i%cols)*cell,y=350+Math.floor(i/cols)*rowH,h=m.value/top*(rowH-20),r=m.regular/top*(rowH-20),base=y+rowH-18,id='minor-label-'+i;
  s+=`<g data-series="minor-${i}" data-cols="${m.I.join(',')}" tabindex="0"><desc>Δ${m.I.map(j=>j+1).join(',')} ≈ ${fmt(m.value)} (floating point)</desc><rect data-minor="${m.I.join(',')}" x="${x}" y="${base-r}" width="${cell*.76}" height="${r}" class="cp-outline" aria-labelledby="${id}"/><rect x="${x+cell*.12}" y="${base-h}" width="${cell*.52}" height="${h}" class="cp-bar" aria-labelledby="${id}" data-bar="minor-${i}" data-number="${m.value}" data-axis="minor-axis-${Math.floor(i/cols)}"/>`+text(x+cell*.38,base+18,m.I.map(j=>j+1).join(''),'cp-subset',id)+'</g>';
 });
 s+='</g>';
 return s;
}
function values(o){
 const ex=exactBound(o.k,o.n),pExact=regularState(o)?ex:o.k===o.n?'1':o.k===1&&o.t===0?String(o.n):'';
 const datum=(name,val,exact='')=>`<div><dt>${name}</dt><dd>≈ ${fmt(val)}${exact?'<small>exact: '+escape(exact)+'</small>':''}</dd></div>`;
 let s='<p class="cp-point">Gr<sub>'+(o.minors.some(m=>m.value===0)?'≥':'&gt;')+'0</sub>('+o.k+', '+o.n+') · '+o.minors.length+' minors</p><dl>'+datum('Part',o.part,pExact)+datum('Cotangent bound',o.bound,ex)+datum('Gap · bound − Part',o.gap)+'</dl>';
 s+='<p class="cp-small">Floating-point values</p><svg class="cp-gauge" viewBox="0 0 240 72" role="img" aria-label="Part compared with its bound"><rect x="10" y="15" width="220" height="16" class="cp-outline" aria-labelledby="part-ratio"/><rect x="10" y="15" width="'+Math.max(0,Math.min(220,220*o.part/o.bound))+'" height="16" class="cp-bar" aria-labelledby="part-ratio"/><text id="part-ratio" x="10" y="59">Part / bound ≈ '+(o.part/o.bound).toFixed(4)+'</text></svg>';
 if(o.k===2&&o.n===3&&regularState(o))s+='<p class="cp-small">Each minor: exact sin(π/3) = √3/2<br>≈ '+fmt(Math.sqrt(3)/2)+' (floating point)</p>';
 return s;
}
const api={regularAngles,canonAngles,directions,angleBounds,clampAngle,angleDomain,angleMinor,regularState,samePlane,choose,domain,velocity,columnScale,regularMinor,bound,part,calculate,exactBound,exactExamples,draw,height,values,escape,arrowLayout,matrix,rowLabel};root.CyclicSittingCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
