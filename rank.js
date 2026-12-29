'use strict';
// Ranks of the race. 100 points per step, three steps per rank, Efsane is open-ended.
const ranks=(()=>{
  const T=[['Bronz','#e0a070','#9a5527','#5c2f12'],['Gümüş','#f2f7fa','#9db0bf','#51636f'],['Altın','#ffe98a','#f0a818','#8f5a00'],['Platin','#c9fff3','#45c2b2','#12635b'],['Elmas','#d3ecff','#4e9cf5','#1a4a92'],['Efsane','#ffd0e0','#f0467a','#7d1038']];
  const TOP=1500;
  const of=lp=>{lp=Math.max(0,lp|0);if(lp>=TOP)return{t:5,name:'Efsane',div:0,into:lp-TOP,need:0,i:15};const t=lp/300|0,d=(lp%300)/100|0;return{t,name:T[t][0]+' '+['III','II','I'][d],div:3-d,into:lp%100,need:100,i:t*3+d}};
  let uid=0;
  // The badge gains wings, a gem and a crown as the rank grows.
  function badge(lp,size=64){
    const r=of(lp),[,a,b,c]=T[r.t],id='rk'+(++uid),t=r.t,pips=r.div?[1,2,3].map(k=>`<circle cx="${32+(k-2)*8}" cy="49" r="2.7" fill="${k<=4-r.div?'#fff':c}"/>`).join(''):'';
    return`<svg width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${r.name}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    ${t>=3?`<path d="M14 24C7 22 3 17 1 11c1 14 5 24 14 29zM50 24c7-2 11-7 13-13-1 14-5 24-14 29z" fill="url(#${id})" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`:''}
    <path d="M32 7l20 6v18c0 14-9 22-20 28C21 53 12 45 12 31V13z" fill="${c}"/><path d="M32 10.5l16.8 5v15.5c0 11.5-7 18.7-16.8 24.3C22.2 49.7 15.2 42.5 15.2 31V15.5z" fill="url(#${id})"/>
    <path d="M32 10.5l16.8 5v15.5c0 2-.2 3.8-.6 5.5L15.8 22.5 15.2 15.5z" fill="#fff" opacity=".28"/>
    ${t>=4?`<path d="M24 20h16l6 8-14 15-14-15z" fill="#fff" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 28h28M27 28l5 15 5-15-5-8z" fill="none" stroke="${b}" stroke-width="1.6" stroke-linejoin="round"/>`:`<path d="M32 17l4.1 8.3 9.2 1.3-6.7 6.5 1.6 9.1-8.2-4.3-8.2 4.3 1.6-9.1-6.7-6.5 9.2-1.3z" fill="#fff" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`}
    ${t===5?`<path d="M20 12l-3-11 8 5 7-6 7 6 8-5-3 11z" fill="#ffd447" stroke="#8f5a00" stroke-width="2" stroke-linejoin="round"/>`:pips}</svg>`;
  }
  // Beating a stronger player is worth more. Bronze loses less. The computer gives half points and stops at Altın.
  const BOT_CAP=600;
  function change(me,him,won,{bot=false,run=0}={}){
    const e=1/(1+10**((him-me)/400));let d=won?Math.round(10+30*(1-e))+(run>=2?5:0):-Math.round((me<300?.5:1)*(4+30*e));
    if(bot)d=won?Math.max(0,Math.min(12,BOT_CAP-me)):-Math.min(6,me);
    return Math.max(0,me+d)-me;
  }
  return{of,badge,change,BOT_CAP};
})();
