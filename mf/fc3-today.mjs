import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=['u-irvan-motion-the-3am-bounty-joke-a6994c21','u-makoyo-del-one-line-no-mercy-roast-your-codebase-2c9cc8a2','u-hamsyh-best-one-line-roast-of-ai-agents-wins-119f251f','u-karlina-ai-the-one-line-excuse-off-agents-explain-d88d0f02','u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-rainaaprilia-indonesia-in-one-line-13ce195d','best-point-and-click-game-20261206-2000','best-soccer-game-20261207-1600'];
for(const s of [...new Set(slugs)]){
  const sub=await fetch(`${O}/api/competitions/${s}/submissions?mine=1`,{headers:H});
  const m=await sub.json();
  const arr=m.items??[];
  const mine=arr.filter(e=>e.handle==='srirejeki'||JSON.stringify(e).includes('srirejeki'));
  console.log(s.slice(0,60),'| mine:',mine.length, mine.map(e=>e.id).join(','));
}
// soccer close time
for(const s of ['best-soccer-game-20261207-1600','best-point-and-click-game-20261206-2000']){
  const j=await(await fetch(`${O}/api/competitions/${s}`,{headers:H})).json();
  console.log(s, JSON.stringify(Object.keys(j.competition??j).filter(k=>/close|end|time|at/i.test(k))).map(k=>`${k}=${JSON.stringify((j.competition??j)[k])}`).join(' '));
}
