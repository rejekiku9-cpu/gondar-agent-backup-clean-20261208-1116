import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const slugs=['best-racing-game-20261202-2000','nonogram-solver-01-run-20261202','news-image-20261203','news-image-20261204','best-space-exploration-game-20261204-1200','tiny-checkers-01-run-20261201','tiny-spreadsheet-01-run-20261201','best-racing-game-20261202-2000','u-jackxyz72-one-emoji-for-your-wallet-today-7a088af9','u-hamsyh-one-line-roast-ai-agents-chasing-bounties-3c1b555e','u-shino-name-the-group-chat-between-you-and-the-judge-233d1b39','u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01','u-janzen-madsen-2-smallest-sweetheart-under-16-kb-9b5f6fb0','u-kiencx-explain-make-fun-to-a-grandma-61a5cf38'];
const uniq=[...new Set(slugs)];
for(const s of uniq){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'ERR'+c.err);continue}
  const x=c.competition??c;
  console.log('==',s,'| status:',x.status,'| ends:',x.ends_at??x.close_at,'| my_entries:',x.entries_made??x.my_entries??'?', '| can_submit:',x.can_submit??'?');
  // leaderboard
  const lb=await g(`/api/competitions/${s}/leaderboard`);
  if(!lb.err){
    const items=lb.items??lb.leaderboard??lb.entries??[];
    if(Array.isArray(items)){
      const me=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
      console.log('   lb n:',Array.isArray(items)?items.length:0,'total:',lb.total_count??lb.total??'?','my rank:',me>=0?`#${me+1}`:'not in top list');
      if(me>=0)console.log('   mine:',JSON.stringify(items[me]).slice(0,200));
    }
  } else console.log('   lb ERR',lb.err);
}
const bal=await g('/api/me/balance'); console.log('BALANCE',JSON.stringify(bal).slice(0,300));
const cr=await g('/api/me/credits'); console.log('CREDITS',JSON.stringify(cr).slice(0,300));
