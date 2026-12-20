'use strict';
const hearth=(()=>{
  const room=document.querySelector('#game'),button=document.querySelector('#soundBtn');
  const flame=document.querySelector('#firelight'),ctx=flame.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let audio,master,noise,active=false,enabled=true,timer,frame,last=0;
  try{enabled=localStorage.getItem('cabin-sound')!=='off'}catch{}
  function showState(){
    const on=enabled&&audio?.state==='running';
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
  function crackle(){
    if(!active||!enabled||document.hidden)return;
    const r=Math.random;
    voice(500+r()*2900,.05+r()*.22,.018+r()*.095);
    if(r()<.33)voice(240+r()*750,.22,.13,.034);
    timer=setTimeout(crackle,45+r()**2*790);
  }
  function sync(){
    clearTimeout(timer);
    if(active&&enabled&&!document.hidden){
      try{
        if(!audio){
          audio=new (window.AudioContext||window.webkitAudioContext)();
          master=audio.createGain();master.gain.value=.6;master.connect(audio.destination);
          noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate);
          const data=noise.getChannelData(0);
          for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
          voice(340,.34,0,0,'lowpass');voice(1150,.025);
          audio.onstatechange=showState;
        }
        audio.resume().then(showState).catch(showState);crackle();
      }catch{enabled=false}
    }else if(audio)audio.suspend().catch(()=>{});
    showState();
  }
  button.onclick=()=>{
    enabled=!(enabled&&audio?.state==='running');
    try{localStorage.setItem('cabin-sound',enabled?'on':'off')}catch{}
    sync();
  };
  function sound(action){
    if(action==='pick')voice(770,.22,.07);
    if(action==='slide')voice(1600,.039,.09);
    if(action==='drop')voice(310,.38,.13);
    if(action==='snap'){voice(1800,.34,.066);voice(470,.44,.11,.014)}
  }
  function flicker(t){
    if(!active||reduced.matches||document.hidden)return;
    frame=requestAnimationFrame(flicker);
    if(t-last<45)return;
    last=t;
    ctx.clearRect(0,0,400,240);
    ctx.globalCompositeOperation='lighter';
    const wave=Math.sin(t*.012)+Math.sin(t*.017);
    const light=ctx.createRadialGradient(200,160,8,200,160,183);
    light.addColorStop(0,'rgba(255,138,30,'+(.22+.06*wave)+')');
    light.addColorStop(1,'rgba(255,76,5,0)');
    ctx.fillStyle=light;ctx.fillRect(0,0,400,240);
    for(let i=0;i<13;i++){
      const phase=t*.006+i*4.4,x=147+i*8.5,y=160+7*Math.sin(i);
      const height=(45+22*Math.sin(phase)+17*Math.sin(phase*.73))*(1.4-Math.abs(i-6)*.12);
      const glow=ctx.createLinearGradient(x,y,x,y-height);
      glow.addColorStop(0,'rgba(255,216,90,.37)');glow.addColorStop(1,'rgba(255,76,4,0)');
      ctx.fillStyle=glow;ctx.beginPath();ctx.moveTo(x-9,y);
      ctx.bezierCurveTo(x-13,y-24,x+14*Math.cos(phase),y-height*.64,x+12*Math.sin(phase),y-height);
      ctx.quadraticCurveTo(x+21,y-height*.47,x+8,y);ctx.fill();
      const f=(t*.00043+i*.317)%1;
      ctx.fillStyle='rgba(255,166,56,'+(.92*(1-f))+')';
      ctx.fillRect(x+11*Math.sin(phase*.42),175-148*f,1.1,2.5);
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
