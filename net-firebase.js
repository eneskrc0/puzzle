'use strict';
// Rooms on Firebase Realtime Database, with the same calls as Claude's own `room`, so the game does not care which one it has.
const firebaseRooms=(F,rt,uid)=>({
  async join(name){
    const peer=F.push(F.ref(rt,'duelRooms/'+name)).key,mine=F.ref(rt,`duelRooms/${name}/${peer}`),all=F.ref(rt,'duelRooms/'+name),subs=new Set();
    let state={},list=[],timer=0,open=true,sent='';
    const body=()=>({uid,p:JSON.stringify(state)});
    // Small changes close together travel as one write.
    const push=()=>{timer=0;const b=body();if(!open||b.p===sent)return;sent=b.p;F.set(mine,b).catch(()=>{})};
    await F.onDisconnect(mine).remove();sent=body().p;await F.set(mine,body());
    const off=F.onValue(all,snap=>{const v=snap.val()||{};
      // After a dropped connection the server has removed us: come back.
      if(open&&!v[peer]&&list.length){sent='';F.onDisconnect(mine).remove().then(push).catch(()=>{})}
      list=Object.entries(v).map(([k,o])=>{let presence={};try{presence=JSON.parse(o.p)}catch{}return{peer:k,by:o.uid,isMe:o.uid===uid,sameTab:k===peer,kind:'viewer',guest:false,presence:presence&&typeof presence==='object'?presence:{}}});
      for(const f of subs)f({peers:list,joined:[],left:[],updated:[]})});
    return{name,peers:()=>list,onPeers(f){subs.add(f);queueMicrotask(()=>f({peers:list,joined:[],left:[],updated:[]}));return()=>subs.delete(f)},
      async presence(patch){state={...state,...patch};for(const k in state)if(state[k]===null)delete state[k];if(!timer)timer=setTimeout(push,90)},
      async leave(){open=false;clearTimeout(timer);off();subs.clear();await F.onDisconnect(mine).cancel().catch(()=>{});await F.remove(mine).catch(()=>{})}};
  }
});
