import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const me=await (await fetch(`${O}/api/me`,{headers:H})).json();
console.log('ME',JSON.stringify(me).slice(0,700));
const slugs=['best-racing-game-20261202-2000','nonogram-solver-01-run-20261202','news-image-20261203','tiny-spreadsheet-01-run-20261201','tiny-checkers-01-run-20261201','best-space-exploration-game-20261204-1200','news-image-20261204'];
for(const s of slugs){
  const j=await (await fetch(`${O}/api/competitions/${s}/submissions?per_page=200`,{headers:H})).json();
  const items=j.items??[];
  const mine=items.filter(e=>e.handle==='srirejeki');
  console.log('==',s,'| total subs:',j.total_count??items.length,'| mine:',mine.length);
  for(const m of mine) console.log('   ',m.id,m.status,'rank:',m.rank,'prize_rank:',m.prize_rank,'|',m.title?.slice(0,60),'|',m.created_at);
}
