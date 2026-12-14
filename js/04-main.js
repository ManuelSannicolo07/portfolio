/* Language switch, interactions, custom cursor and start-up. */
/* language */
const nodes=$$('[data-it]');nodes.forEach(n=>n.dataset.en=n.textContent);
let chosen=null;
function dynamic(){
 $('#copy').textContent=T('Copy my email','Copia la mia email');
 $('#verdict').textContent=chosen===null?T('Pick one.','Scegline una.'):chosen?T('Good call. B follows the instruction. A uses the analogy the prompt ruled out.','Scelta giusta. B rispetta le istruzioni. A usa l’analogia che era vietata.'):T('Look again: the prompt said no analogies, so B is the better answer.','Guarda meglio: la richiesta vietava le analogie, quindi è migliore B.');
 const names=['Sources','Extraction','Raw data','Python','JSON','Validation','Map'];$$('#hRail button').forEach((b,i)=>b.setAttribute('aria-label',names[i]));
 window.PLATE&&PLATE.refresh();}
function setLang(l){lang=l;document.documentElement.lang=l;nodes.forEach(n=>n.textContent=n.dataset[l]);
 $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
 try{localStorage.setItem('lang',l)}catch(e){} dynamic();layout()}
$$('[data-lang]').forEach(b=>b.onclick=()=>{
 // keep the visitor in the same chapter when text lengths change
 const c=[...chapters].reverse().find(c=>scrollY>=c.top-VH/2)||chapters[0],p=c.hold?clamp((scrollY-c.top)/c.hold):0,id=c.id;setLang(b.dataset.lang);goTo(id,p,false)});
$$('.answers button').forEach(b=>b.onclick=()=>{chosen=b.dataset.good==='1';$$('.answers button').forEach(x=>x.classList.add(x.dataset.good==='1'?'good':'bad'));dynamic()});
for(let i=0;i<7;i++){const b=document.createElement('button');$('#hRail').append(b);b.onclick=()=>goTo('maps',(i+.5)/7)}
$('#copy').onclick=async()=>{const b=$('#copy');
 try{await navigator.clipboard.writeText($('.mail').textContent);b.textContent=T('Email copied. Talk soon!','Email copiata. A presto!')}
 catch(e){const r=document.createRange();r.selectNodeContents($('.mail'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent=T('Selected, now copy it','Selezionata, ora copiala')}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();goTo(a.getAttribute('href').slice(1))});
// credential cards tilt toward the pointer
$$('.face').forEach(f=>{f.addEventListener('pointermove',e=>{const r=f.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  f.style.setProperty('--ry',(x-.5)*16+'deg');f.style.setProperty('--rx',(.5-y)*16+'deg');f.style.setProperty('--gx',x*100+'%');f.style.setProperty('--gy',y*100+'%')});
 f.addEventListener('pointerleave',()=>['--rx','--ry','--gx','--gy'].forEach(v=>f.style.removeProperty(v)))});
// keyboard users: bring a focused control's chapter into view
document.addEventListener('focusin',e=>{if(flat||!e.target.matches(':focus-visible'))return;const el=e.target.closest('.ch');if(!el)return;
 const c=chapters.find(c=>c.el===el);if(scrollY<c.top-2||scrollY>c.top+c.hold+2)goTo(c.id,0,false)});

/* detector cursor: re-checks what is under the pointer every frame, so it never stays stuck after scrolling */
const cu=$('#cur'),fine=matchMedia('(pointer: fine)').matches&&!REDUCED;let mx=0,my=0,cb=null;
if(fine){addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;if(!cb)cb={x:mx,y:my,w:28,h:28};cu.classList.add('live')});
 document.documentElement.addEventListener('pointerleave',()=>cu.classList.remove('live'))}
function cursor(){if(!cb)return;const el=document.elementFromPoint(mx,my),l=el&&el.closest('button,a');let to={x:mx-14,y:my-14,w:28,h:28};
 if(l){const r=l.getBoundingClientRect();to={x:r.left-6,y:r.top-6,w:r.width+12,h:r.height+12}}
 for(const k in to)cb[k]+=(to[k]-cb[k])*.25;cu.style.transform=`translate(${cb.x}px,${cb.y}px)`;cu.style.width=cb.w+'px';cu.style.height=cb.h+'px'}

/* motion toggle: reloads so every scene starts in the chosen mode */
{const mb=$('#motion');mb.setAttribute('aria-pressed',String(!REDUCED));
 mb.onclick=()=>{try{localStorage.setItem('motion',REDUCED?'on':'off')}catch(e){}location.reload()}}

/* boot */
let saved='en';try{saved=localStorage.getItem('lang')||'en'}catch(e){}
history.scrollRestoration&&(history.scrollRestoration='manual');
setLang(saved==='it'?'it':'en');
const intro=$('#intro');let opened=false;
function open_(){if(opened)return;opened=true;NAME.reset();intro.classList.add('open');setTimeout(()=>intro.remove(),800)}
let seen=false;try{seen=sessionStorage.getItem('intro')==='1';sessionStorage.setItem('intro','1')}catch(e){}
if(REDUCED||seen){intro.remove();opened=true}else{setTimeout(open_,1750);['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,open_,{once:true,passive:true}))}
const start=()=>{layout();NAME.build()};
start();(document.fonts?document.fonts.ready:Promise.resolve()).then(start);
let rt,lw=innerWidth;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{
 // ignore the small height changes of mobile browser bars
 if(innerWidth===lw&&Math.abs(innerHeight-VH)<110)return;lw=innerWidth;start()},120)});
if(location.hash)setTimeout(()=>goTo(location.hash.slice(1),0,false),60);
let prev=performance.now();
(function loop(t){const dt=Math.min(.05,Math.max(0,(t-prev)/1000));prev=t;
 try{frame(t,dt);cursor()}catch(e){console.error(e)}requestAnimationFrame(loop)})(prev);

/* if motion is off only because of the device setting, say so and offer to turn it on */
if(REDUCED&&MP===null){const n=document.createElement('div');n.className='mnote';
 n.innerHTML='<span></span><button type="button" class="go"></button><button type="button" class="x" aria-label="Close">×</button>';
 const set=()=>{n.firstChild.textContent=T('Animations are off because your device asks for reduced motion.','Le animazioni sono spente perché il dispositivo chiede di ridurre il movimento.');$('.go',n).textContent=T('Turn on','Attiva')};
 n.querySelector('.go').onclick=()=>{try{localStorage.setItem('motion','on')}catch(e){}location.reload()};
 n.querySelector('.x').onclick=()=>n.remove();document.body.append(n);set();$$('[data-lang]').forEach(b=>b.addEventListener('click',set))}
/* ?debug shows what the browser reports, to diagnose a device */
if(/[?&]debug/.test(location.search)){const d=document.createElement('pre');d.id='dbg';document.body.append(d);
 setInterval(()=>{d.textContent=['reduced '+REDUCED+' (saved '+MP+')','flat '+flat,'size '+innerWidth+'x'+innerHeight+' dpr '+devicePixelRatio,'scrollY '+Math.round(scrollY),'chapters '+chapters.length+' h '+document.documentElement.scrollHeight,'sticky '+(CSS.supports&&CSS.supports('position','sticky')),'errors '+(window.__errs.length?window.__errs.join(' | '):'none'),navigator.userAgent.slice(0,90)].join('\n')},500)}
