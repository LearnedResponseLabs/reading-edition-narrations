/* Shared local drawing and decimal formatting for the sitting figures. */
(function(root){
'use strict';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Math.abs(x)<5e-13?'0.000000000':x.toFixed(9);
function height(o){return Math.max(410,285+Math.ceil(o.bars.length/10)*64);}
function draw(o){
 let s='';
 for(const [i,g] of o.geometry.entries()){
  const {type,label,...attrs}=g;
  s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="cp-'+(type==='line'?'arrow':'bar')+'"><title>'+escape(label)+'</title></'+type+'>';
 }
 const scale=Math.max(1e-15,...o.bars.flatMap(b=>[Math.abs(o.numbers[b.key]),b.reference?Math.abs(o.numbers[b.reference]):0]));
 for(const [i,b] of o.bars.entries()){
  const cols=Math.min(10,o.bars.length),cell=590/cols,x=25+(i%cols)*cell,base=285+Math.floor(i/cols)*64,w=cell*.65,h=42*Math.abs(o.numbers[b.key])/scale,r=b.reference?42*Math.abs(o.numbers[b.reference])/scale:0;
  s+='<g data-series="'+escape(b.key)+'"><title>'+escape(b.label)+' ≈ '+fmt(o.numbers[b.key])+' (floating point)</title>'+(b.reference?'<rect x="'+x+'" y="'+(base-r)+'" width="'+w+'" height="'+r+'" class="cp-outline"/>':'')+'<rect data-value="'+escape(b.key)+'" x="'+x+'" y="'+(base-h)+'" width="'+w+'" height="'+h+'" class="cp-bar"/><text x="'+(x+w/2)+'" y="'+(base+17)+'" class="cp-subset">'+escape(b.label)+'</text></g>';
 }
 return s;
}
// Figure layouts change only display coordinates; calculate() stays source-bound.
const short=x=>Number(x.toPrecision(4)).toString();
const text=(id,x,y,s,cls='cp-label',extra='')=>'<text id="'+id+'" x="'+x+'" y="'+y+'" class="'+cls+'" '+extra+'>'+escape(s)+'</text>';
const integerKeys=new Set(['n','k','shift','mode','pairs','zeros','m','N']);
function labelledHeight(o){return 290+Math.ceil(o.bars.length/7)*100;}
function labelledDraw(o,scene){
 let s='<g data-layout="labelled-v1">';
 if(scene===2){
  const lines=o.geometry[0]?.type==='line',scale=lines?1.6:.9,dx=320*(1-scale),dy=lines?-26:15;
  s+=text('geometry-heading',20,28,lines?'Columns · twisted shift':'Column angles · twisted shift','cp-figure-heading');
  if(lines){
   s+='<g data-geometry-group="columns" transform="matrix('+scale+' 0 0 '+scale+' '+dx+' '+dy+')">';
   for(const [i,g] of o.geometry.entries()){
    const {type,label,...attrs}=g;const id='geometry-label-'+i;
    s+='<'+type+' data-geometry="'+i+'" data-col="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="cp-arrow" aria-labelledby="'+id+'"><desc>'+escape(label)+'</desc></'+type+'>';
   }
   s+='</g>';
   for(const [i,g] of o.geometry.entries()){
    const x=scale*g.x2+dx,y=scale*g.y2+dy,angle=Math.atan2(y-(scale*135+dy),x-320);
    s+=text('geometry-label-'+i,x+18*Math.cos(angle),y+18*Math.sin(angle),String(i+1),'cp-label cp-num','text-anchor="middle" dominant-baseline="central" data-col="'+i+'"');
   }
  }else{
   // The circle of angles: boundary, centre, the ray at angle 0, one spoke and one dot per column, numbered outside.
   const cx=420,cy=132,R=76;
   s+='<g data-geometry-group="columns"><circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" class="cp-ring" aria-labelledby="geometry-heading"/><path d="M'+cx+' '+cy+'H'+(cx+R+14)+'" class="cp-zero-ray" aria-labelledby="geometry-heading"/><circle cx="'+cx+'" cy="'+cy+'" r="3.5" class="cp-centre" aria-labelledby="geometry-heading"/>';
   for(const [i,g] of o.geometry.entries()){
    const a=Math.atan2(120-g.cy,g.cx-320),x=cx+R*Math.cos(a),y=cy-R*Math.sin(a),id='geometry-label-'+i;
    s+='<path d="M'+cx+' '+cy+'L'+x+' '+y+'" class="cp-spoke" data-col="'+i+'" aria-labelledby="'+id+'"/><circle data-geometry="'+i+'" data-col="'+i+'" cx="'+x+'" cy="'+y+'" r="6.5" class="cp-dot" aria-labelledby="'+id+'"><desc>'+escape(g.label)+'</desc></circle>';
   }
   s+='</g>';
   for(const [i,g] of o.geometry.entries()){const a=Math.atan2(120-g.cy,g.cx-320);s+=text('geometry-label-'+i,cx+(R+18)*Math.cos(a),cy-(R+18)*Math.sin(a),String(i+1),'cp-label cp-num','text-anchor="middle" dominant-baseline="central" data-col="'+i+'"');}
   s+=text('geometry-key',20,52,'Numbers: columns · dots: their angles','cp-label');
  }
 }
 if(scene===3){
  s+=text('geometry-heading',20,28,'Plane normals in their rotation plane','cp-figure-heading');
  s+='<g data-geometry-group="normals" transform="matrix(2 0 0 2 -220 -80)">';
  for(const [i,g] of o.geometry.entries()){
   const {type,label,...attrs}=g,id='geometry-label-'+i;
   s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="'+(i===0?'cp-outline':'cp-arrow')+'"'+(i===0?'':' data-col="0"')+' aria-labelledby="'+id+'"><desc>'+escape(label)+'</desc></'+type+'>';
  }
  s+='</g>';
  for(const [i,g] of o.geometry.entries()){const y=100+i*40,id='geometry-label-'+i;s+='<path d="M20 '+(y-5)+'H55" class="'+(i===0?'cp-outline':'cp-arrow')+'"'+(i===0?'':' data-col="0"')+' aria-labelledby="'+id+'"/>'+text(id,70,y,g.label);}
 }
 if(scene===4){
  // The kernel's cells span the figure's width (display only): blue for positive entries, red for negative, grey for zero,
  // deeper for larger magnitude.
  const n=o.numbers.n,cell=180/n,sx=410/180,tx=210-230*sx,small=n>=6?' cp-kernel-small':'';
  const sgn=v=>Math.abs(v)<5e-13?'cp-nil':v>0?'cp-pos':'cp-neg',num=v=>{const s=short(Math.abs(v)<5e-13?0:v);return s.replace('-','−');};
  s+=text('geometry-heading',20,25,o.numbers.mode?'Compressed sign kernel PAP':'Sign kernel A','cp-figure-heading');
  s+=text('matrix-key',20,52,'Entry in row i, column j','cp-label')+text('matrix-sign-key',20,72,'blue > 0 · red < 0','cp-label');
  s+='<g data-geometry-group="kernel" transform="matrix('+sx+' 0 0 1 '+tx+' 30)">';
  for(const [i,g] of o.geometry.entries()){
   const {type,label,...attrs}=g,id='geometry-label-'+i,v=o.numbers['a'+Math.floor(i/n)+'_'+i%n];
   s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="'+sgn(v)+'" aria-labelledby="'+id+'"><desc>'+escape(label)+'</desc></'+type+'>';
  }
  s+='</g>';
  for(let j=0;j<n;j++)s+=text('matrix-col-'+j,tx+sx*(230+(j+.5)*cell),47,j+1,'cp-label','text-anchor="middle" data-integer="matrix-column-'+j+'"');
  for(let i=0;i<n;i++)s+=text('matrix-row-'+i,200,55+(i+.5)*cell+5,i+1,'cp-label','text-anchor="end" data-integer="matrix-row-'+i+'"');
  for(const [i,g] of o.geometry.entries()){
   const key='a'+Math.floor(i/n)+'_'+i%n,v=o.numbers[key];
   s+=text('geometry-label-'+i,tx+sx*(g.x+(g.width+1)/2),g.y+30+(g.height+1)/2+5,num(v),'cp-kernel-value'+small+(Math.abs(v)>.55?' cp-strong':''),'text-anchor="middle" data-kernel-entry="'+key+'"');
  }
 }
 if(scene===5){
  s+=text('geometry-heading',20,28,'The moving unit plane','cp-figure-heading')+text('rotation-heading',20,58,'Turn of the last selected pair');
  for(const [i,g] of o.geometry.entries()){
   const {type,label,...attrs}=g,id='geometry-label-'+i;
   s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="cp-'+(type==='line'?'arrow':'bar')+'"'+(type==='line'?' data-col="'+(i===4?0:2)+'"':'')+' aria-labelledby="'+id+'"'+(i<4?' data-bar="s'+i+'" data-number="'+o.numbers['s'+i]+'" data-value-label="pair-value-'+i+'"':'')+'><desc>'+escape(label)+'</desc></'+type+'>';
   if(i<4){
    const x=g.x+g.width/2;
    s+=text('pair-value-'+i,x,g.y-8,short(o.numbers['s'+i]),'cp-bar-number','text-anchor="middle"')+'<text id="'+id+'" x="'+x+'" y="183" class="cp-label" text-anchor="middle"><tspan x="'+x+'">Singular </tspan><tspan x="'+x+'" dy="18">pair '+(i+1)+'</tspan></text>';
   }else s+=text(id,i===4?15:155,205,i===4?'Turn of x vector':'Turn of y vector');
  }
 }
 if(scene===6){
  s+=text('geometry-heading',20,28,'Unit line, its scale, and a perpendicular form','cp-figure-heading');
  s+='<g data-geometry-group="wedge-line" transform="matrix(1 0 0 1 0 15)">';
  for(const [i,g] of o.geometry.entries()){
   const {type,label,...attrs}=g,id='geometry-label-'+i;
   s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="cp-arrow" data-col="'+[0,2,6][i]+'" aria-labelledby="'+id+'"><desc>'+escape(label)+'</desc></'+type+'>';
  }
  s+='</g>';
  const names=['u · unit vector','η = ‖η‖ u*','α · supported on u⊥'];
  for(const [i,g] of o.geometry.entries())s+=text('geometry-label-'+i,g.x1,210,names[i],'cp-label','text-anchor="middle"');
 }
 if(scene===7){
  s+=text('geometry-heading',20,28,'Cotangent factors · odd product also has √n','cp-figure-heading');
  for(const [i,g] of o.geometry.entries()){
   const {type,label,...attrs}=g,id='geometry-label-'+i,even=i%2===0,r=Math.floor(i/2)+1,key=(even?'evenFactor':'oddFactor')+r,value='factor-value-'+i;
   s+='<'+type+' data-geometry="'+i+'" '+Object.entries(attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' class="cp-bar"'+(even?'':' data-col="6"')+' aria-labelledby="'+id+'" data-bar="'+key+'" data-number="'+o.numbers[key]+'" data-value-label="'+value+'"><desc>'+escape(label)+'</desc></'+type+'>';
   s+=text(value,g.x+g.width/2,even?118:223,short(o.numbers[key]),'cp-bar-number','text-anchor="middle"')+text(id,g.x+g.width/2,even?142:247,label,'cp-label','text-anchor="middle"');
  }
 }
 const scale=Math.max(1e-15,...o.bars.flatMap(b=>[Math.abs(o.numbers[b.key]),b.reference?Math.abs(o.numbers[b.reference]):0]));
 s+=text('bars-heading',20,scene===7?278:258,scene===7?'Comass products and their squared bounds':scene===6?'Comass before and after wedging with the line':scene===5?'Pair-values, plane value, and top product':scene===4?'Singular pair-values · cotangent outlines':scene===3?'Signed participation and squared comass':'Maximal minors · solid values and original outlines','cp-figure-heading');
 const cols=Math.min(7,o.bars.length),cell=550/cols;
 for(let row=0;row<Math.ceil(o.bars.length/cols);row++){
  const base=350+(scene===7?20:0)+row*100,id='bar-axis-'+row;
  s+='<g id="'+id+'" data-numeric-axis="vertical" aria-labelledby="bars-heading"><path d="M56 '+(base-64)+'V'+base+'H620" class="cp-axis" aria-labelledby="bars-heading"/>'+text(id+'-zero',50,base+3,'0','cp-tick')+text(id+'-max',50,base-59,short(scale),'cp-tick')+'</g>';
 }
 for(const [i,b] of o.bars.entries()){
  const x=62+(i%cols)*cell,base=350+(scene===7?20:0)+Math.floor(i/cols)*100,w=cell*.65,h=64*Math.abs(o.numbers[b.key])/scale,r=b.reference?64*Math.abs(o.numbers[b.reference])/scale:0,id='bar-label-'+i;
  s+='<g data-series="'+escape(b.key)+'"'+(scene===2?' data-cols="'+b.key.slice(1).split('_').join(',')+'" tabindex="0"':'')+'><desc>'+escape(b.label)+' ≈ '+fmt(o.numbers[b.key])+' (floating point)</desc>'+(b.reference?'<rect x="'+x+'" y="'+(base-r)+'" width="'+w+'" height="'+r+'" class="cp-outline" aria-labelledby="'+id+'"/>':'')+'<rect data-value="'+escape(b.key)+'" data-bar="'+escape(b.key)+'" data-number="'+o.numbers[b.key]+'" data-axis="bar-axis-'+Math.floor(i/cols)+'" x="'+x+'" y="'+(base-h)+'" width="'+w+'" height="'+h+'" class="cp-bar"'+(scene===7&&/odd|₊₁/i.test(b.label)?' data-col="6"':'')+' aria-labelledby="'+id+'"/>'+text(id,x+w/2,base+24,b.label,'cp-bar-label','text-anchor="middle"')+'</g>';
 }
 return (s+'</g>').replace(/ (id|aria-labelledby|data-axis|data-value-label)="/g,(_,attribute)=>' '+attribute+'="s'+scene+'-');
}

function values(o,integers=false){return '<dl>'+o.metrics.map(([key,label])=>'<div><dt>'+escape(label)+'</dt><dd'+(integers&&integerKeys.has(key)?' data-integer="'+key+'">'+String(o.numbers[key]):'>≈ '+fmt(o.numbers[key]))+(o.exact[key]?'<small>exact: '+escape(o.exact[key])+'</small>':'')+'</dd></div>').join('')+'</dl><p class="cp-small">Floating-point values</p>';}
// A heading's explanation as a hover on an ⓘ after it, not a line of its own (author, 2026-11-19: "remove extraneous text from
// explainers. if truly needed, have hovers or links to footnotes"): info(<text …>…</text>, note) puts the ⓘ inside the text.
const info=(markup,note)=>markup.replace(/<\/text>$/,'<tspan class="cp-info" dx="9">ⓘ<title>'+escape(note)+'</title></tspan></text>');
const api={escape,fmt,height,draw,values,labelledDraw,labelledHeight,info};root.CyclicVisual=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
