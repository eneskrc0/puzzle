'use strict';
// Sounds of the race. Everything is synthesised and stays in C major pentatonic, so fast play always sounds like a tune.
const duelSound=(()=>{
  let ac,out,fx,mus,echo,noise,on=true,timer=0,step=0,nextT=0,heat=0,fast=false,bar=0;
  try{on=localStorage.getItem('duel-sound')!=='off'}catch{}
  const PENTA=[0,2,4,7,9],hz=(deg,base=523.25)=>base*2**((PENTA[((deg%5)+5)%5]+12*Math.floor(deg/5))/12);
  function open(ctx){
    ac=ctx||new (window.AudioContext||window.webkitAudioContext)();
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-16;lim.ratio.value=10;lim.attack.value=.003;lim.release.value=.16;
    out=ac.createGain();out.gain.value=on?.66:0;fx=ac.createGain();fx.gain.value=.9;mus=ac.createGain();mus.gain.value=.3;
    fx.connect(lim);mus.connect(lim);lim.connect(out);out.connect(ac.destination);
    // A short feedback echo gives the bells their sparkle.
    echo=ac.createGain();echo.gain.value=.24;const d=ac.createDelay(.5),fb=ac.createGain(),hp=ac.createBiquadFilter();d.delayTime.value=.165;fb.gain.value=.36;hp.type='highpass';hp.frequency.value=900;
    echo.connect(hp).connect(d);d.connect(fb).connect(d);d.connect(fx);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
  }
  // Must run inside a tap: iPhone keeps audio locked until then.
  function unlock(){try{if(!ac)open();if(navigator.audioSession)navigator.audioSession.type='playback';if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}}
  // Levels balanced by measuring each sound against the music.
  const LEVEL={pick:2.6,square:3.2,thump:2,wrong:1.5,ice:2.4,crack:3,shoot:2.6,magnet:2.2,count:3,rival:1.6,rivalBlast:1.8,cheer:1.3,go:1.6,lose:1.6,blast:.95};let boost=1;
  function tone(f,t,len,vol,{type='sine',to=0,bend=.06,dest=fx,wet=false,attack=.003}={}){
    if(dest===fx)vol*=boost;
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+bend);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(dest);if(wet)g.connect(echo);o.start(t);o.stop(t+len+.02);
  }
  function hiss(t,len,vol,f0,f1,{q=1,type='bandpass',dest=fx,attack=.002}={}){
    if(dest===fx)vol*=boost;
    const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(dest);s.start(t,Math.random()*.8);s.stop(t+len+.02);
  }
  const bell=(f,t,vol,len=.5)=>{tone(f,t,len,vol,{wet:true});tone(f*4,t,len*.3,vol*.32);tone(f*2.76,t,len*.18,vol*.16)};
  const SFX={
    pick(t){tone(430,t,.09,.2,{to:860,bend:.07});hiss(t,.03,.06,3200,4200)},
    back(t){tone(520,t,.12,.12,{to:300,bend:.1})},
    // One pop and one note for every square. The combo lifts the melody.
    square(t,k,combo){
      const d=Math.min(combo,11)+k,f=hz(d);
      tone(260+k*45,t,.07,.34,{to:980+k*90,bend:.045});hiss(t,.022,.14,2600,5200);bell(f,t+.008,.2+.012*Math.min(combo,8));
    },
    thump(t){tone(150,t,.2,.5,{to:52,bend:.12});hiss(t,.09,.12,900,300,{type:'lowpass'})},
    wrong(t){tone(230,t,.17,.24,{type:'triangle',to:150,bend:.14});tone(174,t+.11,.25,.24,{type:'triangle',to:98,bend:.2});hiss(t,.05,.08,700,320)},
    // A filled line: a riser, a run of bells along the row and a deep hit.
    blast(t,cells,lines,combo){
      hiss(t,.34,.2,700,7200,{q:.8,attack:.1});const s=Math.min(.045,.5/cells);
      for(let i=0;i<cells;i++)bell(hz(2+Math.round(i*9/cells)+Math.min(combo,5)),t+.03+i*s,.13,.4);
      const e=t+.08+cells*s;tone(118,e,.55,.62,{to:36,bend:.3});hiss(e,.5,.3,5200,500,{q:.5});
      for(const [i,k] of [0,2,4,5,7].slice(0,3+lines).entries())bell(hz(k,523.25*(lines>1?2:1)),e+i*.025,.15,1);
      if(lines>1)for(let i=0;i<14;i++)bell(hz(10+(i*3)%9),e+.16+i*.034,.06,.3);
    },
    cheer(t,level){const root=[0,1,2,3,4][Math.min(level,4)];for(const [i,k] of [0,2,4,6].entries()){tone(hz(root+k,261.6),t+i*.055,.3,.09,{type:'sawtooth'});bell(hz(root+k+5),t+i*.055,.13,.6)}hiss(t+.2,.4,.07,6000,9500,{q:.6})},
    fever(t){for(let i=0;i<10;i++)bell(hz(i+3),t+i*.04,.12,.5);tone(65,t,.6,.4,{to:130,bend:.4})},
    ice(t){for(let i=0;i<8;i++)tone(2100+Math.random()*2600,t+i*.022,.2,.055,{wet:true});hiss(t,.3,.14,8200,3600)},
    crack(t){hiss(t,.06,.3,4200,2000);for(let i=0;i<4;i++)tone(2600+Math.random()*2200,t+i*.014,.08,.07)},
    shoot(t){tone(320,t,.32,.13,{type:'triangle',to:2100,bend:.3});hiss(t,.3,.12,1200,7000)},
    magnet(t){tone(180,t,.4,.16,{type:'triangle',to:720,bend:.36});tone(184,t,.4,.13,{type:'triangle',to:733,bend:.36})},
    gift(t){[0,2,4,7].forEach((k,i)=>bell(hz(k+3),t+i*.07,.16,.7))},
    rival(t){tone(196,t,.1,.075,{type:'triangle'})},
    rivalBlast(t){tone(147,t,.3,.17,{type:'sawtooth',to:98,bend:.25});hiss(t,.25,.08,1500,400)},
    count(t){tone(523.25,t,.16,.3,{type:'triangle'});tone(1046.5,t,.1,.1)},
    go(t){for(const k of [0,2,4,5])tone(hz(k),t,.6,.13,{type:'triangle',wet:true});hiss(t,.4,.17,1500,8000);tone(130,t,.3,.4,{to:48,bend:.2})},
    win(t){[[0,0],[.13,0],[.26,0],[.39,3],[.62,2],[.78,3],[.94,5]].forEach(([d,k])=>{bell(hz(k),t+d,.24,.8);tone(hz(k,261.6),t+d,.28,.1,{type:'sawtooth'})});for(let i=0;i<24;i++)bell(hz(5+i%12),t+1.15+i*.045,.055,.4);tone(65.4,t+.94,1.2,.35)},
    lose(t){[4,3,2,0].forEach((k,i)=>tone(hz(k,261.6),t+i*.2,.42,.17,{type:'triangle',wet:true}))}
  };
  function play(name,delay=0,...a){if(!ac||!on||ac.state==='closed')return;boost=LEVEL[name]||1;try{SFX[name](ac.currentTime+.004+delay,...a)}catch{}boost=1}

  /* Music: four bars (C, Am, F, G). Drums and a lead join while the combo is hot. */
  const CH=[[0,4,7,12],[-3,0,4,9],[-7,-3,0,5],[-5,-1,2,7]],ARP=[0,2,1,3,2,1,3,2],LEAD=[7,-1,4,5,-1,4,2,-1,5,-1,7,9,-1,7,5,4];
  function note(s,t){
    const beat=s%16,ch=CH[bar%4],C4=261.63,n=st=>C4*2**(st/12);
    if(beat%4===0){tone(125,t,.16,beat%8?.38:.52,{to:44,bend:.09,dest:mus})}
    if(beat%8===4)hiss(t,.13,.3,1900,1500,{dest:mus,q:.7});
    if(heat>0&&beat%2===0&&beat%4)hiss(t,.045,.2,8200,9200,{dest:mus});
    if(heat>1&&beat%2)hiss(t,.03,.11,9200,9800,{dest:mus});
    if([0,3,6,8,11,14].includes(beat))tone(n(ch[0]-24),t,.2,.5,{type:'triangle',dest:mus});
    if(beat%2===0)tone(n(ch[ARP[beat/2]]),t,.2,.2,{type:'triangle',dest:mus,wet:false});
    if(beat===0||beat===6)for(const c of ch.slice(1))tone(n(c),t,.26,.055,{type:'sawtooth',dest:mus});
    if(heat>1){const l=LEAD[(beat+bar*5)%16];if(l>=0&&beat%2===0)tone(n(l+12),t,.17,.12,{type:'square',dest:mus})}
    if(beat===15)bar++;
  }
  function tickMusic(){if(!ac||ac.state!=='running')return;if(nextT<ac.currentTime-.3)nextT=ac.currentTime+.05;const len=60/(fast?138:118)/4;while(nextT<ac.currentTime+.22){if(on)note(step,nextT);step++;nextT+=len}}
  return{unlock,play,open,note,
    music(run){clearInterval(timer);timer=0;if(run){step=0;bar=0;nextT=0;fast=false;heat=0;timer=setInterval(tickMusic,70)}},
    setHeat(h,f){heat=h;if(f!==undefined)fast=f},
    get beat(){return ac&&timer?((ac.currentTime/(60/(fast?138:118)))%1):0},
    get on(){return on},toggle(){on=!on;try{localStorage.setItem('duel-sound',on?'on':'off')}catch{}if(out)out.gain.setTargetAtTime(on?.66:0,ac.currentTime,.02);return on},
    rest(){clearInterval(timer);timer=0;try{if(navigator.audioSession)navigator.audioSession.type='auto';ac?.suspend().catch(()=>{})}catch{}}};
})();
