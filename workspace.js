const el=id=>document.getElementById(id);
const theme=el('theme');
function setTheme(light){
 document.documentElement.classList.toggle('light',light);
 document.body.classList.toggle('light',light);
 theme.setAttribute('aria-label',light?'Switch to dark mode':'Switch to light mode');
 document.querySelector('meta[name="theme-color"]').content=light?'#f5f6ef':'#07080A';
}
setTheme(document.documentElement.classList.contains('light'));
theme.onclick=()=>{
 const light=!document.body.classList.contains('light');
 setTheme(light);
 try{localStorage.setItem('mdt-theme',light?'light':'dark')}catch{}
};

// The ruler maps the page to one 7 ns FPGA clock period.
const ruler = el('ticks'), needle = el('needle');
const navTargets=[...document.querySelectorAll('header nav a[href^="#"]')]
  .map(link=>({link,section:el(link.hash.slice(1))})).filter(item=>item.section);
let currentLink;
let pendingProgress=0;
function progress(){
  if(pendingProgress)return;
  pendingProgress=requestAnimationFrame(updateRuler);
}
function updateRuler(){
  pendingProgress=0;
  const ratio = Math.max(0,Math.min(1,scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight)));
  const threshold=Math.max(115,innerHeight*.28);
  let next;
  for(const {section,link} of navTargets){
    if(section.getBoundingClientRect().top<=threshold || (section.id==='contact' && ratio>=.999))next=link;
  }
  if(next!==currentLink){
    currentLink?.removeAttribute('aria-current');
    next?.setAttribute('aria-current','location');
    currentLink=next;
  }
  needle.style.transform='translateX('+ratio*(innerWidth-2)+'px)';
  if(el('time')) el('time').textContent = (ratio*7).toFixed(2)+' ns';
}
function ticks(){
  const count = matchMedia('(width < 700px)').matches ? 4 : 8;
  ruler.replaceChildren(...Array.from({length:count},(_,i)=>{
    const tick = document.createElement('span');
    tick.textContent = (7*i/(count-1)).toFixed(count===4?1:0)+' ns';
    return tick;
  }));
  progress();
}
ticks();
addEventListener('scroll',progress,{passive:true});
addEventListener('resize',ticks);

// Native dialogs retain focus and close with Escape. Keep pinch and vertical pan available.
function bindPreview(dialog,image,step){
  dialog.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      step(event.key==='ArrowRight'?1:-1);
    }
  });
  let start;
  image.addEventListener('pointerdown',event=>{
    start=event.isPrimary && event.pointerType==='touch' ? event : null;
  });
  image.addEventListener('pointercancel',()=>{start=null});
  image.addEventListener('pointerup',event=>{
    if(!start || event.pointerId!==start.pointerId)return;
    const dx=event.clientX-start.clientX,dy=event.clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>42 && Math.abs(dx)>1.5*Math.abs(dy))step(dx<0?1:-1);
  });
}

// The underlying anchors still open the original report images without JavaScript.
function createViewer(links){
  const dialog=document.createElement('dialog');
  dialog.className='figures';
  dialog.setAttribute('aria-label','Project figures');
  dialog.innerHTML=`
    <div class="row">
      <a class="source">Full-size image ↗</a>
      <form method="dialog"><button type="submit" autofocus>Close ×</button></form>
    </div>
    <p aria-live="polite" aria-atomic="true"></p>
    <div class="actions">
      <button type="button" aria-label="Previous figure">←</button>
      <output aria-label="Figure position"></output>
      <button type="button" aria-label="Next figure">→</button>
    </div>`;
  const image=new Image();
  const label=dialog.querySelector('p');
  const [prev,next]=dialog.querySelectorAll('.actions button');
  label.before(image);
  document.body.append(dialog);

  let current=0;
  function show(index){
    current=(index+links.length)%links.length;
    const link=links[current];
    image.alt=link.querySelector('img').alt;
    image.src=link.href;
    dialog.querySelector('a').href=link.href;
    label.textContent=link.textContent.replace(/↗/g,'').trim();
    dialog.querySelector('output').textContent=(current+1)+' / '+links.length;
  }
  prev.onclick=()=>show(current-1);
  next.onclick=()=>show(current+1);
  bindPreview(dialog,image,step=>show(current+step));
  return index=>{
    show(index);
    dialog.showModal();
  };
}
const figures=[...document.querySelectorAll('.evidence a')];
if(figures.length && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
  let openFigure;
  figures.forEach((link,index)=>{
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',event=>{
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      if(!openFigure)openFigure=createViewer(figures);
      openFigure(index);
    });
  });
}

if (el('silicon')) {
const boards=[
  {
    "slug": "battery",
    "title": "Battery monitor",
    "chip": "LM339N",
    "desc": "Four comparator channels and four LED indicators make battery voltage visible at a glance. Each trimmer provides an adjustment point for a switching threshold.",
    "note": "The battery holder is on the left. Follow the four comparator channels to the indicator LEDs on the opposite edge.",
    "holes": 56,
    "size": "136.91 × 79.88 mm",
    "date": "07-10-2026",
    "project": "Battery_Monitor.PrjPcb",
    "schematic": "Battery_Monitor_schematic.SchDoc",
    "layout": "Battery_Monitor_pcb.PcbDoc",
    "top": "battery-angled.webp",
    "bot": "battery-reverse.webp",
    "assembly": "battery-overhead.webp",
    "folder": "Battery_Monitor"
  },
  {
    "slug": "supply",
    "title": "LM317 supply",
    "chip": "LM317KCS",
    "desc": "A single LM317 regulator with a feedback network, a protection diode and terminal connections. The design combines surface-mount and through-hole footprints.",
    "note": "The layout has two terminal blocks. D1 is present in the layout but has no imported 3D body.",
    "holes": 28,
    "size": "52.20 × 20.07 mm",
    "date": "11-11-2026",
    "project": "Dual_adjustable_LM317_supply_A.PrjPcb",
    "schematic": "Sheet1.SchDoc",
    "layout": "PCB1.PcbDoc",
    "top": "supply-angled.webp",
    "bot": "supply-reverse.webp",
    "assembly": "supply-overhead.webp",
    "folder": "LM317_Adjustable_Supply"
  },
  {
    "slug": "triangle",
    "title": "Triangle-wave generator",
    "chip": "LM741",
    "desc": "An analog waveform generator using a switching stage and an integrator. The switching stage reverses the direction of the voltage ramp at each threshold.",
    "note": "The two eight-pin footprints are U1 and U2. Their op-amp bodies are absent from the imported 3D models.",
    "holes": 34,
    "size": "75.95 × 52.45 mm",
    "date": "13-10-2026",
    "project": "triangular_wave_generator.PrjPcb",
    "schematic": "triangular_wave_gen.SchDoc",
    "layout": "triangular_wave_gen.PcbDoc",
    "top": "triangle-angled.webp",
    "bot": "triangle-reverse.webp",
    "assembly": "triangle-overhead.webp",
    "folder": "Triangle_Wave_Generator"
  }
];
let index=0,layer='top';
const layers={top:'3D / Angled view',bot:'3D / Opposite angle',assembly:'3D / Overhead'};
const layerButtons=[...document.querySelectorAll('[data-layer]')];
const tabs=[...document.querySelectorAll('.chooser button')],img=el('pcb');
const noMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(animate){
 const b=boards[index];tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===index)));
 el('side').textContent=layers[layer];
 el('device').textContent=b.chip+'  ·  2 layers';
 el('name').textContent=b.title;el('desc').textContent=b.desc;
 el('specs').innerHTML='<div><b>'+b.size+'</b>Profile</div><div><b>'+b.holes+'</b>Drill locations</div><div><b>0</b>DRC violations</div>';
 el('notes').textContent=b.note;const folder = 'https://github.com/Dharaniteja19/Altium-PCB-Designs/tree/main/' + b.folder;
 for (const id of ['study','name']) el(id).href=folder;
 img.alt=b.title+' — '+layers[layer];img.src=b[layer];
 el('boardLink').setAttribute('aria-label','Enlarge '+img.alt);
 layerButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.layer===layer)));
 el('saveview').href=b[layer];el('saveview').download=b[layer];
 el('paths').innerHTML=[b.project,b.schematic,b.layout].map(x=>'<code>'+x+'</code>').join('')+'<p>Saved design rule check · '+b.date+'</p>';
 if(animate&&!noMotion())img.animate([{transform:animate==='flip'?'rotateY(85deg)':'translateY(16px) scale(.95)',opacity:.25},{transform:'none',opacity:1}],{duration:490,easing:'cubic-bezier(.2,.8,.2,1)'})
}
tabs.forEach((t,i)=>t.onclick=()=>{index=i;layer='top';draw('switch')});
layerButtons.forEach(btn=>btn.onclick=()=>{layer=btn.dataset.layer;draw('flip')});
const viewer=el('viewer'), large=el('large');
function updatePreview(){
  large.src=img.src;
  large.alt=el('caption').textContent=img.alt;
  if(!noMotion())large.animate([{opacity:.35},{opacity:1}],{duration:180});
}
el('boardLink').onclick=el('zoom').onclick=()=>{
  updatePreview();
  viewer.showModal();
};
draw();
function cycle(step){
 const next=(index*3+layerButtons.findIndex(btn=>btn.dataset.layer===layer)+step+9)%9;
 index=Math.floor(next/3);
 layer=layerButtons[next%3].dataset.layer;
 draw();
 updatePreview();
}
el('prev').onclick=()=>cycle(-1);
el('next').onclick=()=>cycle(1);
bindPreview(viewer,large,cycle);
viewer.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.fullscreenElement){
    e.preventDefault();
    viewer.close();
  }
});
const expand=el('expand');
expand.hidden=!document.fullscreenEnabled;
document.addEventListener('fullscreenchange',()=>{
 expand.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
});
expand.onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen();
 else await large.requestFullscreen();
 }catch{expand.hidden=true}
};
large.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.fullscreenElement)document.exitFullscreen()});

// A square die grid clipped to a wafer, projected into the canvas.
const canvas=el('silicon'), ctx=canvas.getContext('2d');
let seed=71;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const particles=[], radius=264;
const project=(x,y)=>[320+.87*x-.49*y,319+.405*x+.72*y];
const compact=matchMedia('(width < 600px)');
const groups=Array.from({length:30},()=>[]);
// Yield between batches so a cold font and canvas do not block navigation.
function* buildGrid(){
  let slice=performance.now();
  const step=compact.matches?3:2.25;
  seed=71;
  particles.length=0;
  groups.forEach(group=>group.length=0);
  for(let y=-radius;y<=radius;y+=step){
    if(performance.now()-slice>=4){yield; slice=performance.now()}
    for(let x=-radius;x<=radius;x+=step){
      const r=Math.hypot(x,y);
      if(r>radius || Math.hypot(x,y-radius)<10)continue;
      const u=(x+540)%45,v=(y+540)%45;
      const band=Math.sin(.015*x+.006*y)+Math.cos(.021*y-.009*x);
      const edge=r>260;
      if(!edge && (u<2.2 || v<2.2))continue;
      const border=u<4.4||v<4.4||u>42||v>42;
      const block=(u<23&&v<29)||(u>27&&v>12&&v<37);
      const bus=(v>32&&u<24)||(u>27&&v<10);
      const stripe=bus ? (Math.floor(v/2.25)%2)*.45 : 0;
      const power=(edge?1:border?.68:block?.56:bus?.23+stripe:.14)+.14*band+.38*random()-.18;
      const [a,b]=project(x,y);
      const tint=Math.sin(.011*x+.016*y)+.65*Math.cos(.025*x-.013*y);
      const value=Math.max(.12,Math.min(1,power));
      particles.push({a,b,x:a,y:b,vx:0,vy:0,size:(edge?2:1.15+random()*.85)*step/2.25,
        color:(tint>.3?0:tint>-.1?1:2)*10+Math.floor(value*9)});
    }
  }
  particles.forEach(p=>groups[p.color].push(p));
}
let built=false,building;
let pointer=null,request=0,visible=false,dirty=true;
function drawProbe(light){
  // Invert the wafer projection to locate the 45-unit cell under the pointer.
  let col=-1,row=-1;
  if(pointer){
    const dx=pointer.x-320,dy=pointer.y-319,det=.87*.72+.49*.405;
    const x=(.72*dx+.49*dy)/det,y=(.87*dy-.405*dx)/det;
    if(Math.hypot(x,y)<=radius){
      col=Math.floor(x/45);
      row=Math.floor(y/45);
    }
  }
  const x=45*col,y=45*row;
  ctx.save();
  ctx.transform(.87,.405,-.49,.72,320,319);
  ctx.strokeStyle=light?'#345300':'#D4FF00';
  ctx.lineWidth=2;
  ctx.strokeRect(x,y,45,45);
  ctx.fillStyle=ctx.strokeStyle;
  for(const a of [x,x+45])for(const b of [y,y+45])ctx.fillRect(a-3,b-3,6,6);
  ctx.restore();

  const [cx,cy]=project(x+22.5,y+22.5);
  const unit=640/canvas.clientWidth;
  const index=n=>String(n+7).padStart(2,'0');
  const text='DIE '+index(col)+','+index(row);
  ctx.font=14*unit+'px Consolas, monospace';
  const width=ctx.measureText(text).width+12*unit;
  const left=cx+38+width<636?cx+38:cx-38-width;
  ctx.fillStyle=light?'#f5f6ef':'#07080a';
  ctx.fillRect(left,cy-10*unit,width,20*unit);
  ctx.fillStyle=light?'#344b00':'#d4ff00';
  ctx.fillText(text,left+6*unit,cy+4*unit);
}
function paint(){
  request=0;
  if(!built){
    building ??= buildGrid();
    if(!building.next().done){schedulePaint();return}
    built=true;
    building=null;
    schedulePaint();
    return;
  }
  dirty=false;
  const light=document.body.classList.contains('light');
  const scale=canvas.width/640;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,640,640);
  ctx.strokeStyle=light?'#50602f66':'#8e976758';
  ctx.lineWidth=.85;
  function line(x,y,X,Y){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  }
  for(let x of [62,578])for(let y of [62,578]){
    line(x-7,y,x+7,y);line(x,y-7,x,y+7);
  }
  ctx.save();
  ctx.transform(.87,.405,-.49,.72,320,319);
  for(let r of [270,287]){
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();
    ctx.setLineDash([2,5]);
  }
  ctx.setLineDash([]);
  for(let i=0;i<120;i++){
    ctx.rotate(Math.PI/60);line(273,0,i%5?277:284,0);
  }
  ctx.restore();
  const palette=light?['74,104,0','50,72,43','18,28,43']:['205,255,0','227,255,132','223,231,237'];
  let moving=false;
  groups.forEach((group,i)=>{
    ctx.fillStyle='rgba('+palette[Math.floor(i/10)]+','+(.10+(i%10)*.10)+')';
    for(const p of group){
      if(pointer){
        const dx=p.x-pointer.x,dy=p.y-pointer.y,d2=dx*dx+dy*dy;
        if(d2<78*78){
          const d=Math.sqrt(d2);
          const kick=(1-d/78)*7/(d+.1);
          p.vx+=dx*kick;p.vy+=dy*kick;
        }
      }
      p.vx=(p.vx+(p.a-p.x)*.065)*.83;
      p.vy=(p.vy+(p.b-p.y)*.065)*.83;
      p.x+=p.vx;p.y+=p.vy;
      if(Math.abs(p.vx)+Math.abs(p.vy)>.035)moving=true;
      ctx.fillRect(p.x,p.y,p.size,p.size);
    }
  });
  drawProbe(light);
  if(!canvas.dataset.ready)canvas.dataset.ready='true';
  if(moving&&!noMotion())schedulePaint();
}
function schedulePaint(){
  dirty=true;
  if(visible&&!document.hidden&&!request&&canvas.width)request=requestAnimationFrame(paint);
}
function syncVisibility(){
  if(!visible||document.hidden){
    cancelAnimationFrame(request);
    request=0;
    if(pointer){pointer=null;dirty=true}
  }else if(dirty)schedulePaint();
}
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  syncVisibility();
}).observe(canvas.closest('.hero'));
document.addEventListener('visibilitychange',syncVisibility);
function resizeWafer(){
  const size=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio));
  if(canvas.width===size&&canvas.height===size)return;
  canvas.width=canvas.height=size;
  schedulePaint();
}
new ResizeObserver(resizeWafer).observe(canvas);
addEventListener('resize',resizeWafer);
compact.addEventListener('change',()=>{built=false;building=null;schedulePaint()});
theme.addEventListener('click',schedulePaint);
let touchEnd;
function clearProbe(){
  clearTimeout(touchEnd);
  if(pointer){pointer=null;schedulePaint()}
}
function trackProbe(e){
  if(!e.isPrimary||noMotion())return;
  clearTimeout(touchEnd);
  const rect=canvas.getBoundingClientRect();
  pointer={x:(e.clientX-rect.left)*640/rect.width,y:(e.clientY-rect.top)*640/rect.height};
  schedulePaint();
}
canvas.addEventListener('pointerdown',trackProbe);
canvas.addEventListener('pointermove',trackProbe);
canvas.addEventListener('pointerup',e=>{
  // Give taps time to register before the particles spring back.
  if(e.isPrimary&&e.pointerType==='touch'&&pointer)touchEnd=setTimeout(clearProbe,180);
});
canvas.addEventListener('pointerleave',e=>{
  if(e.isPrimary&&e.pointerType!=='touch')clearProbe();
});
canvas.addEventListener('pointercancel',clearProbe);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{
  pointer=null;
  for(const p of particles){p.x=p.a;p.y=p.b;p.vx=p.vy=0}
  schedulePaint();
});

// Selection and scroll position are independent when multiple cards fit.
const rail=document.querySelector('.rail'),cards=[...rail.children];
let current=0,drag=null,suppress=false,grid=false;
const toggle=el('viewAll');
// Some engines don't apply :focus-visible after a programmatic focus change.
document.addEventListener('keydown',e=>{
  if(['Tab','ArrowRight','ArrowLeft'].includes(e.key))rail.classList.add('keys');
});
document.addEventListener('pointerdown',()=>rail.classList.remove('keys'));
function setGrid(showAll){
  grid=showAll;
  rail.classList.toggle('grid',grid);
  suppress=false;
  toggle.textContent=grid?'Show carousel':'View all';
  toggle.setAttribute('aria-label',grid?'Show carousel':'View all projects');
  rail.setAttribute('aria-label',grid?'All projects':'Projects. Use left and right arrows to browse.');
  for(const id of ['counter','back','forward'])el(id).hidden=grid;
  if(grid){
    rail.removeAttribute('tabindex');
    el('work').removeAttribute('aria-roledescription');
    cards.forEach(card=>card.removeAttribute('aria-current'));
  }else{
    rail.tabIndex=0;
    el('work').setAttribute('aria-roledescription','carousel');
    selectCard(current, toggle.parentElement.hidden);
  }
  progress();
}
toggle.onclick=event=>{
  setGrid(!grid);
  // WebKit can skip links during Tab navigation. Enter the grid on activation.
  if(grid && event.detail===0){
    rail.classList.add('keys');
    cards[0].focus();
  }
};
setGrid(false);
toggle.parentElement.hidden=false;
function selectCard(n,initial=false){
  if(grid)return;
  current=(n+cards.length)%cards.length;
  cards.forEach((card,i)=>card.setAttribute('aria-current',String(i===current)));
  el('counter').textContent=String(current+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
  if(initial)return;
  const target=cards[current].getBoundingClientRect(),box=rail.getBoundingClientRect();
  const left=rail.scrollLeft+target.left-box.left-9;
  rail.scrollTo({left,behavior:noMotion()?'instant':'smooth'});
}
el('back').onclick=()=>selectCard(current-1);
el('forward').onclick=()=>selectCard(current+1);
el('work').addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(grid){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const i=cards.indexOf(e.target);
      e.preventDefault();
      cards[i<0?0:(i+cards.length+(e.key==='ArrowRight'?1:-1))%cards.length].focus();
    }
    return;
  }
  if(e.target===toggle)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    selectCard(current+(e.key==='ArrowRight'?1:-1));
    if(rail.contains(e.target))cards[current].focus({preventScroll:true});
  }
});
cards.forEach((card,i)=>card.addEventListener('focus',()=>{if(!grid&&!drag&&i!==current)selectCard(i)}));
rail.addEventListener('pointerdown',e=>{
  if(grid||e.button!==0||!e.isPrimary)return;
  suppress=false;drag={id:e.pointerId,x:e.clientX,left:rail.scrollLeft};
});
rail.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const delta=e.clientX-drag.x;
  if(Math.abs(delta)>7&&!suppress){
    suppress=true;rail.setPointerCapture(e.pointerId);rail.classList.add('dragging');
  }
  if(suppress)rail.scrollLeft=drag.left-delta;
});
function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  const delta=drag.x-e.clientX;
  rail.classList.remove('dragging');drag=null;
  if(suppress)selectCard(current+(e.type==='pointercancel'||Math.abs(delta)<32?0:Math.sign(delta)));
}
rail.addEventListener('pointerup',release);
rail.addEventListener('pointercancel',release);
rail.addEventListener('pointerleave',e=>{if(!suppress)release(e)});
rail.addEventListener('click',e=>{if(suppress&&e.detail)e.preventDefault();suppress=false},true);
addEventListener('resize',()=>selectCard(current));

}
