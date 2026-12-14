window.__errs=[];addEventListener('error',e=>{__errs.push(((e.message||'')+' @'+String(e.filename||'').split('/').pop()+':'+(e.lineno||'')).slice(0,140))});
/* Scroll engine: stacked chapters, scroll progress, shared helpers. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t), seg=(p,a,b)=>ease(clamp((p-a)/(b-a)));
/* motion: follows the system setting by default; the Motion button lets a visitor override it (saved in this browser) */
let MP=null;try{MP=localStorage.getItem('motion')}catch(e){}
const REDUCED=MP==='on'?false:MP==='off'?true:matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('rm',REDUCED);
let lang='en'; const T=(en,it)=>lang==='it'?it:en;
const SC={};            // scene renderers, keyed by chapter id: fn(progress, info, time)
let flat=false, VH=innerHeight, chapters=[];
function fit(c){const d=Math.min(devicePixelRatio||1,1.75),w=c.clientWidth,h=c.clientHeight,W=Math.round(w*d),H=Math.round(h*d);
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}return {w,h,d}}

function layout(){
 VH=innerHeight; flat=REDUCED||VH<500;
 document.body.classList.toggle('flat',flat);
 chapters=$$('.ch').map((el,i,all)=>({el,id:el.id,pin:el.firstElementChild,inner:el.querySelector('.inner'),shade:el.querySelector('.shade'),last:i===all.length-1,first:i===0,sp:null}));
 for(const c of chapters){
  if(flat){c.el.style.height=c.el.style.marginTop='';c.pin.style.height='';c.hold=0;c.over=0;continue}
  c.pin.style.height=VH+'px';
  c.inner.style.transform='';
  c.over=Math.max(0,c.inner.scrollHeight-VH);
  let hold=+c.el.dataset.hold*VH+c.over;
  if(c.id==='beyond'){c.across=Math.max(0,$('#strip').scrollWidth-innerWidth);hold=c.across*1.05+VH*.3}
  c.hold=Math.max(1,hold);
  c.el.style.height=(VH+c.hold+(c.last?0:VH))+'px';
  c.el.style.marginTop=c.first?'0px':-VH+'px';
 }
 for(const c of chapters)c.top=c.el.getBoundingClientRect().top+scrollY;
}
function goTo(id,p=0,smooth=true){const c=chapters.find(x=>x.id===id);if(!c)return;
 const y=flat?c.el.getBoundingClientRect().top+scrollY:c.top+c.hold*p+(c.first?0:1);
 scrollTo({top:y,behavior:smooth&&!REDUCED?'smooth':'instant'})}

// every visual state is a pure function of scroll position, so scrolling back always restores it
function frame(time,dt){
 const y=scrollY; let current='';
 for(const c of chapters){
  if(flat){const r=c.el.getBoundingClientRect();if(r.top<VH*.5)current=c.id;
   if(SC[c.id]&&r.bottom>0&&r.top<VH)SC[c.id](1,{enter:1,cover:0},time);continue}
  const local=y-c.top;
  const enter=c.first?1:clamp((local+VH)/VH);
  const cover=c.last?0:clamp((local-c.hold)/VH);
  const visible=local>-VH&&cover<1&&local<c.hold+VH+(c.last?VH:0);
  c.pin.style.visibility=local>c.hold+VH+2&&!c.last?'hidden':'';
  if(local>-VH*.5)current=c.id;
  if(!visible){c.sp=null;continue}
  const e=ease(cover), inn=1-ease(enter);
  c.pin.style.transform=cover>0?`perspective(1400px) translateY(${-e*3}vh) scale(${1-e*.1}) rotateX(${e*4}deg)`:
    inn>0.001?`perspective(1400px) rotateX(${-inn*7}deg) scale(${1-inn*.05})`:'';
  c.shade.style.opacity=(e*.7).toFixed(3);
  const target=clamp(local/c.hold);
  c.sp=c.sp===null?target:lerp(c.sp,target,1-Math.pow(.001,dt*2.2));
  if(Math.abs(c.sp-target)<.0004)c.sp=target;
  if(c.over)c.inner.style.transform=`translateY(${-c.over*c.sp}px)`;
  else if(c.id!=='plates')c.inner.style.transform=inn>0.001?`translateY(${inn*60}px)`:'';
  if(SC[c.id])SC[c.id](c.sp,{enter,cover,local,hold:c.hold},time);
 }
 {const lt=['eval','lead','beyond','contact'].includes(current);if(lt!==frame.lt){frame.lt=lt;$('#screen').style.opacity=lt?.3:1}}
 const max=document.documentElement.scrollHeight-VH;
 $('#progress').style.transform=`scaleX(${max>0?y/max:0})`;
 const group={details:'plates',stats:'plates',turn:'eval',lab:'eval',lead:'certs',langs:'certs'}[current]||current;
 $$('nav a').forEach(a=>{const on=a.hash==='#'+group;if(on!==a.classList.contains('on')){a.classList.toggle('on',on);
  if(on){const n=a.parentNode;n.scrollTo({left:a.offsetLeft-n.offsetLeft-n.clientWidth/2+a.offsetWidth/2,behavior:'smooth'})}}});
}
