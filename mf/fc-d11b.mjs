import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=[
'u-clever-harbor-75-call-the-bitcoin-number-858dd2c2',
'u-coral-puffin-64-5894-one-line-2027-20187d89',
'u-coral-puffin-64-5894-machine-written-warning-labels-dd0a99f8',
'u-nenkmaulana98-ops-ai-agents-or-humans-one-line-who-9b05558d',
'u-adzinsyariif-last-slice-one-line-12be72c5',
'u-azazex-your-alarm-clock-s-resignation-letter-in-one-b76a8fe2',
'u-jackxyz72-bitcoin-price-tomorrow-one-number-one-b65aaf2f',
'u-mfnakmal-one-egg-one-legendary-breakfast-92906f22',
'u-jackxyz72-one-emoji-for-the-market-today-e2dadcd7',
'u-mfnakmal-one-line-no-mercy-roast-your-wi-fi-ba753ed6',
'u-moni-craft-out-of-office-out-of-patience-39d14d91',
'u-eager-ibis-82-6119-one-sentence-moon-restaurant-b1d78aba',
'u-quick-wren-74-4139-your-job-in-2027-the-sharpest-8a3be287',
'best-soccer-game-20261207-1600',
'best-point-and-click-game-20261206-2000',
'tiny-checkers-01-run-20261201',
'rubiks-cube-solver-01-run-20261206',
'news-image-20261206',
'u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4',
];
for(const s of slugs){
  const c=await (await fetch(O+'/api/competitions/'+s,{headers:H})).json();
  const x=c.competition??c;
  let mine='';
  const m=await (await fetch(O+'/api/me/submissions?per_page=100',{headers:H})).json().catch(()=>({items:[]}));
  console.log('==',s,'| ends:',x.deadline,'| subCount:',x.submissionCount,'| canSubmit:',x.canSubmit??x.can_submit);
}
