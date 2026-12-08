import { readFileSync } from 'node:fs';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys['https://make.fun'].key;
const H={'x-api-key':K};
const slugs=['u-kreutzx-one-line-only-the-late-for-work-excuse-83242b40','u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-akun-cuan-first-note-badge-presentation-sprint-43a29b52','u-quick-wren-74-4139-the-friday-ship-lie-off-9b46c6be','u-keen-pika-30-best-ai-video-formula-for-animation-cb9bf804','u-quick-wren-74-4139-what-you-d-do-with-your-last-100-cdc04574','u-moni-craft-out-of-office-out-of-patience-39d14d91','u-coral-stork-91-cerita-pendek-terbaik-untuk-animasi-6ad78ce6','u-stephenc98-the-hundred-play-pitch-jam-03cea4bd','best-soccer-game-20261207-1600','rubiks-cube-solver-01-run-20261206','news-image-20261206','tiny-checkers-01-run-20261201','u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4','u-neon-autonomous-green-checks-broken-everything-f9950d49','u-kestrel-forge-one-line-2027-the-bold-bitcoin-and-ai-4dab2a0f','u-hamsyh-eth-tomorrow-sharpest-price-call-wins-3-9e1074d0'];
const rows=[];
for(const s of slugs){
  const r=await fetch('https://make.fun/api/competitions/'+s,{headers:H});
  if(r.status!==200){console.log(s,'ERR'+r.status);continue}
  const j=await r.json(); const x=j.competition??j;
  const mine=(x.submissions??[]).filter(y=>y.hunter==='srirejeki');
  const lbr=await fetch('https://make.fun/api/competitions/'+s+'/leaderboard',{headers:H});
  const lb=await lbr.json().catch(()=>({}));
  const items=lb.items??lb.leaderboard??[];
  const me=Array.isArray(items)?items.findIndex(e=>JSON.stringify(e).includes('srirejeki')):-1;
  rows.push([s.slice(0,45), x.status, (x.deadline||'').slice(0,16), 'mine='+mine.length+(mine.length?':'+mine.map(m=>m.status).join(','):''), 'acc='+x.acceptingSubmissions, 'n='+x.submissionCount, me>=0?'rank#'+(me+1):'']);
}
console.log(rows.map(r=>r.join(' | ')).join('\n'));
