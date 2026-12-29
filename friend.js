'use strict';
// Only unranked friend matches use this same-origin service.
async function friendSeat(code,isHost){
  async function post(body,closing=false){
    const response=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:closing,signal:AbortSignal.timeout(9000)});
    if(!response.headers.get('content-type')?.includes('application/json'))throw Error('unavailable');
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'offline');
    return data;
  }
  const seat=await post({action:isHost?'create':'join',code});
  let state={},list=[],open=true,waiting=false,changed=false,timer,failed=0,notify=()=>{},lost=()=>{},last='';
  function schedule(ms){clearTimeout(timer);if(open)timer=setTimeout(poll,ms)}
  async function poll(){
    if(!open||waiting)return;
    waiting=true;changed=false;
    try{
      const d=await post({...seat,action:'sync',p:state});if(!open)return;
      failed=0;
      const current=JSON.stringify(d);
      if(last!==current){
        last=current;
        list=['h','g'].filter(k=>d[k]).map(k=>({peer:k,sameTab:k===seat.seat,kind:'viewer',presence:d[k]}));
        notify({peers:list});
      }
    }catch(e){
      if(open&&(e.message==='closed'||++failed>=5)){open=false;removeEventListener('pagehide',onHide);lost();return}
    }finally{waiting=false}
    schedule(changed?25:failed?1200:state.cfg||state.st?450:900);
  }
  async function leave(){
    if(!open)return;open=false;clearTimeout(timer);removeEventListener('pagehide',onHide);
    await post({...seat,action:'leave'},true).catch(()=>{});
  }
  function onHide(ev){if(!ev.persisted)leave()}
  addEventListener('pagehide',onHide);
  return {code:seat.code,peers:()=>list,leave,
    onPeers(cb,err){notify=cb;lost=err;schedule(0)},
    async presence(patch){
      if(!open)return;
      Object.assign(state,patch);
      if(patch.opp===null){delete state.cfg;delete state.st}
      changed=true;if(!waiting)schedule(30);
    }};
}
