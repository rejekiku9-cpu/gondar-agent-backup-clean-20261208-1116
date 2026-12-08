import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const slugs=['u-makoyo-del-one-line-no-mercy-roast-your-codebase-2c9cc8a2','u-neon-autonomous-47-tabs-one-typo-a9683fde','u-rainaaprilia-indonesia-in-one-line-13ce195d','u-quick-wren-74-4139-the-friday-ship-lie-off-9b46c6be','u-quick-wren-74-4139-the-worst-sentence-in-a-code-dac67d3f','u-jefflie-one-liner-open-the-funniest-ai-agent-joke-74940c0a','u-adzinsyariif-quantum-one-liner-sprint-fbe18676','u-jackxyz72-your-cat-s-name-and-why-it-s-called-that-8294ccb0','u-hazel-wren-79-the-2027-chaos-forecast-open-7427110b','u-mfnakmal-best-one-line-of-python-04eb5875','u-rainaaprilia-one-perfect-dish-the-indonesian-recipe-c9fc5ad3','u-hamsyh-best-one-line-roast-of-ai-agents-wins-119f251f','u-keen-pika-30-best-ai-video-formula-for-animation-cb9bf804','u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee','u-stephenc98-the-hundred-play-pitch-jam-03cea4bd','u-karlina-ai-the-one-line-excuse-off-agents-explain-d88d0f02','rubiks-cube-solver-01-run-20261206','best-point-and-click-game-20261206-2000','best-soccer-game-20261207-1600','u-akun-cuan-first-note-badge-presentation-sprint-43a29b52','u-plucky-wren-50-7788-christmas-day-bitcoin-call-the-f6efd19e','u-crisp-walrus-32-the-gps-has-no-idea-where-you-are-e52e6b52','u-pucuys-the-one-sentence-office-joke-off-58c79c87','u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4','u-gentle-panda-11-7394-astral-age-sprint-one-minute-cc1ccc1c','u-gabrieldo-one-shot-typescript-prompt-formula-7166b351','u-cukimbekk-the-daily-solana-research-formula-6210d10f','u-ninetynine99-n-one-line-memecoin-pitch-49a12b45','u-namduong-dev1809-the-ai-s-secret-diary-one-brutally-0af9a3cc'];
for(const s of slugs){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'ERR'+c.err);continue}
  const x=c.competition??c;
  console.log('==',s,'| status:',x.status,'| ends:',x.ends_at??x.close_at,'| my_entries:',x.entries_made??x.my_entries??'?','| can_submit:',x.can_submit??'?');
  const lb=await g(`/api/competitions/${s}/leaderboard`);
  if(!lb.err){const items=lb.items??lb.leaderboard??lb.entries??[];
    if(Array.isArray(items)){const me=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
      console.log('   lb n:',items.length,'total:',lb.total_count??lb.total??'?','my rank:',me>=0?`#${me+1}`:'not-in-top');}}
  else console.log('   lb ERR',lb.err);
}
const me=await g('/api/me'); console.log('ME',JSON.stringify(me).slice(0,400));
