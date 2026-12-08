import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
for(const s of ['best-space-exploration-game-20261204-1200','news-image-20261204','news-image-20261203']){
  const c=await (await fetch(`${O}/api/competitions/${s}`,{headers:H})).json();
  const x=c.competition??c;
  console.log(s,'| status:',x.status,'| entries_open:',x.entries_open_at??x.entries_open,'| ends:',x.ends_at??x.close_at,'| fee:',x.entry_fee,'| prize:',x.prize_pool_usd??x.prize_usd??x.prize);
}
