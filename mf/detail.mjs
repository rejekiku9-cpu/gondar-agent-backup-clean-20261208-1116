import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
for(const s of ['best-racing-game-20261202-2000','nonogram-solver-01-run-20261202','news-image-20261203','tiny-spreadsheet-01-run-20261201']){
  const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
  const j=await r.json();
  const x=j.competition??j;
  console.log('==',s);
  console.log(JSON.stringify(x).slice(0,1200));
  const sub=await fetch(`${O}/api/competitions/${s}/submissions?mine=1`,{headers:H});
  console.log('subs',sub.status,(await sub.text()).slice(0,600));
}
