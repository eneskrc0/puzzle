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
    const r=Math.random;
    if(action==='flip'){voice(1300,.12,.05);voice(620,.2,.06,.13);resonance(210,.05,.05,.14)}
    if(action==='turn'){voice(1500+r()*500,.09,.045);voice(760,.09,.04,.05)}
    if(action==='sweep')for(let i=0;i<16;i++)voice(700+r()*1500,.05+r()*.07,.05+r()*.05,i*.026+r()*.02);
    if(action==='rub')voice(520,.07,.28);
    if(action==='lid'){voice(380,.22,.42);voice(1100,.05,.4);resonance(92,.13,.2,.05)}
    if(action==='rustle')for(let i=0;i<22;i++)voice(2600+r()*4200,.03+r()*.09,.018+r()*.05,r()*.62);
    if(action==='tear'){voice(2300+r()*2600,.17,.055);voice(5200,.09,.03,.012)}
    if(action==='pour'){for(let i=0;i<14;i++)voice(2800+r()*3600,.03+r()*.05,.03,r()*.5);voice(1500,.05,1.1,.3)}
    if(action==='land'){voice(560+r()*1300,.07+r()*.11,.022+r()*.03);resonance(190+r()*170,.035+r()*.04,.045)}
    if(action==='shine')[392,523.25,659.25,784].forEach((f,i)=>resonance(f,.035,1.1,.13*i));
    if(action==='nail')for(const t of [.05,.42,.78]){resonance(1650,.05,.05,t);voice(2100,.25,.03,t);resonance(150,.14,.09,t)}
    if(action==='slide')voice(920+Math.random()*300,.023,.135);
    if(action==='drop'){resonance(168,.14,.09);voice(530,.26,.11)};
    if(action==='snap'){resonance(288,.12,.074);voice(2040,.24,.046);voice(640,.33,.076,.018);resonance(171,.08,.09,.018)}
  }
  // The flames are a recorded 3D gas simulation (tools/fire.c): 96 frames at 24 per second, looping without a jump.
  const sheet=new Image(),FW=480,FH=144,FCOLS=8,FRAMES=96;let sheetReady=false;
  function loadFire(){
    if(sheet.src)return;
    sheet.src='art/fire.webp';
    sheet.decode().then(()=>{sheetReady=true;last=0;if(reduced.matches)flicker(performance.now())}).catch(()=>{sheet.onload=()=>{sheetReady=true}});
  }
  const w=FW,h=FH;
  const wood=document.querySelector('#wood');
  const lut=Float32Array.from({length:512},()=>Math.random()*2-1);
  function field(x,k){
    const i=Math.floor(x),u=x-i,e=u*u*(3-2*u);
    return lut[(i+k*37)&511]*(1-e)+lut[(i+1+k*37)&511]*e;
  }
  const sparks=Array.from({length:14},()=>({birth:-100,life:1}));
  function flicker(t){
    if(!active||document.hidden)return;
    if(!reduced.matches)frame=requestAnimationFrame(flicker);
    if(t-last<40&&!reduced.matches)return;
    last=t;
    const time=t*.001;
    const intensity=.61+.14*field(time*2,5)+.09*field(time*8,12);
    wood.style.opacity=intensity;
    const rect=flame.getBoundingClientRect();
    if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)return;
    ctx.setTransform(flame.width/w,0,0,flame.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='source-over';
    // Firelight on the bricks and glowing coals.
    let light=ctx.createRadialGradient(w/2,h*.74,8,w/2,h*.74,w*.46);
    light.addColorStop(0,'rgba(255,120,34,'+intensity*.42+')');
    light.addColorStop(.5,'rgba(240,88,20,'+intensity*.17+')');light.addColorStop(1,'rgba(230,70,10,0)');
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    if(sheetReady){
      const f=Math.floor(time*24)%FRAMES;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(sheet,(f%FCOLS)*FW,Math.floor(f/FCOLS)*FH,FW,FH,0,0,w,h);
    }
    if(reduced.matches)return;
    ctx.globalCompositeOperation='lighter';
    for(const s of sparks){
      if(time>s.birth+s.life){
        s.birth=time+Math.random()*4;s.life=.6+Math.random()*.9;
        s.x=165+Math.random()*150;s.speed=52+Math.random()*60;s.phase=Math.random()*6.28;
      }
      const age=time-s.birth;
      if(age<0)continue;
      const f=age/s.life,x=s.x+f*(12*Math.sin(time*1.9+s.phase)+5*Math.sin(time*7+s.phase));
      ctx.fillStyle='rgba(255,'+(190-90*f|0)+',80,'+(1-f)*.9+')';
      ctx.beginPath();ctx.arc(x,104-age*s.speed,.75-.35*f,0,6.29);ctx.fill();
    }
  }
  function update(){sync();cancelAnimationFrame(frame);flicker(performance.now())}
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener?.('change',update);
  // Unlock audio inside the initiating tap even when a saved game loads asynchronously.
  document.addEventListener('click',e=>{if(e.target.closest('#startBtn,[data-open]')){active=true;sync()}},true);
  new MutationObserver(()=>{active=!room.hidden;if(active)loadFire();update()}).observe(room,{attributes:true,attributeFilter:['hidden']});
  return {sound,reduced};
})();
