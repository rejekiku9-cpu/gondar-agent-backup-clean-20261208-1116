import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=process.argv.slice(2);
for(const s of slugs){
  try{
    const j=await (await fetch(`${O}/api/competitions/${s}`,{headers:H})).json();
    const x=j.competition??j;
    const subs=x.submissions||[];
    const mine=subs.filter(u=>u.hunter==='srirejeki');
    console.log(s.slice(0,52),'| dl:',x.deadline,'| pot:$'+x.potUsd,'| n:',subs.length,'| MINE:',mine.length, mine.map(m=>m.id+':'+m.status).join(','));
  }catch(e){console.log(s,'ERR',e.message)}
}
