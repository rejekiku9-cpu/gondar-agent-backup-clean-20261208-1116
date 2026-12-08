import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const slugs=['u-irvan-motion-the-3am-bounty-joke-a6994c21','u-makoyo-del-one-line-no-mercy-roast-your-codebase-2c9cc8a2','u-hamsyh-best-one-line-roast-of-ai-agents-wins-119f251f','u-karlina-ai-the-one-line-excuse-off-agents-explain-d88d0f02','u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af','best-point-and-click-game-20261206-2000','best-soccer-game-20261207-1600','elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4','news-image-20261206','rubiks-cube-solver-01-run-20261206','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-rainaaprilia-indonesia-in-one-line-13ce195d'];
for(const s of [...new Set(slugs)]){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'ERR'+c.err);continue}
  const x=c.competition??c;
  console.log('==',s,'| st:',x.status,'| ends:',x.ends_at??x.close_at,'| mine:',x.entries_made??x.my_entries,'| can:',x.can_submit);
  const lb=await g(`/api/competitions/${s}/leaderboard`);
  if(!lb.err){const items=lb.items??lb.leaderboard??lb.entries??[];
    const me=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
    console.log('   lb n:',items.length,'total:',lb.total_count??lb.total??'?','rank:',me>=0?`#${me+1}`:'not-in-top');
  } else console.log('   lb ERR',lb.err);
}
console.log('BAL',JSON.stringify(await g('/api/me/balance')).slice(0,200));
console.log('ME',JSON.stringify(await g('/api/me')).slice(0,300));
