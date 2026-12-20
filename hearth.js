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
  // Advect heat upwards through the firebox. Each log feeds a separate plume.
  const fire=document.createElement('canvas'),fw=fire.width=160,fh=fire.height=124;
  const fx=fire.getContext('2d'),pixels=fx.createImageData(fw,fh);
  const heat=new Float32Array(fw*fh),fuel=new Float32Array(fw);
  const wood=document.querySelector('#wood');
  function burn(t){
    const data=pixels.data;
    for(let x=1;x<fw-1;x++){
      const u=x/fw;
      const bed=Math.max(0,1-(u-.5)**2*5);
      fuel[x]=.65*fuel[x]+.35*bed*(.73+Math.random()*.8+.42*Math.sin(x*.29+t*.005));
      const y=Math.floor(106-Math.min(28,Math.max(0,(x-22)*.32),Math.max(0,(144-x)*.72)));
      heat[y*fw+x]=fuel[x];
    }
    for(let y=0;y<fh-3;y++){
      const curl=.48*Math.sin(y*.092+t*.006)+.34*Math.sin(t*.003+y*.11);
      for(let x=2;x<fw-2;x++){
        const i=y*fw+x, drift=curl+.69*Math.sin(x*.21+t*.006+y*.058)+(x-80)*.009;
        const j=i+fw*(2+(Math.random()<.36))+Math.round(drift+Math.random()*1.7-.85);
        const v=Math.max(0,(heat[j]*.55+(heat[j-1]+heat[j+1])*.225)*.989-.006-Math.random()*.026);
        heat[i]=v;
        const a=i*4,k=Math.min(1,v*1.25);
        data[a]=255;data[a+1]=255*Math.pow(k,.83);data[a+2]=218*k**3;
        data[a+3]=255*Math.min(1,v*3.8)*Math.min(1,y/18)*Math.min(1,x/22,(fw-x)/22);
      }
    }
    fx.putImageData(pixels,0,0);
  }
  function flicker(t){
    if(!active||document.hidden)return;
    if(!reduced.matches)frame=requestAnimationFrame(flicker);
    if(t-last<34&&!reduced.matches)return;
    if(!last)for(let k=0;k<48;k++)burn(t-1700+34*k);
    last=t;burn(t);ctx.clearRect(0,0,400,240);
    const intensity=.6+.12*Math.sin(t*.013)+.09*Math.sin(t*.023)+Math.random()*.09;
    wood.style.setProperty('--glow',intensity);
    const light=ctx.createRadialGradient(200,165,0,200,165,179);
    light.addColorStop(0,'rgba(255,128,26,'+intensity+')');
    light.addColorStop(.6,'rgba(255,75,4,.13)');light.addColorStop(1,'transparent');
    ctx.fillStyle=light;ctx.fillRect(0,0,400,240);
    ctx.drawImage(fire,113,25,174,180);
    for(let i=0;i<18;i++){
      const f=(t*(.00038+.00002*i)+i*.317)%1;
      ctx.fillStyle='rgba(255,184,70,'+(.93*(1-f))+')';
      ctx.fillRect(200+64*Math.sin(i*23)*(1-.5*f)+10*Math.sin(t*.005+i),191-149*f,1.1,2.3);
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
