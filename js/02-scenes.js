/* Scenes: hero particles, HERE data pipeline, AI evaluation, credentials, leadership, languages, gallery, contact. */
/* hero: thousands of noisy points learn to form the name */
const NAME=(()=>{const c=$('#name'),g=c.getContext('2d');let pts=[],w=0,h=0,mx=-999,my=-999,born=null,box=null;
 function build(){const f=fit(c);w=f.w;h=f.h;if(!w)return;
  const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');
  let size=Math.min(w*.27,h*.34);x.font=`800 ${size}px "Bricolage Grotesque","Archivo Black",sans-serif`;
  size*=Math.min(1,w*.92/x.measureText('MANUEL').width);x.font=`800 ${size}px "Bricolage Grotesque","Archivo Black",sans-serif`;
  x.textAlign='center';x.textBaseline='middle';x.fillText('MANUEL',w/2,h*(w<700?.27:.36));
  const d=x.getImageData(0,0,w,h).data,step=Math.max(3,Math.round(size/38));pts=[];let a=w,b=h,cc=0,e=0;
  for(let py=0;py<h;py+=step)for(let px=0;px<w;px+=step)if(d[(py*w+px)*4+3]>128){
   const r=Math.sin(px*12.9+py*78.2)*43758.5,n=r-Math.floor(r),r2=Math.sin(px*39.3+py*11.1)*24634.6,m=r2-Math.floor(r2);
   pts.push({tx:px,ty:py,sx:n*w,sy:m*h,n,m,ox:0,oy:0,s:step*.62});a=Math.min(a,px);b=Math.min(b,py);cc=Math.max(cc,px);e=Math.max(e,py)}
  box={x:a-14,y:b-14,w:cc-a+28+step,h:e-b+28+step};document.body.classList.add('has-particles')}
 const words=[['curious','curioso'],['determined','determinato'],['ambitious','ambizioso']];
 SC.hero=(p,info,time)=>{if(!pts.length)return;const f=fit(c);g.setTransform(f.d,0,0,f.d,0,0);g.clearRect(0,0,w,h);
  if(born===null)born=time;const form=REDUCED?1:seg((time-born)/1000,0,1.7),burst=flat?0:ease(clamp(p+info.cover));
  g.fillStyle='#EDF3EF';
  for(const q of pts){let x=lerp(q.sx,q.tx,form),y=lerp(q.sy,q.ty,form);
   const dx=x-mx,dy=y-my,d2=dx*dx+dy*dy;let ax=0,ay=0;if(d2<8100){const d=Math.sqrt(d2)||1,k=(90-d)*.7;ax=dx/d*k;ay=dy/d*k}
   q.ox+=(ax-q.ox)*.14;q.oy+=(ay-q.oy)*.14;x+=q.ox+(q.n-.5)*w*burst*1.2;y+=q.oy+(q.m-.65)*h*burst*1.2;
   g.fillStyle=(form<1&&q.n>.7)||q.ox*q.ox+q.oy*q.oy>25?'#C6F94A':'#EDF3EF';g.fillRect(x,y,q.s,q.s)}
  const lock=seg(form,.75,1)*(1-seg(burst,0,.25));
  if(lock>0){const k=(1-lock)*60,{x,y,w:bw,h:bh}=box,X=x-k,Y=y-k,W=bw+2*k,H=bh+2*k,L=22;g.globalAlpha=lock;g.strokeStyle='#C6F94A';g.lineWidth=2;g.beginPath();
   [[X,Y,1,1],[X+W,Y,-1,1],[X,Y+H,1,-1],[X+W,Y+H,-1,-1]].forEach(([a,b,sx,sy])=>{g.moveTo(a+L*sx,b);g.lineTo(a,b);g.lineTo(a,b+L*sy)});g.stroke();
   const word=words[Math.floor(time/2000)%3][lang==='it'?1:0];g.font='13px ui-monospace,monospace';const tw=g.measureText(word).width+16;
   g.fillStyle='#C6F94A';g.fillRect(X,Y+H+6,tw,23);g.fillStyle='#0A0D0C';g.fillText(word,X+8,Y+H+22);g.globalAlpha=1}
  $('.floor').style.backgroundPosition=`0 ${(REDUCED?0:time*.012)+p*200}px`};
 addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
 return {build,reset(){born=null}}})();

/* HERE: sources -> extraction -> processing -> verified places */
const GEO=(()=>{const c=$('#map'),g=c.getContext('2d');
 // very coarse continent outlines (lon, lat), drawn as a dot matrix
 const LAND=['-168,65 -140,70 -95,72 -80,68 -60,52 -66,45 -75,38 -81,25 -90,30 -97,26 -97,18 -83,9 -105,20 -117,32 -124,40 -125,49 -140,60 -168,55',
 '-81,8 -60,10 -50,0 -35,-7 -40,-22 -58,-38 -68,-55 -74,-48 -71,-18 -81,-5','-55,60 -43,60 -20,72 -30,83 -60,81 -55,70',
 '-17,15 -17,28 -6,36 10,37 32,31 43,12 51,12 40,-3 40,-20 28,-33 18,-34 12,-17 9,4 -8,4',
 '-10,36 -9,43 -2,44 -5,48 2,51 8,54 8,58 5,62 18,70 30,71 70,73 105,78 140,73 180,68 180,62 160,60 140,54 135,44 128,35 122,30 110,20 106,9 98,8 94,17 88,22 80,8 73,18 66,25 57,25 52,17 43,13 35,28 36,36 27,37 23,37 19,40 13,45 18,40 12,38 8,44 3,43',
 '-6,50 2,51 0,54 -3,59 -6,56','113,-22 122,-17 131,-12 137,-12 142,-11 146,-19 153,-28 150,-37 140,-38 131,-31 115,-34','130,31 136,34 141,36 142,45 140,42 133,35','44,-16 50,-15 47,-25 44,-25','95,5 106,-6 120,-9 140,-4 150,-7 134,0 118,5 109,1'
 ].map(s=>s.split(' ').map(q=>q.split(',').map(Number)));
 const inside=(x,y,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[m,n]=P[j];if((b>y)!==(n>y)&&x<(m-a)*(y-b)/(n-b)+a)r=!r}return r};
 const dots=[];for(let lat=76;lat>=-56;lat-=3.4)for(let lon=-170;lon<=178;lon+=3.4)if(LAND.some(P=>inside(lon,lat,P)))dots.push([lon,lat]);
 const places=[[23.3,42.7],[12.5,41.9],[2.35,48.8],[-0.1,51.5],[13.4,52.5],[-3.7,40.4],[-74,40.7],[-99,19.4],[-46.6,-23.5],[28,-26],[55,25],[77,28.6],[103.8,1.3],[139.7,35.7],[151,-33.8],[37,55.7],[-118,34],[31,30]];
 const SRC=['restaurants','banks','ATMs','branches','stores','hotels'].slice(0,5);
 SC.maps=(p,info,time)=>{const {w,h,d}=fit(c);if(!w)return;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
  const step=Math.min(6,Math.floor(p*7.001)),q=p*7;
  const zoom=1+.12*(1-seg(p,.8,1)),mw=Math.min(w,h*2.1)*zoom,mh=mw*.46,ox=(w-mw)/2,oy=(h-mh)/2;
  const P=(lon,lat)=>[ox+(lon+170)/348*mw,oy+(80-lat)/140*mh];
  const bright=.22+.5*seg(p,.72,.9);
  g.fillStyle=`rgba(72,218,208,${bright})`;const r=Math.max(1,mw/430);
  for(const[a,b]of dots){const[x,y]=P(a,b);g.fillRect(x-r,y-r,r*1.7,r*1.7)}
  const hub=[w/2,h/2],flow=seg(q,.6,1.4)*(1-seg(q,5.6,6.2));
  const nodes=SRC.map((n,i)=>{const a=-Math.PI*.8+i*Math.PI*2/SRC.length;return[hub[0]+Math.cos(a)*w*.38,hub[1]+Math.sin(a)*h*.36,n]});
  const show=1-seg(q,5.4,6);
  nodes.forEach(([x,y,n],i)=>{const a=seg(q,i*.1-.3,i*.1+.2)*show;if(a<=0)return;g.globalAlpha=a;
   const bw=Math.min(112,w*.27),bh=bw*.6,bx=Math.max(2,Math.min(w-bw-2,x-bw/2)),by=Math.max(2,Math.min(h-bh-2,y-bh/2));
   g.strokeStyle='#214044';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(...hub);g.stroke();
   g.fillStyle='#10242700';g.fillStyle='#102427';g.fillRect(bx,by,bw,bh);g.strokeRect(bx,by,bw,bh);g.fillStyle='#214044';g.fillRect(bx,by,bw,11);
   g.fillStyle='#48DAD0';for(let k=0;k<3;k++)g.fillRect(bx+7,by+19+k*8,bw*(.35+((i*3+k*5)%7)/16),3);
   g.font='11px ui-monospace,monospace';g.fillStyle='#EAF6F6';if(bh>46)g.fillText(n,bx+7,by+bh-6);
   if(flow>0)for(let k=0;k<5;k++){const t=((REDUCED?0:time*.00035)+q*.6+k/5+i*.13)%1;g.globalAlpha=a*flow*Math.sin(t*Math.PI);
    g.fillStyle=step>=4?'#C6F94A':'#48DAD0';g.fillRect(lerp(x,hub[0],t)-3,lerp(y,hub[1],t)-2,step>=4?6:9,step>=4?6:3)}g.globalAlpha=1});
  const core=seg(q,.8,1.4)*show;if(core>0){g.globalAlpha=core;g.save();g.translate(...hub);g.rotate(q*.9);
   const s=Math.min(w,h)*.085;g.strokeStyle='#48DAD0';g.lineWidth=2;g.strokeRect(-s,-s,2*s,2*s);g.rotate(Math.PI/4-q*.4);g.strokeRect(-s*.62,-s*.62,s*1.24,s*1.24);g.restore();
   g.font='12px ui-monospace,monospace';g.textAlign='center';g.fillStyle='#EAF6F6';g.fillText(['collect','extract','raw','python','json','validate','publish'][step],hub[0],hub[1]+4);g.textAlign='left';g.globalAlpha=1}
  places.forEach(([a,b],i)=>{const k=seg(q,5.3+i*.07,5.7+i*.07);if(k<=0)return;const[x,y]=P(a,b),ly=y-(1-k)*40;g.globalAlpha=k;
   g.strokeStyle='#C6F94A';g.lineWidth=1.5;g.beginPath();g.arc(x,y,3+((REDUCED?0:time*.001+i*.2)%1)*9,0,7);g.globalAlpha=k*.45;g.stroke();g.globalAlpha=k;
   g.fillStyle='#C6F94A';g.beginPath();g.arc(x,ly-7,4.5,Math.PI*.8,Math.PI*.2);g.lineTo(x,ly);g.closePath();g.fill();g.globalAlpha=1});
  $$('.stg').forEach((e,i)=>e.classList.toggle('on',i===step));
  $$('#hRail button').forEach((b,i)=>b.classList.toggle('on',i<=step));
  $('#count').textContent=Math.round(70*seg(q,0,2.2));}
 })();

/* AI evaluation workflow */
const CRIT=[['fail','The prompt ruled out analogies','La richiesta vietava le analogie'],['pass','Nothing false is stated','Non afferma nulla di falso'],['part','Skips the storage and write cost','Manca il costo in spazio e scritture'],['pass','Answers the question asked','Risponde alla domanda'],['part','Clear, but not what was requested','Chiara, ma non è ciò che era richiesto']];
SC.eval=(p)=>{const full=T('A database index is like the index of a book: it lets the database jump straight to the rows it needs.','Un indice di database è come l’indice di un libro: permette di saltare subito alle righe che servono.');
 const n=Math.round(full.length*(REDUCED?1:seg(p,0,.22))),txt=full.slice(0,n),key=T('like the index of a book','come l’indice di un libro'),i=txt.indexOf(key),el=$('#typed');
 const sig=n+'|'+lang+'|'+(p>.34);if(el.dataset.sig!==sig){el.dataset.sig=sig;el.textContent='';
  if(p>.34&&i>=0){const m=document.createElement('mark');m.textContent=key;el.append(txt.slice(0,i),m,txt.slice(i+key.length))}else el.textContent=txt}
 const rf=seg(p,.22,.3);$('#ref').style.opacity=rf;$('#ref').style.transform=`translateY(${(1-rf)*12}px)`;
 $$('#crit li').forEach((li,k)=>{const a=.32+k*.11,f=clamp((p-a)/.09),done=f>=1,[res,en,it]=CRIT[k];li.style.setProperty('--f',done?0:f);
  const b=li.querySelector('.badge');b.className='badge'+(done&&res!=='part'?' '+res:'');
  b.textContent=done?{pass:T('Pass','Superato'),fail:T('Fail','Non superato'),part:T('Partial','Parziale')}[res]:f>0?T('Checking','Controllo'):T('Waiting','In attesa');
  li.querySelector('small').textContent=done?T(en,it):''});
 $('#final').textContent=p>.9?T('Verdict: needs revision. A fluent answer can still fail.','Esito: da rivedere. Anche una risposta scorrevole può fallire.'):''};

/* chapters revealed by progress */
const reveal=(sel,p,info,from,to)=>$$(sel).forEach((e,i,a)=>{const t=flat?1:clamp(((info.local+VH*.55)/(VH*.55+info.hold*.7)-i/a.length*(1-from))/from*to);e.style.setProperty('--r',ease(t).toFixed(3))});
SC.certs=(p,i)=>reveal('.cred',p,i,.35,1);
SC.lead=(p,i)=>{reveal('.mile',p,i,.4,1);$('.route').style.setProperty('--d',flat?1:clamp((i.local+VH*.4)/(i.hold*.8+VH*.4)))};
SC.langs=(p,i)=>reveal('.word',p,i,.5,1);
SC.details=(p,i,time)=>{const on=Math.floor(time/900)%4;$$('.flow div').forEach((e,k)=>e.classList.toggle('on',REDUCED||k===on))};
SC.beyond=(p,info)=>{const s=$('#strip');if(flat)return;const c=chapters.find(x=>x.id==='beyond');
 const x=clamp((info.local-VH*.1)/(c.across*1.05||1))*c.across;s.style.transform=`translate3d(${-x}px,0,0)`;
 $$('.shot').forEach(f=>{const r=f.getBoundingClientRect(),k=Math.max(-1,Math.min(1,(r.left+r.width/2-innerWidth/2)/innerWidth));
  f.querySelector('svg,img,video').style.transform=`translateX(${-k*9}%)`;f.style.transform=`translateY(${k*k*22}px) scale(${1-Math.abs(k)*.07})`})};

/* the idea: a signal that calms or stirs with the pointer */
(()=>{const c=$('#wave'),g=c.getContext('2d');let amp=.5,want=.5;
 c.addEventListener('pointermove',e=>want=.15+.85*e.offsetX/c.clientWidth);
 SC.lab=(p,i,time)=>{const {w,h,d}=fit(c),t=REDUCED?0:time;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);amp+=(want-amp)*.05;
  for(let k=0;k<5;k++){g.beginPath();g.strokeStyle=k?`rgba(160,140,255,${.5-k*.08})`:'#C6F94A';g.lineWidth=k?1.2:2.2;
   for(let x=0;x<=w;x+=4){const y=h/2+Math.sin(x*.016+t*.0016+k*.9+p*5)*Math.sin(x*.004-t*.0006+k)*h*.4*amp;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}})();

/* contact: a field of detection marks that turns toward the pointer */
(()=>{const c=$('#field'),g=c.getContext('2d');let mx=null,my=0;
 c.parentElement.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});
 SC.contact=(p,i,time)=>{const {w,h,d}=fit(c),t=REDUCED?0:time;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
  const tx=mx??w*(.72+.12*Math.cos(t*.0005)),ty=mx===null?h*(.5+.2*Math.sin(t*.0007)):my,s=w<700?34:46;g.strokeStyle='#0A0D0C';g.lineWidth=2;
  for(let x=s/2;x<w;x+=s)for(let y=s/2;y<h;y+=s){const a=Math.atan2(ty-y,tx-x),near=clamp(1-Math.hypot(tx-x,ty-y)/360),side=clamp((x/w-.35)*1.8);
   g.globalAlpha=(.07+near*.6)*Math.max(side,near*.3);g.beginPath();const L=5+near*13;g.moveTo(x-Math.cos(a)*L,y-Math.sin(a)*L);g.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L);g.stroke()}
  g.globalAlpha=1}})();

/* education: the diploma counts up, the path extends to the university, the three fields converge */
SC.education=(p)=>{const n=seg(p,0,.2),setv=(sel,k,v)=>$(sel).style.setProperty(k,v.toFixed(3));
 $('#edNum').textContent=Math.round(100*n);setv('#edRing','--o',1-n);setv('#edStamp','--s',seg(p,.2,.27));
 setv('#edPast','--r',seg(p,-.1,.1));setv('#edpath','--d',seg(p,.25,.58));setv('#edNow','--r',seg(p,.48,.64));setv('#edVenn','--q',seg(p,.64,.84))};

/* statistics: the log becomes KPIs and charts (invented sample data) */
(()=>{const DAY=[38,52,47,61,55,18,12],HR=[2,4,12,30,44,26,18,22,35,40,20,6],OK=247,NO=26,EX=10,TOT=OK+NO+EX;
const dc=$('#dashc'),g=dc.getContext('2d');
SC.stats=(p)=>{const k=seg(p,.18,.6),setk=(id,v,sub)=>{const e=$(id);e.firstElementChild.textContent=Math.round(v*k);e.lastElementChild.textContent=k>.98?sub:''};
 $$('.si').forEach((e,i)=>e.style.setProperty('--r',seg(p,.04+i*.08,.2+i*.08).toFixed(3)));
 setk('#kTot',TOT,'');setk('#kOk',OK,Math.round(100*OK/TOT)+'%');setk('#kNo',NO,Math.round(100*NO/TOT)+'%');setk('#kEx',EX,Math.round(100*EX/TOT)+'%');
 const ro=seg(p,.62,.75),rate=Math.round(100*(NO+EX)/TOT);$('#rate').style.setProperty('--ro',ro.toFixed(3));
 $('#rateTxt').textContent=T('Refusal rate: above 5%, worth a look','Tasso di rifiuto: sopra il 5%, da controllare');$('#rateNum').textContent=Math.round(rate*ro)+'%';
 const f=fit(dc),w=f.w,h=f.h;g.setTransform(f.d,0,0,f.d,0,0);g.clearRect(0,0,w,h);g.font='11px "Instrument Sans",sans-serif';g.textBaseline='alphabetic';
 const gw=w/3-14,top=22,bot=h-22,ch=bot-top,lab=['Passes per day','Status','Passes by hour'],labIt=['Passaggi al giorno','Stato','Passaggi per ora'];
 for(let c=0;c<3;c++){const x0=c*(gw+21);g.fillStyle='#93A39B';g.textAlign='left';g.fillText(T(lab[c],labIt[c]),x0,12);
  const e=seg(p,.35+c*.1,.65+c*.1);
  if(c===0){const bw=gw/7;DAY.forEach((v,i)=>{const bh=ch*v/70*e;g.fillStyle=i===3?'#C6F94A':'#3A4A44';g.fillRect(x0+i*bw+2,bot-bh,bw-4,bh)});}
  else if(c===1){const parts=[[OK,'#C6F94A'],[NO,'#FFB35E'],[EX,'#FF6B5E']];let y=bot;parts.forEach(([v,col])=>{const bh=ch*v/TOT*e;g.fillStyle=col;g.fillRect(x0+gw*.2,y-bh,gw*.6,bh);y-=bh})}
  else{const bw=gw/12;HR.forEach((v,i)=>{const bh=ch*v/50*e;g.fillStyle=i===4?'#C6F94A':'#3A4A44';g.fillRect(x0+i*bw+1,bot-bh,bw-2,bh)});}
  g.fillStyle='#26302C';g.fillRect(x0,bot,gw,1)}
};})();

/* gallery videos: play only while on screen, and not at all with reduced motion */
(()=>{const vs=$$('.shot video');if(!vs.length)return;
 if(REDUCED){vs.forEach(v=>{v.removeAttribute('autoplay');v.pause()});return}
 const io=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?e.target.play().catch(()=>{}):e.target.pause()}),{threshold:.2});vs.forEach(v=>io.observe(v))})();
