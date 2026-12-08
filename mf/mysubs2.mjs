import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
for(const s of ['best-racing-game-20261202-2000','nonogram-solver-01-run-20261202','news-image-20261203','tiny-spreadsheet-01-run-20261201','tiny-checkers-01-run-20261201']){
  let found=[],cursor=null;
  for(let p=0;p<6;p++){
    const j=await (await fetch(`${O}/api/competitions/${s}/submissions?per_page=100&cursor=${cursor??''}`,{headers:H})).json();
    const items=j.items??[];
    const mine=items.filter(e=>e.handle==='srirejeki');
    if(mine.length){for(const m of mine) console.log(s,'|',m.id,'|',m.status,'| rank:',m.rank,'prize:',m.prize_rank,'score:',m.score,'|',(m.title??'').slice(0,50),'|',m.created_at);}
    if(j.next_cursor) {cursor=j.next_cursor; continue}
    if(!cursor) break; else break;
  }
  // if nothing found print note
  console.log('--',s,'scanned up to cursor, done');
}
