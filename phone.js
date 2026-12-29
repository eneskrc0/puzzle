'use strict';
// On a computer the game is shown inside an iPhone 13, at the phone's real screen size. A phone never sees any of this.
const phone=(()=>{
  const inside=window.name==='puzzle-phone';let pref='on';try{pref=localStorage.getItem('puz-phone')||'on'}catch{}
  const roomy=innerWidth>=440&&innerHeight>=420&&matchMedia('(pointer:fine)').matches;
  const outer=!inside&&roomy&&pref!=='off',W=390,H=844;
  const set=v=>{try{localStorage.setItem('puz-phone',v)}catch{}};
  // Inside the frame the game keeps using the outer page's connection, so saves and rooms are the same ones.
  const claude=()=>{if(inside)try{if(parent.claude?.use)return parent.claude}catch{}return window.claude};
  const plain=d=>{if(inside)try{return parent.JSON.parse(JSON.stringify(d))}catch{}return d};
  if(inside){
    document.documentElement.classList.add('in-phone');
    const tell=()=>{const duel=document.body.classList.contains('dueling'),game=document.querySelector('#game'),chill=game&&!game.hidden;parent.postMessage({puzzlePhone:duel?'duel':chill?'chill':'menu'},'*')};
    addEventListener('DOMContentLoaded',()=>{tell();new MutationObserver(tell).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class','hidden']})});
  }
  function show(fallback){
    const el=document.createElement('div');el.id='phoneStage';
    el.innerHTML=`<div id="phoneFit"><div id="phoneBody"><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i>
      <div id="phoneScreen" data-look="menu"><div id="phoneBar"><time></time><span class="notch"></span><svg width="68" height="14" viewBox="0 0 68 14" fill="currentColor" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="6" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M31 2.5c2.6 0 5 1 6.8 2.7l1.2-1.3A11.6 11.6 0 0 0 31 .8a11.6 11.6 0 0 0-8 3.1l1.2 1.3A9.8 9.8 0 0 1 31 2.5Zm0 3.7c1.6 0 3.1.6 4.2 1.7l1.3-1.3A8 8 0 0 0 31 4.4a8 8 0 0 0-5.5 2.2l1.3 1.3A6 6 0 0 1 31 6.2Zm0 3.5-2.3 0L31 12l2.3-2.3Z"/><rect x="43.5" y=".5" width="21" height="11" rx="3.3" fill="none" stroke="currentColor" opacity=".45"/><rect x="45" y="2" width="16" height="8" rx="2"/><rect x="66" y="4" width="1.6" height="4" rx=".8" opacity=".5"/></svg></div>
      <div id="phoneHome"><i></i></div></div></div></div><button id="phoneOff">Geniş ekranda aç</button>`;
    const f=document.createElement('iframe');f.name='puzzle-phone';f.title='Puzzle Masası, iPhone 13 görünümü';f.allow='autoplay';f.src='index.html';
    el.querySelector('#phoneBar').after(f);document.body.append(el);document.body.classList.add('phoned');
    const fit=()=>{const k=Math.min(1.15,(innerHeight-84)/(H+28),(innerWidth-28)/(W+36));el.style.setProperty('--k',Math.max(.3,k))};fit();addEventListener('resize',fit);
    const clock=()=>{el.querySelector('time').textContent=new Date().toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'})};clock();const t=setInterval(clock,10000);
    let alive=false;const leave=()=>{removeEventListener('resize',fit);clearInterval(t);el.remove();document.body.classList.remove('phoned');fallback();button()};
    addEventListener('message',e=>{if(e.source===f.contentWindow&&e.data?.puzzlePhone){alive=true;el.querySelector('#phoneScreen').dataset.look=String(e.data.puzzlePhone)}});
    // If this browser refuses the inner screen, the normal wide game opens instead of an empty phone.
    const wait=setTimeout(()=>{if(!alive)leave()},9000);
    el.querySelector('#phoneOff').onclick=()=>{clearTimeout(wait);set('off');leave()};
  }
  function button(){const b=document.querySelector('#phoneOn');if(!b||inside||!roomy)return;b.hidden=false;b.onclick=()=>{set('on');location.reload()}}
  addEventListener('DOMContentLoaded',()=>{if(!outer)button()});
  return{inside,outer,claude,plain,show};
})();
