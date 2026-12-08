
import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=readFileSync('/root/mf/open-slugs.txt','utf8').split('\n').map(s=>s.trim()).filter(Boolean);
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const bal=await g('/api/me/balance'); console.log('BALANCE',JSON.stringify(bal).slice(0,400));
for(const s of slugs){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'ERR'+c.err);continue}
  const x=c.competition??c;
  console.log(s,'| ends:',(x.ends_at??x.close_at??'?').slice(0,16),'| mine:',x.entries_made??x.my_entries??'?','| can:',x.can_submit,'| prize:',x.prize_pool??x.prize??'?');
}
