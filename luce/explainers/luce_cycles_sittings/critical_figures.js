(function(root) {
  'use strict';
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const colors=['#4879a8','#be7841','#6d9364','#9874a4','#ab5e6d','#57999b'];
  const text=(x,y,s,size=14)=>`<text x="${x}" y="${y}" fill="currentColor" font-size="${size}" style="font-size:${size}px">${esc(s)}</text>`;
  const group=(name,body)=>`<g data-light="${name}">${body}</g>`;
  const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>`;
  const line=(x,y,a,b,c='currentColor')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="2"/>`;
  const f=x=>Number(x).toPrecision(4);
  function frame(narrow,title,body,height=420) {
    const width=narrow?340:700;
    return {width,height,drawing:`<g font-family="system-ui,sans-serif">${text(12,25,title,narrow?15:16)}${body}</g>`};
  }
  function partition(s,d,narrow) {
    const width=narrow?340:700, W=width-40;
    let x=20, body=group('partition',d.masses.map((p,i)=>{const r=rect(x,65,W*p,42,colors[i]);x+=W*p;return r;}).join(''));
    body+=text(20,132,'Constructed masses; no Luce draw',narrow?13:15);
    body+=group('squares',d.masses.map((p,i)=>rect(20,165+i*39,W*p*p,24,colors[i])+text(26+W*p*p,183+i*39,`p${i+1}² = ${f(p*p)}`,12)).join(''));
    body+=group('moment',text(20,348,`Σ p² = P(same block) = ${f(d.numbers.square)}`,narrow?13:17));
    body+=group('benchmark',line(20,373,20+W,373)+line(20+W/2,365,20+W/2,381)+text(20,405,'PD(1) mean: 1/2; Δ(κ) unspecified',narrow?12:16));
    body+=rect(20,369,W*d.numbers.square,8,colors[0]);
    return frame(narrow,'The second moment of a mass partition',body,425);
  }
  function dust(s,d,narrow) {
    const left=42, right=314, top=77, bottom=157;
    const x=p=>left+(right-left)*p, y=p=>bottom-(bottom-top)*p;
    const ink='var(--accent)', warm='var(--warm)', surface='var(--surface)';
    function label(px,py,value,size=12,anchor='start',className='') {
      return `<text x="${px}" y="${py}" text-anchor="${anchor}" class="${className}" style="font-size:${size}px">${esc(value)}</text>`;
    }
    function point(px,py,r,fill,stroke,attrs='') {
      return `<circle cx="${px}" cy="${py}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.35" ${attrs}/>`;
    }
    function chart(title,quantity,ticks,unit) {
      let out = label(16,48,title,16,'start','plot-heading') + label(left,66,quantity,13);
      out += `<rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" class="chart-paper"/>`;
      for (const level of [0,.25,.5,.75,1]) {
        const py=y(level);
        out += `<line x1="${left}" y1="${py}" x2="${right}" y2="${py}" class="guide"/>`;
        out += label(left-7,py+4,level,11,'end','tick');
      }
      for (const [position,value] of ticks) {
        const px=x(position);
        out += `<line x1="${px}" y1="${top}" x2="${px}" y2="${bottom+3}" class="guide"/>`;
        out += label(px,173,value,11,'middle','tick');
      }
      return out+label((left+right)/2,191,unit,12,'middle');
    }

    let finite=chart('Constructed permutation · 16 labels','Fraction of labels in short cycles',
      [[0,'0'],[.25,'¼'],[.5,'½'],[.75,'¾'],[1,'1']],'Cycle fraction cutoff ε');
    const stairs = d.jumps.map(jump=>`H ${x(jump.at)} V ${y(jump.after)}`).join(' ');
    finite += `<path d="M ${left} ${bottom} ${stairs} H ${right}" class="trace observed" data-dust-staircase=""/>`;
    const cutoff=x(s.epsilon), massY=y(d.numbers.shortMass);
    finite += group('cutoff',`<line x1="${cutoff}" y1="${top-3}" x2="${cutoff}" y2="${bottom+3}" class="cursor" data-dust-cutoff=""/>`);
    finite += `<line x1="${left}" y1="${massY}" x2="${cutoff}" y2="${massY}" class="cursor"/>`;
    for (const jump of d.jumps) {
      const px=x(jump.at);
      finite += `<g data-link="dust-length-${jump.length}">` +
        point(px,y(jump.before),3,surface,ink,'data-dust-open=""') +
        point(px,y(jump.after),3,ink,surface,'data-dust-closed=""') + '</g>';
    }
    finite += point(cutoff,massY,4.5,warm,surface,'data-dust-current=""');
    finite += group('short-mass',label(left,212,`ε = ${s.epsilon}   ·   M₁₆(ε) = ${d.numbers.shortMass*d.n} / ${d.n}`,13));
    let cycleX=left;
    const strip = d.masses.map((mass,i) => {
      const span=(right-left)*mass, length=d.lengths[i];
      const tile=`<g data-link="dust-length-${length}">`+
        `<rect x="${cycleX}" y="222" width="${span}" height="20" rx="2" fill="${d.short[i]?'var(--warm-wash)':'var(--wash)'}" stroke="${d.short[i]?warm:ink}" data-dust-cycle="${length}" data-short="${d.short[i]}"/>`+
        label(cycleX+span/2,236,length,12,'middle')+'</g>';
      cycleX+=span;
      return i===0?group('largest',tile):tile;
    }).join('');
    finite += group('cycles',strip+label(left,258,'Shaded cycles have length ≤ 16ε',11));

    const maxDepth=300000, depthX=depth=>x(depth/maxDepth);
    let bound=chart('Critical-window theorem bound','Upper bound divided by Cκ',
      [[0,'0'],[1/3,'100,000'],[2/3,'200,000'],[1,'300,000']],'Cutoff depth −log₁₀ ε  →  ε ↓ 0');
    const q=d.boundFraction, crossX=depthX(d.boundDepth), crossY=y(q);
    bound += `<rect x="${crossX}" y="${crossY}" width="${right-crossX}" height="${bottom-crossY}" fill="var(--warm-wash)" data-dust-bound-region=""/>`;
    const curve=Array.from({length:81},(_,i) => {
      const t=i/80;
      return `${i===0?'M':'L'} ${x(t)} ${y(10**(-d.numbers.exponent*maxDepth*t))}`;
    }).join(' ');
    bound += `<path d="${curve}" class="trace observed" data-dust-bound-curve=""/>`;
    bound += `<path d="M ${left} ${crossY} H ${crossX} V ${bottom}" fill="none" class="cursor"/>`;
    bound += point(crossX,crossY,4.5,warm,surface,'data-dust-bound-crossing=""');
    bound += label(left,212,'E Mₙ(ε) / Cκ ≤ εᵃ once n ≥ n₀',13);
    bound += label(left,232,`For a ${Math.round(100*q)}% target, depth ≥ ${Math.ceil(d.boundDepth).toLocaleString('en-US')}`,13);
    bound += label(left,251,'a = 1 / [64(e⁸ − 1)],  Cκ and n₀ unspecified',11);

    const body=finite+`<g transform="translate(${narrow?'0 230':'350 0'})">${bound}</g>`;
    const footerY=narrow?503:284;
    const limits=label(16,footerY,'1. Fix ε and take limsup as n → ∞.',13)+
      label(narrow?16:366,footerY+(narrow?18:0),'2. Then ε ↓ 0, and the upper bound → 0.',13);
    return frame(narrow,'Short-cycle mass and the theorem bound',body+group('limits',limits),narrow?532:300);
  }
  root.LuceCriticalFigures={partition,dust,esc,text,group,rect,line,frame,colors,f};
  if(typeof module!=='undefined') module.exports=root.LuceCriticalFigures;
})(globalThis);

(function(root) {
  'use strict';
  const F=root.LuceCriticalFigures||require('./critical_figures.js');
  const {text:T,group:G,rect:R,line:ln,frame,colors:C,f}=F;
  const W=narrow=>(narrow?340:700)-40;
  function rail(x,y,width,value,max,color) {
    const end=x+width*value/max;
    return ln(x,y,x+width,y,'#9998')+ln(x,y,end,y,color)+
      `<circle cx="${end}" cy="${y}" r="3" fill="${color}"/>`;
  }
  function words(x,y,s,width,size=13) {
    const max=Math.floor(width/(size*.55));let lines=[''];
    for(const word of s.split(' ')){let j=lines.length-1;if((lines[j]+' '+word).trim().length>max)lines.push(word);else lines[j]=(lines[j]+' '+word).trim();}
    return lines.map((s,i)=>T(x,y+i*(size+5),s,size)).join('');
  }
  function graph(p,y,width,edges=null) {
    const n=p.length,step=(width-30)/n,xx=i=>30+step*(i+.5);let out='';
    p.forEach((j,i)=>{const visible=edges===null||edges.some(([u,v])=>u===i&&v===j);if(!visible)return;const a=xx(i),b=xx(j),h=18+Math.abs(i-j)*6;
      out+=`<path d="M ${a} ${y} Q ${(a+b)/2} ${y-h} ${b} ${y}" fill="none" stroke="${C[i%C.length]}" stroke-width="2"/>`;
      out+=`<circle cx="${b}" cy="${y-2}" r="3" fill="${C[i%C.length]}"/>`;
    });
    p.forEach((_,i)=>out+=`<circle cx="${xx(i)}" cy="${y+8}" r="10" fill="${C[i%C.length]}"/>`+T(xx(i)-4,y+12,i+1,width===300?12:11));return out;
  }
  function deadlines(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),cell=Math.min(y(43,29),(width-45)/5);let body=T(20,52,'Allowed: allotted part and rank ≤ deadline',13);
    body+=G('board',d.b.map((b,i)=>T(22,y(82,71)+i*cell,`i${i+1}`,12)+Array.from({length:5},(_,j)=>R(55+j*cell,y(62,57)+i*cell,cell-2,cell-2,j+1<=b&&d.part[j]===d.rows[i]?(d.part[j]?C[2]:C[0]):'#9c9c9c44')).join('')).join(''));
    body+=G('fixed',d.fixed.map(([i,j])=>`<circle cx="${55+j*cell+(cell-2)/2}" cy="${y(62,57)+i*cell+(cell-2)/2}" r="5" fill="currentColor"/>`).join('')+T(20,y(303,222),`Admissible: ${d.all.length}; after history: ${d.completions.length}`,13));
    body+=G('deadlines',d.seconds.map((v,i)=>ln(25,y(335,246)+i*y(18,16),25+width,y(335,246)+i*y(18,16),'#aaa')+ln(25+width*v/7,y(329,240)+i*y(18,16),25+width*v/7,y(341,252)+i*y(18,16),C[1])+T(28,y(332,243)+i*y(18,16),`S${i+1}=${f(v)}; b${i+1}=${d.b[i]}`,y(11,12))).join(''));
    body+=G('query',T(20,y(447,327),`${s.query?'Next row':'Next rank'}: ${d.current+1}`,14)+T(20,y(472,347),`Candidates: ${d.candidates.map(i=>i+1).join(', ')}`,14));
    body+=G('counts',words(20,y(500,370),`Completion counts: ${d.counts.join(', ')}. Uniform next choice = ${f(d.numbers.probability)}.`,width));
    return frame(narrow,'Deadlines and the next eligible choice',body,y(550,420));
  }
  function switching(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow);let body=G('eligibility',T(20,y(56,49),`Head 2 deadline ${d.b[1]}; head 4 deadline ${d.b[3]}`,13)+T(20,y(81,68),`Largest free rank: 5; eligible: ${d.numbers.eligible?'yes':'NO'}`,13));
    body+=G('time-tick',ln(20,y(105,82),20+width,y(105,82),'#999')+ln(20+width*d.seconds[1]/7,y(99,76),20+width*d.seconds[1]/7,y(111,88),C[1]));
    body+=G('paths',graph(d.p,y(160,119),width,[[0,1],[2,3],...(s.omitted?[]:[[4,5]])])+words(20,y(198,149),s.omitted?'Edge 5 → 6 is fixed by conditioning, omitted from this graph.':'Three revealed open paths; heads 2, 4, 6.',width));
    body+=G('original',graph(d.p,y(290,211),width)+T(20,y(318,245),`Constructed completion; same: ${d.numbers.shownSame?'yes':'no'}`,13));
    body+=G('swapped',graph(d.swapped,y(393,279),width)+T(20,y(422,313),`Swap heads 2 and 4; admissible: ${d.numbers.swapAdmissible?'yes':'NO'}`,12));
    body+=G('halves',T(20,y(456,335),`Exact admissible count: ${d.admissible.length}`,14)+T(20,y(482,355),`Same / total = ${d.numbers.sameCount}/${d.admissible.length}`,14));
    body+=words(20,y(510,380),d.numbers.eligible?'All hypotheses shown here hold; switching exchanges the two events.':'Eligibility fails; the one-half assertion is not applied.',width);
    return frame(narrow,'The involution exchanges join and split',body,y(560,430));
  }
  function multiswitch(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),step=width/d.r;let body=G('paths',d.block.map((b,i)=>R(20+i*step,y(76,68),step-4,y(45,35),C[b%C.length])+T(26+i*step,y(104,92),`P${i+1}`,14)).join(''));
    const clockX=20, clockY=y(68,61), clockWidth=width;
    body+=G('eligibility',T(20,53,`All heads: S = ${f(d.secondTime)} > last rank ${d.r}`,13)+
      rail(clockX,clockY,clockWidth,d.secondTime-d.r,2,C[1])+ln(clockX,clockY-3,clockX,clockY+3,C[0]));
    body+=G('permutations',T(20,y(161,130),`${d.r}! = ${d.all.length} equally likely permutations`,15)+words(20,y(193,155),'Condition on every other free image. Each head can take every remaining tail.',width));
    body+=G('partition',words(20,y(249,214),'Specified blocks: '+d.groups.map(g=>'{'+g.map(i=>i+1).join(', ')+'}').join(' '),width,15));
    body+=G('factorials',T(20,y(310,263),`Count = ∏ (block size − 1)! = ${d.matches.length}`,narrow?12:16)+T(20,y(344,285),`Probability = ${d.matches.length}/${d.all.length} = ${f(d.numbers.partitionProbability)}`,14));
    body+=G('frequency',R(20,y(375,300),width,y(28,24),'#9994')+R(20,y(375,300),width*d.numbers.partitionProbability,y(28,24),C[1]));
    body+=words(20,y(440,358),'Blocks are specified sets of marks, not merely a list of cycle lengths.',width);
    return frame(narrow,'A uniform permutation of marked paths',body,y(490,407));
  }
  function clocks(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),axisMax=Math.max(10,d.cursor*1.05,...d.S.map(v=>v*1.05)),scale=width/axisMax;let body=G('timeline',d.T.map((t,i)=>ln(25,y(75,65)+i*y(33,27),25+width,y(75,65)+i*y(33,27),'#9995')+ln(25+t*scale,y(75,65)+i*y(33,27),25+d.S[i]*scale,y(75,65)+i*y(33,27),C[0])+`<circle cx="${25+t*scale}" cy="${y(75,65)+i*y(33,27)}" r="4" fill="${C[0]}"/>`+ln(25+d.S[i]*scale,y(68,58)+i*y(33,27),25+d.S[i]*scale,y(82,72)+i*y(33,27),C[1])+T(26,y(67,57)+i*y(33,27),`i${i+1}: b=${d.b[i]}`,y(11,12))).join(''));
    body+=G('cursor',ln(25+d.cursor*scale,y(58,50),25+d.cursor*scale,y(253,210),C[2])+T(20,y(280,235),`A(exp u) = ${d.numbers.cursorActive}`,14));
    body+=G('identity',T(20,y(314,258),`j=${s.j}; tⱼ=${f(d.at)}; A(tⱼ)=${d.numbers.active}`,14)+T(20,y(345,279),`#{b ≤ j−1} = ${d.numbers.deadlineCount}`,14)+T(20,y(374,300),`j − A(tⱼ) = ${d.numbers.identityRight}`,14));
    const clauses=['Centring: symbolic A₂, B₁; bulk ranks only.','Active count: 19w/20 to 21w/20 with high probability.','Displacements: R/20; R = ceil(K w log w).','Deadlines: M₁ and M₂ have different tail estimates.'];
    body+=G('clause',words(20,y(414,330),clauses[s.clause],width,14));
    body+=words(20,y(480,374),'Constructed positive waits; not a large-w probability estimate. All T and S distinct here: '+(d.numbers.noTies?'yes':'NO'),width,12);
    return frame(narrow,'First times, second times and activity',body,y(535,428));
  }
  function supply(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow), time=x=>20+width*x/16;
    const tickY=y(75,66), clockRanks=d.T.slice().sort((a,b)=>a-b);
    let times=ln(time(0),tickY,time(16),tickY,'#9998');
    times+=clockRanks.map(t=>ln(time(t),tickY,time(t),tickY+5,C[0])).join('');
    times+=d.S.map(t=>ln(time(t),tickY-5,time(t),tickY,C[1])).join('');
    let body=T(20,48,`First (blue), second (orange); wait = ${f(d.numbers.lag)}`,12)+
      G('history',times+graph(d.p,y(144,119),width,d.fixed)+T(20,y(190,149),`Cut j=${s.cut}; ${s.order?'fast last':'fast first'}`,14));
    body+=G('query',T(20,y(222,174),d.secondary?`Secondary row ${d.current+1}; p=${13-s.cut}`:`Primary rank ${s.cut}`,15));
    body+=G('candidates',words(20,y(262,202),'Free eligible '+(d.secondary?'ranks: ':'rows: ')+d.candidates.map(i=>i+1).join(', '),width,14));
    body+=G('singletons',words(20,y(323,246),'Required singleton subset: '+(d.singletons.map(i=>i+1).join(', ')||'empty'),width,14)+R(20,y(351,275),width*Math.min(1,d.singletons.length/Math.max(1,d.candidates.length)),22,C[2]));
    body+=G('bounds',T(20,y(407,311),`Candidate count: ${d.candidates.length}`,15)+words(20,y(439,339),'Source: between 19w/20 and 21w/20, with at least p₀w prescribed singletons, simultaneously in its bulk ranges.',width,13));
    body+=words(20,y(508,397),'Constructed query history; p₀ and the large-w threshold are unspecified.',width,12);
    return frame(narrow,'Candidates at the observed query',body,y(555,435));
  }
  function twoPaths(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow);let body=G('marks',R(20,y(75,58),width*.38,30,C[0])+T(24,y(97,80),'First marked path',13)+R(20+width*.52,y(125,98),width*.48,30,C[2])+T(24+width*.52,y(147,120),'Second path',13));
    body+=G('cuts',ln(22,y(206,158),20+width,y(206,158))+T(20,y(190,147),'s₂+R',12)+T(20+width*.35,y(231,178),'s₂−R',12)+T(20+width*.65,y(190,147),'s₂−R−N',12));
    body+=G('closed',R(20,y(264,192),width*s.f,28,C[1])+T(20,y(318,232),`Illustrative P(F) = ${f(s.f)}`,14));
    body+=G('bound',R(20,y(343,244),width*d.numbers.mainBound,28,C[0])+T(20,y(400,288),`Main term (1−P(F))/2 = ${f(d.numbers.mainBound)}`,narrow?12:16)+T(20,y(428,307),'Full source upper bound: main term + o(1)',narrow?12:15));
    body+=G('stops',words(20,y(469,333),['F: first path already closed; second starts as a singleton.','Switch: distinct eligible paths, conditional one-half law.','Merger/failure/timeout: controlled error, not ignored.'][s.stop],width,13));
    body+=words(20,y(531,385),'N=floor(w^1.9), separation >3R; all cuts must lie in the source supply range. No fitted error is drawn.',width,12);
    return frame(narrow,'Two paths and an early closure event',body,y(590,430));
  }
  function noCut(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),cell=Math.min(y(42,26),(width-50)/6);let body='';
    body+=G('cut',d.p.map((j,i)=>Array.from({length:6},(_,r)=>R(40+r*cell,y(64,51)+i*cell,cell-2,cell-2,d.A.includes(i)===d.A.includes(r)?'#9992':'#be784144')).join('')).join(''));
    const axisX=40+6*cell+15, axisW=20+width-axisX, axisY=y(104,88);
    const marginX=frac=>axisX+axisW*frac;
    const high=(s.order?.5:1)-s.epsilon;
    body+=G('margin',T(axisX,axisY-12,'Bulk q/n',12)+ln(axisX,axisY,axisX+axisW,axisY,'#9998')+
      ln(marginX(s.epsilon),axisY,marginX(high),axisY,C[1])+[s.epsilon,high].map(v=>
        ln(marginX(v),axisY-5,marginX(v),axisY+5,C[1])).join('')+
      d.bulk.map(q=>`<circle cx="${marginX(q/d.n)}" cy="${axisY}" r="3" fill="${C[0]}"/>`).join('')+
      T(20,y(322,228),`ε=${f(s.epsilon)}; bulk cuts: ${d.bulk.join(', ')}`,12));
    body+=G('edges',d.p.map((j,i)=>`<circle cx="${40+j*cell+(cell-2)/2}" cy="${y(64,51)+i*cell+(cell-2)/2}" r="5" fill="${C[i%2]}"/>`).join(''));
    body+=G('sets',T(20,y(339,250),`${s.order?'Oq':'[q]'} = {${d.A.map(i=>i+1).join(', ')}}`,14)+T(20,y(367,272),`Shown set preserved: ${d.numbers.shownPreserved?'yes':'no'}`,14));
    body+=G('law',T(axisX,y(160,131),'Finite P [0,1]',12)+
      T(axisX,y(186,151),'This set',12)+rail(axisX,y(197,161),axisW,d.numbers.preservedProbability,1,C[0])+
      T(axisX,y(227,188),'Any bulk cut',12)+rail(axisX,y(239,197),axisW,d.numbers.anyBulkPreserved,1,C[1])+
      T(20,y(401,301),`Exact six-label Luce mass sum: ${f(d.numbers.totalLaw)}`,narrow?12:15)+
      T(20,y(430,322),`P(this set preserved) = ${f(d.numbers.preservedProbability)}`,narrow?12:15)+
      T(20,y(459,343),`P(any bulk cut preserved) = ${f(d.numbers.anyBulkPreserved)}`,narrow?12:15));
    body+=words(20,y(503,368),'Matrix: constructed two-cycle example. Probabilities: all 720 permutations, exact finite Luce masses. No asymptotic conclusion from size six.',width,12);
    return frame(narrow,'Crossing an ordinary or folded cut',body,y(560,425));
  }
  function weighted(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow);let body=G('weights',d.weights.map((a,i)=>R(20,y(68,55)+i*y(39,32),width*a/7,23,C[i])+T(26+width*a/7,y(85,72)+i*y(39,32),`a${i+1}=${f(a)}`,12)).join(''));
    body+=G('completion',words(20,y(211,156),'Shown cycles: '+d.shown.map(c=>'{'+c.nodes.map(i=>i+1).join(',')+'}: '+f(c.mass)).join('; '),width,14));
    body+=G('cutoff',ln(20+width*s.t/7,y(61,48),20+width*s.t/7,y(182,146),C[1])+T(20,y(274,200),`t=${f(s.t)}; shown short mass=${f(d.numbers.shownShort)}`,narrow?12:15));
    body+=G('enumeration',d.sums.map((v,i)=>R(20,y(304,217)+i*y(25,19),width*v/7,15,C[i%3])+T(Math.min(26+width*v/7,width-42),y(317,230)+i*y(25,19),`${i+1}: ${f(v)}`,y(11,12))).join(''));
    body+=G('mean',T(20,y(488,352),`Mean over six permutations = ${f(d.numbers.mean)}`,narrow?12:16)+T(20,y(517,373),`Mean ≤ t: ${d.numbers.mean<=s.t+1e-10?'yes':'NO'}`,14));
    body+=words(20,y(551,396),'The bound is an expectation. A single completed permutation may carry more than t in short cycles.',width,12);
    return frame(narrow,'Uniform completion with positive weights',body,y(610,435));
  }
  function parts(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow);let body=G('parts',graph(d.all[0],y(135,99),width,[[0,1],[2,3],[4,5],[6,7],[7,6]])+words(20,y(175,130),'Part A: heads 2,4 to tails 1,3. Part B: head 6 to tail 5. Cycle {7,8} is already closed.',width,13));
    body+=G('completions',T(20,y(256,190),`Uniform completions: 2; r=2; t=${f(s.t)}`,14)+T(20,y(289,213),`New short masses: ${d.full.join(', ')}`,14)+T(20,y(322,236),`Full uniform mean = ${f(d.numbers.uniformFullMean)}`,14));
    body+=G('tv',R(20,y(348,251),width*d.numbers.tv,22,C[1])+T(20,y(398,291),`Actual TV = ${f(d.numbers.tv)}; |B|=${d.B.length}`,14)+T(20,y(428,311),`Perturbed B mean = ${f(d.numbers.perturbedMean)}`,14));
    const budgetX=narrow?177:270, budgetW=20+width-budgetX;
    body+=G('budget',T(20,y(464,337),`rt = ${f(d.numbers.exactBound)}`,15)+
      rail(budgetX,y(460,331),budgetW,d.numbers.exactBound,20,C[0])+
      T(20,y(493,359),`rt + |B|δ = ${f(d.numbers.approxBound)}`,15)+
      rail(budgetX,y(489,354),budgetW,d.numbers.approxBound,20,C[1])+
      T(budgetX,y(513,373),'Bounds scale 0–20',12));
    body+=words(20,y(537,392),'Mixture tilts toward the first completion. Initial closed cycles are excluded from newly completed mass.',width,12);
    return frame(narrow,'Complete each matching part in turn',body,y(590,432));
  }
  function holdback(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow);let body=G('held',Array.from({length:6},(_,i)=>R(20+i*width/6,y(78,59),width/6-4,35,d.held.includes(i)?C[1]:i>=4?C[2]:C[0])+T(25+i*width/6,y(102,83),i+1,12)).join('')+words(20,y(145,116),'Orange slots are held in part A; green slots belong to the other, unexposed part.',width));
    body+=G('history',graph(d.shown,y(252,184),width,d.fixed)+T(20,y(288,218),`Exposed in part A: ${d.numbers.phaseSteps} edges`,14));
    body+=G('other-part',R(20+width*2/3,y(309,228),width/3,28,'#6d936455')+T(20,y(366,270),'No edges of part B are revealed.',14));
    const scaleX=narrow?211:327, scaleW=20+width-scaleX;
    body+=G('probability',T(20,y(403,293),`Exact closures: ${d.numbers.closedCount}/${d.numbers.total}`,14)+
      T(20,y(434,315),`Closure probability = ${f(d.numbers.closureProbability)}`,14)+
      rail(scaleX,y(430,309),scaleW,d.numbers.closureProbability,3,C[0]));
    body+=G('bound',T(20,y(473,342),`Declared switch bound K=${f(s.K)}`,14)+
      T(20,y(503,364),`K/k = ${f(d.numbers.bound)}`,16)+
      rail(scaleX,y(499,358),scaleW,d.numbers.bound,3,C[1])+T(scaleX,y(517,375),'Scale 0–3',12));
    body+=words(20,y(545,395),'The law is product uniform, so every declared K ≥ 1 is valid here. Other parts remain unexposed throughout.',width,12);
    return frame(narrow,'Hold slots while other parts stay open',body,y(595,436));
  }
  function geometry(s,d,narrow,aside='') {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),third=width/3;let body=G('layout',T(20,y(57,48),`Q=${d.Q}, L=D/Q=${f(d.L)} ≥ 20`,14)+T(20,y(85,68),`b=${d.b}; core length=${f(d.core)}`,14)+T(20,y(108,88),`H=${f(s.H)}; w=${f(d.w)}`,12)+aside);
    const pieces=d.r;let shapes='';
    for(let i=0;i<pieces;i++){let row=y(120,103)+i*y(65,39);shapes+=R(20,row,third,28,C[0])+R(20+third,row,third,28,C[1])+R(20+2*third,row,third,28,C[2])+T(24,row+20,'Left shells',12)+T(25+third,row+20,'Core',12)+T(24+2*third,row+20,'Right shells',12);}
    body+=G('region',shapes+words(20,y(270,186),s.order?'A region is a reflected pair of pieces. Each shell has four unit bins; there are two cores.':'A region is one piece. Each shell has two unit bins; there is one core.',width));
    return body;
  }
  function external(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow), plotX=narrow?195:385, plotW=20+width-plotX, h=s.h;
    const scales=T(plotX,y(48,43),`log(L+1) = ${f(Math.log(d.L+1))}`,12)+
      rail(plotX,y(58,53),plotW,Math.log(d.L+1),12,C[0])+
      T(plotX,y(82,72),'Exceptional ⇒ E ≥ c₀H',12)+
      rail(plotX,y(92,82),plotW,d.c0*s.H,20*d.c0,C[1]);
    let body=geometry(s,d,narrow,scales);
    const binX=i=>20+width*i/5, binY=y(338,226), binH=22;
    body+=G('witness',ln(binX(0),binY+11,binX(5),binY+11,'#9998')+
      R(binX(h),binY,binX(1)-binX(0),binH,C[0])+R(binX(h+2),binY,binX(1)-binX(0),binH,C[2])+
      Array.from({length:6},(_,i)=>T(binX(i)-(i===5?7:0),binY+binH+13,i,12)).join('')+
      T(20,y(401,283),`Shell depth h=${h}; later window h+2=${h+2}`,14));
    body+=G('external',narrow ? T(20,303,'A free slot is external if its path head is',13)+T(20,321,'outside the bin’s free labels. Later-bin',13)+T(20,339,'singleton witnesses ensure this on Γ.',13) : words(20,438,'A free slot in this bin is external when its path head is outside this bin’s free labels. The later-bin singleton witnesses ensure this on Γ.',width,13));
    body+=G('event',narrow ? T(20,360,'Γ is set by the initial conditioning.',13)+T(20,378,'On Γ each unit bin has ≥ cw external slots.',13)+T(20,396,'Failure bound: C(L+1) exp(−cw).',13) : words(20,520,'Γ is determined by the initial conditioning. Every unit bin has at least cw external slots on Γ. Failure: C(L+1) exp(−cw).',width,13));
    body+=narrow ? T(20,414,'Exact geometry; bins are compressed.',12)+T(20,431,'H₀, w₀, C, c are unspecified.',12)+T(20,448,'No numerical supply count is drawn.',12) : words(20,605,'Geometry is exact; bins above are compressed. H₀, w₀, C, c are unspecified. No supply count is fabricated.',width,12);
    return frame(narrow,'A later shell supplies external slots',body,y(660,455));
  }
  function residual(s,d,narrow) {
    if (narrow) {
      const width = W(true), third = width / 3;
      let body = G('layout', T(20,47,`Q=${d.Q}, L=D/Q=${f(d.L)} ≥ 20`,13) +
        T(20,65,`b=${d.b}; core length=${f(d.core)}`,13) +
        T(20,83,`H=${f(s.H)}; w=${f(d.w)}`,13));
      let region = '';
      for (let i=0;i<d.r;i++) {
        const row=95+i*27;
        region += R(20,row,third,22,C[0]) + R(20+third,row,third,22,C[1]) +
          R(20+2*third,row,third,22,C[2]) + T(24,row+16,'Left shells',13) +
          T(25+third,row+16,'Core',13) + T(24+2*third,row+16,'Right shells',13);
      }
      body += G('region', region + T(20,163,s.order?'A region is a reflected pair, with two cores.':'A region is one piece, with one core.',13) +
        T(20,180,s.order?'Four unit bins per shell.':'Two unit bins per shell.',13));
      body += G('progress', R(20,192,width*.3,9,s.phase>0?'#999':C[0]) +
        R(20+width*.35,192,width*.3,9,s.phase>1?'#999':C[1]) + R(20+width*.7,192,width*.3,9,C[2]));
      body += G('phase', T(20,222,['Expose unit bins in shell order','Expose non-held core slots','Leave only residual matching parts'][s.phase],13));
      const insetWidth = width*400*d.numbers.relativeHeldWidth;
      body += G('holdback',R(20,235,width,15,'#9993')+R(20+(width-insetWidth)/2,235,insetWidth,15,C[1]) +
        T(20,271,`Held interval / a = w^(−3/4) = ${f(d.numbers.relativeHeldWidth)}`,13) +
        T(20,288,'Shown at fixed 400× magnification.',13) +
        T(20,305,'The count scales as w^(1/4); no value is assigned.',13));
      body += G('closure',T(20,326,`Initial factor: ${f(d.numbers.initialFactor)}`,13) +
        T(162,326,`e^H L/w: ${f(d.numbers.shellFactor)}`,13) +
        T(20,344,`e^H w^(−1/4): ${f(d.numbers.holdFactor)}`,13));
      body += G('tv',T(162,344,`TV factor H/√w = ${f(d.numbers.tvFactor)}`,13)+
        rail(162,352,158,d.numbers.tvFactor,.4,C[2]));
      body += T(20,365,'Closure and TV have separate budgets.',13) +
        T(20,382,'C and c are unknown; decay stays symbolic:',13) +
        T(20,399,'(L+1) exp(−c w^(1/4)).',13);
      return frame(true,'From shells to residual matchings',body,408);
    }
    const width=W(narrow);let body=geometry(s,d,narrow);
    body+=G('progress',R(20,319,width*.3,10,s.phase>0?'#999':C[0])+R(20+width*.35,319,width*.3,10,s.phase>1?'#999':C[1])+R(20+width*.7,319,width*.3,10,C[2]));
    body+=G('phase',T(20,345,['Expose unit bins in shell order','Expose non-held core slots','Leave only residual matching parts'][s.phase],narrow?12:15));
    const insetWidth=width*400*d.numbers.relativeHeldWidth;
    body+=G('holdback',R(20,370,width,35,'#9993')+R(20+(width-insetWidth)/2,370,insetWidth,35,C[1])+
      T(20,435,`Held interval / a = w^(−3/4) = ${f(d.numbers.relativeHeldWidth)}`,14)+
      words(20,465,'Held width shown at fixed 400× magnification. Its count has scale w^(1/4); the actual random count is not assigned a value.',width,12));
    body+=G('closure',T(20,530,`Initial factor: ${f(d.numbers.initialFactor)}`,13)+T(20,559,`e^H L/w: ${f(d.numbers.shellFactor)}`,13)+T(20,588,`e^H w^(−1/4): ${f(d.numbers.holdFactor)}`,13));
    body+=G('tv',T(20,622,`TV factor H/√w = ${f(d.numbers.tvFactor)}`,14)+
      rail(270,618,width-250,d.numbers.tvFactor,.4,C[2]));
    body+=words(20,660,'Factors retain unknown C. The decay term (L+1) exp(−c w^(1/4)) remains symbolic. Closure and TV are separate budgets.',width,12);
    return frame(narrow,'From shells to residual matchings',body,720);
  }
  function budget(s,d,narrow) {
    const y = (wide, phone) => narrow ? phone : wide;
    const width=W(narrow),names=['Boundary labels / n','w^(−8)','exp(−c₀H)','e^H(nd²/Q + w^(−1/4))','Q ε','H / √w'];
    const max=Math.max(...d.factors.map(v=>Math.log1p(v)),1e-12);
    let body=G('domain',T(20,y(55,49),`n=${d.n}; w=${f(d.w)}; Q=${d.Q}`,narrow?12:14)+T(20,y(82,68),`D/Q=${f(d.L)}; ε=${f(s.epsilon)}; H=${f(s.H)}`,narrow?12:14)+T(20,y(105,88),s.order?'Fast last: reflected pairs':'Fast first: one piece per region',12));
    const lights=['boundary','tiny','exception','closure','completion','tv'];
    d.factors.forEach((v,i)=>body+=G(lights[i],T(20,y(127,110)+i*y(62,36),`${names[i]} = ${f(v)}`,narrow?12:14)+R(20,y(139,116)+i*y(62,36),width*Math.log1p(v)/max,y(18,11),C[i])));
    body+=G('decay',words(20,y(521,324),`Seventh term: (D+1) exp(−c w^(1/4)). D+1=${f(d.D+1)}, w^(1/4)=${f(d.numbers.decayScale)}; c unknown.`,width,13));
    body+=G('limits',words(20,y(605,386),'Bars use log(1+factor), not probability. Overall C and decay c are unknown. First n → ∞ at fixed H,Q, then choose H, Q, ε in that order.',width,12));
    return frame(narrow,'Seven terms in the dust estimate',body,y(675,444));
  }
  Object.assign(F,{deadlines,switching,multiswitch,clocks,supply,twoPaths,noCut,weighted,parts,holdback,external,residual,budget,words,graph});
  if(typeof module!=='undefined') module.exports=F;
})(globalThis);
