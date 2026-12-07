/* License plate scene: small WebGL renderer, procedural car, scroll-driven camera and detection overlay. No dependencies. */
/* license plate scene: a small WebGL renderer, procedural car, scroll-driven camera. No dependencies. */
(()=>{
const canvas=$('#gl'),hud=$('#hud'),h2d=hud.getContext('2d');
const gl=canvas.getContext('webgl',{antialias:true,powerPreference:'high-performance'});
const STEPS=[
 [['Approach','Arrivo'],['A camera at the entrance watches the road. Seen from above, a vehicle heads for the gate.','Una telecamera all’ingresso osserva la strada. Visto dall’alto, un veicolo si avvicina al cancello.']],
 [['Detect','Rilevamento'],['YOLO finds and classifies the vehicle. Deeper analysis starts only when it is close enough. Two-wheelers are let in directly.','YOLO trova e classifica il veicolo. L’analisi parte solo quando è abbastanza vicino. Le due ruote entrano direttamente.']],
 [['Locate the plate','Localizza la targa'],['A second model isolates the license plate inside the vehicle.','Un secondo modello isola la targa all’interno del veicolo.']],
 [['Read it','Lettura'],['OCR extracts seven characters. Italian plates follow letters, digits, letters, so each position corrects look-alikes.','L’OCR estrae sette caratteri. Le targhe italiane sono lettere, numeri, lettere: ogni posizione corregge i simili.']],
 [['Verify','Verifica'],['The result travels over MQTT. Duplicates are skipped and the database is queried through a REST API.','Il risultato viaggia via MQTT. I duplicati vengono scartati e il database è interrogato tramite REST API.']],
 [['Gate','Cancello'],['The decision becomes a gate command. The motion here is a simulation.','La decisione diventa un comando al cancello. Qui il movimento è simulato.']],
 [['Record','Registrazione'],['Every pass is saved in the database with plate, time, result and entry or exit. The web dashboard turns this history into statistics.','Ogni passaggio viene salvato nel database con targa, orario, esito ed evento. Il pannello web trasforma questo storico in statistiche.']]];
const AT=[0,.14,.38,.52,.70,.82,.91];
let ok=true,last='',step=-1,P=0;
const rail=$('#pRail');STEPS.forEach((s,i)=>{const b=document.createElement('button');rail.append(b);b.onclick=()=>goTo('plates',i<5?AT[i]+.09:i===5?.87:.98)});
function narr(i){if(i===step)return;step=i;$('#pTitle').textContent=T(...STEPS[i][0]);$('#pText').textContent=T(...STEPS[i][1]);
 $$('#pRail button').forEach((b,k)=>{b.classList.toggle('on',k<=i);b.setAttribute('aria-label',T(...STEPS[k][0]))})}
function overlayState(p){
 narr(AT.filter(a=>p>=a).length-1);
 const v=$('#verify'),a=seg(p,.70,.75)*(1-seg(p,.89,.92));v.style.opacity=a;v.style.transform=`translateX(${(1-a)*40}px)`;
 const rows=v.querySelectorAll('div'),scan=Math.floor(clamp((p-.72)/.08)*3),done=p>=.80;
 rows.forEach((r,i)=>{r.classList.toggle('scan',!done&&p>.72&&i===Math.min(2,scan));r.classList.toggle('hit',done&&ok&&i===1);r.lastElementChild.textContent=done&&ok&&i===1?T('found','trovata'):''});
 $('#decision').textContent=done?(ok?T('Access granted','Accesso consentito'):T('Access denied','Accesso negato')):T('Searching','Ricerca');
 $('#decision').style.color=done?(ok?'#C6F94A':'#FF6B5E'):'#93A39B';
 const lg=$('#logpanel'),la=seg(p,.91,.955);lg.style.opacity=la;lg.style.transform=`translateY(${(1-la)*24}px)`;
 $('#lplate').textContent=ok?'AB105CD':'XY000ZZ';$('#lstat').textContent=ok?T('authorized','autorizzato'):T('not authorized','non autorizzato');$('#levt').textContent=T('entry','entrata');
 $('#logpanel .new').style.setProperty('--o',seg(p,.92,.95));
 const H=[.3,.5,.4,.7,.9,.6,.45,.8,.55,.35,.5,.25];$$('#lbars i').forEach((b,k)=>{b.style.setProperty('--h',(H[k]*seg(p,.93+k*.003,.96+k*.003)).toFixed(3));b.classList.toggle('hot',k===4)});
}
const setOk=v=>{ok=v;last='';$('#okBtn').setAttribute('aria-pressed',v);$('#noBtn').setAttribute('aria-pressed',!v);plateTex&&paintPlate()};
$('#okBtn').onclick=()=>setOk(true);$('#noBtn').onclick=()=>setOk(false);
let plateTex=null,paintPlate=()=>{};
window.PLATE={refresh(){step=-1;last=''}};
if(!gl){document.body.classList.add('nogl');SC.plates=p=>overlayState(p);return}

/* math */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const Tr=(x,y,z)=>{const m=I();m[12]=x;m[13]=y;m[14]=z;return m};
const Rx=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const Rz=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(e,t){const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m}

/* shaders: hemisphere + key light + studio reflection for glossy paint */
const VS=`attribute vec3 p,n;attribute vec2 u;uniform mat4 VP,M;varying vec3 wp,wn;varying vec2 uv;
void main(){vec4 w=M*vec4(p,1.);wp=w.xyz;wn=mat3(M)*n;uv=u;gl_Position=VP*w;}`;
const FS=`precision mediump float;varying vec3 wp,wn;varying vec2 uv;uniform vec3 col,eye;uniform float gloss,emit,alpha,mode;uniform sampler2D tex;
void main(){vec3 N=normalize(wn),V=normalize(eye-wp);if(dot(N,V)<0.)N=-N;
 vec3 base=col;float a=alpha;
 if(mode>0.5&&mode<1.5){base=texture2D(tex,uv).rgb;}
 if(mode>1.5){float d=length(uv-.5)*2.;gl_FragColor=vec4(col,alpha*smoothstep(1.,.25,d));return;}
 vec3 L=normalize(vec3(.35,.85,.4));float dif=max(dot(N,L),0.),back=max(dot(N,normalize(vec3(-.7,.3,-.5))),0.);
 vec3 c=base*(.22+.16*(N.y*.5+.5)+.62*dif)+base*back*vec3(.35,.5,.6);
 vec3 R=reflect(-V,N);float sky=smoothstep(-.05,.9,R.y);float strip=smoothstep(.10,.16,R.y)*(1.-smoothstep(.22,.34,R.y))+smoothstep(.62,.7,R.y)*(1.-smoothstep(.8,.92,R.y));
 float fr=pow(1.-max(dot(N,V),0.),3.);
 c+=gloss*(vec3(.10,.16,.17)*sky+vec3(.75,.85,.85)*strip*(.25+fr)+vec3(.55,.75,.3)*fr*.55+pow(max(dot(R,L),0.),60.)*vec3(1.));
 c=mix(c,base,emit);
 float fog=smoothstep(22.,60.,length(eye-wp));c=mix(c,vec3(.031,.043,.043),fog);
 gl_FragColor=vec4(c,a);}`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
const A=['p','n','u'].map(n=>gl.getAttribLocation(prog,n)),U={};['VP','M','col','eye','gloss','emit','alpha','mode','tex'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));

/* geometry */
function mesh(v){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);return{b,n:v.length/8}}
const push=(o,p,n,u=[0,0])=>o.push(p[0],p[1],p[2],n[0],n[1],n[2],u[0],u[1]);
function tri(o,a,b,c,ua,ub,uc){const n=norm(cross(sub(b,a),sub(c,a)));push(o,a,n,ua);push(o,b,n,ub);push(o,c,n,uc)}
function quad(o,a,b,c,d){tri(o,a,b,c,[0,1],[1,1],[1,0]);tri(o,a,c,d,[0,1],[1,0],[0,0])}
function boxV(o,cx,cy,cz,w,h,d){const x=[cx-w/2,cx+w/2],y=[cy-h/2,cy+h/2],z=[cz-d/2,cz+d/2],P=(i,j,k)=>[x[i],y[j],z[k]];
 quad(o,P(1,0,1),P(1,0,0),P(1,1,0),P(1,1,1));quad(o,P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0));quad(o,P(0,1,1),P(1,1,1),P(1,1,0),P(0,1,0));
 quad(o,P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1));quad(o,P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1));quad(o,P(1,0,0),P(0,0,0),P(0,1,0),P(1,1,0))}
const box=(...a)=>{const o=[];boxV(o,...a);return mesh(o)};
// smooth loft through cross sections
function loft(rings){const o=[],R=rings.length,K=rings[0].length,N=rings.map(r=>r.map(()=>[0,0,0]));
 for(let i=0;i<R-1;i++)for(let j=0;j<K;j++){const j2=(j+1)%K,q=[[i,j],[i+1,j],[i+1,j2],[i,j2]];
  const n=cross(sub(rings[i+1][j2],rings[i][j]),sub(rings[i][j2],rings[i+1][j]));q.forEach(([a,b])=>{N[a][b][0]+=n[0];N[a][b][1]+=n[1];N[a][b][2]+=n[2]})}
 const NN=N.map(r=>r.map(norm));
 // orient normals outwards
 const mid=Math.floor(R/2),cy=rings[mid].reduce((s,p)=>s+p[1],0)/K,top=rings[mid].reduce((b,p,j)=>p[1]>rings[mid][b][1]?j:b,0);
 const flip=NN[mid][top][1]<0&&rings[mid][top][1]>cy?-1:1;
 const v=(i,j)=>push(o,rings[i][j],NN[i][j].map(x=>x*flip));
 for(let i=0;i<R-1;i++)for(let j=0;j<K;j++){const j2=(j+1)%K;v(i,j);v(i+1,j);v(i+1,j2);v(i,j);v(i+1,j2);v(i,j2)}
 for(const i of[0,R-1]){const r=rings[i],c=r.reduce((s,p)=>[s[0]+p[0]/K,s[1]+p[1]/K,s[2]+p[2]/K],[0,0,0]);for(let j=0;j<K;j++)tri(o,c,r[j],r[(j+1)%K])}
 return mesh(o)}
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
function smooth(st,n){const o=[];for(let i=0;i<st.length-1;i++)for(let k=0;k<n;k++){const t=k/n,g=j=>st[Math.max(0,Math.min(st.length-1,j))];
 o.push(st[i].map((_,m)=>cr(g(i-1)[m],g(i)[m],g(i+1)[m],g(i+2)[m],t)))}o.push(st[st.length-1]);return o}
const mirror=half=>half.concat(half.slice(1,-1).reverse().map(([y,z])=>[y,-z]));
const ARCH=.45,WX=[1.45,-1.42],WR=.37;
// body: x, half width, bottom, shoulder
const body=smooth([[-2.30,.70,.46,.84],[-2.20,.87,.34,.98],[-1.80,.955,.28,1.03],[-1.00,.95,.26,1.00],[0,.94,.26,.97],[.90,.945,.26,.93],[1.55,.955,.27,.86],[2.02,.91,.30,.76],[2.24,.80,.34,.69],[2.33,.62,.42,.60]],12)
 .map(([x,w,b,t])=>mirror([[b,0],[b,w*.80],[b+.07,w*.95],[b+(t-b)*.36,w],[b+(t-b)*.52,w*.965],[b+(t-b)*.64,w*.995],[t-.10,w*.955],[t-.02,w*.86],[t+.015,w*.58],[t+.04,0]]).map(([y,z])=>{
  let yy=y;for(const wx of WX){const dx=x-wx;if(Math.abs(dx)<ARCH&&Math.abs(z)>w*.5){const ya=WR+Math.sqrt(ARCH*ARCH-dx*dx);if(yy<ya)yy=ya}}return[x,yy,z]}));
// glasshouse: x, half width low, half width high, base, roof
const CAB=[[-1.72,.80,.70,.98,1.03],[-1.30,.86,.69,.97,1.25],[-.75,.87,.67,.96,1.43],[-.10,.875,.66,.94,1.46],[.38,.865,.645,.93,1.38],[.80,.84,.67,.91,1.17],[1.18,.80,.72,.88,.93]];
const glass=smooth(CAB,10).map(([x,a,b,y0,y1])=>mirror([[y0,0],[y0,a],[y0+(y1-y0)*.35,lerp(a,b,.3)],[y1-.07,b],[y1-.012,b*.86],[y1+.015,b*.5],[y1+.025,0]]).map(([y,z])=>[x,y,z]));
const roof=smooth(CAB.slice(2,5),10).map(([x,a,b,y0,y1])=>mirror([[y1-.05,0],[y1-.05,b*.97],[y1-.004,b*.87],[y1+.025,b*.5],[y1+.038,0]]).map(([y,z])=>[x,y,z]));
function lathe(profile,seg_=40){const rings=[];for(let i=0;i<=seg_;i++){const a=i/seg_*Math.PI*2;rings.push(profile.map(([r,z])=>[Math.cos(a)*r,Math.sin(a)*r,z]))}
 const o=[];for(let i=0;i<seg_;i++)for(let j=0;j<profile.length-1;j++)quad(o,rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1]);return mesh(o)}
const tire=lathe([[.24,-.13],[.33,-.14],[.365,-.09],[.37,0],[.365,.09],[.33,.14],[.24,.13]]),rim=lathe([[.245,.115],[.23,.14],[.20,.105],[.07,.09],[.0,.12]]),rimEdge=lathe([[.25,.12],[.245,.145],[.225,.14]]);
const spokes=(()=>{const o=[];for(let k=0;k<5;k++){const a=k/5*Math.PI*2,c=Math.cos(a),s=Math.sin(a),q=(r,w,z)=>[c*r-s*w,s*r+c*w,z];
 quad(o,q(.04,-.035,.145),q(.23,-.02,.13),q(.23,.02,.13),q(.04,.035,.145))}return mesh(o)})();
const M={body:loft(body),glass:loft(glass),roof:loft(roof),cube:box(0,0,0,1,1,1)};
const plane=(()=>{const o=[];quad(o,[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]);return mesh(o)})();
const plateQ=(x,dir)=>{const o=[],w=.31,y0=.46,y1=.605;quad(o,[x,y0,w*dir],[x,y0,-w*dir],[x,y1,-w*dir],[x,y1,w*dir]);return mesh(o)};
const front=plateQ(2.345,1),rear=plateQ(-2.315,-1);

/* plate texture */
const pc=document.createElement('canvas');pc.width=512;pc.height=128;plateTex=gl.createTexture();
paintPlate=()=>{const g=pc.getContext('2d');g.fillStyle='#F2F4F1';g.fillRect(0,0,512,128);g.fillStyle='#1F4FA3';g.fillRect(0,0,46,128);g.fillRect(466,0,46,128);
 g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('I',23,108);g.fillStyle='#101311';g.font='bold 82px ui-monospace,monospace';g.textBaseline='alphabetic';
 [...(ok?'AB105CD':'XY000ZZ')].forEach((ch,i)=>g.fillText(ch,46+30+i*60,94));
 gl.bindTexture(gl.TEXTURE_2D,plateTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pc);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
paintPlate();

const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function draw(m,model,color,gloss=0,emit=0,alpha=1,mode=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
 [[0,3,0],[1,3,12],[2,2,24]].forEach(([i,s,o])=>{gl.enableVertexAttribArray(A[i]);gl.vertexAttribPointer(A[i],s,gl.FLOAT,false,32,o)});
 gl.uniformMatrix4fv(U.M,false,model);gl.uniform3fv(U.col,hex(color));gl.uniform1f(U.gloss,gloss);gl.uniform1f(U.emit,emit);gl.uniform1f(U.alpha,alpha);gl.uniform1f(U.mode,mode);gl.drawArrays(gl.TRIANGLES,0,m.n)}
const S=(x,y,z,w,h,d)=>new Float32Array([w,0,0,0,0,h,0,0,0,0,d,0,x,y,z,1]);
const cube=(base,x,y,z,w,h,d,color,gloss,emit)=>draw(M.cube,mul(base,S(x,y,z,w,h,d)),color,gloss,emit);

function car(x){const B=Tr(x,0,0);
 draw(M.body,B,'#4E5B60',1);draw(M.glass,B,'#05090B',1.25);draw(M.roof,B,'#4E5B60',1);
 for(const s of[-1,1]){
  cube(B,-.34,1.18,s*.775,.07,.46,.03,'#090C0D',.4);                      // B pillar
  cube(B,.93,1.04,s*1.0,.17,.11,.22,'#4E5B60',1);cube(B,.90,.98,s*.89,.07,.04,.12,'#101415');  // mirrors
  cube(B,-.55,.86,s*.958,.18,.025,.02,'#B8C4C6',.8);cube(B,.35,.85,s*.958,.18,.025,.02,'#B8C4C6',.8);  // handles
  cube(B,0,.32,s*.93,1.98,.11,.05,'#0D1112',.2);                           // sill
  draw(M.cube,mul(B,mul(Tr(2.235,.665,s*.52),S(0,0,0,.09,.055,.36))),'#F4FFFF',0,1);   // headlights
  cube(B,-2.265,.80,s*.55,.07,.07,.40,'#FF3B30',0,1);                      // tail lights
 }
 cube(B,-2.285,.80,0,.03,.025,.80,'#C8302A',0,1);
 cube(B,2.30,.40,0,.07,.10,1.16,'#07090A',.3);cube(B,-2.27,.40,0,.07,.11,1.30,'#07090A',.3);
 const roll=-x/WR;
 for(const wx of WX)for(const s of[-1,1]){const W=mul(B,mul(Tr(wx,WR,s*.82),mul(s<0?new Float32Array([1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1]):I(),Rz(roll))));
  draw(tire,W,'#0B0D0E',.15);draw(rim,W,'#6D777A',.9);draw(rimEdge,W,'#D5DEDF',1);draw(spokes,W,'#C7D1D3',1)}
 gl.bindTexture(gl.TEXTURE_2D,plateTex);draw(front,B,'#ffffff',0,.35,1,1);draw(rear,B,'#ffffff',0,.35,1,1)}

function world(arm){const Z=I();
 draw(plane,S(0,-.012,0,140,1,90),'#0B1110');draw(plane,S(0,-.006,0,140,1,6),'#151C1D',.12);
 for(let x=-50;x<50;x+=3)cube(Z,x,0,0,1.5,.006,.09,'#59676A',0,.4);
 for(const z of[-2.95,2.95])cube(Z,0,0,z,100,.008,.08,'#8A9A9D',0,.35);
 for(let x=-48;x<=48;x+=6){cube(Z,x,0,0,.025,.002,60,'#1C2826',0,1)}
 for(let z=-24;z<=24;z+=6)if(z)cube(Z,0,0,z,100,.002,.025,'#1C2826',0,1);
 cube(Z,.95,.004,0,.16,.008,5.9,'#D9E2DF',0,.45);                       // stop line
 for(let i=0;i<9;i++){const x=-30+i*7.4,z=i%2?-9:9.5,h=1.2+(i*37%5)*.55;cube(Z,x,h/2,z*(1+(i%3)*.18),3.4,h,2.6,'#111918',.15)}
 cube(Z,0,.62,-3.25,.5,1.24,.5,'#2B3636',.5);cube(Z,0,1.27,-3.25,.54,.07,.54,'#C6F94A',0,1);cube(Z,0,.55,3.3,.34,1.1,.34,'#2B3636',.5);
 const hinge=mul(Tr(0,1.0,-3.0),Rx(-arm*1.42));
 for(let i=0;i<10;i++)cube(hinge,0,0,.3+i*.6,.09,.13,.6,i%2?'#FF5A4E':'#EDF3EF',.4,.25);
 cube(Z,-.2,1.35,3.45,.09,2.7,.09,'#394546',.5);cube(Z,-.34,2.74,3.34,.46,.24,.28,'#2B3636',.6);cube(Z,-.585,2.73,3.31,.04,.14,.14,'#C6F94A',0,1)}

/* camera path */
const carX=p=>p<.89?lerp(-19,-5,ease(clamp(p/.46))):ok?lerp(-5,6.5,ease(clamp((p-.89)/.11))):-5;
const KEYS=[[0,x=>[x-1.5,19,4],x=>[x+1.5,0,0]],[.14,x=>[x+.5,12,6.5],x=>[x+.6,.3,0]],[.27,x=>[x+6,4,6.5],x=>[x,.7,0]],[.40,x=>[x+3.8,1.6,3.6],x=>[x+1.2,.6,0]],
 [.52,x=>[x+4.5,.74,.5],x=>[x+2.3,.56,0]],[.68,x=>[x+4.25,.70,-.3],x=>[x+2.3,.55,0]],[.79,x=>[-10.5,3.4,7.6],x=>[-2,.9,0]],[.89,x=>[-9.5,3,7.4],x=>[-1,1,0]],[1,x=>[-9,4.2,9.5],x=>[2,.8,0]]];
function camera(p,x,asp){let i=0;while(i<KEYS.length-2&&p>KEYS[i+1][0])i++;const a=KEYS[i],b=KEYS[i+1],t=ease(clamp((p-a[0])/(b[0]-a[0])));
 const mix=k=>a[k](x).map((v,j)=>lerp(v,b[k](x)[j],t));let e=mix(1);const tg=mix(2);
 if(asp<1.1){const f=Math.min(1.95,Math.pow(1.1/asp,.8));e=e.map((v,j)=>tg[j]+(v-tg[j])*f)}return{e,tg}}

/* computer-vision overlay */
function overlay(p,x,VP,w,h){const g=h2d;
 const proj=q=>{const v=[0,1,3].map(r=>VP[r]*q[0]+VP[4+r]*q[1]+VP[8+r]*q[2]+VP[12+r]);return v[2]>.1?[(v[0]/v[2]+1)/2*w,(1-v[1]/v[2])/2*h]:null};
 const corners=(X,Y,W,H,L,c,a)=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=2;g.beginPath();[[X,Y,1,1],[X+W,Y,-1,1],[X,Y+H,1,-1],[X+W,Y+H,-1,-1]].forEach(([u,v,s,t])=>{g.moveTo(u+L*s,v);g.lineTo(u,v);g.lineTo(u,v+L*t)});g.stroke()};
 const tag=(s,X,Y,a,bg='#C6F94A')=>{g.globalAlpha=a;g.font='12px ui-monospace,monospace';const tw=g.measureText(s).width+12;X=Math.max(6,Math.min(w-tw-6,X));g.fillStyle=bg;g.fillRect(X,Y-19,tw,19);g.fillStyle='#0A0D0C';g.fillText(s,X+6,Y-5)};
 // track history on the road
 const tr=seg(p,.13,.2)*(1-seg(p,.4,.48));if(tr>0){g.fillStyle='#C6F94A';for(let k=1;k<=9;k++){const s=proj([x-2.4-k*.75,.05,0]);if(s){g.globalAlpha=tr*(1-k/10);g.fillRect(s[0]-3,s[1]-3,6,6)}}}
 const det=seg(p,.14,.19)*(1-seg(p,.42,.47));
 if(det>0){const pts=[];for(const a of[-2.35,2.35])for(const b of[.02,1.5])for(const c of[-1.05,1.05]){const s=proj([x+a,b,c]);if(s)pts.push(s)}
  const xs=pts.map(s=>s[0]),ys=pts.map(s=>s[1]),X=Math.min(...xs),Y=Math.min(...ys),W=Math.max(...xs)-X,H=Math.max(...ys)-Y,k=(1-det)*40;
  corners(X-k,Y-k,W+2*k,H+2*k,18,'#C6F94A',det);tag(T('vehicle: car','veicolo: auto'),X,Math.max(Y-6,w<700?205:178),det)}
 const q=[[.31,.605],[-.31,.605],[-.31,.46],[.31,.46]].map(([z,y])=>proj([x+2.345,y,z]));
 const loc=seg(p,.38,.44)*(1-seg(p,.69,.73));
 if(loc>0&&q.every(Boolean)){
  // order the corners as seen on screen
  const xs=q.map(s=>s[0]),ys=q.map(s=>s[1]),X=Math.min(...xs),Y=Math.min(...ys),W=Math.max(...xs)-X,H=Math.max(...ys)-Y,k=6+(1-loc)*60;
  corners(X-k,Y-k,W+2*k,H+2*k,12,'#C6F94A',loc);
  g.globalAlpha=loc*.35;g.beginPath();g.moveTo(X+W/2,0);g.lineTo(X+W/2,Y-k);g.moveTo(X+W/2,Y+H+k);g.lineTo(X+W/2,h);g.moveTo(0,Y+H/2);g.lineTo(X-k,Y+H/2);g.moveTo(X+W+k,Y+H/2);g.lineTo(w,Y+H/2);g.stroke();
  tag(T('plate','targa'),X-k,Y+H+k+22,loc);
  const scan=seg(p,.46,.53);if(scan>0&&scan<1){g.globalAlpha=loc;g.fillStyle='#C6F94A';g.fillRect(X+W*scan,Y-k,2,H+2*k)}
  // characters leave the plate one by one
  const raw=ok?'4BIOSCD':'XYOOOZZ',fin=ok?'AB105CD':'XY000ZZ',cw=Math.min(46,(w-40)/7.6),rowY=Math.max(h*.29,w<700?205:165),x0=w/2-cw*3.65;
  for(let i=0;i<7;i++){const t=seg(p,.52+i*.013,.57+i*.013);if(t<=0)continue;
   const u=(46+30+i*60)/512,sx=X+W*u,sy=Y+H/2,dx=x0+i*cw*1.1+cw/2,dy=rowY,cx=lerp(sx,dx,t),cy=lerp(sy,dy,t),fixed=p>.62+i*.008,changed=raw[i]!==fin[i];
   g.globalAlpha=loc*.5;g.strokeStyle='#C6F94A';g.lineWidth=1;g.beginPath();g.moveTo(sx,sy);g.lineTo(cx,cy+cw*.55*t);g.stroke();
   g.globalAlpha=loc;g.fillStyle=fixed&&changed?'#C6F94A':'#EDF3EF';g.fillRect(cx-cw/2,cy-cw*.62,cw,cw*1.2);g.fillStyle='#0A0D0C';g.font=`bold ${cw*.72}px ui-monospace,monospace`;g.textAlign='center';g.fillText(fixed?fin[i]:raw[i],cx,cy+cw*.23);
   g.font='11px ui-monospace,monospace';g.fillStyle='#93A39B';g.fillText(i>1&&i<5?'0-9':'A-Z',cx,cy+cw*.58+15);g.textAlign='left'}
  if(p>.6)tag(p>.67?T('corrected by position','corretti per posizione'):T('raw OCR','OCR grezzo'),x0,rowY-cw*.62-4,loc*seg(p,.6,.62))}
 // message to the server
 const send=seg(p,.69,.76);if(send>0&&p<.8){const s=proj([x+2.3,.9,0]),t=proj([-.5,2.75,3.34]);if(s&&t){g.globalAlpha=.6;g.strokeStyle='#C6F94A';g.setLineDash([5,6]);g.beginPath();g.moveTo(...s);g.lineTo(...t);g.stroke();g.setLineDash([]);
  g.fillStyle='#C6F94A';g.globalAlpha=1;g.fillRect(lerp(s[0],t[0],send)-5,lerp(s[1],t[1],send)-5,10,10);tag('MQTT plates/detected',lerp(s[0],t[0],send),lerp(s[1],t[1],send)-8,1)}}
 const dec=seg(p,.81,.84);if(dec>0){const s=proj([0,2.1,-1.2]);if(s)tag(ok?T('gate: open','cancello: apri'):T('gate: stays closed','cancello: resta chiuso'),s[0]-50,s[1],dec,ok?'#C6F94A':'#FF8A7E')}
 g.globalAlpha=1}

canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.add('nogl')});
gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
SC.plates=(p)=>{P=p;if(flat)p=.86;
 const f=fit(canvas),sig=[p.toFixed(4),ok,canvas.width,canvas.height,lang].join();if(sig===last)return;last=sig;
 overlayState(p);fit(hud);const x=carX(p),asp=f.w/f.h,cam=camera(p,x,asp);
 // lift the subject above the narration card
 const proj=persp(.62,asp,.15,120);proj[9]=asp<1?-.12:-.1;
 const VP=mul(proj,look(cam.e,cam.tg));
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.031,.043,.043,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(U.VP,false,VP);gl.uniform3fv(U.eye,cam.e);gl.uniform1i(U.tex,0);
 world(ok?seg(p,.82,.885):0);
 gl.depthMask(false);draw(plane,S(x,.012,0,6.4,1,3.2),'#000000',0,0,.9,2);draw(plane,S(x+5,.014,0,6,1,3.4),'#DDF6FF',0,0,.14,2);gl.depthMask(true);
 car(x);
 h2d.setTransform(f.d,0,0,f.d,0,0);h2d.clearRect(0,0,f.w,f.h);overlay(p,x,VP,f.w,f.h)};
})();
