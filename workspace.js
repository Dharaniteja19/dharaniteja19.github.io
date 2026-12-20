const theme=el('theme');
function setTheme(light){
 document.body.classList.toggle('light',light);
 theme.setAttribute('aria-pressed',String(light));
}
try{setTheme(localStorage.getItem('mdt-theme')==='light')}catch{}
theme.onclick=()=>{
 const light=!document.body.classList.contains('light');
 setTheme(light);
 try{localStorage.setItem('mdt-theme',light?'light':'dark')}catch{}
};

// The ruler maps the page to one 7 ns FPGA clock period.
const ruler = el('ticks'), needle = el('needle');
function progress(){
  const ratio = Math.max(0,Math.min(1,scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight)));
  needle.style.left = ratio*(innerWidth-2)+'px';
  if(el('time')) el('time').textContent = (ratio*7).toFixed(2)+' ns';
}
function ticks(){
  const count = innerWidth < 700 ? 4 : 8;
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

if (el('silicon')) {
// A square die grid clipped to a wafer, projected into the canvas.
const canvas=el('silicon'), ctx=canvas.getContext('2d');
let seed=71;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const particles=[], radius=264;
const project=(x,y)=>[320+.87*x-.49*y,319+.405*x+.72*y];
const compact=matchMedia('(width < 600px)');
const groups=Array.from({length:30},()=>[]);
function buildGrid(){
  const step=compact.matches?3:2.25;
  seed=71;
  particles.length=0;
  groups.forEach(group=>group.length=0);
  for(let y=-radius;y<=radius;y+=step){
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
buildGrid();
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
        const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy);
        if(d<78){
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
resizeWafer();
new ResizeObserver(resizeWafer).observe(canvas);
addEventListener('resize',resizeWafer);
compact.addEventListener('change',()=>{buildGrid();schedulePaint()});
theme.addEventListener('click',schedulePaint);
function clearProbe(){
  if(pointer){pointer=null;schedulePaint()}
}
canvas.addEventListener('pointermove',e=>{
  if(noMotion()||e.pointerType==='touch')return clearProbe();
  const rect=canvas.getBoundingClientRect();
  pointer={x:(e.clientX-rect.left)*640/rect.width,y:(e.clientY-rect.top)*640/rect.height};
  schedulePaint();
});
canvas.addEventListener('pointerleave',clearProbe);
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
    selectCard(current);
  }
  progress();
}
toggle.onclick=()=>setGrid(!grid);
setGrid(false);
toggle.parentElement.hidden=false;
function selectCard(n){
  if(grid)return;
  current=(n+cards.length)%cards.length;
  cards.forEach((card,i)=>card.setAttribute('aria-current',String(i===current)));
  el('counter').textContent=String(current+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
  const target=cards[current].getBoundingClientRect(),box=rail.getBoundingClientRect();
  const left=rail.scrollLeft+target.left-box.left-9;
  rail.scrollTo({left,behavior:noMotion()?'instant':'smooth'});
}
el('back').onclick=()=>selectCard(current-1);
el('forward').onclick=()=>selectCard(current+1);
el('work').addEventListener('keydown',e=>{
  if(grid||e.target===toggle||e.altKey||e.ctrlKey||e.metaKey)return;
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
