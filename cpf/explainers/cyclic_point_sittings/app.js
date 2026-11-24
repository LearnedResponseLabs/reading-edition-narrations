/* Sitting routes and native sliders follow the shared tab frame. */
(function(root){
'use strict';
function route(hash,data){
 const ids=data.scenes.map(s=>s.id),plain=hash.replace(/^#/,'');
 if(ids.includes(plain))return plain;
 const scene=/^scene=([A-Za-z0-9_.:-]+)$/.exec(plain);
 if(scene&&ids.includes(scene[1]))return scene[1];
 const item=/^item=([A-Z]+-?\d+)$/.exec(plain);
 if(item){const direct=data.scenes.find(s=>s.covers.includes(item[1]));if(direct)return direct.id;
  const sitting=data.sittings.find(s=>s.items.includes(item[1]));
  if(sitting){const own=data.scenes.find(s=>s.sitting===sitting.number);if(own)return own.id;}
 }
 return ids[0];
}
// What a reader sees of a drawing: each shape's box cut to the clip-path rectangles it is drawn under, in the page's
// client coordinates. getBBox and getBoundingClientRect count what a clip hides: a sitting 5 region clipped to its panel
// reached 1,167 px across, which shrank the whole figure in fit mode and, once the frame was fixed, sent a lit box far
// outside it (author, 2026-11-20: "some of these choices of cell are poorly formatted").
const SHAPES='path,line,rect,circle,ellipse,polygon,polyline,text,image,use',HIDDEN='defs,clipPath,mask,marker,pattern,symbol';
function clippedRects(svg,root){
 const out=[],num=(el,k)=>Number(el.getAttribute(k))||0;
 const boxIn=(el,b)=>{const m=el.getScreenCTM();if(!m)return null;const xs=[],ys=[];
  for(const [x,y] of [[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]]){xs.push(m.a*x+m.c*y+m.e);ys.push(m.b*x+m.d*y+m.f);}
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];};
 const shapes=root.matches&&root.matches(SHAPES)?[root]:[...root.querySelectorAll(SHAPES)];
 for(const el of shapes){
  if(el.closest(HIDDEN))continue;
  let b;try{b=el.getBBox();}catch(e){continue;}
  if(!(b.width>0||b.height>0))continue;
  let r=boxIn(el,b);if(!r)continue;
  for(let g=el;g&&g!==svg&&r;g=g.parentElement){
   const cp=g.getAttribute('clip-path'),id=cp&&(/url\(#([^)]+)\)/.exec(cp)||[])[1],clip=id&&svg.querySelector('clipPath[id="'+id+'"]');if(!clip)continue;
   // a clip of rectangles (every CLH clip is one), in the user space of the element that names it
   let c=null;for(const q of clip.children){if(q.tagName.toLowerCase()!=='rect'){c=null;break;}
    const w=boxIn(g,{x:num(q,'x'),y:num(q,'y'),width:num(q,'width'),height:num(q,'height')});if(!w){c=null;break;}
    c=c?[Math.min(c[0],w[0]),Math.min(c[1],w[1]),Math.max(c[2],w[2]),Math.max(c[3],w[3])]:w;}
   if(c){r=[Math.max(r[0],c[0]),Math.max(r[1],c[1]),Math.min(r[2],c[2]),Math.min(r[3],c[3])];if(r[2]<r[0]||r[3]<r[1])r=null;}}
  if(r)out.push(r);}
 return out;}
// fit mode's crop: the visible extent in the drawing's own coordinates
function visibleBox(svg){
 const top=svg.getScreenCTM&&svg.getScreenCTM();if(!top)return svg.getBBox();
 const inv=top.inverse();let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const r of clippedRects(svg,svg))for(const [x,y] of [[r[0],r[1]],[r[2],r[3]]]){const u=inv.a*x+inv.c*y+inv.e,v=inv.b*x+inv.d*y+inv.f;
  x0=Math.min(x0,u);y0=Math.min(y0,v);x1=Math.max(x1,u);y1=Math.max(y1,v);}
 return x1>x0&&y1>y0?{x:x0,y:y0,width:x1-x0,height:y1-y0}:svg.getBBox();
}
// a lit part's rectangle as a reader sees it: inside the drawing, its visible shapes cut to the drawing's own box
function seenRect(svg,el){
 if(!svg||!svg.contains(el)||el===svg)return el.getBoundingClientRect();
 const rs=clippedRects(svg,el),S=svg.getBoundingClientRect();if(!rs.length)return el.getBoundingClientRect();
 const left=Math.max(S.left,Math.min(...rs.map(r=>r[0]))),top=Math.max(S.top,Math.min(...rs.map(r=>r[1]))),right=Math.min(S.right,Math.max(...rs.map(r=>r[2]))),bottom=Math.min(S.bottom,Math.max(...rs.map(r=>r[3])));
 return right>=left&&bottom>=top?{left,top,right,bottom}:{left,top,right:left,bottom:top};
}
function mount(doc,win,data){
 const query=new URLSearchParams(win.location.search),embedded=query.get('embed')==='1';doc.documentElement.dataset.embed=embedded?'1':'0';
 // fit=1 (embedded only): the figure and its values fill the frame, with no prose, sliders or scrolling.
 doc.documentElement.dataset.fit=embedded&&query.get('fit')==='1'?'1':'0';
 for(const id of ['page-header','scene-index',...data.scenes.map(s=>'source-'+s.id)])doc.getElementById(id).hidden=embedded;
 const sessions={};
 const node=(tag,attrs={},content='')=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.textContent=content;return n;};
 // A note in a drawing (visual.js info(): a tspan.cp-info holding its note as a <title>) is drawn as a filled badge with
 // an "i", which shows the note at once on hover, focus or a tap (author, 2026-11-20: "the icon is a little hard to see
 // though/know what it is"). The badge needs the glyph's laid-out place, so a hidden drawing waits until it is shown.
 const SVGNS='http://www.w3.org/2000/svg';let tip=null,tipFor=null,tipPinned=false;
 const hideTip=force=>{if(tip&&(force||!tipPinned)){tip.hidden=true;tipFor=null;tipPinned=false;}};
 const showTip=(g,pin)=>{
  if(!tip){tip=node('div',{class:'cp-tip',role:'tooltip'});tip.hidden=true;doc.body.append(tip);}
  tip.textContent=g.getAttribute('data-note');tip.hidden=false;tipFor=g;tipPinned=!!pin;
  const r=g.getBoundingClientRect(),W=win.innerWidth,H=win.innerHeight;tip.style.maxWidth=Math.min(340,W-16)+'px';
  const tw=tip.offsetWidth,th=tip.offsetHeight,x=Math.max(8,Math.min(r.left+r.width/2-tw/2,W-tw-8));
  let y=r.bottom+6;if(y+th>H-8)y=r.top-th-6;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';};
 doc.addEventListener('click',e=>{if(tip&&!tip.hidden&&!(e.target.closest&&e.target.closest('.cp-badge')))hideTip(true);});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip(true);});
 const badges=svg=>{
  if(tipFor&&!tipFor.isConnected)hideTip(true);
  const spans=[...svg.querySelectorAll('tspan.cp-info:not([data-badged])')];if(!spans.length)return;
  if(!svg.getBoundingClientRect().width){
   if(!svg.cpBadgeWatch&&win.ResizeObserver){svg.cpBadgeWatch=new win.ResizeObserver(()=>{if(svg.getBoundingClientRect().width)badges(svg);});svg.cpBadgeWatch.observe(svg);}
   return;}
  for(const t of spans){
   const text=t.closest('text'),title=t.querySelector('title'),note=title?title.textContent:'';if(title)title.remove();t.setAttribute('data-badged','1');
   if(!text||!note)continue;
   let b;try{b=text.getExtentOfChar(text.getNumberOfChars()-1);}catch(e){continue;}
   const r=Math.max(8,Math.min(11,b.height*.55)),cx=b.x+b.width/2,cy=b.y+b.height/2+.5;
   const g=doc.createElementNS(SVGNS,'g');g.setAttribute('class','cp-badge');g.setAttribute('tabindex','0');g.setAttribute('role','button');
   g.setAttribute('aria-label','Note: '+note);g.setAttribute('data-note',note);
   const f=v=>v.toFixed(2);  // the "i" drawn as a dot over a stem: a glyph this small blurs into a bar
   g.innerHTML='<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'"/><circle class="cp-badge-i" cx="'+f(cx)+'" cy="'+f(cy-r*.45)+'" r="'+f(r*.16)+'"/>'
    +'<rect class="cp-badge-i" x="'+f(cx-r*.12)+'" y="'+f(cy-r*.17)+'" width="'+f(r*.24)+'" height="'+f(r*.66)+'" rx="'+f(r*.05)+'"/>';
   g.addEventListener('mouseenter',()=>showTip(g));g.addEventListener('mouseleave',()=>hideTip());
   g.addEventListener('focus',()=>showTip(g));g.addEventListener('blur',()=>hideTip(true));
   g.addEventListener('click',e=>{e.stopPropagation();if(tipFor===g&&tipPinned)hideTip(true);else showTip(g,true);});
   g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showTip(g,true);}});
   text.after(g);}};
 for(const scene of data.scenes){
  const id=scene.id,C=typeof require==='function'?require('./'+scene.module):root[scene.api];
  const input=scene.sitting===1?{n:4,k:2,t:0,angles:C.regularAngles(4),selected:1}:C.initial();
  const sliders={},ui={input,sliders,C};sessions[id]=ui;
  // When the reader moves a slider or resets an embedded figure, the embedding page is told, so that a box it draws
  // around a lit element can follow that element or go (author, 2026-11-20: the box stayed where the drawing had been).
  const changed=()=>{if(embedded&&win.parent&&win.parent!==win)win.parent.postMessage({kind:'cp-changed',scene:id},'*');};
  const controls=doc.getElementById('controls-'+id),svg=doc.getElementById('drawing-'+id),anchor=svg.innerHTML;ui.anchor=anchor;
  const refresh=()=>{
   const o=C.calculate(input);ui.result=o;if(scene.sitting===1)input.angles=o.angles;
   // Ranges before values: a value written while the old maximum stands is clamped by the browser (review of 2026-11-13).
   if(scene.sitting===1){sliders.k.setAttribute('max',String(input.n));sliders.selected.setAttribute('max',String(input.n));}
   else if(C.ranges)for(const [key,max] of Object.entries(C.ranges(input)))sliders[key].setAttribute('max',String(max));
   for(const [key,slider] of Object.entries(sliders)){
    const value=scene.sitting===1&&key==='angle'?input.angles[input.selected]:scene.sitting===1&&key==='selected'?input.selected+1:input[key];
    // A figure may say what a slider shows beside its name (clh03-cot: a weight's share, author 2026-11-20: "the slider
    // numbers are just the index value, should be the actual weight"); otherwise the slider's value.
    const rd=scene.sitting!==1&&C.readout?C.readout(key,input,o):null,shown=rd==null?String(Math.round(value*1e6)/1e6):rd;
    slider.value=String(value);slider.setAttribute('aria-valuetext',rd==null?String(value):shown+' (slider value '+value+')');doc.getElementById('value-'+id+'-'+key).textContent=shown;
   }
   svg.setAttribute('viewBox','0 0 640 '+(C.height?C.height(o):410));svg.innerHTML=anchor+C.draw(o);badges(svg);
   // Fit mode crops to the drawing. Within one layout (same height and element count) the crop only grows, so a label
   // whose width changes as a slider moves (an axis maximum, 1 against 2.951) does not re-crop and shake the figure.
   // A figure may fix its frame (fitBox), so that changing a cell or a view never rescales it (clh05-map, clh05-slice).
   if(doc.documentElement.dataset.fit==='1'&&C.fitBox){const f=C.fitBox(o);svg.cpCrop=null;svg.setAttribute('viewBox',[f.x,f.y,f.width,f.height].join(' '));}
   else if(doc.documentElement.dataset.fit==='1'&&svg.getBBox){const b=visibleBox(svg);if(b.width>0&&b.height>0){
    const key=svg.getAttribute('viewBox')+'|'+svg.getElementsByTagName('*').length,c=svg.cpCrop&&svg.cpCrop.key===key?svg.cpCrop:null;
    const x0=Math.min(b.x,c?c.x0:Infinity),y0=Math.min(b.y,c?c.y0:Infinity),x1=Math.max(b.x+b.width,c?c.x1:-Infinity),y1=Math.max(b.y+b.height,c?c.y1:-Infinity);
    svg.cpCrop={key,x0,y0,x1,y1};svg.setAttribute('viewBox',[x0-6,y0-6,x1-x0+12,y1-y0+12].join(' '));}}
   if(svg.classList)svg.classList.remove('cp-hl');doc.getElementById('computed-'+id).innerHTML=C.values(o);
   if(scene.sitting===1)doc.getElementById('bound-formula').textContent=input.k%2?'Odd k = 2m + 1: bound = n × product of cot²(rπ/n), for r = 1,…,m. The empty product is 1.':'Even k = 2m: bound = product of cot²((2r − 1)π/(2n)), for r = 1,…,m.';
  };
  const specs=scene.sitting===1?[['n','n · columns',3,8,1],['k','k · rows',1,4,1],['t','t · deformation',-1,1,.01],['selected','Column to turn',1,4,1],['angle','θ / (2π) · selected angle',0,1,'any']]:C.sliders;
  for(const [key,label,min,max,step] of specs){
   const sid='slider-'+id+'-'+key,wrap=node('div',{class:'cp-slider'}),lab=node('label',{'for':sid}),out=node('output',{id:'value-'+id+'-'+key,'for':sid});lab.append(node('span',{class:'cp-name',title:label},label),' ',out);  // one line when embedded, the whole label a hover (2026-11-19)
   const slider=node('input',{type:'range',id:sid,min:String(min),max:String(max),step:String(step),'aria-label':label});sliders[key]=slider;
   slider.addEventListener('input',()=>{
    const value=Number(slider.value);
    if(scene.sitting===1){
     if(key==='angle')input.angles=C.clampAngle(input.angles,input.selected,value,input.k);
     else if(key==='selected')input.selected=value-1;
     else {input[key]=value;if(key==='n'){input.k=Math.min(input.k,input.n);input.selected=Math.min(input.selected,input.n-1);input.angles=C.regularAngles(input.n);}
      // More rows than the columns' directions would leave no plane: the angles go back to regular.
      if(key==='k'&&C.directions(input.angles)<input.k)input.angles=C.regularAngles(input.n);}
    }else C.update(input,key,value);
    refresh();changed();
   });
   wrap.appendChild(lab);wrap.appendChild(slider);wrap.appendChild(node('small',{},(typeof scene.sitting!=='number'?min+(C.ranges&&key in (C.ranges(C.initial())||{})?' to the displayed maximum':' to '+max):['k','selected'].includes(key)?'1 to n':key==='shift'?'0 to n − 1':key==='m'&&C.ranges?'1 to the displayed maximum':min+' to '+max)+'; '+(step==='any'?'continuous; use keyboard arrows':'step '+step)));controls.appendChild(wrap);
  }
  const reset=node('button',{type:'button'},scene.sitting===1?'Reset · regular angles and t = 0':'Reset figure');
  reset.addEventListener('click',()=>{if(scene.sitting===1){input.t=0;input.angles=C.regularAngles(input.n);}else Object.assign(input,C.initial());refresh();changed();});controls.appendChild(reset);
  // Pointing at (or focusing) a minor lights the columns it uses and dims the others.
  const light=e=>{const g=e.target.closest&&e.target.closest('[data-cols]');svg.classList.toggle('cp-hl',!!g);
   const cols=g?g.getAttribute('data-cols').split(','):[];
   for(const el of svg.querySelectorAll('[data-col]'))el.classList.toggle('cp-on',cols.includes(el.getAttribute('data-col')));
   // A lit minor shows its chords, its triangle at k = 3, and its note.
   const minor=g&&g.hasAttribute('data-series')?cols:null;
   for(const el of svg.querySelectorAll('[data-chord]'))el.classList.toggle('cp-on',!!minor&&el.getAttribute('data-chord').split(',').every(j=>minor.includes(j)));
   for(const el of svg.querySelectorAll('[data-tri],[data-note]'))el.classList.toggle('cp-on',!!minor&&(el.getAttribute('data-tri')??el.getAttribute('data-note'))===minor.join(','));
   // A matrix column lights every minor that uses it.
   const byColumn=g&&g.hasAttribute('data-matrix-col');
   for(const el of svg.querySelectorAll('[data-cols]'))el.classList.toggle('cp-on',el===g||byColumn&&!el.hasAttribute('data-matrix-col')&&el.getAttribute('data-cols').split(',').includes(cols[0]));};
  svg.addEventListener('pointerover',light);svg.addEventListener('focusin',light);
  svg.addEventListener('pointerleave',()=>light({target:svg}));svg.addEventListener('focusout',()=>light({target:svg}));
  ui.light=light;ui.svg=svg;ui.refresh=refresh;refresh();
 }
 // A narration may move to another scene of the page for a beat (CLH sitting 1, 2026-11-20: one item told over two of
 // its drawings); the drive shows that scene without touching the address, so the embedding page's history is left alone.
 function activate(){show(route(win.location.hash,data));}
 function show(selected){for(const s of data.scenes){const yes=s.id===selected,tab=doc.getElementById('tab-'+s.id);doc.getElementById(s.id).hidden=!yes;tab.setAttribute('aria-selected',String(yes));tab.tabIndex=yes?0:-1;}}
 win.addEventListener('hashchange',activate);win.addEventListener('popstate',activate);activate();
 // The tree stays open beside the explainer on wide screens; on narrow ones it folds away after a choice.
 const index=doc.getElementById('scene-index'),wide=win.matchMedia?win.matchMedia('(min-width: 900px)'):null;
 const fit=()=>{index.open=!wide||wide.matches;};fit();if(wide&&wide.addEventListener)wide.addEventListener('change',fit);
 for(const s of data.scenes)doc.getElementById('tab-'+s.id).addEventListener('click',()=>{if(wide&&!wide.matches)index.open=false;});
 // An embedding page (?embed=1) may drive a sitting's figure. Sitting 1: set n, k, t, the turned column and the angles, light a
 // minor, a matrix column or a region, and read back the state and where the lit element sits (animation pilot, 2026-11-12).
 // Column numbers are the page's, from 1. The frame listens only when embedded, answers the sender, and changes nothing
 // but what the figure shows.
 // A drive is all or nothing (review of 2026-11-13): the new inputs are computed, and the light target is looked up in
 // a detached drawing of them, before anything on the page changes; a refusal leaves the inputs, sliders, drawing,
 // highlight and crop as they were.
 const detached=(ui,o)=>{const s=doc.createElementNS('http://www.w3.org/2000/svg','svg');s.innerHTML=ui.anchor+ui.C.draw(o);return s;};
 const target=(svg,id,sitting,L)=>{let el=null,parts=[];
  if(!L)return {el,parts};
  if(sitting===1&&L.minor){el=svg.querySelector('[data-series][data-cols="'+L.minor.map(j=>j-1).join(',')+'"]');if(!el)throw Error('No such minor.');parts=[el];}
  else if(sitting===1&&L.column){el=svg.querySelector('[data-matrix-col="'+(L.column-1)+'"]');if(!el)throw Error('No such column.');parts=[el];}
  else if(sitting!==1&&L.bar){el=svg.querySelector('[data-series="'+L.bar+'"]')||svg.querySelector('[data-bar="'+L.bar+'"]');if(!el)throw Error('No such bar.');parts=[el];}
  else if(sitting!==1&&'shape' in L){el=svg.querySelector('[data-geometry="'+L.shape+'"]');if(!el)throw Error('No such shape.');parts=[el];}
  else if(sitting!==1&&L.group){parts=[...svg.querySelectorAll('[data-geometry-group="'+L.group+'"]')];if(!parts.length)throw Error('No such group.');}
  else if(L.region){
   const pick=(sitting===1?{matrix:'[data-matrix-col],[id^="matrix-row-"],#matrix-heading',minors:'[data-series],#minors-heading',columns:'[data-column],[data-angle],#columns-heading,.cp-ring',values:null}
    :{geometry:'[data-geometry-group],[data-geometry],#geometry-heading',bars:'[data-series],[data-bar],#bars-heading',values:null})[L.region];
   if(pick===undefined)throw Error('No such region.');
   parts=pick?[...svg.querySelectorAll(pick)]:[doc.getElementById('computed-'+id)];if(sitting!==1&&!parts.length)throw Error('No such region in this scene.');
  }else throw Error('No such light target.');
  return {el,parts};};
 if(embedded)win.addEventListener('message',e=>{
  const m=e.data;if(!e.source||!m||m.kind!=='cp-drive')return;
  const reply={kind:'cp-state',id:m.id,scene:m.scene,error:'',state:null,lit:null},ui=sessions[m.scene];
  try{
   const scene=data.scenes.find(s=>s.id===m.scene);if(!ui||!scene)throw Error('No such scene.');
   // Sittings 2 to 8 (browser lectures, author 2026-11-12: "go ahead with the next 5 sittings"): set any of the
   // scene's own sliders through its update rule, light a bar, a shape, a shape group or a region, and read back the
   // inputs and every number the scene computes.
   if(scene.sitting!==1){
    const C=ui.C,set=m.set||{},keys=C.sliders.map(x=>x[0]);
    for(const key of Object.keys(set))if(key!=='initial'&&!keys.includes(key))throw Error('No slider '+key+' in this scene.');
    // The requested values are set together, then the scene's update rule (sitting 5 keeps its pair-values in order;
    // sittings 2 and 7 bound k, shift and m by n) runs once per requested key in the scene's slider order. It may move
    // a slider that was not requested; if it would move a requested one, the values conflict and the drive is refused.
    // The result does not depend on the order of the message's keys (review of 2026-11-13).
    const next=Object.assign({},ui.input,set.initial?C.initial():{});
    for(const key of keys)if(key in set)next[key]=set[key];
    for(const key of keys)if(key in set)C.update(next,key,set[key]);
    C.calculate(next);
    for(const key of keys)if(key in set&&next[key]!==set[key])throw Error('These values conflict: the scene cannot set '+key+' to '+set[key]+' with the others requested.');
    target(detached(ui,C.calculate(next)),m.scene,scene.sitting,m.light);
    if(doc.getElementById(m.scene).hidden)show(m.scene);
    Object.assign(ui.input,next);ui.refresh();
    const {el,parts}=target(ui.svg,m.scene,scene.sitting,m.light);
    ui.light({target:el||ui.svg});
    if(parts.length){const rs=parts.map(q=>seenRect(ui.svg,q)),x=Math.min(...rs.map(r=>r.left)),y=Math.min(...rs.map(r=>r.top));
     reply.lit={x,y,width:Math.max(...rs.map(r=>r.right))-x,height:Math.max(...rs.map(r=>r.bottom))-y};}
    reply.state=Object.assign({},ui.input,{numbers:ui.result.numbers});
    e.source.postMessage(reply,'*');return;
   }
   const C=ui.C,next=Object.assign({},ui.input,{angles:ui.input.angles.slice()}),set=m.set||{};
   if('n' in set){next.n=set.n;next.angles=C.regularAngles(set.n);next.k=Math.min(next.k,set.n);next.selected=Math.min(next.selected,set.n-1);}
   if('k' in set)next.k=set.k;if('t' in set)next.t=set.t;if('selected' in set)next.selected=set.selected-1;
   if('angles' in set)next.angles=set.angles.slice();if(set.regular)next.angles=C.regularAngles(next.n);
   if(!Number.isInteger(next.selected)||next.selected<0||next.selected>=next.n)throw Error('Choose a column from 1 to n.');
   const c=C.calculate(next);next.angles=c.angles;target(detached(ui,c),m.scene,1,m.light);
   Object.assign(ui.input,next);ui.refresh();
   const {el,parts}=target(ui.svg,m.scene,1,m.light);
   ui.light({target:el||ui.svg});
   if(parts.length){
    // Scroll this frame only (scrollIntoView would also move the embedding page).
    const box=()=>parts.map(p=>p.getBoundingClientRect()),top=Math.min(...box().map(r=>r.top)),bottom=Math.max(...box().map(r=>r.bottom));
    if(top<0||bottom>win.innerHeight)win.scrollBy(0,bottom-top>win.innerHeight||top<0?top-8:bottom-win.innerHeight+8);
    const rs=box(),x=Math.min(...rs.map(r=>r.left)),y=Math.min(...rs.map(r=>r.top));
    reply.lit={x,y,width:Math.max(...rs.map(r=>r.right))-x,height:Math.max(...rs.map(r=>r.bottom))-y};
   }
   const o=ui.result;reply.state={n:o.n,k:o.k,t:o.t,selected:o.selected+1,angles:o.angles,part:o.part,bound:o.bound,minors:o.minors.length,least:Math.min(...o.minors.map(x=>x.value))};
  }catch(err){reply.error=String(err.message||err);}
  e.source.postMessage(reply,'*');
 });
 return sessions;
}
const api={route,mount};root.CyclicSittings=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined')api.sessions=mount(document,root,root.CyclicSittingData);
})(globalThis);
