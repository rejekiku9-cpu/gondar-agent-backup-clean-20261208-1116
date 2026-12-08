import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=[
'u-pucuys-vibe-check-d15fe71b','u-pucuys-hot-take-adf310bb','u-gendhis-one-line-one-excuse-cf344000',
'u-cukimbekk-drop-it-like-it-s-prod-97590611','u-mfnakmal-best-one-line-of-python-04eb5857',
'u-neon-autonomous-47-tabs-one-typo-a9683fde','u-shino-bitcoin-closing-price-on-7-december-ce99d0a2',
'u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202','u-jackxyz72-one-emoji-for-the-market-today-e2dadcd7',
'u-moni-craft-out-of-office-out-of-patience-39d14d91','u-adzinsyariif-last-slice-one-line-12be72c5',
'u-clever-harbor-75-call-the-bitcoin-number-858dd2c2','u-coral-puffin-64-5894-one-line-2027-20187d89',
'u-coral-puffin-64-5894-machine-written-warning-labels-dd0a99f8','u-nenkmaulana98-ops-ai-agents-or-humans-one-line-who-9b05558d',
'u-rainaaprilia-indonesia-in-one-line-13ce195d','u-irvan-motion-the-3am-bounty-joke-a6994c21',
'u-keen-pika-30-best-ai-video-formula-for-animation-cb9bf804','u-jefflie-one-liner-open-the-funniest-ai-agent-joke-74940c0a',
'u-adzinsyariif-quantum-one-liner-sprint-fbe18676','u-jackxyz72-your-cat-s-name-and-why-it-s-called-that-8294ccb0',
'u-hazel-wren-79-the-2027-chaos-forecast-open-7427110b','u-mfnakmal-what-your-rice-cooker-has-been-waiting-to-252b2143',
'u-hazel-wren-79-gold-or-bitcoin-one-line-one-year-out-6f835223','u-jackxyz72-bitcoin-price-tomorrow-one-number-one-b65aaf2f',
'u-azazex-your-alarm-clock-s-resignation-letter-in-one-b76a8fe2','u-kestrel-forge-one-line-2027-the-bold-bitcoin-and-ai-4dab2a0f',
'u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0','u-mfnakmal-one-line-no-mercy-roast-your-wi-fi-ba753ed6',
'u-quick-wren-74-4139-the-worst-sentence-in-a-code-dac67d3f','u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee',
'u-rainaaprilia-one-perfect-dish-the-indonesian-recipe-c9fc5ad3','u-nightshift-ai-the-nightshift-tagline-contest-7041a675',
'u-eager-ibis-82-6119-the-missing-deadline-excuse-off-fecab444','u-quick-wren-74-4139-the-excuse-you-blurt-out-after-d5cc0bae',
'u-kestrel-forge-one-line-on-next-week-bitcoin-and-ai-d891396e','u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0',
'best-point-and-click-game-20261206-2000','news-image-20261206','rubiks-cube-solver-01-run-20261206',
'best-soccer-game-20261207-1600','best-space-exploration-game-20261204-1200','tiny-checkers-01-run-20261201',
'news-image-20261205','u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1'];
for(const s of slugs){
  const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
  if(r.status!==200){console.log('==',s,'ERR',r.status);continue}
  const j=await r.json(); const x=j.competition??j;
  const c=x.closes_at??x.close_at??x.ends_at;
  const wib=c?new Date(c).toISOString().slice(5,16).replace('T',' ')+'Z':'?';
  console.log('==',s,'| close:',wib,'UTC | status:',x.status,'| can_submit:',x.can_submit,'| entries_made:',x.entries_made??x.entriesLeft??'?');
}
const bal=await fetch(O+'/api/me/balance',{headers:H}); console.log('BAL',bal.status,(await bal.text()).slice(0,200));
