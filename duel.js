'use strict';
// "Kapışma": two players race to finish the same picture. You hold three blocks of joined pieces and drag them to their place.
const duel=(()=>{
const $=s=>document.querySelector(s),TAU=Math.PI*2,now=()=>performance.now();
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const outBack=t=>1+2.7*(t-1)**3+1.7*(t-1)**2,outCubic=t=>1-(1-t)**3;
const FONT='ui-rounded,"SF Pro Rounded",Fredoka,Nunito,system-ui,sans-serif';
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const ART=[['Ege’de Akşam','e'],['Paris’te Bir Sahaf','p'],['Mercan Bahçesi','m'],['Vitray mozaik',4],['Mercan resifi',3]];
const GRID={48:[6,8],108:[9,12],192:[12,16]};
// pace: average seconds the computer needs for one block, per picture size
const BOTS=[{name:'Çırak',k:1.55,slip:.16},{name:'Usta',k:1,slip:.09},{name:'Şampiyon',k:.66,slip:.04}],PACE={48:3.1,108:3.7,192:4.4};
const WORDS=[[3,'Güzel!'],[5,'Harika!'],[8,'Şahane!'],[12,'Efsane!'],[16,'Durdurulamaz!'],[24,'İnanılmaz!']];
const WINDOW={48:6500,108:7500,192:9000};
const ME='#ff7a59',RIVAL='#3fe0cf',GOLD='#ffd447';

const root=$('#duel'),cv=$('#duelCv'),x=cv.getContext('2d'),mini=$('#duelMini'),mx=mini.getContext('2d');
let host={},M=null,L=null,dpr=1,vw=0,vh=0,frame=0,drag=null,lastT=0,parts=[],texts=[],pops=[],beams=[],flies=[],timers=[],shake=0,flash=0,miniShake=0,armed=false,quality=1,slow=16;

/* ---------- Cutting ---------- */
const TP=[[.35,0],[.42,0],[.3,.27],[.5,.27],[.7,.27],[.58,0],[.65,0]];
function edge(c,x0,y0,x1,y1,s){if(!s){c.lineTo(x1,y1);return}
  const dx=x1-x0,dy=y1-y0,nx=dy*s*.86,ny=-dx*s*.86,P=i=>[x0+dx*TP[i][0]+nx*TP[i][1],y0+dy*TP[i][0]+ny*TP[i][1]];
  c.lineTo(...P(0));c.bezierCurveTo(...P(1),...P(2),...P(3));c.bezierCurveTo(...P(4),...P(5),...P(6));c.lineTo(x1,y1)}
function cellPath(c,i,X,Y,s){const{C,R,hs,vs}=M,k=i%C,r=i/C|0;c.moveTo(X,Y);
  edge(c,X,Y,X+s,Y,r?-hs[i-C]:0);edge(c,X+s,Y,X+s,Y+s,k<C-1?vs[i]:0);edge(c,X+s,Y+s,X,Y+s,r<R-1?hs[i]:0);edge(c,X,Y+s,X,Y,k?-vs[i-1]:0);c.closePath()}
// Splits the picture into blocks of 1 to 5 squares. The same seed gives both players the same blocks in the same order.
function cut(C,R,seed){
  const rand=rng(seed),N=C*R,own=new Int16Array(N).fill(-1),blocks=[];
  const near=i=>{const c=i%C,r=i/C|0,o=[];if(c)o.push(i-1);if(c<C-1)o.push(i+1);if(r)o.push(i-C);if(r<R-1)o.push(i+C);return o};
  const open=i=>near(i).filter(j=>own[j]<0),want=()=>{const u=rand();return N<60?(u<.3?2:u<.75?3:4):(u<.12?2:u<.45?3:u<.87?4:5)};
  for(let left=N;left>0;){
    // Start where the least room is left, so few single squares remain.
    let best=-1,score=9;for(let i=0;i<N;i++)if(own[i]<0){const s=open(i).length+rand()*.8;if(s<score){score=s;best=i}}
    const id=blocks.length,cells=[best];own[best]=id;const size=want();
    while(cells.length<size){
      const c0=cells.map(i=>i%C),r0=cells.map(i=>i/C|0),opts=[...new Set(cells.flatMap(open))].filter(j=>{const c=j%C,r=j/C|0;return Math.max(...c0,c)-Math.min(...c0,c)<4&&Math.max(...r0,r)-Math.min(...r0,r)<3});
      if(!opts.length)break;const keys=new Map(opts.map(i=>[i,open(i).length+rand()*.8]));opts.sort((a,b)=>keys.get(a)-keys.get(b)||a-b);own[opts[0]]=id;cells.push(opts[0]);
    }
    if(cells.length===1){const j=near(best).find(j=>own[j]>=0&&own[j]!==id&&blocks[own[j]].length<5);if(j!==undefined){own[best]=own[j];blocks[own[j]].push(best);left--;continue}}
    blocks.push(cells);left-=cells.length;
  }
  // Deal roughly from one side to the other: lines fill up all through the race instead of only at the end.
  const across=rand()<.35,flip=rand()<.5?-1:1,span=across?C:R;
  const key=b=>{const m=b.reduce((s,i)=>s+(across?i%C:i/C|0),0)/b.length;return flip*m/span+rand()*.27};
  const order=blocks.map((cells,id)=>({cells,k:key(cells)})).sort((a,b)=>a.k-b.k);
  return order.map(({cells},id)=>{cells.sort((a,b)=>a-b);const cs=cells.map(i=>i%C),rs=cells.map(i=>i/C|0),c0=Math.min(...cs),r0=Math.min(...rs);
    return{id,cells,c0,r0,w:Math.max(...cs)-c0+1,h:Math.max(...rs)-r0+1}});
}

/* ---------- Layout and baked pictures ---------- */
function layout(){
  vw=root.clientWidth;vh=root.clientHeight;dpr=Math.min(devicePixelRatio||1,2.5)*quality;
  cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
  const cs=getComputedStyle(root),st=parseFloat(cs.paddingTop)||0,sb=parseFloat(cs.paddingBottom)||0,wide=vw>vh*1.02;
  root.classList.toggle('wide',wide);if(!M)return;
  const {C,R}=M;let cell,X,Y,slots=[];
  if(wide){
    const top=st+12,bot=vh-sb-12;cell=Math.floor(Math.min((bot-top)/R,(vw*.42)/C));X=Math.round((vw-cell*C)/2);Y=Math.round((top+bot-cell*R)/2);
    const sx=X+cell*C+22,sw=Math.min(vw-sx-14,240),sh=Math.min((bot-top-20)/3,190),sy=(top+bot-sh*3-20)/2;
    for(let k=0;k<3;k++)slots.push({x:sx,y:sy+k*(sh+10),w:sw,h:sh});
  }else{
    const top=st+118,hand=clamp(vh*.185,96,150),bot=vh-sb-hand-20;cell=Math.floor(Math.min((vw-22)/C,(bot-top)/R));
    X=Math.round((vw-cell*C)/2);Y=Math.round(top+Math.max(0,(bot-top-cell*R)/2));
    // The magnet has its own narrow column beside the blocks, so nothing covers the picture.
    const sw=(vw-20-58-14)/3;for(let k=0;k<3;k++)slots.push({x:10+k*(sw+7),y:vh-sb-hand-8,w:sw,h:hand});
  }
  root.style.setProperty('--hand',slots[0].h+'px');
  L={wide,cell,X,Y,W:cell*C,H:cell*R,slots};bakeBoard();
}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
function bakeBoard(){
  const {C,R,N}=M,s=Math.round(L.cell*dpr),W=s*C,H=s*R;M.s=s;
  M.art=canvas(W,H);const a=M.art.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(M.src,0,0,W,H);
  // The pale picture that shows where things go: greyed with blend modes, since Safari lacks canvas filters.
  M.ghost=canvas(W,H);const g=M.ghost.getContext('2d');// Colourless, slightly soft and dark, so an empty spot can never be taken for a placed piece.
  const soft=canvas(W/3,H/3),q=soft.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(M.art,0,0,soft.width,soft.height);g.imageSmoothingQuality='high';g.drawImage(soft,0,0,W,H);
  g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';g.globalAlpha=.7;g.fillStyle='#123f4e';g.fillRect(0,0,W,H);g.globalAlpha=1;
  g.beginPath();for(let i=0;i<N;i++)cellPath(g,i,i%C*s,(i/C|0)*s,s);g.strokeStyle='#ffffff24';g.lineWidth=Math.max(1,dpr*.6);g.stroke();
  M.put=canvas(W,H);const done=[...M.done.keys()].filter(i=>M.done[i]&&!M.wait.has(i));stamp(done);
  for(const b of M.blocks)b.spr=null;
  const mw=mini.clientWidth||54;mini.width=Math.round(mw*dpr);mini.height=Math.round(mw*dpr*R/C);M.rival.drawn.fill(0);mx.clearRect(0,0,mini.width,mini.height);
  bg=null;
}
function stamp(list){
  if(!list.length)return;const {C,s,put,art}=M,p=put.getContext('2d');
  p.save();p.beginPath();for(const i of list)cellPath(p,i,i%C*s,(i/C|0)*s,s);p.clip();p.drawImage(art,0,0);p.restore();
  p.beginPath();for(const i of list)cellPath(p,i,i%C*s,(i/C|0)*s,s);p.strokeStyle='#1a120a38';p.lineWidth=Math.max(1,dpr*.55);p.stroke();rim();
}
// A light edge around everything placed so far. Redrawn only when a block lands.
function rim(){
  const {put}=M,W=put.width,H=put.height,e=Math.max(2,dpr*1.5);M.rim??=canvas(W,H);if(M.rim.width!==W||M.rim.height!==H){M.rim.width=W;M.rim.height=H}
  const c=M.rim.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
  for(let i=0;i<8;i++)c.drawImage(put,Math.cos(i*Math.PI/4)*e,Math.sin(i*Math.PI/4)*e);
  c.globalCompositeOperation='source-in';c.fillStyle='#fff4d6';c.fillRect(0,0,W,H);
}
function sprite(b){
  if(b.spr)return b.spr;const {C,s,art}=M,pad=Math.round(s*.34),c=canvas(b.w*s+pad*2,b.h*s+pad*2),p=c.getContext('2d');
  const path=()=>{p.beginPath();for(const i of b.cells)cellPath(p,i,(i%C-b.c0)*s+pad,((i/C|0)-b.r0)*s+pad,s)};
  p.save();path();p.clip();p.drawImage(art,pad-b.c0*s,pad-b.r0*s);
  // Glossy, sweet-like pieces: light from above, a darker lower rim.
  for(const i of b.cells){const X=(i%C-b.c0)*s+pad,Y=((i/C|0)-b.r0)*s+pad,g=p.createLinearGradient(0,Y,0,Y+s);g.addColorStop(0,'#ffffff4d');g.addColorStop(.3,'#ffffff0d');g.addColorStop(.75,'#00000000');g.addColorStop(1,'#00000030');p.save();p.beginPath();cellPath(p,i,X,Y,s);p.clip();p.fillStyle=g;p.fillRect(X-pad,Y-pad,s+pad*2,s+pad*2);p.restore()}
  p.restore();path();p.strokeStyle='#ffffffa8';p.lineWidth=Math.max(1.2,dpr*.9);p.stroke();
  // Its soft shadow, drawn once: blurring on every frame is too slow for phones.
  const q=canvas(c.width/3+24,c.height/3+24),k=q.getContext('2d');k.shadowColor='#00121ad0';k.shadowBlur=9;k.shadowOffsetX=4000;k.drawImage(c,12-4000,12,c.width/3,c.height/3);b.shade=q;
  b.pad=pad;return b.spr=c;
}
let bg=null;
function backdrop(){
  // On its own layer behind the board, painted only when the layout changes.
  bg=$('#duelBg');bg.width=Math.round(vw*dpr/2);bg.height=Math.round(vh*dpr/2);const b=bg.getContext('2d'),W=bg.width,H=bg.height,q=dpr/2;
  const g=b.createRadialGradient(W/2,H*.42,0,W/2,H*.42,Math.hypot(W,H)*.62);g.addColorStop(0,'#1c6a78');g.addColorStop(.55,'#10414f');g.addColorStop(1,'#082430');b.fillStyle=g;b.fillRect(0,0,W,H);
  const r=rng(9);for(let i=0;i<26;i++){const s=(26+r()*58)*q;b.save();b.translate(r()*W,r()*H);b.rotate(r()*TAU);b.globalAlpha=.035+r()*.04;b.fillStyle='#fff';b.beginPath();b.moveTo(0,0);edge(b,0,0,s,0,1);edge(b,s,0,s,s,-1);edge(b,s,s,0,s,1);edge(b,0,s,0,0,-1);b.fill();b.restore()}
  // board tray
  const m=9*q,X=L.X*q,Y=L.Y*q;b.fillStyle='#04161dcc';round(b,X-m,Y-m+4*q,L.W*q+m*2,L.H*q+m*2,16*q);b.fill();b.fillStyle='#f3e6cd';round(b,X-m,Y-m,L.W*q+m*2,L.H*q+m*2,16*q);b.fill();b.fillStyle='#0d3442';round(b,X-2*q,Y-2*q,L.W*q+4*q,L.H*q+4*q,5*q);b.fill();
  for(const o of L.slots){b.fillStyle='#04161d59';round(b,o.x*q,o.y*q,o.w*q,o.h*q,18*q);b.fill();b.strokeStyle='#ffffff1f';b.lineWidth=1.5*q;b.stroke()}
}
function round(c,X,Y,W,H,r){r=Math.min(r,W/2,H/2);c.beginPath();c.moveTo(X+r,Y);c.arcTo(X+W,Y,X+W,Y+H,r);c.arcTo(X+W,Y+H,X,Y+H,r);c.arcTo(X,Y+H,X,Y,r);c.arcTo(X,Y,X+W,Y,r);c.closePath()}

/* ---------- Effects ---------- */
function burst(X,Y,n,cols,pow=1,kind){const room=(calm.matches?90:420*quality)-parts.length;for(let i=0;i<Math.min(n,room);i++){const a=Math.random()*TAU,v=(60+Math.random()*230)*pow;parts.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70*pow,g:520,t:0,d:.45+Math.random()*.5,s:2+Math.random()*4.5,c:cols[Math.random()*cols.length|0],k:kind||(Math.random()<.4?'star':'dot'),r:Math.random()*TAU,w:(Math.random()-.5)*14})}}
function confetti(){const cols=[ME,RIVAL,GOLD,'#ff5fa2','#8fe36b','#fff'];for(let i=0;i<(calm.matches?30:170);i++)parts.push({x:Math.random()*vw,y:-20-Math.random()*vh*.7,vx:(Math.random()-.5)*60,vy:120+Math.random()*150,g:40,t:0,d:4.5,s:5+Math.random()*5,c:cols[i%6],k:'paper',r:Math.random()*TAU,w:(Math.random()-.5)*9})}
function say(text,{y,size=44,col=GOLD,d=1.05,x:X}={}){texts.push({text,x:X??L.X+L.W/2,y:y??L.Y+L.H*.42,size,col,t:0,d})}
const after=(ms,fn)=>{const m=M;timers.push(setTimeout(()=>{if(M===m)fn()},ms))};
const snd=(n,d=0,...a)=>duelSound.play(n,d,...a);
function color(i){const {C,s,art}=M;if(!M.cols)M.cols={};if(M.cols[i])return M.cols[i];try{if(!M.tiny){M.tiny=canvas(C,M.R);const t=M.tiny.getContext('2d');t.drawImage(art,0,0,C,M.R);M.px=t.getImageData(0,0,C,M.R).data}const k=i*4;return M.cols[i]=`rgb(${[0,1,2].map(q=>Math.min(255,M.px[k+q]*.7+90|0))})`}catch{return GOLD}}

/* ---------- Rules ---------- */
const linesOf=(done,cells)=>{const {C,R}=M,out=[];for(const r of new Set(cells.map(i=>i/C|0))){let k=0;while(k<C&&done[r*C+k])k++;if(k===C)out.push({row:r})}for(const c of new Set(cells.map(i=>i%C))){let k=0;while(k<R&&done[k*C+c])k++;if(k===R)out.push({col:c})}return out};
function deal(k){const b=M.blocks[M.next]||null;if(b)M.next++;M.hand[k]=b&&{b,born:now()};if(b)sprite(b)}
function home(k){const o=L.slots[k],b=M.hand[k].b,c=L.cell,s=Math.min(c<30?1.3:1,(o.w-22)/(b.w*c),(o.h-24)/(b.h*c));return{x:o.x+o.w/2,y:o.y+o.h/2,s}}
const target=b=>[L.X+(b.c0+b.w/2)*L.cell,L.Y+(b.r0+b.h/2)*L.cell];
function place(k,from,free){
  const {b}=M.hand[k],C=M.C;M.hand[k]=null;
  const t=now();M.combo=t-M.comboT<WINDOW[M.N]||!M.combo?M.combo+1:1;M.comboT=t;M.best=Math.max(M.best,M.combo);
  const cells=[...b.cells],[ox,oy]=from||target(b);cells.sort((p,q)=>Math.hypot(L.X+(p%C+.5)*L.cell-ox,L.Y+((p/C|0)+.5)*L.cell-oy)-Math.hypot(L.X+(q%C+.5)*L.cell-ox,L.Y+((q/C|0)+.5)*L.cell-oy));
  for(const i of cells)M.done[i]=1;M.count+=cells.length;
  const gain=Math.round(cells.length*10*(1+Math.min(M.combo-1,20)*.15));M.score+=gain;M.streak++;
  snd('thump');stamp(cells);
  const gap=.055;cells.forEach((i,n)=>{M.wait.delete(i);pops.push({i,t:-n*gap,d:.36});snd('square',n*gap,n,M.combo-1);after(n*gap*1000,()=>burst(L.X+(i%C+.5)*L.cell,L.Y+((i/C|0)+.5)*L.cell,M.N>100?7:12,[color(i),'#fff',GOLD],.75))});
  shake=Math.max(shake,2.5);host.pulse?.();
  const [tx,ty]=target(b);say('+'+gain,{x:tx,y:Math.max(L.Y+38,ty-L.cell*.6),size:24,col:'#fff',d:.8});
  const w=WORDS.find(v=>v[0]===M.combo)||(M.combo>24&&M.combo%8===0?[0,'İnanılmaz!']:null),lines=linesOf(M.done,cells);
  const wait=cells.length*gap*1000+60;
  if(lines.length){M.lines+=lines.length;M.score+=lines.length*100*lines.length;after(wait,()=>blast(lines))}
  if(w)after(wait+(lines.length?430:0),()=>{say(w[1],{size:M.combo>=12?46:52,y:L.Y+L.H*(lines.length?.56:.42)});snd('cheer',0,WORDS.indexOf(w)<0?4:WORDS.indexOf(w))});
  if(M.combo===5)after(wait+200,()=>snd('fever'));
  if(M.streak%8===0&&!free){M.magnets++;after(wait+300,()=>{snd('gift');toast('Mıknatıs kazandın');hud()})}
  heat();deal(k);hud();sync();
  if(M.count===M.N){M.finish=t-M.t0-M.paused;sync();after(wait+(lines.length?700:250),()=>finish(true))}
}
function blast(lines){
  const {C,R}=M,cells=lines[0].row!==undefined?C:R,cols=[GOLD,'#fff','#ffb04a'];
  snd('blast',0,cells,lines.length,M.combo-1);
  lines.forEach((l,q)=>{beams.push({...l,t:-q*.08,d:.62});const n=l.row!==undefined?C:R;
    for(let k=0;k<n;k++)after(q*80+k*Math.min(45,500/n),()=>{const c=l.row!==undefined?k:l.col,r=l.row!==undefined?l.row:k;pops.push({i:r*C+c,t:0,d:.4,gold:1});burst(L.X+(c+.5)*L.cell,L.Y+(r+.5)*L.cell,M.N>100?6:9,cols,1.05)})});
  after(430,()=>{shake=Math.max(shake,6+lines.length*3);flash=.5;host.pulse?.()});
  const names=['','Satır tamam!','Çifte patlama!','Üçlü patlama!'];
  say(lines.length>1?names[Math.min(lines.length,3)]:lines[0].row!==undefined?'Satır tamam!':'Sütun tamam!',{size:lines.length>1?46:36,col:lines.length>1?'#ff9d3c':GOLD,y:L.Y+L.H*.3});
  // Three lines load one snowball for the rival.
  M.charge+=lines.length;while(M.charge>=3){M.charge-=3;M.sent++;after(700,throwIce)}
  hud();sync();
}
function throwIce(){
  if(M.over)return;
  snd('shoot');const r=mini.getBoundingClientRect(),o=root.getBoundingClientRect();flies.push({kind:'ice',x0:L.X+L.W/2,y0:L.Y+L.H*.5,x1:r.left-o.left+r.width/2,y1:r.top-o.top+r.height/2,t:0,d:.55,done(){miniShake=1;snd('ice');burst(this.x1,this.y1,16,['#fff','#bdeeff','#7fd6ff'],.7);$('#duelMiniBox').classList.add('iced');after(3000,()=>$('#duelMiniBox').classList.remove('iced'))}});
  if(M.mode==='bot')M.rival.at+=3000;toast('Rakibe buz attın');
}
function iceMe(){const open=[0,1,2].filter(k=>M.hand[k]&&!M.ice[k]&&drag?.k!==k);if(!open.length||M.phase!=='play')return;const k=open[Math.random()*open.length|0];M.ice[k]={until:now()+5000,hits:0};snd('ice');shake=Math.max(shake,4);toast('Rakip buz attı. Kırmak için dokun');const s=L.slots[k];burst(s.x+s.w/2,s.y+s.h/2,18,['#fff','#bdeeff'],.8)}
function heat(){const last=Math.max(M.count,M.rival.count)/M.N>.8;duelSound.setHeat(M.combo>=5?2:M.combo>=2?1:0,last)}
function wrong(k,X,Y){M.combo=0;M.miss++;snd('wrong');shake=Math.max(shake,5);M.bad={k,t:now()};burst(X,Y,8,['#ff5a5a','#7a2230'],.5,'dot');heat();hud();sync()}

/* ---------- Rival ---------- */
function rivalTake(cells){const r=M.rival,C=M.C;for(const i of cells)if(!r.done[i]){r.done[i]=1;r.count++}
  const s=mini.width/C;for(let i=0;i<M.N;i++)if(r.done[i]&&!r.drawn[i]){r.drawn[i]=1;const c=i%C,y=i/C|0;mx.drawImage(M.art,c*M.s,y*M.s,M.s,M.s,Math.floor(c*s),Math.floor(y*s),Math.ceil(s)+.5,Math.ceil(s)+.5)}}
function botMove(t){
  const r=M.rival,B=BOTS[M.level];if(M.phase!=='play'||t<r.at||r.count===M.N)return;
  if(Math.random()<B.slip){r.combo=0;r.at=t+PACE[M.N]*B.k*600;return}
  const h=r.hand.splice(Math.random()*r.hand.length|0,1)[0];if(r.next<M.blocks.length)r.hand.push(M.blocks[r.next++]);
  rivalTake(h.cells);r.combo++;r.score+=Math.round(h.cells.length*10*(1+Math.min(r.combo-1,20)*.15));
  const l=linesOf(r.done,h.cells);snd('rival');if(l.length)rivalLines(l.length);
  r.at=t+PACE[M.N]*B.k*1000*(.55+Math.random()*.9);hud();heat();warn();
  if(r.count===M.N&&M.count<M.N)after(500,()=>finish(false));
}
function rivalLines(n){const r=M.rival;r.score+=100*n*n;r.charge+=n;miniShake=1;snd('rivalBlast');if(M.mode==='bot')while(r.charge>=3){r.charge-=3;iceMe()}}
function warn(){const r=M.rival;if(!M.warned&&r.count/M.N>=.85&&M.count<M.N){M.warned=true;say('Rakip bitirmek üzere!',{size:30,col:RIVAL,d:1.5});snd('count')}}

/* ---------- Friend: both pages sit in one named room and share absolute state as presence ---------- */
let room=null,net=null,nick='';try{nick=localStorage.getItem('duel-nick')||''}catch{}
const HEX=d=>{let s='';for(let i=0;i<d.length;i+=4)s+=((d[i]|0)|(d[i+1]|0)<<1|(d[i+2]|0)<<2|(d[i+3]|0)<<3).toString(16);return s};
const state=()=>M&&M.mode==='friend'?{r:M.round,b:HEX(M.done),s:M.score,c:M.combo,l:M.lines,a:M.sent,f:M.finish||0}:null;
function sync(){if(net&&M?.mode==='friend')net.presence(phone.plain({st:state()})).catch(()=>{})}
async function getRoom(){try{room=room||await Promise.race([Promise.resolve(host.room?.()??null),new Promise(r=>setTimeout(()=>r(null),12000))])}catch{room=null}return room}
let joiningFriend=false;
async function connect(code,isHost,ranked=null){
  if(!ranked&&joiningFriend)return;
  if(!ranked){
    joiningFriend=true;note(isHost?'Oda kuruluyor…':'Odaya katılınıyor…');
    $('#duelHost').disabled=$('#duelJoin').disabled=true;
  }
  try{
    await leave();
    let session;
    if(!ranked&&host.friend)session=await host.friend(code,isHost);
    else{
      const api=await getRoom();if(!api){note(host.why?.()||'Bağlanılamadı.');return}
      session=await api.join('duel-'+code);
    }
    if(!ranked&&pick.mode!=='friend'){await session.leave();return}
    net=session;code=session.code||code;
  }catch(e){
    const msg={missing:'Oda bulunamadı. Kodu kontrol et.',full:'Bu oda dolu. İki oyuncu katılmış.',busy:'Şu anda boş oda yok. Biraz sonra tekrar dene.',unavailable:'Oda servisi bu adreste kullanılamıyor.'};
    note(msg[e.message]||'Odaya bağlanılamadı. Bağlantını kontrol edip tekrar dene.');return;
  }finally{
    if(!ranked){joiningFriend=false;$('#duelHost').disabled=$('#duelJoin').disabled=false}
  }
  net=Object.assign(Object.create(net),{code,isHost,round:0,peer:null,ranked});const mine=net;
  await net.presence(phone.plain({host:isHost,nick:nick||'Oyuncu',lp:stats.lp})).catch(()=>{});
  net.onPeers(ch=>{if(net===mine)peers(ch.peers)},()=>{if(net===mine){net=null;if(M?.mode==='friend'&&!M.ranked)exit();lobby();note('Oda kapandı veya bağlantı koptu.')}});lobby();
}
async function leave(){if(net){const n=net;net=null;try{await Object.getPrototypeOf(n).leave()}catch{}}}
function peers(list){
  const me=list.find(p=>p.sameTab),others=list.filter(p=>!p.sameTab&&p.kind==='viewer');
  let him=net.peer&&others.find(p=>p.peer===net.peer);const named=p=>{net.nick=clean(p.presence.nick)};
  if(!him){
    if(net.peer&&M?.mode==='friend'&&M.phase!=='end'){const gone=net.peer;after(5000,()=>{if(net&&!net.peers().some(p=>p.peer===gone)){toast('Rakibin ayrıldı');finish(true,true)}});return}
    him=net.isHost?others.find(p=>p.presence.host===false):others.find(p=>p.presence.host===true);
    if(him&&!net.isHost&&typeof him.presence.opp==='string'&&me&&him.presence.opp!==me.peer){net.full=true;him=null}else net.full=false;
    const id=him?him.peer:null;if(him)named(him);if(id!==net.peer){net.peer=id;if(net.isHost)net.presence(phone.plain({opp:id})).catch(()=>{});if(id&&!net.ranked&&root.hidden){duelSound.unlock();snd('gift')}
      if(id&&net.ranked)met(him);lobby()}
  }
  if(!him){lobby();return}
  const p=him.presence,was=net.nick;named(him);if(was!==net.nick&&root.hidden)lobby();
  if(net.isHost&&p.again&&p.again===net.round&&M?.phase==='end')$('#duelWait').textContent=net.nick+' rövanş istiyor';
  const c=p.cfg;if(!net.isHost&&c&&Number.isInteger(c.r)&&c.r>net.round&&GRID[c.n]&&ART[c.p]&&Number.isInteger(c.seed)){net.round=c.r;start({mode:'friend',size:c.n,art:c.p,seed:c.seed,round:c.r,ranked:net.ranked})}
  const s=p.st;if(M?.mode==='friend'&&s&&s.r===M.round&&typeof s.b==='string'&&(M.phase==='play'||M.phase==='count')){
    const r=M.rival,add=[];for(let i=0;i<M.N;i++)if(!r.done[i]&&(parseInt(s.b[i>>2]||'0',16)>>(i&3)&1))add.push(i);
    if(add.length){rivalTake(add);snd('rival')}r.score=+s.s||0;r.combo=+s.c||0;
    if(+s.l>r.lines){r.lines=+s.l;miniShake=1;snd('rivalBlast')}
    for(;r.sent<Math.min(+s.a||0,99);r.sent++)iceMe();
    hud();heat();warn();
    if(+s.f>0&&!M.over){if(!M.finish||+s.f<M.finish)finish(false)}
  }else if(!him)lobby();
}
function hostStart(){if(!net?.isHost||!net.peer)return;const cfg={r:++net.round,n:net.ranked?RANKED:pick.size,p:net.ranked?Math.random()*ART.length|0:pickArt(),seed:Math.random()*2**31|0};net.presence(phone.plain({cfg})).catch(()=>{});start({mode:'friend',size:cfg.n,art:cfg.p,seed:cfg.seed,round:cfg.r,ranked:net.ranked})}

/* ---------- Random rival ---------- */
// Everyone looking for a match sits in one room. Two players agree by themselves: the one with the smaller id asks, the other answers.
const RANKED=108,clean=v=>String(v||'Oyuncu').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,14)||'Oyuncu',points=v=>clamp(Math.round(+v)||0,0,5000);
let F=null,crowd=null;
async function lounge(){if(crowd)return crowd;if(!await getRoom())return null;try{crowd=await room.join('duel-queue')}catch{return null}
  const q=crowd;q.onPeers(ch=>{if(crowd!==q)return;live(ch.peers);if(F?.on)seek()},()=>{if(crowd===q){crowd=null;if(F?.on)giveUp()}});return q}
// Two phones may share one Claude account. They count as rivals once a different player is chosen on each.
const rival=p=>!p.sameTab&&p.kind==='viewer'&&(!p.isMe||(!!host.shared?.()&&String(p.presence.who??'')!==who));
function live(list){const n=list.filter(p=>rival(p)&&p.presence.q).length;$('#duelLive').textContent=n?`Şu an ${n} kişi rakip arıyor. Hemen katıl.`:''}
function card(k,lp,name){$(`#f${k}B`).innerHTML=ranks.badge(lp,86);$(`#f${k}N`).textContent=name;$(`#f${k}R`).textContent=ranks.of(lp).name}
async function search(){
  if(F?.on)return;duelSound.unlock();note('');$('#find').hidden=false;$('#find').classList.remove('met');document.body.classList.add('dueling');card('Me',stats.lp,nick||'Sen');
  $('#fHimB').innerHTML='<span class="fQ"><b>?</b></span>';$('#fHimN').textContent='';$('#fHimR').textContent='';$('#fHead').textContent='Rakip aranıyor';$('#fTxt').textContent='';$('#fBot').hidden=true;$('#fStop').hidden=false;
  const f=F={on:true,t0:now(),skip:new Map()};f.tick=setInterval(()=>{if(F===f&&f.on)seek()},500);
  const q=await lounge();if(F!==f||!f.on)return;
  if(!q){f.dead=true;$('#fHead').textContent='Canlı rakip yok';$('#fTxt').textContent=host.why?.()||'Bağlantı kurulamadı.';$('#fBot').hidden=false;return}
  q.presence(phone.plain({who,q:{lp:stats.lp,n:nick||'Oyuncu'},want:null,yes:null,go:null})).catch(()=>{});
}
function giveUp(){if(F){F.dead=true;$('#fHead').textContent='Bağlantı koptu';$('#fBot').hidden=false}}
function idle(){clearInterval(F?.tick);if(F)F.on=false;crowd?.presence(phone.plain({q:null,want:null,yes:null,go:null})).catch(()=>{})}
function stopSearch(){idle();F=null;$('#find').hidden=true;document.body.classList.remove('dueling')}
function seek(){
  const f=F,t=now(),wait=(t-f.t0)/1000;if(!f.on||f.dead||!crowd)return;
  const list=crowd.peers(),me=list.find(p=>p.sameTab);if(!me)return;const tell=o=>crowd.presence(phone.plain(o)).catch(()=>{}),by=id=>list.find(p=>p.peer===id&&p.presence.q);
  const others=list.filter(p=>rival(p)&&p.presence.q),twin=!others.length&&list.some(p=>p.isMe&&!p.sameTab&&p.presence.q);
  if(twin)$('#fTxt').textContent=`Öbür telefonda da ${nick||'aynı oyuncu'} seçili. Vazgeç ve birinizde başka oyuncu seç.`;else $('#fTxt').textContent=`${wait|0} saniye${others.length?`, sırada ${others.length} kişi daha var`:', sırada başka kimse yok'}`;if(wait>7)$('#fBot').hidden=false;
  if(f.yes){const a=by(f.yes.id),w=a?.presence.want;
    if(a&&a.presence.go===me.peer&&w?.to===me.peer){agree(String(w.code),false);return}
    if(!a||w?.to!==me.peer||t-f.yes.t>5000){f.yes=null;tell({yes:null})}else return}
  const asked=others.filter(p=>p.presence.want?.to===me.peer&&/^[a-z0-9]{8,20}$/.test(p.presence.want.code)&&p.peer<me.peer&&!(f.skip.get(p.peer)>t)).sort((a,b)=>a.peer<b.peer?-1:1)[0];
  if(asked){f.want=null;f.yes={id:asked.peer,t};tell({want:null,yes:asked.peer});return}
  if(f.want){const b=by(f.want.to);if(b?.presence.yes===me.peer){tell({go:b.peer});agree(f.want.code,true);return}
    if(b&&t-f.want.t<3500)return;f.skip.set(f.want.to,t+5000);f.want=null;tell({want:null});return}
  // Close ranks first. The range widens while you wait.
  const range=150+wait*70,c=others.filter(p=>p.peer>me.peer&&!p.presence.yes&&!p.presence.go&&!(f.skip.get(p.peer)>t)&&Math.abs(points(p.presence.q.lp)-stats.lp)<=range).sort((a,b)=>Math.abs(points(a.presence.q.lp)-stats.lp)-Math.abs(points(b.presence.q.lp)-stats.lp))[0];
  if(c){f.want={to:c.peer,code:Array.from({length:12},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),t};tell({want:{to:c.peer,code:f.want.code}})}
  else if(wait>25&&!others.length&&!twin){f.on=false;withBot()}
}
async function agree(code,isHost){
  const f=F;f.on=false;clearInterval(f.tick);$('#fBot').hidden=true;$('#fTxt').textContent='Rakip bulundu, bağlanılıyor';
  setTimeout(()=>{if(!F?.on)crowd?.presence(phone.plain({q:null,want:null,yes:null,go:null})).catch(()=>{})},2500);
  await connect('m-'+code,isHost,{lp:stats.lp});f.guard=setTimeout(()=>{if(F===f&&!f.met){leave();F=null;search()}},9000);
}
// Both sides see each other for a moment, then the asking side starts the match.
function met(him){const f=F;if(!f||f.met)return;f.met=true;clearTimeout(f.guard);net.ranked.him=points(him.presence.lp);const mine=net;reveal(net.ranked.him,net.nick,'');
  setTimeout(()=>{if(net!==mine)return;if(net.isHost)hostStart();setTimeout(()=>{if(net===mine&&!M){leave();F=null;search()}},8000)},2300)}
function reveal(lp,name,kind){card('Him',lp,name);$('#fHead').textContent='Rakip bulundu';$('#fTxt').textContent=kind;$('#fBot').hidden=$('#fStop').hidden=true;$('#find').classList.add('met');duelSound.unlock();snd('gift');snd('thump',.1);host.pulse?.()}
function withBot(){idle();const f=F={on:false,met:true},level=stats.lp<300?0:stats.lp<600?1:2;reveal(stats.lp,BOTS[level].name,'Bekleyen kimse yok. Bu maç yarım puan verir.');$('#fHead').textContent='Bilgisayarla oynuyorsun';
  setTimeout(()=>{if(F===f)start({mode:'bot',level,size:RANKED,art:Math.random()*ART.length|0,seed:Math.random()*2**31|0,ranked:{lp:stats.lp,him:stats.lp,bot:true}})},2300)}
$('#duelFind').onclick=search;$('#fStop').onclick=stopSearch;$('#fBot').onclick=()=>withBot();

/* ---------- Points ---------- */
// The loss is written down when a ranked match starts and taken back when it ends, so closing the app does not save anyone.
// The copy on this device is kept per account, so two people on one phone never share a rank.
let who='',players=[];try{who=(localStorage.getItem('duel-who')||'').replace(/[^a-z0-9]/g,'')}catch{}
const docId=()=>'duel'+(who?'~'+who:''),copyKey=()=>'puz:duel'+(host.uid?.()?'@'+host.uid():'')+(who?'~'+who:'');
const saveStats=()=>{const d={id:docId(),kind:'duel',...stats,n:nick,updated:Date.now()};try{localStorage.setItem(copyKey(),JSON.stringify(d))}catch{}Promise.resolve(host.save?.(d)).catch(()=>{})};
const publish=()=>{if(stats.rw+stats.rl)Promise.resolve(host.rankPut?.({lp:stats.lp,w:stats.rw,l:stats.rl,n:clean(nick||host.name?.())},who)).catch(()=>{})};
function settle(won){const r=M?.ranked;if(!r||r.done)return;r.done=true;r.from=stats.lp;const d=ranks.change(stats.lp,r.him??stats.lp,won,{bot:!!r.bot,run:stats.rrun});r.d=d;stats.lp+=d;stats.pend=0;
  if(won){stats.rw++;stats.rrun++}else{stats.rl++;stats.rrun=0}stats.peak=Math.max(stats.peak,stats.lp);saveStats();publish()}
function rankCard(p,lp){const r=ranks.of(lp);$(`#${p}Badge`).innerHTML=ranks.badge(lp,p==='r'?92:74);$(`#${p}Name`).textContent=r.name;$(`#${p}Bar`).style.width=(r.need?r.into:100)+'%'}
function profile(){rankCard('r',stats.lp);const r=ranks.of(stats.lp);$('#rNext').textContent=r.need?`${r.into} / 100 puan`:`${stats.lp} puan`}
async function topList(){const el=$('#rTop');let l=null;try{l=await Promise.race([Promise.resolve(host.rankTop?.()),new Promise((_,n)=>setTimeout(n,10000))])}catch{}
  el.textContent='';const line=t=>{const li=document.createElement('li');li.className='none';li.textContent=t;el.append(li)};
  if(!l)return line(host.uid?.()?'Sıralama şu an okunamadı.':'Sıralamayı görmek için giriş yap.');if(!l.length)return line('Henüz kimse yok. İlk maçı kazan, tepeye yerleş.');
  const me=host.uid?.()+(who?'~'+who:'');l.sort((a,b)=>points(b.lp)-points(a.lp)).forEach((p,i)=>{const li=document.createElement('li'),lp=points(p.lp);if(p.id===me)li.className='me';li.innerHTML=`<em>${i+1}</em>${ranks.badge(lp,34)}<b></b><span></span>`;li.querySelector('b').textContent=clean(p.n);li.querySelector('span').textContent=ranks.of(lp).name;el.append(li)})}
$('#rReload').onclick=topList;

/* ---------- Match ---------- */
function clear(){for(const t of timers)clearTimeout(t);timers=[];parts=[];texts=[];pops=[];beams=[];flies=[];drag=null;armed=false;shake=flash=miniShake=0}
async function source(k){
  const f=ART[k][1];
  if(typeof f==='number'){const big=canvas(1800,1200),b=big.getContext('2d');host.paint(b,f,1800,1200);const c=canvas(900,1200);c.getContext('2d').drawImage(big,f===3?300:450,0,900,1200,0,0,900,1200);return c}
  const im=new Image();im.src='art/duel_'+f+'.webp';await im.decode();return im;
}
let token=0;
async function start(o){
  const id=++token;clear();duelSound.unlock();$('#find').hidden=true;if(F){clearInterval(F.tick);F.on=false}
  if(o.ranked){stats.pend=ranks.change(stats.lp,o.ranked.him??stats.lp,false,{bot:!!o.ranked.bot});saveStats()}
  root.hidden=false;document.body.classList.add('dueling');$('#duelEnd').hidden=true;$('#duelLoad').hidden=false;$('#duelPause').hidden=true;
  let src;try{src=await source(o.art)}catch{if(id!==token)return;$('#duelLoad').hidden=true;exit();note('Resim yüklenemedi. Bağlantını kontrol edip tekrar dene.');return}
  if(id!==token)return;
  const [C,R]=GRID[o.size],N=C*R,rand=rng(o.seed^0x5bd1e995),sg=()=>rand()<.5?1:-1;
  M={...o,opt:o,C,R,N,src,hs:Array.from({length:N},sg),vs:Array.from({length:N},sg),blocks:cut(C,R,o.seed),done:new Uint8Array(N),wait:new Set(),count:0,score:0,combo:0,comboT:0,best:0,lines:0,miss:0,streak:0,charge:0,sent:0,magnets:1,
    hand:[null,null,null],ice:[null,null,null],next:0,phase:'count',t0:0,paused:0,round:o.round||0,
    rival:{done:new Uint8Array(N),drawn:new Uint8Array(N),count:0,score:0,combo:0,lines:0,charge:0,sent:0,next:3,hand:[],at:Infinity}};
  M.rival.hand=M.blocks.slice(0,3);
  $('#duelMeName').textContent=nick||'Sen';$('#duelHimName').textContent=o.mode==='bot'?BOTS[o.level].name:net?.nick||'Rakip';$('#duelMeName').textContent=nick||'Sen';$('#duelHimKind').textContent=o.mode==='bot'?'Bilgisayar':'Arkadaşın';
  layout();$('#duelLoad').hidden=true;hud();sync();loop();
  $('#duelTip').hidden=false;
  let n=3;const count=()=>{if(M.over)return;if(n){say(String(n),{size:120,col:'#fff',d:.8});snd('count');n--;after(800,count)}else{say('Başla!',{size:72});snd('go');$('#duelTip').hidden=true;M.phase='play';M.t0=now();M.comboT=now();[0,1,2].forEach(k=>after(k*110,()=>{deal(k);snd('pick')}));M.rival.at=now()+PACE[N]*1000*(M.mode==='bot'?BOTS[M.level].k:1)*1.3;duelSound.music(true)}};after(250,count);
}
function finish(won,left){
  if(!M||M.over)return;M.over=true;M.phase='end';M.won=won;duelSound.music(false);drag=null;$('#duelToast').hidden=true;
  const secs=Math.max(1,Math.round((M.finish||(M.t0?now()-M.t0-M.paused:0))/1000)),rp=M.rival.count/M.N,close=1-(won?rp:M.count/M.N);
  if(won){snd('win');confetti();for(let i=0;i<M.N;i++){const c=i%M.C,r=i/M.C|0;pops.push({i,t:-(c+r)*.035,d:.5,gold:1})}say('Kazandın!',{size:62,d:1.7});host.pulse?.()}else{snd('lose');say('Rakip bitirdi',{size:42,col:RIVAL,d:1.5})}
  if(M.ranked)settle(won);if(M.mode==='bot'||M.ranked||!left)record(won,secs);
  const m=M;after(1750,()=>{if(M!==m)return;
    $('#duelEndHead').textContent=won?'Kazandın!':close<.12?'Kıl payı!':'Bu sefer olmadı';$('#duelEnd').classList.toggle('lost',!won);
    const stars=won?(rp<.7?3:rp<.9?2:1):0;[...$('#duelStars').children].forEach((el,i)=>{el.className=i<stars?'on':'';el.style.animationDelay=.15+i*.22+'s';if(i<stars)snd('square',.2+i*.22,i*2,4)});$('#duelStars').hidden=!won;
    $('#duelEndTxt').textContent=won?(left?'Rakibin oyundan ayrıldı.':`Sen bitirdiğinde rakibin %${Math.floor(rp*100)} yapmıştı.`):`Sen %${Math.floor(m.count/m.N*100)} yapmıştın${close<.12?', az kaldı':''}.`;
    const row=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`;$('#duelStats').innerHTML=row('Puan',m.score.toLocaleString('tr'))+row('Süre',time(secs))+row('En uzun kombo',m.best)+row('Patlama',m.lines);
    if(m.ranked)climb(m.ranked);else $('#duelLp').hidden=true;$('#duelStats').hidden=!!m.ranked;if(m.ranked)leave();
    const guest=m.mode==='friend'&&!net?.isHost;$('#duelAgain').textContent=m.ranked?'Yeni rakip bul':guest?'Rövanş iste':won?'Bir daha':'Rövanş';$('#duelWait').textContent='';$('#duelEnd').hidden=false;$('#duelAgain').focus({preventScroll:true});
  });
}
// The bar runs from the old points to the new ones, step by step.
function climb(r){const m=M,to=r.from+r.d,up=ranks.of(to).i-ranks.of(r.from).i;$('#duelLp').hidden=false;rankCard('e',r.from);$('#eTxt').textContent=(r.d>0?'+':'')+r.d+' puan'+(r.bot&&r.d===0&&M.won?'. Altın’dan sonrası gerçek rakiplerle':'');$('#eTxt').className=r.d<0?'down':'up';
  after(650,()=>{if(up>0){$('#eBar').style.width='100%';after(520,()=>{const b=$('#eBar');b.style.transition='none';rankCard('e',to);b.style.width='0';void b.offsetWidth;b.style.transition='';rankCard('e',to);$('#eBadge').classList.remove('pop');void $('#eBadge').offsetWidth;$('#eBadge').classList.add('pop');$('#duelEndHead').textContent=ranks.of(to).t>ranks.of(r.from).t?ranks.of(to).name.split(' ')[0]+' oldun!':'Seviye atladın!';snd('fever');snd('cheer',.3,4);confetti()})}
    else{if(up<0)$('#duelEndTxt').textContent='Bir seviye düştün. Geri alırsın.';rankCard('e',to);if(r.d>0)snd('gift')}})}
const time=s=>s<60?s+' sn':`${s/60|0} dk ${s%60} sn`;
const ZERO={w:0,l:0,run:0,top:0,lp:0,rw:0,rl:0,rrun:0,peak:0,pend:0};let stats={...ZERO,best:{}};
function record(won,secs){if(won){stats.w++;stats.run++;stats.top=Math.max(stats.top,stats.run);const k=M.N;stats.best[k]=Math.min(stats.best[k]||1e9,secs)}else{stats.l++;stats.run=0}
  saveStats();board()}
function exit(){token++;clear();M=null;cancelAnimationFrame(frame);frame=0;duelSound.rest();root.hidden=true;F=null;document.body.classList.remove('dueling');lobby();if(pick.mode==='rank'){profile();topList()}}

/* ---------- Heads-up display ---------- */
let toastT=0;function toast(t){const el=$('#duelToast');el.textContent=t;el.hidden=false;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},1900)}
const set=(sel,v)=>{const el=$(sel);if(el.textContent!==String(v))el.textContent=v};
function hud(){if(!M)return;const r=M.rival,a=M.count/M.N,b=r.count/M.N;
  set('#duelMePct','%'+Math.floor(a*100));set('#duelHimPct','%'+Math.floor(b*100));set('#duelMeScore',M.score.toLocaleString('tr'));set('#duelHimScore',r.score.toLocaleString('tr'));
  root.style.setProperty('--tug',clamp(50+(a-b)*95,6,94)+'%');$('#duelMe').classList.toggle('lead',a>b);$('#duelHim').classList.toggle('lead',b>a);
  set('#duelMagN',M.magnets);$('#duelMag').disabled=!M.magnets;$('#duelMag').setAttribute('aria-pressed',armed);[...$('#duelIce').children].forEach((el,i)=>el.classList.toggle('on',i<M.charge))}
function tick(t){if(M.phase!=='play')return;const e=Math.floor((t-M.t0-M.paused)/1000);if(e!==M.sec){M.sec=e;set('#duelTime',`${e/60|0}:${String(e%60).padStart(2,'0')}`)}
  if(M.combo&&t-M.comboT>WINDOW[M.N]){M.combo=0;heat();sync()}
  for(let k=0;k<3;k++)if(M.ice[k]&&t>M.ice[k].until)thaw(k)}
function thaw(k){M.ice[k]=null;snd('crack');const o=L.slots[k];burst(o.x+o.w/2,o.y+o.h/2,20,['#fff','#cdf3ff','#8fdcff'],.9)}

/* ---------- Drawing ---------- */
function block(b,X,Y,s,alpha=1,shadow=0){const sp=sprite(b),k=s/dpr,w=sp.width*k,h=sp.height*k;x.save();x.globalAlpha=alpha;if(shadow){const g=3*k,W=b.shade.width*g,H=b.shade.height*g;x.drawImage(b.shade,X-W/2,Y-H/2+11,W,H)}x.drawImage(sp,X-w/2,Y-h/2,w,h);x.restore()}
function star(X,Y,r){x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.closePath();x.fill()}
function loop(){cancelAnimationFrame(frame);lastT=now();const run=t0=>{frame=requestAnimationFrame(run);if(!M||!L)return;const t=now(),raw=t-lastT,dt=Math.min(.05,raw/1000);lastT=t;
  // A phone that cannot keep up gets a slightly coarser picture instead of a stutter.
  if(raw<200)slow+=(raw-slow)*.03;if(slow>27&&quality>.6&&!drag){quality-=.2;slow=16;layout();rivalTake([])}if(!M.stop){tick(t);if(M.mode==='bot')botMove(t)}draw(t,dt)};frame=requestAnimationFrame(run)}
function draw(t,dt){
  const {C}=M,c=L.cell;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,vw,vh);if(!bg)backdrop();
  shake*=Math.exp(-dt*9);flash=Math.max(0,flash-dt*1.6);const sx=calm.matches?0:(Math.random()-.5)*shake*2,sy=calm.matches?0:(Math.random()-.5)*shake*2;
  x.save();x.translate(sx,sy);
  // The frame heats up with the combo and shows how long it still lasts.
  if(M.combo>1&&M.phase==='play'){const left=clamp(1-(t-M.comboT)/WINDOW[M.N],0,1),hot=clamp((M.combo-1)/9,0,1),beat=1-duelSound.beat,m=6;
    x.save();x.strokeStyle=`rgba(255,${212-120*hot|0},${71+18*hot|0},${.55+.45*left})`;x.lineCap='round';
    const per=2*(L.W+L.H+4*m);round(x,L.X-m,L.Y-m,L.W+2*m,L.H+2*m,13);x.setLineDash([per*left,per]);for(const [w,a] of [[17+13*hot+beat*8*hot,.13],[10+6*hot+beat*4*hot,.24],[4+3*hot+beat*2*hot,1]]){x.lineWidth=w;x.globalAlpha=a;x.stroke()}x.restore()}
  x.drawImage(M.ghost,L.X,L.Y,L.W,L.H);if(M.rim&&M.count)x.drawImage(M.rim,L.X,L.Y,L.W,L.H);x.drawImage(M.put,L.X,L.Y,L.W,L.H);
  if(flash){x.globalAlpha=flash*.4;x.fillStyle='#fff6cf';x.fillRect(L.X,L.Y,L.W,L.H);x.globalAlpha=1}
  for(const b of beams){b.t+=dt;if(b.t<0)continue;const u=clamp(b.t/b.d,0,1),row=b.row!==undefined,len=row?L.W:L.H,p=outCubic(u)*len*1.25,X=L.X+(row?0:b.col*c),Y=L.Y+(row?b.row*c:0),g=row?x.createLinearGradient(X+p-len*.45,0,X+p,0):x.createLinearGradient(0,Y+p-len*.45,0,Y+p);
    g.addColorStop(0,'#ffd44700');g.addColorStop(.7,'#ffe27acc');g.addColorStop(1,'#ffffff00');x.save();x.globalCompositeOperation='lighter';x.globalAlpha=1-u*u;x.fillStyle=g;const f=c*.2;row?x.fillRect(X-8,Y-f,L.W+16,c+2*f):x.fillRect(X-f,Y-8,c+2*f,L.H+16);x.restore()}
  beams=beams.filter(b=>b.t<b.d);
  // Every square lands with its own little jump.
  for(const p of pops){p.t+=dt;if(p.t<0){continue}const u=clamp(p.t/p.d,0,1),k=1+(p.gold?.22:.34)*Math.sin(u*Math.PI)*(1-u*.4),X=L.X+(p.i%C+.5)*c,Y=L.Y+((p.i/C|0)+.5)*c,w=c*k;
    x.drawImage(M.art,(p.i%C)*M.s,(p.i/C|0)*M.s,M.s,M.s,X-w/2,Y-w/2,w,w);x.globalAlpha=(1-u)**1.5*(p.gold?.75:.9);x.fillStyle=p.gold?'#ffe58a':'#fff';round(x,X-w/2,Y-w/2,w,w,c*.18);x.fill();x.globalAlpha=1}
  pops=pops.filter(p=>p.t<p.d);
  if(drag?.over){const {b}=M.hand[drag.k];x.save();x.translate(L.X+drag.c*c,L.Y+drag.r*c);x.scale(c/M.s,c/M.s);x.beginPath();for(const i of b.cells)cellPath(x,i,(i%C-b.c0)*M.s,((i/C|0)-b.r0)*M.s,M.s);x.fillStyle='#ffffff30';x.fill();x.strokeStyle='#fff';x.lineWidth=2*M.s/c;x.stroke();x.restore()}
  x.restore();
  // Hand
  for(let k=0;k<3;k++){const h=M.hand[k],o=L.slots[k];if(armed&&h){x.save();x.strokeStyle=GOLD;x.lineWidth=3;x.setLineDash([9,7]);x.lineDashOffset=-t/30;round(x,o.x+2,o.y+2,o.w-4,o.h-4,16);x.stroke();x.restore()}
    if(!h||drag?.k===k)continue;const q=home(k);let s=q.s*outBack(clamp((t-h.born)/320,0,1)),X=q.x,Y=q.y;
    if(h.back){const u=clamp((t-h.back.t)/230,0,1),e=outCubic(u);X=lerp(h.back.x,X,e);Y=lerp(h.back.y,Y,e);s=lerp(1,q.s,e);if(u===1)h.back=null}
    if(M.bad?.k===k){const u=(t-M.bad.t)/420;if(u<1)X+=Math.sin(u*28)*8*(1-u);else M.bad=null}
    if(!h.back&&!calm.matches)Y+=Math.sin(t/620+k*1.9)*2;block(h.b,X,Y,s,1);
    const ice=M.ice[k];if(ice){x.save();const g=x.createLinearGradient(o.x,o.y,o.x+o.w,o.y+o.h);g.addColorStop(0,'#e8fbffd9');g.addColorStop(.5,'#8ed8f5a6');g.addColorStop(1,'#d2f4ffd9');x.fillStyle=g;round(x,o.x+3,o.y+3,o.w-6,o.h-6,16);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();x.clip();x.lineWidth=2;x.beginPath();const r=rng(k*7+3);for(let n=0;n<3+ice.hits*6;n++){let a=o.x+r()*o.w,b=o.y+r()*o.h;x.moveTo(a,b);for(let j=0;j<3;j++){a+=(r()-.5)*46;b+=(r()-.5)*46;x.lineTo(a,b)}}x.stroke();x.restore()}}
  if(drag){const {b}=M.hand[drag.k];drag.s=lerp(drag.s,1,1-Math.exp(-dt*26));drag.lift=lerp(drag.lift,drag.up,1-Math.exp(-dt*24));aim();block(b,drag.x,drag.y,drag.s*1.03,1,1)}
  for(const f of flies){f.t+=dt;const u=clamp(f.t/f.d,0,1),e=u*u*(3-2*u),X=lerp(f.x0,f.x1,e),Y=lerp(f.y0,f.y1,e)-Math.sin(u*Math.PI)*46;if(f.kind==='ice'){x.fillStyle='#e9fbff';x.beginPath();x.arc(X,Y,13-5*u,0,TAU);x.fill();x.fillStyle='#9fdcf5';x.beginPath();x.arc(X+3,Y+4,8-3*u,0,TAU);x.fill();burst(X,Y,1,['#fff','#bdeeff'],.25,'dot')}else{block(f.b,X,Y,lerp(f.s,1,e),1,1);if(Math.random()<.7)burst(X,Y,1,[GOLD,'#fff'],.3,'star')}if(u===1&&!f.end){f.end=1;f.done()}}
  flies=flies.filter(f=>!f.end);
  for(const p of parts){p.t+=dt;p.vy+=p.g*dt;p.vx*=1-dt*1.1;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;const u=p.t/p.d;if(u>=1)continue;x.globalAlpha=Math.min(1,(1-u)*1.8);x.fillStyle=p.c;
    if(p.k==='star')star(p.x,p.y,p.s*(1.25-u*.6));else if(p.k==='paper'){x.save();x.translate(p.x,p.y);x.rotate(p.r);x.scale(1,Math.cos(p.t*7+p.r));x.fillRect(-p.s/2,-p.s*.32,p.s,p.s*.64);x.restore()}else{x.beginPath();x.arc(p.x,p.y,Math.max(.3,p.s*.6*(1-u*.6)),0,TAU);x.fill()}}
  x.globalAlpha=1;parts=parts.filter(p=>p.t<p.d&&p.y<vh+30);
  // Big words with a thick outline and a lip, readable over any picture.
  for(const q of texts){q.t+=dt;const u=q.t/q.d;if(u>=1)continue;const s=u<.22?outBack(u/.22):1,a=u>.72?(1-u)/.28:1;x.save();x.globalAlpha=a;x.font=`900 ${q.size}px ${FONT}`;const w=x.measureText(q.text).width,k=s*Math.min(1,(vw-34)/w);x.translate(clamp(q.x,w*k/2+8,vw-w*k/2-8),q.y-outCubic(u)*(q.size<30?34:16));x.scale(k,k);if(q.size>=36&&q.size<100)x.rotate(-.05);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
    x.strokeStyle='#07222cee';x.lineWidth=q.size*.24;x.strokeText(q.text,0,q.size*.05);x.fillStyle='#00000055';x.fillText(q.text,0,q.size*.07);x.fillStyle=q.col;x.fillText(q.text,0,0);x.save();x.beginPath();x.rect(-w/2,-q.size*.6,w,q.size*.55);x.clip();x.globalAlpha=a*.42;x.fillStyle='#fff';x.fillText(q.text,0,0);x.restore();x.restore()}
  texts=texts.filter(q=>q.t<q.d);
  if(M.combo>1&&M.phase==='play'){const beat=1-duelSound.beat;const el=$('#duelCombo');el.hidden=false;set('#duelComboN','x'+M.combo);el.style.transform=calm.matches?'':`scale(${1+beat*.07})`}else $('#duelCombo').hidden=true;
  if(miniShake>.02){miniShake*=Math.exp(-dt*7);$('#duelMiniBox').style.transform=`translate(${(Math.random()-.5)*9*miniShake}px,${(Math.random()-.5)*7*miniShake}px)`}
}

/* ---------- Touch ---------- */
const at=e=>{const r=root.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
// The held block floats above the fingertip, and it lands exactly where it is drawn.
function aim(){const {b}=M.hand[drag.k],c=L.cell;drag.x=drag.px+drag.gx;drag.y=drag.py-drag.lift;const fc=(drag.x-L.X)/c-b.w/2,fr=(drag.y-L.Y)/c-b.h/2;drag.fc=fc;drag.fr=fr;drag.c=clamp(Math.round(fc),0,M.C-b.w);drag.r=clamp(Math.round(fr),0,M.R-b.h);drag.over=Math.abs(fc-drag.c)<.9&&Math.abs(fr-drag.r)<.9;
  // The outline shows where the block will really go when let go, the generous margin included.
  if(Math.hypot(fc-b.c0,fr-b.r0)<.85){drag.c=b.c0;drag.r=b.r0;drag.over=true}}
cv.addEventListener('pointerdown',e=>{
  if(!M||M.phase!=='play'||drag||M.stop)return;duelSound.unlock();const [X,Y]=at(e),k=L.slots.findIndex(o=>X>=o.x-4&&X<=o.x+o.w+4&&Y>=o.y-6&&Y<=o.y+o.h+8);if(k<0||!M.hand[k])return;
  const ice=M.ice[k];if(ice){ice.hits++;host.pulse?.();if(ice.hits>=3)thaw(k);else{snd('crack');burst(X,Y,8,['#fff','#bdeeff'],.6)}return}
  if(armed){magnet(k);return}
  const h=M.hand[k],q=home(k),touch=e.pointerType!=='mouse';h.back=null;
  drag={k,id:e.pointerId,px:X,py:Y,gx:0,s:q.s,lift:Y-q.y,up:touch?h.b.h*L.cell/2+34:0,moved:false};aim();snd('pick');try{cv.setPointerCapture(e.pointerId)}catch{}
});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;[drag.px,drag.py]=at(e)});
function release(e,cancel){
  if(!drag||e.pointerId!==drag.id)return;if(!cancel)[drag.px,drag.py]=at(e);drag.lift=drag.up;aim();const d=drag,h=M.hand[d.k],b=h.b;drag=null;
  if(M.phase!=='play'||cancel){h.back={x:d.x,y:d.y,t:now()};return}
  // Close enough counts: the block may be up to 0.85 of a square off.
  if(d.over&&d.c===b.c0&&d.r===b.r0){place(d.k,[d.x,d.y]);return}
  h.back={x:d.x,y:d.y,t:now()};if(d.over)wrong(d.k,d.x,d.y);else snd('back');
}
cv.addEventListener('pointerup',e=>release(e));cv.addEventListener('pointercancel',e=>release(e,true));
root.addEventListener('touchstart',e=>{if(!e.target.closest('button')&&e.cancelable)e.preventDefault()},{passive:false});
for(const type of ['selectstart','contextmenu'])root.addEventListener(type,e=>e.preventDefault());
function magnet(k){const h=M.hand[k],q=home(k),[X,Y]=target(h.b);armed=false;M.magnets--;M.hand[k]={...h,b:h.b,held:1};const b=h.b;M.hand[k]=null;snd('magnet');hud();
  flies.push({kind:'block',b,s:q.s,x0:q.x,y0:q.y,x1:X,y1:Y,t:0,d:.42,done(){M.hand[k]={b};place(k,null,true)}})}
$('#duelMag').onclick=()=>{if(!M||M.phase!=='play'||!M.magnets)return;armed=!armed;if(armed)toast('Yerine gitmesini istediğin bloğa dokun');hud()};
let sure=0;$('#duelExit').onclick=()=>{if(!M||M.phase==='end'||now()-sure<2500){if(M?.ranked&&M.phase!=='end'){settle(false);record(false,1)}if(net&&M?.mode==='friend')leave();exit();return}sure=now();toast(M.ranked?'Çıkarsan yenilmiş sayılırsın. Bir daha dokun':'Çıkmak için bir daha dokun')};
const paintSound=()=>{const b=$('#duelSnd');b.setAttribute('aria-pressed',duelSound.on);b.setAttribute('aria-label',duelSound.on?'Sesi kapat':'Sesi aç');b.classList.toggle('off',!duelSound.on)};
$('#duelSnd').onclick=()=>{duelSound.unlock();duelSound.toggle();paintSound()};
$('#duelAgain').onclick=()=>{duelSound.unlock();if(!M)return;const o=M.opt;if(o.ranked){exit();search();return}if(o.mode==='friend'){if(net?.isHost&&net.peer)hostStart();else if(net?.peer){net.presence(phone.plain({again:net.round})).catch(()=>{});$('#duelWait').textContent='Rakibinin başlatması bekleniyor'}else{exit();note('Rakibin ayrılmış.')}return}start({...o,art:pickArt(o.art),seed:Math.random()*2**31|0})};
$('#duelBack').onclick=()=>exit();
$('#duelResume').onclick=()=>{if(!M)return;duelSound.unlock();resume()};
function resume(){const gap=now()-M.stop;M.paused+=gap;M.comboT+=gap;M.rival.at+=gap;for(const i of M.ice)if(i)i.until+=gap;M.stop=0;$('#duelPause').hidden=true;duelSound.music(true)}
document.addEventListener('visibilitychange',()=>{if(!M||root.hidden)return;if(document.hidden){if(drag){M.hand[drag.k].back={x:drag.x,y:drag.y,t:now()};drag=null}if(M.mode==='bot'&&M.phase==='play'&&!M.stop){M.stop=now();$('#duelPause').hidden=false;duelSound.music(false)}}});
let rz=0;addEventListener('resize',()=>{if(root.hidden||!M)return;clearTimeout(rz);rz=setTimeout(()=>{if(M){drag=null;layout();rivalTake([]);hud()}},120)});

/* ---------- Lobby ---------- */
const pick={level:0,size:48,art:-1,mode:'rank'};try{Object.assign(pick,JSON.parse(localStorage.getItem('duel-pick')||'{}'))}catch{}
if(!['rank','bot','friend'].includes(pick.mode))pick.mode='rank';
if(!GRID[pick.size])pick.size=48;if(!BOTS[pick.level])pick.level=0;if(!(pick.art<ART.length))pick.art=-1;
const keep=()=>{try{localStorage.setItem('duel-pick',JSON.stringify(pick))}catch{}};
function pickArt(not=-1){if(pick.art>=0)return pick.art;const l=ART.map((_,i)=>i).filter(i=>i!==not);return l[Math.random()*l.length|0]}
function note(t){const el=$('#duelNote');if(pick.mode==='friend')$('#duelFriend').append(el);else $('#duelSetup').after(el);el.textContent=t;el.hidden=!t}
function board(){const n=stats.w+stats.l;$('#duelRecord').textContent=n?`${stats.w} galibiyet, ${stats.l} yenilgi${stats.run>1?`, ${stats.run} maçlık seri`:''}`:'İlk maçın seni bekliyor'}
function lobby(){
  for(const b of document.querySelectorAll('#duelRivals button'))b.setAttribute('aria-pressed',+b.dataset.l===pick.level);
  for(const b of document.querySelectorAll('#duelModes button'))b.setAttribute('aria-pressed',b.dataset.mode===pick.mode);
  const fr=pick.mode==='friend',rk=pick.mode==='rank',room_=net&&!net.ranked?net:null;$('#duelRankBox').hidden=!rk;$('#duelBotBox').hidden=pick.mode!=='bot';$('#duelSetup').hidden=rk;$('#duelRecord').hidden=rk;
  const lock=!!host.gate?.();$('#duelGate').hidden=!lock;$('#duelFind').hidden=lock;$('.rNick').hidden=lock||!!host.fixed?.();$('#whoBox').hidden=!host.shared?.();
  for(const b of document.querySelectorAll('#duelSizes button'))b.setAttribute('aria-pressed',+b.dataset.n===pick.size);
  for(const b of document.querySelectorAll('#duelArts button'))b.setAttribute('aria-pressed',+b.dataset.a===pick.art);
  $('#duelFriend').hidden=!fr;const guest=room_&&!room_.isHost,go=$('#duelGo');
  $('#duelJoinRow').hidden=!!room_;$('#duelRoom').hidden=!room_;go.hidden=rk||(fr&&(!room_||guest));go.disabled=fr&&!room_?.peer;go.textContent=fr?(room_?.peer?'Maçı başlat':'Rakip bekleniyor'):'Kapış!';
  if(room_&&fr){$('#duelCode').textContent=room_.code;if(M===null||root.hidden)note(room_.isHost?(room_.peer?`${room_.nick||'Rakibin'} odada. Hazırsan başlat.`:'Bu kodu arkadaşına söyle. Katılınca burada görünecek.'):room_.full?'Bu odada zaten iki kişi var.':room_.peer?`${room_.nick||'Rakibin'} maçı başlatınca oyun açılacak.`:'Oda bekleniyor. Kodun doğru olduğundan emin ol.')}
}
$('#duelSide').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.mode){if(pick.mode==='friend'&&d.mode!=='friend')leave();pick.mode=d.mode;note('');if(d.mode==='rank')topList()}else if(d.l)pick.level=+d.l;else if(d.n)pick.size=+d.n;else if(d.a)pick.art=+d.a;else return;keep();lobby()});
$('#duelGo').onclick=()=>{duelSound.unlock();if(pick.mode==='friend')hostStart();else start({mode:'bot',level:pick.level,size:pick.size,art:pickArt(),seed:Math.random()*2**31|0})};
const nickIn=$('#duelNick');nickIn.value=nick;nickIn.oninput=()=>{nick=nickIn.value.trim().slice(0,14);try{localStorage.setItem('duel-nick',nick)}catch{}net?.presence(phone.plain({nick:nick||'Oyuncu'})).catch(()=>{});drawWho();clearTimeout(nickT);if(host.shared?.())nickT=setTimeout(()=>{if(!M){saveStats();publish()}},900)};
let nickT=0;
/* Players on one account: each has a name, a rank and a record. This device remembers whose turn it is. */
function drawWho(){const me=players.find(p=>p.k===who);if(me)me.n=nick;const row=$('#whoRow');row.textContent='';
  for(const p of players){const b=document.createElement('button');b.dataset.who=p.k;b.setAttribute('aria-pressed',p.k===who);b.textContent=p.n||'Oyuncu';row.append(b)}
  const add=document.createElement('button');add.id='whoAdd';add.textContent='+ Oyuncu ekle';add.hidden=players.length>=8;row.append(add)}
function choose(k,name){leave();who=k;nick=name;nickIn.value=name;try{localStorage.setItem('duel-who',k);localStorage.setItem('duel-nick',name)}catch{}crowd?.presence(phone.plain({who})).catch(()=>{});note('')}
$('#whoRow').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='whoAdd'){$('#whoNew').hidden=false;$('#whoName').value='';$('#whoName').focus();return}
  const p=players.find(p=>p.k===b.dataset.who);if(!p||p.k===who)return;choose(p.k,p.n);drawWho();await read();topList()};
$('#whoNew').onsubmit=e=>{e.preventDefault();const n=clean($('#whoName').value);if(!$('#whoName').value.trim()){$('#whoName').focus();return}
  if(players.some(p=>p.n.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr'))){note('Bu ad zaten var, listeden seç.');return}
  const k='p'+Math.random().toString(36).slice(2,9);choose(k,n);players.push({k,n});stats={...ZERO,best:{}};saveStats();$('#whoNew').hidden=true;drawWho();board();profile();topList()};
$('#duelHost').onclick=()=>{duelSound.unlock();connect(String(1000+Math.random()*9000|0),true)};
$('#duelJoin').onclick=()=>{duelSound.unlock();const c=$('#duelCodeIn').value.replace(/\D/g,'');if(c.length!==4){note('Arkadaşının 4 haneli kodunu yaz.');$('#duelCodeIn').focus();return}connect(c,false)};
$('#duelCodeIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#duelJoin').click()}});
$('#duelLeave').onclick=()=>{leave();note('');lobby()};
let reader=null;
async function read(){const me=copyKey();let d=null,l=null;try{d=await reader?.(docId())}catch{}try{l=JSON.parse(localStorage.getItem(copyKey()))}catch{}
    if(l&&(!d||(+l.updated||0)>(+d.updated||0)))d=l;if(M||me!==copyKey())return;d=d||{};const n=k=>Math.max(0,+d[k]||0);
    stats={w:n('w'),l:n('l'),run:n('run'),top:n('top'),best:d.best||{},lp:points(d.lp),rw:n('rw'),rl:n('rl'),rrun:n('rrun'),peak:n('peak'),pend:Math.min(0,+d.pend||0)};
    if(stats.pend&&!F){stats.lp=Math.max(0,stats.lp+stats.pend);stats.pend=0;stats.rl++;stats.rrun=0;saveStats();publish();note('Yarım bıraktığın dereceli maç yenilgi sayıldı.')}board();profile()}
return{
  setup(h){host=h;$('#duelArts').innerHTML='<button data-a="-1"><span class="rnd" aria-hidden="true">?</span><b>Rastgele</b></button>'+ART.map((a,i)=>`<button data-a="${i}"><img alt="" src="${typeof a[1]==='string'?`art/${a[1]}_t.webp`:h.thumbs[a[1]]}"><b>${a[0]}</b></button>`).join('');paintSound();board();profile();lobby()},
  // Called whenever the sign-in changes: rooms and the ranking belong to the account.
  online(){room=null;crowd=null;$('#duelLive').textContent='';if(host.name?.()&&(!nick||host.fixed?.())){nick=clean(host.name());nickIn.value=nick}lobby();setTimeout(()=>{topList();if(document.body.dataset.side==='duel'&&pick.mode==='rank')lounge()},300)},
  // Everyone who plays on this account, taken from the same list as the saved puzzles.
  players(list){if(!host.shared?.())return;const l=list.filter(d=>d?.kind==='duel').map(d=>({k:d.id==='duel'?'':String(d.id).slice(5),n:String(d.n||'').slice(0,14)}));
    if(!l.some(p=>!p.k))l.push({k:'',n:who?'':nick});if(!l.some(p=>p.k===who)){if(who&&nick)l.push({k:who,n:nick});else who=''}
    players=l.sort((a,b)=>a.k<b.k?-1:1);const me=players.find(p=>p.k===who);if(me.n){nick=me.n;nickIn.value=nick}drawWho();lobby()},
  async load(get){reader=get;await read()},
  get M(){return M},get L(){return L},get net(){return net},get stats(){return stats},get who(){return who},get F(){return F},place,start,target,home,iceMe,cut
};
})();
