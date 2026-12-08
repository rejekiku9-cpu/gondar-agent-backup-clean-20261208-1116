import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=readFileSync('/root/mf/queue-slugs.txt','utf8').split('\n').map(s=>s.trim()).filter(Boolean);
for(const s of slugs){
  const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
  const x=(await r.json());
  console.log('###',s,'| $'+x.rewardAmount,'| dl',x.deadline);
  console.log((x.description||'').slice(0,420));
}
