'use strict';
// The hands-on part of opening a puzzle: lift the lid, take out the bag, tear it, pour the pieces.
// The game passes ready-made piece sprites and where each one should land. This file knows nothing about the rules.
const ritual=(()=>{
  const root=document.querySelector('#ritual'),cvs=document.querySelector('#ritualCv'),x=cvs.getContext('2d');
  const hint=document.querySelector('#ritualHint'),skip=document.querySelector('#ritualSkip');
  const film=new Image();film.src='art/bag.webp';
  const PI2=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>1-(1-t)**3,smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
  let job=null,frame=0,w=0,h=0,dpr=1;

  function size(){
    dpr=Math.min(2,devicePixelRatio||1);w=innerWidth;h=innerHeight;
    cvs.width=Math.round(w*dpr);cvs.height=Math.round(h*dpr);
  }
  // Grey-brown board, the colour of the inside of a real puzzle box.
  const board=(()=>{const c=document.createElement('canvas');c.width=c.height=160;const p=c.getContext('2d');
    p.fillStyle='#b5a48c';p.fillRect(0,0,160,160);
    for(let i=0;i<2600;i++){const l=Math.random();p.fillStyle=l<.5?`rgba(80,62,44,${.05+.12*Math.random()})`:`rgba(240,228,206,${.05+.14*Math.random()})`;p.fillRect(Math.random()*160,Math.random()*160,1+Math.random()*2.6,.8)}
    return c})();
  const rr=(c,X,Y,W,H,r)=>{c.beginPath();c.roundRect?c.roundRect(X,Y,W,H,r):c.rect(X,Y,W,H)};
  function shadow(c,blur,dy,a){c.shadowColor=`rgba(35,18,8,${a})`;c.shadowBlur=blur*dpr;c.shadowOffsetY=dy*dpr}
  const noShadow=c=>{c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetY=0};

  // ---- the box -------------------------------------------------------------
  function boxSize(){
    const W=Math.min(w*.8,h*.62*1.42,620);return{W,H:W/1.42,D:W*.115};
  }
  // The printed lid is painted once and then only moved.
  function paintLid(o){
    const {W,H,D}=boxSize(),k=dpr,c=document.createElement('canvas');c.width=Math.ceil(W*k);c.height=Math.ceil((H+D)*k);
    const p=c.getContext('2d');p.scale(k,k);p.imageSmoothingQuality='high';
    rr(p,0,0,W,H+D,W*.012);p.clip();
    const iw=o.cover.naturalWidth||o.cover.width,ih=o.cover.naturalHeight||o.cover.height,s=Math.max(W/iw,H/ih);
    p.drawImage(o.cover,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);
    // front side of the lid, seen at an angle: the picture wraps round it
    p.save();p.beginPath();p.rect(0,H,W,D);p.clip();
    p.drawImage(o.cover,(W-iw*s)/2,H-ih*s*.16,iw*s,ih*s);p.fillStyle='#1c100a73';p.fillRect(0,H,W,D);
    p.fillStyle='#fff6e6';p.font=`600 ${D*.4}px Georgia,serif`;p.textBaseline='middle';p.fillText(o.title,W*.035,H+D*.54);
    p.textAlign='right';p.fillText(o.count+' parça',W*.965,H+D*.54);p.textAlign='left';p.restore();
    // printed label, as on a shop box
    const bh=H*.17,bw=W*.36;p.fillStyle='#f6ecd9f2';p.fillRect(0,H*.07,bw,bh);
    p.fillStyle='#35432c';p.fillRect(bw,H*.07,W*.012,bh);
    p.fillStyle='#2e3028';p.font=`400 ${bh*.30}px Georgia,serif`;p.fillText(o.title,W*.03,H*.07+bh*.33,bw*.86);
    p.font=`600 ${bh*.34}px system-ui,sans-serif`;p.fillText(o.count+' parça',W*.03,H*.07+bh*.72,bw*.86);
    // light from the fire side, edge wear, the fold between top and side
    let g=p.createLinearGradient(0,0,W*.5,H);g.addColorStop(0,'#fff4dd4a');g.addColorStop(.4,'#ffffff00');g.addColorStop(1,'#1a0c0638');p.fillStyle=g;p.fillRect(0,0,W,H);
    g=p.createLinearGradient(0,H-2,0,H+D*.3);g.addColorStop(0,'#fff8e8b0');g.addColorStop(.12,'#fff8e830');g.addColorStop(1,'#00000000');p.fillStyle=g;p.fillRect(0,H-1.5,W,D*.3);
    p.strokeStyle='#fffaf05c';p.lineWidth=1.4;rr(p,.7,.7,W-1.4,H+D-1.4,W*.012);p.stroke();
    return c;
  }
  function drawTray(o,a){            // open lower half of the box with the bags inside
    const {W,H,D}=boxSize(),X=(w-W)/2,Y=h*.53-(H+D)/2+a.y,t=W*.016;
    x.save();x.globalAlpha=a.alpha;shadow(x,34,20,.5);x.fillStyle='#8d7c65';rr(x,X+3,Y+3,W-6,H+D*.86,6);x.fill();noShadow(x);
    x.fillStyle=x.createPattern(board,'repeat');x.fillRect(X+3,Y+H,W-6,D*.86);x.fillStyle='#2a180c3d';x.fillRect(X+3,Y+H,W-6,D*.86);
    x.fillStyle='#d9ccb6';x.fillRect(X+3,Y+3,W-6,H-3);
    x.save();x.beginPath();x.rect(X+3+t,Y+3+t,W-6-2*t,H-3-2*t);x.clip();x.fillStyle=x.createPattern(board,'repeat');x.fillRect(X,Y,W,H);
    const g=x.createLinearGradient(0,Y,0,Y+H*.5);g.addColorStop(0,'#1c0f07b0');g.addColorStop(.35,'#1c0f0747');g.addColorStop(1,'#1c0f0714');x.fillStyle=g;x.fillRect(X,Y,W,H);
    const n=Math.min(o.bags,6);
    for(let k=n-1;k>=0;k--){
      if(k===0&&a.first===0)continue;
      const bh=H*.92,bw=bh*.8,span=W-bw*1.06,cx=X+bw*.53+(n===1?span/2:span*k/(n-1)),cy=Y+H*.5+(k%2?H*.02:-H*.015);
      drawBag(o,cx,cy,bw,bh,(k%2?.07:-.05)*(1+k*.2),0,k+1,k>2);
    }
    x.restore();x.restore();
  }

  // ---- the bag -------------------------------------------------------------
  const TEAR=.135;                  // the tear line, as a share of the bag's height
  function heap(o){                 // the pieces lying inside the bag, painted once
    if(o.heap)return o.heap;
    const W=560,H=Math.round(W*1.18),c=document.createElement('canvas');c.width=W;c.height=H;const p=c.getContext('2d');p.imageSmoothingQuality='high';
    const list=o.sprites.length?o.sprites:[],n=Math.max(150,list.length),r=W*(o.count<=100?.21:.155);
    p.save();rr(p,W*.055,H*.24,W*.89,H*.70,W*.10);p.clip();p.fillStyle='#6d5946';p.fillRect(0,0,W,H);
    for(let k=0;k<n&&list.length;k++){
      const s=list[(k*7+3)%list.length],u=Math.random(),v=Math.sqrt(Math.random());
      p.save();p.translate(W*(.07+.86*u),H*(.30+.62*v));p.rotate(Math.random()*PI2);p.shadowColor='#1c0d05a0';p.shadowBlur=9;p.shadowOffsetY=4;p.drawImage(s.img,-r/2,-r/2,r,r);p.restore();
    }
    let g=p.createLinearGradient(0,H*.22,0,H*.95);g.addColorStop(0,'#fff3dc30');g.addColorStop(.5,'#00000000');g.addColorStop(1,'#1c0d0560');p.fillStyle=g;p.fillRect(0,0,W,H);p.restore();
    // soften the top of the heap
    p.globalCompositeOperation='destination-in';g=p.createLinearGradient(0,H*.22,0,H*.33);g.addColorStop(0,'transparent');g.addColorStop(1,'#000');p.fillStyle=g;p.fillRect(0,0,W,H);
    return o.heap=c;
  }
  const zig=Array.from({length:41},(_,i)=>(i%2?1:-1)*(.004+.007*Math.random()));
  function seam(c,bw,bh,from,to){for(let i=0;i<=40;i++){const u=from+(to-from)*i/40;c.lineTo((u-.5)*bw,(TEAR-.5+zig[Math.round(u*40)])*bh)}}
  function drawBag(o,cx,cy,bw,bh,rot,torn,no,plain){
    const hp=heap(o),empty=o.pour||0;
    x.save();x.translate(cx,cy);x.rotate(rot);
    if(!plain){x.save();shadow(x,26,16,.42);x.fillStyle='#5b48361f';rr(x,-bw*.45,-bh*.44,bw*.9,bh*.88,bw*.06);x.fill();x.restore()}
    // body
    x.save();x.beginPath();x.moveTo(-bw/2,bh/2);if(torn>0){seam(x,bw,bh,0,1)}else{x.lineTo(-bw/2,-bh/2);x.lineTo(bw/2,-bh/2)}x.lineTo(bw/2,bh/2);x.closePath();x.clip();
    x.fillStyle='#fff8ec14';x.fillRect(-bw*.46,-bh*.46,bw*.92,bh*.92);
    if(empty<1){x.save();x.beginPath();x.rect(-bw/2,-bh/2,bw,bh*(1-empty));x.clip();x.globalAlpha*=1;x.drawImage(hp,-bw/2,-bh/2+bh*.0,bw,bh);x.restore()}
    if(film.naturalWidth)x.drawImage(film,-bw/2,-bh/2,bw,bh);
    x.restore();
    // the strip above the tear line curls up and away as it comes off
    if(torn>0&&torn<1.6){
      x.save();const t=clamp(torn);
      if(t<1){x.save();x.beginPath();x.moveTo((t-.5)*bw,-bh/2);seam(x,bw,bh,t,1);x.lineTo(bw/2,-bh/2);x.closePath();x.clip();if(film.naturalWidth)x.drawImage(film,-bw/2,-bh/2,bw,bh);x.restore()}
      const off=clamp((torn-1)/.6);x.globalAlpha*=1-off;x.translate((t-.5)*bw,(TEAR-.5)*bh);x.rotate(-.42*t-off*.9);x.translate(-(t-.5)*bw,-(TEAR-.5)*bh-bh*(.03*t+.25*off));
      x.beginPath();x.moveTo(-bw/2,-bh/2);seam(x,bw,bh,0,t);x.lineTo((t-.5)*bw,-bh/2);x.closePath();x.clip();if(film.naturalWidth)x.drawImage(film,-bw/2,-bh/2,bw,bh);x.restore();
    }
    if(torn<=0&&!plain){
      // dashed tear guide and the sticker with the bag number
      x.setLineDash([bw*.018,bw*.014]);x.strokeStyle='#fff9ecb8';x.lineWidth=1.3;x.beginPath();x.moveTo(-bw*.45,(TEAR-.5)*bh);x.lineTo(bw*.45,(TEAR-.5)*bh);x.stroke();x.setLineDash([]);
    }
    if(!plain){
      const r=bw*.13;x.save();x.translate(bw*.25,bh*.27);x.rotate(-.12);shadow(x,5,2,.35);x.fillStyle='#f7efdf';x.beginPath();x.arc(0,0,r,0,PI2);x.fill();noShadow(x);
      x.strokeStyle='#35432c';x.lineWidth=r*.06;x.beginPath();x.arc(0,0,r*.86,0,PI2);x.stroke();
      x.fillStyle='#35432c';x.textAlign='center';x.textBaseline='middle';x.font=`600 ${r*.27}px system-ui,sans-serif`;x.fillText('TORBA',0,-r*.38);x.font=`400 ${r*.82}px Georgia,serif`;x.fillText(no,0,r*.22);x.restore();
    }
    x.restore();
  }

  // ---- pouring -------------------------------------------------------------
  function planPour(o,now){
    const b=o.bag,mx=b.x,my=b.y;
    o.fall=o.sprites.map((s,k)=>{
      const order=Math.random();
      return{s,t0:now+120+order*(o.sprites.length>40?1250:800),d:430+Math.random()*260,x0:mx+(Math.random()-.5)*b.w*.62,y0:my+(Math.random()-.3)*b.h*.16,
        spin:(Math.random()-.5)*7,lift:.7+Math.random()*.9,hop:.12+Math.random()*.16,hit:false};
    });
    o.pourStart=now;o.pourEnd=Math.max(...o.fall.map(f=>f.t0+f.d*1.45),now+400);
  }
  let lastTick=0;
  function drawFall(o,now){
    for(const f of o.fall){
      if(now<f.t0)continue;
      const u=(now-f.t0)/f.d,s=f.s,t=clamp(u);
      // first a drop with gravity, then one small bounce
      let z=t<1?f.lift*(1-t*t):0;if(u>1&&u<1.45){const q=(u-1)/.45;z=f.hop*4*q*(1-q)}
      const e=t<1?t*(1.6-.6*t):1,X=mix(f.x0,s.x,e),Y=mix(f.y0,s.y,e),r=s.size*(1+.55*z),a=u<1?f.spin*(1-t):0;
      if(!f.hit&&u>=1){f.hit=true;if(now-lastTick>28){lastTick=now;o.sound('land')}}
      x.save();x.translate(X,Y);
      x.save();x.globalAlpha=.34*clamp(1-z*.6);x.translate(z*r*.12,z*r*.55+r*.03);x.rotate(a);x.drawImage(s.dark||s.img,-r/2,-r/2,r,r);x.restore();
      x.rotate(a);x.drawImage(s.img,-r/2,-r/2,r,r);x.restore();
    }
  }
  function silhouettes(list){for(const s of list){const c=document.createElement('canvas');c.width=c.height=40;const p=c.getContext('2d');p.drawImage(s.img,0,0,40,40);p.globalCompositeOperation='source-in';p.fillStyle='#24120a';p.fillRect(0,0,40,40);s.dark=c}}

  // ---- the scene -----------------------------------------------------------
  function loop(now){
    frame=0;const o=job;if(!o)return;
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);x.imageSmoothingQuality='high';
    const age=now-o.t;
    if(o.step==='box'||o.step==='open'){
      const {W,H,D}=boxSize(),X=(w-W)/2,Y=h*.53-(H+D)/2,inn=o.step==='box'?ease(clamp(age/520)):1;
      let p=o.step==='box'?o.pull:1;if(o.step==='open')p=mix(o.pull,1,smooth(clamp(age/620)));
      if(p>.02||o.step==='open')drawTray(o,{y:0,alpha:1});
      // the lid rises toward the viewer, then travels up and out of sight
      const rise=clamp(p*2.2),go=smooth(clamp((p-.28)/.72));
      x.save();x.globalAlpha=inn*(1-clamp((go-.86)/.14));x.translate(w/2,h*.53+(1-inn)*40-go*(h*.62+H*.6));x.rotate(-.05*go);const k=1+.09*rise+.16*go;x.scale(k,k);
      shadow(x,22+50*rise,14+58*rise,.5-.18*rise);x.drawImage(o.lid,-W/2,-(H+D)/2,W,H+D);x.restore();
      if(o.step==='open'&&age>640){step('take');}
    }
    if(o.step==='take'){            // the bag comes out of the box, the box slides away
      const t=smooth(clamp(age/620));drawTray(o,{y:t*h*.9,alpha:1-t*t,first:0});
      const f=bagHome(),s=boxSize(),bh=s.H*.92;o.bag={x:mix((w-s.W)/2+bh*.8*.53+(Math.min(o.bags,6)===1?(s.W-bh*.8*1.06)/2:0),f.x,t),y:mix(h*.53-(s.H+s.D)/2+s.H*.5,f.y,t),w:mix(bh*.8,f.w,t),h:mix(bh,f.h,t)};
      drawBag(o,o.bag.x,o.bag.y,o.bag.w,o.bag.h,-.05*(1-t),0,o.no);
      if(t>=1)step('bag');
    }
    if(o.step==='bag'){
      const f=bagHome(),t=o.fromBox?1:ease(clamp(age/420));o.bag={...f,y:f.y+(1-t)*h*.5};
      const idle=o.torn>0?0:Math.sin(now*.0016)*.008;drawBag(o,o.bag.x,o.bag.y,o.bag.w,o.bag.h,idle,o.torn,o.no);
    }
    if(o.step==='pour'){
      const t=clamp(age/360),out=smooth(clamp((now-o.pourEnd+520)/420)),f=o.bag;
      o.pour=clamp((now-o.pourStart-60)/((o.sprites.length>40?1250:800)+150));
      drawFall(o,now);
      // the bag tips over, mouth down, shakes and is taken away
      x.save();x.globalAlpha=1-out;const shake=t>=1&&o.pour<1?Math.sin(now*.045)*5:0;
      drawBag(o,f.x+shake,f.y-f.h*.62*smooth(t)-out*h*.3,f.w*.8,f.h*.8,Math.PI*smooth(t)*.94,2,o.no);x.restore();
      if(now>o.pourEnd+60)return finish();
    }
    run();
  }
  const run=()=>{if(!frame)frame=requestAnimationFrame(loop)};
  function bagHome(){const bh=Math.min(h*.58,w*.98,560);return{x:w/2,y:h*.5,w:bh*.82,h:bh}}
  function step(name){
    const o=job;o.step=name;o.t=performance.now();
    if(name==='bag'){hint.textContent='Torbayı açmak için kesik çizgi boyunca kaydır';hint.hidden=false}
    if(name==='take'){o.fromBox=true;hint.hidden=true;o.sound('rustle')}
    if(name==='open'){hint.hidden=true;o.sound('lid')}
    if(name==='pour'){hint.hidden=true;planPour(o,o.t+300);o.sound('pour')}
  }
  function finish(){
    const o=job;job=null;cancelAnimationFrame(frame);frame=0;if(!o)return;
    o.done();
    // the real pieces are now on the table: fade the flying ones out over them
    root.classList.add('leaving');setTimeout(()=>{if(!job){root.hidden=true;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cvs.width,cvs.height)}root.classList.remove('leaving')},180);
  }
  // One finger does everything: push the lid up, or run along the dashed line.
  let hand=null;
  root.addEventListener('pointerdown',e=>{if(!job||e.target===skip)return;hand={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};try{root.setPointerCapture(e.pointerId)}catch{}});
  root.addEventListener('pointermove',e=>{
    const o=job;if(!o||hand?.id!==e.pointerId)return;
    const dx=e.clientX-hand.x,dy=e.clientY-hand.y;hand.moved=Math.max(hand.moved,Math.hypot(dx,dy));
    if(o.step==='box'){const p=clamp(-dy/(h*.42),0,1);if(p>.03&&o.pull<=.03)o.sound('rub');o.pull=p;if(p>.5)step('open')}
    if(o.step==='bag'&&o.torn<1){
      const u=clamp((e.clientX-o.bag.x)/o.bag.w+.5);
      if(hand.last===undefined)hand.last=u;
      const d=Math.abs(u-hand.last);hand.last=u;
      if(d>0&&hand.moved>6){o.torn=Math.min(1,o.torn+d*1.12);o.ticks=(o.ticks||0)+d;if(o.ticks>.035){o.ticks=0;o.sound('tear')}}
      if(o.torn>=1)tearDone();
    }
  });
  function tearDone(){const o=job;o.torn=1;const t0=performance.now();(function off(){if(job!==o||o.step!=='bag')return;o.torn=1+.6*clamp((performance.now()-t0)/260);if(o.torn>=1.6)step('pour');else requestAnimationFrame(off)})()}
  const release=e=>{
    const o=job;if(hand?.id!==e.pointerId)return;const tap=hand.moved<8;hand=null;if(!o)return;
    if(o.step==='box'){if(tap||o.pull>.22)step('open');else{const from=o.pull,t0=performance.now();(function back(){if(job!==o||o.step!=='box'||hand)return;const t=clamp((performance.now()-t0)/180);o.pull=from*(1-t);if(t<1)requestAnimationFrame(back)})()}}
    else if(o.step==='bag'&&o.torn<1&&(tap||o.torn>.55)){   // a tap, or most of the way, finishes the tear
      const from=o.torn,t0=performance.now();let last=0;(function rip(){if(job!==o||o.step!=='bag'||o.torn>=1)return;const n=performance.now();o.torn=Math.min(1,from+(n-t0)/420);if(n-last>38){last=n;o.sound('tear')}if(o.torn>=1)tearDone();else requestAnimationFrame(rip)})();
    }
  };
  root.addEventListener('pointerup',release);root.addEventListener('pointercancel',release);
  skip.onclick=()=>finish();
  addEventListener('resize',()=>{if(!job)return;size();if(job.lid)job.lid=paintLid(job);if(job.step==='pour')finish()});

  // o: {cover,title,count,bags,no,box,sprites:[{img,x,y,size}],sound,done}
  function start(o){
    size();silhouettes(o.sprites);root.classList.remove('leaving');root.hidden=false;
    job={pull:0,torn:0,...o};
    if(o.box){job.lid=paintLid(o);job.step='box';hint.textContent='Kapağı kaldırmak için yukarı kaydır';hint.hidden=false;job.t=performance.now()}
    else step('bag');
    run();
  }
  function stop(){job=null;cancelAnimationFrame(frame);frame=0;root.hidden=true}
  return{start,stop,board,get busy(){return !!job}};
})();
