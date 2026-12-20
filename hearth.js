'use strict';
const hearth=(()=>{
  const room=document.querySelector('#game'),button=document.querySelector('#soundBtn');
  const flame=document.querySelector('#firelight'),ctx=flame.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let audio,master,noise,active=false,enabled=true,timer,frame,last=0;
  try{enabled=localStorage.getItem('cabin-sound')!=='off'}catch{}
  function showState(){
    const on=wanted()&&(playing||(usingFallback&&audio?.state==='running'));
    button.setAttribute('aria-pressed',!!on);
    button.setAttribute('aria-label',on?'Şömine ve parça seslerini kapat':'Şömine ve parça seslerini aç');
    button.querySelector('path:last-child').setAttribute('d',on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6');
  }
  // Filter a shared noise buffer into a low fire bed and short wooden transients.
  function voice(freq,volume,seconds=0,delay=0,kind='bandpass'){
    if(!audio||!enabled||!active||document.hidden)return;
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noise;src.loop=true;filter.type=kind;filter.frequency.value=freq;
    filter.Q.value=kind==='lowpass' ? .55:1.6;
    src.connect(filter).connect(gain).connect(master);
    const t=audio.currentTime+delay;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+(seconds ? .002:.7));
    src.start(t,Math.random()*noise.duration);
    if(seconds){gain.gain.exponentialRampToValueAtTime(.0001,t+seconds);src.stop(t+seconds+.01)}
  }
  function resonance(f,vol,time,delay=0){
    if(!audio||!enabled||!active||document.hidden)return;
    const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
    osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*.78,t+time);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(vol,t+.002);
    g.gain.exponentialRampToValueAtTime(.00001,t+time);
    osc.connect(g).connect(master);osc.start(t);osc.stop(t+time);
  }
  function crackle(){
    if(!active||!enabled||document.hidden)return;
    const r=Math.random,burst=r()<.29,size=r()**3;
    for(let i=0;i<(burst?6:2);i++){
      const delay=r()**2*.32,level=(.14+.35*size)*(.3+r());
      voice(1700+4100*r(),level,.012+r()*.037,delay);
      voice(530+1450*r(),level*.77,.038+r()*.09,delay+.004);
    }
    if(size>.62){
      resonance(150+r()*95,.045,.096);
      voice(390+r()*354,.23,.18);
    }
    timer=setTimeout(crackle,95+r()**2*490);
  }
  const bed=new Audio('art/fire.mp3');
  bed.loop=true;
  bed.preload='auto';
  bed.volume=.93;
  let playing=false,attempt=0,usingFallback=false;
  const wanted=()=>active&&enabled&&!document.hidden;
  function feedback(text){
    const note=document.querySelector('#toast');
    note.textContent=text;note.hidden=false;
    clearTimeout(feedback.timer);
    feedback.timer=setTimeout(()=>{if(note.textContent===text)note.hidden=true},2300);
  }
  function effects(){
    try{
      if(!audio||audio.state==='closed'){
        audio=new (window.AudioContext||window.webkitAudioContext)();
        master=audio.createGain();master.gain.value=.8;master.connect(audio.destination);
        noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        audio.onstatechange=showState;
      }
      if(audio.state!=='running')audio.resume().catch(()=>{});
    }catch{}
  }
  function sync(manual=false){
    const id=++attempt;
    clearTimeout(timer);
    if(!wanted()){
      playing=false;usingFallback=false;
      bed.pause();
      if(audio)audio.suspend().catch(()=>{});
      showState();return;
    }
    // Start media directly in the tap handler, independently of Web Audio effects.
    const result=bed.play();
    effects();
    Promise.resolve(result).then(()=>{
      if(id!==attempt||!wanted())return;
      playing=!bed.paused;usingFallback=false;
      showState();
      if(manual&&playing)feedback('Şömine sesi açık');
    }).catch(()=>{
      if(id!==attempt||!wanted())return;
      playing=false;
      if(audio?.state==='running'){
        usingFallback=true;crackle();showState();
      }else{
        showState();feedback('Ses için hoparlöre dokun');
      }
    });
  }
  bed.addEventListener('playing',()=>{
    if(!wanted()){bed.pause();return}
    playing=true;usingFallback=false;clearTimeout(timer);showState();
  });
  bed.addEventListener('pause',()=>{playing=false;showState()});
  button.onclick=()=>{
    enabled=button.getAttribute('aria-pressed')!=='true';
    try{localStorage.setItem('cabin-sound',enabled?'on':'off')}catch{}
    sync(true);
    if(!enabled)feedback('Ses kapalı');
  };
  room.addEventListener('pointerdown',e=>{
    if(button.contains(e.target)||!wanted())return;
    if(bed.paused&&!usingFallback)sync();
    else if(audio&&audio.state!=='running')effects();
  },true);
  function sound(action){
    if(action==='pick')voice(990,.15,.085);
    if(action==='slide')voice(920+Math.random()*300,.023,.135);
    if(action==='drop'){resonance(168,.14,.09);voice(530,.26,.11)};
    if(action==='snap'){resonance(288,.12,.074);voice(2040,.24,.046);voice(640,.33,.076,.018);resonance(171,.08,.09,.018)}
  }
  // A shared draft bends the upper plume. Small vortices travel from the logs to the tips.
  const fire=document.createElement('canvas'),w=fire.width=384,h=fire.height=128;
  const fx=fire.getContext('2d'),pixels=fx.createImageData(w,h);
  const wood=document.querySelector('#wood');
  const lut=Float32Array.from({length:65536},()=>Math.random()*2-1);
  function field(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
    let u=x-i,v=y-j;
    u*=u*(3-2*u);v*=v*(3-2*v);
    return (lut[c+a]*(1-u)+lut[c+b]*u)*(1-v)+(lut[d+a]*(1-u)+lut[d+b]*u)*v;
  }
  const clamp=x=>x<0?0:x>1?1:x;
  const roots=[.24,.31,.352,.415,.46,.502,.547,.593,.637,.696,.755];
  const lengths=[.29,.4,.61,.36,.77,.52,.68,.39,.56,.43,.23];
  const heights=new Float32Array(w),base=new Float32Array(w);
  const palette=new Uint8ClampedArray(256*4);
  for(let k=0;k<256;k++){
    const v=k/255;
    palette.set([255,55+230*v**.75,5+202*v**2.7,255*clamp(v*3.7)],4*k);
  }
  for(let x=0;x<w;x++)base[x]=.774+.036*Math.cos(x*.074)+.017*Math.sin(x*.14);
  const sparks=Array.from({length:19},()=>({birth:-100,life:1}));
  function burn(time){
    const data=pixels.data;
    heights.fill(0);
    for(let i=0;i<roots.length;i++){
      const strength=lengths[i]*(.86+.38*field(i*7.7,time*3.1)+.19*field(i*13.6,time*7.8));
      const center=w*(roots[i]+.007*Math.sin(time*4+i));
      const radius=8+lengths[i]*17;
      for(let x=Math.floor(center-radius);x<=center+radius;x++){
        const q=(x-center)/radius;
        heights[x]=Math.max(heights[x],strength*(1-Math.abs(q)));
      }
    }
    data.fill(0);
    for(let y=5;y<h*.84;y++){
      const rise=Math.max(0,.78-y/h),past=time-rise*.39;
      const draft=36*Math.sin(past*2.65)+11*Math.sin(past*4.31+.65)+10*field(3,past*1.7);
      const lift=y*.035+time*4.1;
      for(let x=40;x<w-40;x++){
        const dy=base[x]-y/h;
        if(dy<-.045)continue;
        const curl=field(x*.032,lift);
        const fine=field(x*.073+curl,y*.072+time*7.1);
        const u=x-rise*(draft+25*curl+9*fine);
        const j=Math.floor(u);
        const hot=heights[j]+(heights[j+1]-heights[j])*(u-j);
        if(!(hot>0))continue;
        const heat=hot-dy+.135*curl+.08*fine+.045*field(x*.15,y*.14+time*11);
        const v=clamp(heat*1.45)*clamp((dy+.045)*23)*clamp((y-5)*.08);
        if(v<=0)continue;
        const p=(y*w+x)*4,k=(v*255|0)*4;
        data[p]=255;data[p+1]=palette[k+1];data[p+2]=palette[k+2];data[p+3]=palette[k+3];
      }
    }
    fx.putImageData(pixels,0,0);
  }
  function flicker(t){
    if(!active||document.hidden)return;
    if(!reduced.matches)frame=requestAnimationFrame(flicker);
    if(t-last<30&&!reduced.matches)return;
    last=t;
    const time=t*.001;
    const intensity=.61+.14*field(time*2,5)+.09*field(time*8,12);
    wood.style.setProperty('--glow',intensity);
    const rect=flame.getBoundingClientRect();
    if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)return;
    burn(time);
    ctx.setTransform(flame.width/w,0,0,flame.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    // Dim the photographed flame tips, leaving the logs and ember bed visible.
    ctx.globalCompositeOperation='source-over';
    const mask=ctx.createLinearGradient(0,0,0,h);
    mask.addColorStop(0,'#140e0800');mask.addColorStop(.38,'#160d08ed');
    mask.addColorStop(.57,'#210e06e8');mask.addColorStop(.79,'#30120000');
    ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='screen';
    const light=ctx.createRadialGradient(192,97,6,192,97,161);
    light.addColorStop(0,'rgba(255,96,10,'+intensity+')');
    light.addColorStop(.65,'rgba(238,61,4,.12)');light.addColorStop(1,'transparent');
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    ctx.drawImage(fire,0,0);
    for(const s of sparks){
      if(time>s.birth+s.life){
        s.birth=time+Math.random()*2.8;s.life=.45+Math.random()*.7;
        s.x=103+Math.random()*179;s.speed=47+Math.random()*64;s.phase=Math.random()*6.28;
      }
      const age=time-s.birth;
      if(age<0)continue;
      const f=age/s.life;
      const x=s.x+f*(14*Math.sin(time*2.65)+6*Math.sin(time*9+s.phase));
      ctx.fillStyle='rgba(255,194,83,'+(1-f)+')';ctx.fillRect(x,99-age*s.speed,1,1.3+f*2);
    }
  }
  function update(){sync();cancelAnimationFrame(frame);flicker(performance.now())}
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener?.('change',update);
  // Unlock audio inside the initiating tap even when a saved game loads asynchronously.
  document.addEventListener('click',e=>{if(e.target.closest('#startBtn,[data-open]')){active=true;sync()}},true);
  new MutationObserver(()=>{active=!room.hidden;update()}).observe(room,{attributes:true,attributeFilter:['hidden']});
  return {sound,reduced};
})();
