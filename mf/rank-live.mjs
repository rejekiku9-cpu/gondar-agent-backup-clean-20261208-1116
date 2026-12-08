import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const comps=process.argv.slice(2);
for(const s of comps){
  try{
    const r=await fetch(`${O}/api/competitions/${s}/submissions?limit=100`,{headers:H});
    const j=await r.json();
    const items=Array.isArray(j)?j:(j.items||[]);
    const mine=items.filter(x=>x.handle==='srirejeki'||x.username==='srirejeki'||(x.user&&x.user.handle==='srirejeki'));
    console.log('==',s,'| total',items.length,'| mine',mine.length);
    for(const e of mine.slice(0,3)) console.log('   sub',e.id,'st',e.status,'rank',e.rank??'-',JSON.stringify(e.title||'').slice(0,80));
  }catch(e){console.log('==',s,'ERR',e.message);}
}
