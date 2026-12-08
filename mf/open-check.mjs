import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=readFileSync('/root/mf/open-slugs.txt','utf8').split('\n').map(s=>s.trim()).filter(Boolean);
const out=[];
for(const s of slugs){
  try{
    const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
    const j=await r.json(); const x=j.competition??j;
    const mine=(x.submissions??[]).filter(y=>y.hunter==='srirejeki').length;
    out.push(`${(x.deadline||'?')}|mine=${mine}|$${x.rewardAmount}|${s}`);
  }catch(e){ out.push(`ERR|${s}|${e.message}`);}
}
out.sort();
console.log(out.join('\n'));
