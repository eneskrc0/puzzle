// Unranked two-player rooms. A short code admits the second player only.
// Each device receives its own opaque seat token, never its opponent's.
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function rooms(req,db){
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'bad'},400);
  if(req.headers.has('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'bad'},403);
  const text=await req.text();
  if(text.length>4500)return reply({error:'bad'},413);
  let input;try{input=JSON.parse(text)}catch{return reply({error:'bad'},400)}
  const {action,code,token,seat,p}=input||{},now=Date.now(),cut=now-60000;
  const sql=(q,...args)=>db.prepare(q).bind(...args);
  if(action==='create'){
    await sql('DELETE FROM duel_room WHERE ht < ?',cut).run();
    const key=crypto.randomUUID();
    for(let i=0;i<10;i++){
      const id=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
      if(await sql('INSERT OR IGNORE INTO duel_room(code,h,ht) VALUES(?,?,?) RETURNING code',id,key,now).first())return reply({code:id,token:key,seat:'h'});
    }
    return reply({error:'busy'},503);
  }
  if(typeof code!=='string'||!/^\d{4}$/.test(code))return reply({error:'bad'},400);
  if(action==='join'){
    const key=crypto.randomUUID();
    const result=await sql("UPDATE duel_room SET g=?,gt=?,gp='{}',hp=json_remove(hp,'$.opp','$.cfg','$.st') WHERE code=? AND ht>=? AND (g IS NULL OR gt<?) RETURNING code",key,now,code,cut,cut).first();
    if(result)return reply({code,token:key,seat:'g'});
    const open=await sql('SELECT code FROM duel_room WHERE code=? AND ht>=?',code,cut).first();
    return reply({error:open?'full':'missing'},open?409:404);
  }
  if((seat!=='h'&&seat!=='g')||typeof token!=='string')return reply({error:'bad'},400);
  if(action==='leave'){
    await sql(seat==='h'?'DELETE FROM duel_room WHERE code=? AND h=?':"UPDATE duel_room SET g=NULL,gt=0,gp='{}' WHERE code=? AND g=?",code,token).run();
    return reply({ok:true});
  }
  if(action!=='sync'||!p||typeof p!=='object'||Array.isArray(p))return reply({error:'bad'},400);
  const state={nick:typeof p.nick==='string'?p.nick.slice(0,24):'Oyuncu',host:seat==='h'};
  if(seat==='h'&&p.cfg&&[48,108,192].includes(p.cfg.n)&&Number.isInteger(p.cfg.seed)&&Number.isInteger(p.cfg.p)&&Number.isInteger(p.cfg.r))state.cfg=p.cfg;
  if(Number.isInteger(p.again))state.again=p.again;
  if(p.st&&typeof p.st.b==='string'&&p.st.b.length<=48)state.st={...p.st,a:Math.min(99,Number(p.st.a)||0)};
  const row=await sql('UPDATE duel_room SET '+seat+'t=?, '+seat+'p=? WHERE code=? AND '+seat+'=? AND ht>=? AND '+seat+'t>=? RETURNING hp,gp,gt,g IS NOT NULL AS paired',now,JSON.stringify(state),code,token,cut,cut).first();
  if(!row)return reply({error:'closed'},410);
  return reply({h:{...JSON.parse(row.hp),host:true},g:row.paired&&row.gt>=cut?{...JSON.parse(row.gp),host:false}:null});
}
export default {async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(path==='/api/rooms')return rooms(req,env.DB);
  if(env.ASSETS)return env.ASSETS.fetch(req);
  return new Response('Not found',{status:404});
}};
