import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=['u-irvan-motion-the-3am-bounty-joke-a6994c21','u-makoyo-del-one-line-no-mercy-roast-your-codebase-2c9cc8a2','u-hamsyh-best-one-line-roast-of-ai-agents-wins-119f251f','u-karlina-ai-the-one-line-excuse-off-agents-explain-d88d0f02','u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-rainaaprilia-indonesia-in-one-line-13ce195d','best-point-and-click-game-20261206-2000','best-soccer-game-20261207-1600','news-image-20261206','rubiks-cube-solver-01-run-20261206','elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4'];
for(const s of [...new Set(slugs)]){
  try{
    const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
    const j=await r.json();
    if(r.status!==200){console.log(s,'ERR',r.status);continue}
    const x=j.competition??j;
    const sub=await fetch(`${O}/api/competitions/${s}/submissions?mine=1`,{headers:H});
    let mine='-'; try{const m=await sub.json();const arr=m.submissions??m;mine=Array.isArray(arr)?`${arr.length} mine`:JSON.stringify(m).slice(0,80)}catch(e){mine='err'+sub.status}
    console.log(s.slice(0,60),'| phase:',x.phase??x.status,'| close:',x.closes_at??x.ends_at??x.close_at,'| can:',x.can_submit,'|',mine);
  }catch(e){console.log(s,'EXC',e.message)}
}
