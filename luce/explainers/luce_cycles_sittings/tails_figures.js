(function(root){
 'use strict';
 const fmt=x=>Number.isInteger(x)?String(x):Number(x.toPrecision(4)).toString();
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const text=(x,y,s,cls='t-label',anchor='start')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
 const rect=(x,y,w,h,cls='t-bar')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" class="${cls}"/>`;
 const line=(x,y,a,b,cls='t-axis')=>{
  const angle=Math.atan2(b-y,a-x)*180/Math.PI;
  return `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" class="${cls}"/>`+(cls==='t-odd-edge'?`<polygon points="0,0 -6,-3 -6,3" transform="translate(${a} ${b}) rotate(${angle})" class="t-hot"/>`:'');
 };
 const group=(name,body)=>`<g data-light="${name}">${body}</g>`;
 const point=(x,y,r,cls='t-hot')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
 const project=(v,lo,hi,left,right)=>left+(right-left)*(v-lo)/(hi-lo);
 function page(narrow,title,subtitle,body,height=430){const width=narrow?360:760;return {width,height,drawing:rect(0,0,width,height,'t-paper')+text(14,25,title,'t-title')+text(14,48,subtitle,'t-small')+body};}
 function tailSurvival(s,data,narrow,odd){
  const W=narrow?360:760,{hist,threshold,numbers:v}=data;
  const left=45,right=W-23,top=91,bottom=210,zero=230;
  const d2=s.d*s.d,domain=Math.max(6.35,v.n*d2+.35);
  const px=x=>project(x,0,domain,left,right);
  const suffix=Array(hist.length+1).fill(0);
  for(let k=hist.length-1;k>=0;k--)suffix[k]=suffix[k+1]+hist[k];

  // A zero probability has no log coordinate. Draw its interval on a separate rail.
  const decades=Math.max(1,Math.ceil(-Math.log10(suffix[v.n])));
  const py=p=>p===0?zero:project(-Math.log10(Math.min(1,p)),0,decades,top,bottom);
  let axes=text(14,75,odd?'P(d²Ω > x)':'P(d²|C₃| > x)')+text(right,75,'Log probability + zero rail','t-small','end');
  axes+=rect(px(1),top,right-px(1),bottom-top,'t-muted');
  axes+=line(left,top,left,bottom)+line(left,zero,right,zero);
  for(let j=0;j<=decades;j++){
   const p=10**(-j),y=py(p);
   axes+=`<g opacity=".42">${line(left,y,right,y)}</g>`+text(left-6,y+4,j===0?'100%':fmt(100*p)+'%','t-small','end');
  }
  axes+=text(left-6,zero+4,'0','t-small','end');
  for(const x of [0,1,2,3,4,5,6,7].filter(x=>x<=domain)){
   axes+=line(px(x),zero,px(x),zero+4)+text(px(x),zero+19,x,'t-small','middle');
  }
  axes+=text((left+right)/2,267,'Normalized threshold x','t-small','middle');
  let survival=`M ${px(0)} ${py(suffix[1])}`;
  for(let k=1;k<=v.n;k++){
   if(!hist[k])continue;
   survival+=` H ${px(k*d2)}`;
   survival+=suffix[k+1]>0?` V ${py(suffix[k+1])}`:` M ${px(k*d2)} ${zero}`;
  }
  survival+=` H ${right}`;
  const curve=`<path d="${survival}" class="t-trace" data-survival="strict"/>`;
  const cursor=px(s.x),prob=py(v.tail);
  let selected=line(cursor,top,cursor,zero,'t-cut');
  selected+=`<circle cx="${cursor}" cy="${prob}" r="5" class="t-hot" data-survival-selection=""/>`;
  selected+=text(14,378,`x = ${fmt(s.x)}  ·  cutoff x/d² = ${fmt(threshold)}  ·  tail = ${fmt(v.tail)}`);
  selected+=text(14,402,'Shaded x ≥ 1: theorem bound C exp(−ax).','t-small');
  selected+=text(14,421,'a and C are absolute positive constants, left symbolic.','t-small');

  // This mass strip keeps the narration's bars and uses an integer-size axis.
  const massTop=312,massBottom=341,step=(right-left)/(v.n+1);
  const mx=k=>left+(k+.5)*step;
  let bars=text(14,294,odd?'Finite mass by Ω':'Finite mass by |C₃|');
  bars+=text(right,294,'Orange contributes to tail','t-small','end')+line(left,massBottom,right,massBottom);
  hist.forEach((p,k)=>{
   const width=Math.min(25,step*.61),height=p*(massBottom-massTop);
   bars+=group('mass-'+k,rect(mx(k)-width/2,massBottom-height,width,height,k>threshold?'t-hot':'t-bar')+
     text(mx(k),massBottom+16,k,'t-small','middle'));
  });
  if(threshold<=v.n)selected+=line(mx(threshold),massTop-5,mx(threshold),massBottom,'t-cut');

  let context=text(14,446,'Label 3 marked. Both arrangements are covered.','t-small');
  if(odd){
   context=text(14,446,'Fixed d: the same bound holds for the two parity limits.','t-small');
   context+=text(14,465,'Only the finite law is drawn.','t-small');
   const cy=495;
   // A six-vertex example: two odd cycles contain four vertices.
   [[27,17,3],[80,13,2],[123,0,1]].forEach(([cx,r,k])=>{
    if(r)context+=`<circle cx="${cx}" cy="${cy}" r="${r}" class="${k%2?'t-cut':'t-axis'}" fill="none"/>`;
    for(let j=0;j<k;j++){
     const angle=2*Math.PI*j/k-Math.PI/2;
     context+=point(cx+r*Math.cos(angle),cy+r*Math.sin(angle),4,k%2?'t-hot':'t-bar');
    }
   });
   context+=text(143,491,'Example: cycle sizes 3, 2, 1.','t-small');
   context+=text(143,508,'O = 2 odd cycles; Ω = 4 vertices.','t-small');
  }
  const arrangement=odd||s.order?'fast last':'fast first';
  const subtitle=`Finite Plackett–Luce sum · n = ${v.n} · d = ${fmt(s.d)} · ${arrangement}`;
  return page(narrow,odd?'Survival of the odd mass':'Survival of a marked cycle',subtitle,
   axes+group('histogram',curve+bars+context)+group('threshold',selected),odd?520:459);
 }
 function directional(s,d,narrow){
  const W=narrow?360:760,dx=(W-65)/6;let body='';
  const Y=(wide,compact)=>narrow?compact:wide;
  for(const [row,hist,name] of [[0,d.histUp,'up'],[1,d.histDown,'down']]){
   const y=Y(175,164)+row*Y(190,166);let b=text(14,y-Y(90,78),name==='up'?'Upward maximum − three':'Three − downward minimum');
   hist.forEach((p,k)=>{b+=rect(42+k*dx,y-p*Y(70,62),dx-6,p*Y(70,62),k>=s.H?'t-hot':'t-bar')+text(42+(k+.4)*dx,y+17,k,'t-small','middle');});
   b+=text(14,y+43,`P(distance ≥ H) = ${fmt(d.numbers[name])}`);body+=group(name,b);
  }
  body+=group('distance',text(14,Y(425,393),`H = ${s.H}; H / w² = ${fmt(d.numbers.normalized)}`)+text(14,Y(449,414),'Fast-first finite law; auxiliary law not drawn.','t-small'));
  return page(narrow,'Two directional events','Exact six-label PL sum; layer = label',body,Y(468,430));
 }
 function frequency(s,d,narrow){
  const W=narrow?360:760,cols=narrow?12:24,size=(W-28)/cols;let b='';
  d.flags.forEach((bad,i)=>{const x=14+(i%cols)*size,y=78+Math.floor(i/cols)*40;b+=rect(x+1,y,size-3,25,bad?'t-hot':'t-bar')+text(x+size/2,y+18,i+1,narrow?'t-small':'t-tiny','middle');});
  const start=95+Math.ceil(s.N/cols)*40,v=d.numbers;
  b=group('ribbon',b)+group('threshold',text(14,start,`J = ${v.J}; δN/w = ${fmt(v.threshold)}`)+text(14,start+27,`J > δN/w: ${v.exceeds?'yes':'no'}`)+line(20,start+43,W-20,start+43)+line(20+(W-40)*v.threshold/s.N,start+35,20+(W-40)*v.threshold/s.N,start+51,'t-cut')+`<circle cx="${20+(W-40)*v.J/s.N}" cy="${start+43}" r="4" class="t-hot"/>`);
  b+=group('normalization',text(14,start+61,`N/w² = ${fmt(v.normalized)}`)+text(14,start+88,'Cδ exp(−cδ N/w²): symbolic bound','t-small')+text(14,start+111,'w ≥ w₀(δ) is not numerically tested.','t-small'));
  return page(narrow,'Count exceptional steps','Schematic flags; not clock-derived regularity',b,start+132);
 }
 function bounded(s,d,narrow){
  const W=narrow?360:760,dx=(W-60)/6;let b='';
  const labels=s.kind===1?['1,6','2,5','3,4']:['1','2','3','4','5','6'];
  labels.forEach((v,i)=>{b+=rect(32+i*dx,96,dx-5,35,'t-bar')+text(32+(i+.45)*dx,119,v,'t-small','middle');});
  for(let q=1;q<=3;q++){const x=32+q*dx-2;b+=group('cut-'+q,line(x,83,x,154,(d.mask&(1<<(q-1)))?'t-preserved':'t-cut'));}
  b=group('cuts',b+text(14,180,'Green: preserved in a fixed schematic map.','t-small'));
  b+=group('run',text(14,220,`Run: cuts one through ${s.H} (empty if zero)`)+text(14,250,'Exact P(no preserved cut) = '+fmt(d.numbers.probability)));
  b+=group('probability-bar',rect(20,264,(W-40)*d.numbers.probability,11,'t-bar'));
  b+=text(14,291,s.kind===2?'Independent U and V; joint preservation mask.':'Finite law uses the selected arrangement.','t-small');
  b+=text(14,310,'C* exp(−a* H): constants depend on w*.','t-small')+text(14,337,'Preserved cuts block crossings; not a size count.','t-small');
  b+=text(14,365,'Fixed images U: '+d.p.map(i=>i+1).join(', '),'t-small');
  if(s.kind===1&&s.H===3)b+=text(14,389,'Cut 3 is the whole set, always preserved.','t-small');
  if(s.kind===2)b+=text(14,389,'Fixed images V: '+d.v.map(i=>i+1).join(', '),'t-small');
  return page(narrow,'Preserved cuts in a run',['Ordinary initial sets','Folded sets at both ends','Initial U / final V sets'][s.kind],b,412);
 }
 function scale(s,d,narrow,conjecture=false){
  const W=narrow?360:760,v=d.numbers,left=20,right=W-30;
  const x=value=>project(Math.log(value),0,Math.log(4800),left,right);
  const bar=(value,y,cls)=>line(left,y+12,right,y+12)+rect(left,y,x(value)-left,24,cls)+point(x(value),y+12,3);
  let b=group('base-scale',text(14,90,'Universal lower scale: w²')+bar(v.w2,106,'t-bar'));
  b+=group('log-scale',text(14,161,'Upper scale: w² log(nd²)')+bar(v.logScale,178,'t-hot'));
  b+=group('gap',text(14,240,conjecture?'Conjectured lower scale: w² log(nd²)':'d → zero: lower logarithm still open')+
   (conjecture?bar(v.logScale,257,'t-dashed'):'')+text(14,conjecture?312:277,'Fixed d ≥ d₀: logarithmic lower scale.','t-small'));
  for(const tick of [1,10,100,1000]){
   const at=x(tick);b+=line(at,325,at,332)+text(at,344,tick,'t-small','middle');
  }
  b+=text(14,366,'Shared logarithmic axis; constants omitted.','t-small');
  b+=text(14,389,`w² = ${fmt(v.w2)}; log(nd²) = ${fmt(v.logR)}`,'t-small');
  b+=text(14,412,'Analytic n = '+fmt(v.analyticN)+'; no finite permutation.','t-small');
  return page(narrow,conjecture?'The uniform lower-bound conjecture':'The largest-cycle gap','Solid: theorem scales; dashed: conjectural scale',b,432);
 }
 function largestScale(s,d,narrow){
  const W=narrow?360:760,v=d.numbers;
  const left=51,right=W-24,top=86,bottom=257;
  const px=x=>project(x,1,12,left,right);
  const py=y=>project(Math.log(y),0,Math.log(4800),bottom,top);
  let axes=text(14,71,'Cycle-length scales','t-label')+text(right,71,'Log length axis','t-small','end');
  axes+=line(left,top,left,bottom)+line(left,bottom,right,bottom);
  for(const length of [1,10,100,1000]){
   axes+=text(left-6,py(length)+4,length,'t-small','end')+
    `<g opacity=".42">${line(left,py(length),right,py(length))}</g>`;
  }
  for(const t of [1,2,4,6,8,10,12]){
   axes+=line(px(t),bottom,px(t),bottom+4)+text(px(t),bottom+18,t,'t-small','middle');
  }
  axes+=text((left+right)/2,bottom+36,'log(nd²)','t-small','middle');

  const x=px(v.logR),base=py(v.w2),upper=py(v.logScale);
  const curve=Array.from({length:89},(_,i)=>{
   const t=1+i/8;
   return `${px(t)},${py(v.w2*t)}`;
  }).join(' ');
  let gap=`<g opacity=".6">${line(x,top,x,bottom)}</g>`;
  gap+=line(x+4,upper,x+4,base,'t-cut');
  gap+=text(14,448,'d ≥ d₀ > 0: the lower scale is logarithmic too.','t-small');
  gap+=text(14,468,'d → 0: the uniform logarithmic lower bound is open.','t-small');

  // The bars show the two scale factors after dividing by the selected d⁻².
  const barLeft=left+1,barRight=W-37;
  const factor=t=>project(t,0,12,barLeft,barRight);
  const rail=y=>line(barLeft,y,barRight,y);
  const baseGeom=line(left,base,right,base,'t-preserved')+`<circle cx="${x}" cy="${base}" r="4" class="t-bar" data-scale-selected="base"/>`;
  const logGeom=`<polyline points="${curve}" class="t-odd-edge" data-scale="log"/>`+
   `<circle cx="${x}" cy="${upper}" r="5" class="t-hot" data-scale-selected="log"/>`;
  const factorTitle=text(14,316,'Selected scale factors, in units of d⁻²','t-label');
  const baseBar=text(14,342,'General lower · factor 1','t-small')+rail(354)+rect(barLeft,350,factor(1)-barLeft,8,'t-bar');
  const logBar=text(14,379,`Upper · factor log(nd²) = ${fmt(v.logR)}`,'t-small')+rail(391)+rect(barLeft,387,factor(v.logR)-barLeft,8,'t-hot');
  gap+=text(14,421,`d⁻² = ${fmt(v.w2)}  ·  d⁻² log(nd²) = ${fmt(v.logScale)}`,'t-small');
  gap+=text(14,492,'Both arrangements; bound probabilities → 1.','t-small');
  gap+=text(14,511,'Constants omitted. Real chart size n = '+fmt(v.analyticN)+'.','t-small');
  return page(narrow,'The largest-cycle scales','Above the threshold, nd² → ∞',
   axes+factorTitle+group('gap',gap)+group('base-scale',baseGeom+baseBar)+group('log-scale',logGeom+logBar),524);
 }
 function freezing(s,d,narrow){
  const Y=(wide,compact)=>narrow?compact:wide;
  const W=narrow?360:760,left=35,right=W-20,top=75,bottom=Y(235,215),v=d.numbers;
  const coords=d.curve.map(r=>`${left+(right-left)*r.d/8},${bottom-(bottom-top)*r.p}`).join(' ');
  let b=group('profile',line(left,top,left,bottom)+line(left,bottom,right,bottom)+`<polyline class="t-trace" points="${coords}"/>`+text(left,bottom+18,'zero','t-small')+text(right,bottom+18,'d = eight','t-small','end'));
  const x=left+(right-left)*s.d/8,y=bottom-(bottom-top)*v.probability;
  b+=group('selected',`<circle cx="${x}" cy="${y}" r="5" class="t-hot"/>`+text(14,Y(282,258),'Exact freezing probability = '+fmt(v.probability))+text(14,Y(306,282),'Gumbel CDF at d − log n = '+fmt(v.gumbel),'t-small'));
  b+=group('threshold',text(14,Y(341,309),'Fixed positive noise: threshold = '+fmt(v.threshold))+text(14,Y(365,333),'d exceeds threshold: '+(v.frozen?'yes':'no'),'t-small'));
  const dx=(W-36)/s.n;b+=group('matrix',d.p.map((j,i)=>rect(18+i*dx,Y(400,356)+j*4,Math.max(1,dx-2),3,'t-bar')).join(''));
  b+=text(14,Y(410,367)+s.n*4,s.order?'Ranks shown for σ ∘ reversal.':'Ranks shown for σ; fixed illustrative waits.','t-small');
  return page(narrow,'The exact freezing profile','Curve is a probability; matrix is one fixed-noise path',b,Y(438,390)+s.n*4);
 }
 function parity(s,d,narrow){
  const W=narrow?360:760;let body='';
  for(const [row,p,name] of [[0,d.odd,'Odd size, reflection about zero'],[1,d.even,'Even size, reflection about one half']]){
   const y=83+row*(narrow?209:235),dx=(W-36)/p.labels.length;let b=text(14,y,name,'t-label');
   const reveal=s.cursor*p.labels.length;
   p.labels.forEach((label,i)=>{
    const j=p.tau[i],hot=p.oddCycles.some(c=>c.includes(label));
    b+=text(18+(i+.5)*dx,y+(narrow?23:30),label,'t-small','middle');
    const fraction=Math.min(1,Math.max(0,reveal-i));
    if(fraction>0){
     const x=18+(i+.5)*dx,top=y+(narrow?29:40),bottom=y+(narrow?52:72),target=18+(j+.5)*dx;
     b+=line(x,top,x+fraction*(target-x),top+fraction*(bottom-top),hot?'t-odd-edge':'t-axis');
    }
    b+=text(18+(i+.5)*dx,y+(narrow?70:88),label,'t-small','middle');
   });
   b+=text(14,y+(narrow?92:112),`O = ${p.O}; Ω = ${p.Omega}; n = ${p.labels.length}`)+text(14,y+(narrow?112:134),`Boundary-touched cycles: ${p.boundary.length}`,'t-small');
   const axis=y+(narrow?173:198),x=key=>project(key,-10,10,30,W-30);
   b+=text(14,axis-34,'Fixed-wait log times d·i + log Eᵢ','t-small')+line(30,axis,W-30,axis);
   for(const tick of [-10,0,10])b+=line(x(tick),axis-3,x(tick),axis+3)+text(x(tick),axis+16,tick,'t-small','middle');
   p.keys.forEach((key,i)=>b+=point(x(key),axis-7-(i%3)*7,3,'t-hot'));
   body+=group(row?'even-panel':'odd-panel',b);
  }
  const warning=narrow?513:558;
  body+=group('limit-warning',text(14,warning,'No infinite rank or stabilization is computed.','t-small')+text(14,warning+20,'Partial arrows reveal the fixed finite ranks.','t-small'));
  return page(narrow,'Two centered parity constructions','Fixed waits; reverse input labels, then look up ranks',body,warning+37);
 }
 function prescribed(s,d,narrow){
  const W=narrow?360:760,dx=(W-36)/s.ell;let b='';
  d.p.forEach((j,i)=>{const x=18+(i+.5)*dx,a=18+(j+.5)*dx;b+=line(x,102,a,166,'t-odd-edge')+text(x,92,i+1,'t-small','middle')+text(x,185,i+1,'t-small','middle');});
  b=group('cycle',b)+group('intervals',text(14,224,`Max label step = ${d.numbers.maxStep}`)+text(14,252,`Log-time interval width = ${fmt(d.numbers.intervalWidth)}`));
  d.intervals.forEach((r,i)=>{const x=18+(i+.5)*dx,y=305-(r.lo+r.hi)*6;b+=rect(x-4,y,8,Math.max(1,(r.hi-r.lo)*12),'t-hot');});
  b+=group('reflected',text(14,342,s.order?'Pair with a reflected identity block: length '+2*s.ell:'This prescribed cycle has length '+s.ell)+text(14,369,'Buffers and remote contamination are not drawn.','t-small')+text(14,394,'α* and local trial probabilities remain symbolic.','t-small'));
  return page(narrow,'A bounded-step prescribed cycle','Odd labels ascend, then even labels descend',b,416);
 }
 function local(s,d,narrow){
  const W=narrow?360:760,dx=(W-35)/10;let b='';
  for(let j=5;j<=14;j++){
   const i=j-5,x=17+(i+.5)*dx,isCentral=d.central.includes(j),matches=d.owners[j-1]===d.localOwners[i];
   b+=rect(x-dx/2+1,83,dx-2,125,isCentral?'t-interior':'t-muted')+text(x,105,j,'t-small','middle')+text(x,147,d.localOwners[i],'t-small','middle')+text(x,187,d.owners[j-1],'t-small','middle');
   if(isCentral)b+=text(x,232,matches?'=':'≠','t-label','middle');
  }
  const axis=345,x=key=>project(key,-3,19,28,W-24);
  let races=text(14,300,'Fixed-wait log times; orange labels in the block','t-small')+line(28,axis,W-24,axis);
  for(const tick of [-3,0,6,12,19])races+=line(x(tick),axis-3,x(tick),axis+3)+text(x(tick),axis+18,tick,'t-small','middle');
  d.keys.forEach((key,i)=>races+=point(x(key),axis-6-(i%4)*8,3,i>=4&&i<14?'t-hot':'t-bar'));
  b=group('owners',b+text(14,267,'Rows: rank slot, local owner, global owner.','t-small')+races);
  b+=group('interior',text(14,394,`Interior ranks: ${d.central.join(', ')}`,'t-small')+text(14,418,`Observed mismatches: ${d.numbers.mismatches}`));
  b+=text(14,446,'C₄ w ≤ h is not checked: C₄ is unspecified.','t-small')+text(14,471,'This path is illustrative, without a probability estimate.','t-small');
  return page(narrow,'Compare owners of interior ranks','Block [five, fourteen] in eighteen fast-first clocks',b,492);
 }
 function trials(s,d,narrow){
  const W=narrow?360:760,cols=narrow?4:8,dx=(W-28)/cols;let b='';
  d.success.forEach((yes,i)=>{const x=14+(i%cols)*dx,y=85+Math.floor(i/cols)*84,on=i<d.numbers.exposed;
   b+=rect(x+2,y,dx-5,48,'t-muted')+rect(x+dx/4,y+4,dx/2,40,on&&yes?'t-bar':'t-interior')+text(x+dx/2,y+67,on?(d.spoiled[i]?'spoiled':yes?'success':'failure'):'hidden',narrow?'t-small':'t-tiny','middle');});
  b=group('trials',b);const y=narrow?289:230;
  const ruler=value=>project(value,0,32,20,W-25);
  let region=text(14,y,`q = ${s.q}; h = ${d.h}; interior size = ${d.numbers.centralSize}`);
  region+=line(ruler(0),y+38,ruler(32),y+38)+rect(ruler(0),y+29,ruler(s.q)-ruler(0),18,'t-muted');
  region+=rect(ruler(d.h),y+29,ruler(s.q-d.h)-ruler(d.h),18,'t-interior');
  region+=text(14,y+66,'Box length with both integer margins','t-small');
  region+=line(ruler(0),y+103,ruler(32),y+103)+rect(ruler(0),y+95,ruler(d.numbers.boxOverW2)-ruler(0),16,'t-bar');
  region+=point(ruler(d.numbers.boxOverW2),y+103,4)+text(14,y+133,`q / w² = ${fmt(d.numbers.boxOverW2)} on the 0–32 ruler`,'t-small');
  b+=group('central',region);
  b+=group('surviving',text(14,y+160,'Illustrative unspoiled successes: '+d.numbers.good)+text(14,y+184,'Local independence does not imply independent spoiling.','t-small')+text(14,y+208,'Only the w² lower scale is concluded.','t-small'));
  return page(narrow,'Keep a successful local trial','Schematic outcomes; not a Luce probability experiment',b,y+229);
 }
 function hypothesis(s,d,narrow){
  const W=narrow?360:760,x=i=>20+(W-40)*(i-1)/(s.q-1);
  const y=(wide,compact)=>narrow?compact:wide;
  let b=rect(x(d.lo),y(96,86),x(d.hi)-x(d.lo),y(95,75),'t-interior');
  for(let i=1;i<=s.q;i++)b+=text(x(i),y(212,180+(s.q>20&&i%2?18:0)),i,narrow?'t-small':'t-tiny','middle');
  d.vertices.forEach((i,k)=>{const j=d.vertices[(k+1)%d.vertices.length];b+=line(x(i),y(120,103),x(j),y(167,143),'t-odd-edge');});
  b=group('one-cycle',b)+group('count-span',text(14,y(252,224),`One cycle: vertices = ${d.numbers.vertices}`)+text(14,y(279,246),`Layer span = ${d.numbers.span}`));
  b+=group('hypothesis',text(14,y(317,273),'UNPROVED: probability ≥ bH exp(−CH x)')+text(14,y(346,295),'q = ceil(BH x w²), h = floor(q / four)','t-small')+text(14,y(373,317),'Constants and w₂ stay symbolic.','t-small')+text(14,y(400,339),'q is chosen for geometry; no fitted constants.','t-small'));
  const plotTop=y(443,381),plotBottom=plotTop+88,px=value=>project(value,1,6,35,W-36),
   py=value=>project(value,1,6,plotBottom,plotTop);
  let plot=text(14,plotTop-17,'Pre-rounding box scale q★ / (B_H w²) = x','t-small');
  plot+=line(px(1),plotBottom,px(6),plotBottom)+line(px(1),plotBottom,px(1),plotTop);
  plot+=line(px(1),py(1),px(6),py(6),'t-cut')+point(px(s.x),py(s.x),5);
  for(const mark of [1,6])plot+=text(px(mark),plotBottom+18,mark,'t-small','middle');
  plot+=text(14,plotBottom+42,`x = ${fmt(s.x)}; the illustrated integer q above is separate.`,'t-small');
  b+=group('x-factor',plot);
  return page(narrow,'Span versus number of vertices','Central-half geometry of the local hypothesis',b,plotBottom+61);
 }
 function reduction(s,d,narrow){
  const W=narrow?360:760,base=310,pts=[];
  for(let i=0;i<=100;i++){const z=1+11*i/100,y=Math.log(Math.exp((1-s.exponent)*z)/z);pts.push(`${30+(W-50)*i/100},${base-10*(y+2)}`);}
  let b=group('conditional',text(14,88,'ASSUME LocalLongCycles for this arrangement')+text(14,116,'Independent local trials + comparison → logarithm','t-small'));
  b+=group('trial-factor',line(30,164,30,base)+line(30,base,W-20,base)+`<polyline class="t-trace" points="${pts.join(' ')}"/>`+text(14,340,`u^(1 − C_H α) / log u = ${fmt(d.numbers.trialFactor)}`)+text(14,366,`C_H α = ${fmt(s.exponent)} < one`));
  b+=`<circle cx="${30+(W-50)*(s.logU-1)/11}" cy="${base-10*(Math.log(d.numbers.trialFactor)+2)}" r="4" class="t-hot"/>`;
  b+=text(14,395,'Log vertical scale; unknown prefactors omitted.','t-small')+text(14,419,'The local hypothesis remains unestablished.','t-small');
  return page(narrow,'Conditional trial amplification','u = nd²; x = α log u',b,442);
 }
 const api={tail:(s,d,n)=>tailSurvival(s,d,n,false),oddTail:(s,d,n)=>tailSurvival(s,d,n,true),directional,frequency,bounded,scale:largestScale,conjecture:(s,d,n)=>scale(s,d,n,true),freezing,parity,prescribed,local,trials,hypothesis,reduction};
 root.LuceTailsFigures=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
