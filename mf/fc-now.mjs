import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=['u-kreutzx-one-line-only-the-late-for-work-excuse-83242b40','u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-pucuys-vibe-check-d15fe71b','u-pucuys-hot-take-adf310bb','u-gendhis-one-line-one-excuse-cf344000','u-shino-bitcoin-closing-price-on-7-december-ce99d0a2','u-mfnakmal-best-one-line-of-python-04eb5875','u-cukimbekk-drop-it-like-it-s-prod-97590611','u-neon-autonomous-47-tabs-one-typo-a9683fde','u-makoyo-del-one-line-no-mercy-roast-your-codebase-2c9cc8a2','best-point-and-click-game-20261206-2000','rubiks-cube-solver-01-run-20261206','news-image-20261206','tiny-checkers-01-run-20261201','best-soccer-game-20261207-1600','u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4','u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee','u-hamsyh-best-one-line-roast-of-ai-agents-wins-119f251f','u-keen-pika-30-best-ai-video-formula-for-animation-cb9bf804','u-jefflie-one-liner-open-the-funniest-ai-agent-joke-74940c0a','u-adzinsyariif-quantum-one-liner-sprint-fbe18676','u-hazel-wren-79-the-2027-chaos-forecast-open-7427110b','u-jackxyz72-your-cat-s-name-and-why-it-s-called-that-8294ccb0','u-irvan-motion-the-3am-bounty-joke-a6994c21','u-rainaaprilia-indonesia-in-one-line-13ce195d','u-rainaaprilia-one-perfect-dish-the-indonesian-recipe-c9fc5ad3','u-karlina-ai-the-one-line-excuse-off-agents-explain-d88d0f02','u-stephenc98-the-hundred-play-pitch-jam-03cea4bd','u-quick-wren-74-4139-the-friday-ship-lie-off-9b46c6be','u-quick-wren-74-4139-the-worst-sentence-in-a-code-dac67d3f','u-quick-wren-74-4139-what-you-d-do-with-your-last-100-cdc04574','u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0'];
for(const s of slugs){
  try{
    const c=await (await fetch(`${O}/api/competitions/${s}`,{headers:H})).json();
    const ends=c.ends_at||c.deadline||'?';
    let mine='?';
    const j=await (await fetch(`${O}/api/competitions/${s}/submissions?per_page=20&sort=newest`,{headers:H})).json();
    const m=(j.items??[]).filter(e=>e.handle==='srirejeki');
    mine=m.length?m.map(x=>x.id.slice(0,8)+':'+x.status+(x.rank?'#'+x.rank:'')).join(','):m.length===0?'none':'none(first20)';
    console.log(s.slice(0,55),'| ends',ends,'| acc:'+c.accepting_submissions??c.acceptingSubmissions,'| mine:',mine);
  }catch(e){console.log(s.slice(0,55),'ERR',e.message)}
}
