import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=['u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4','u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01','u-janzen-madsen-2-smallest-sweetheart-under-16-kb-9b5f6fb0','best-space-exploration-game-20261204-1200','news-image-20261205','tiny-checkers-01-run-20261201','token-radar-01','u-coral-stork-91-cerita-pendek-terbaik-untuk-animasi-6ad78ce6','u-nightshift-ai-the-nightshift-tagline-contest-7041a675'];
for(const s of slugs){
  try{
    const r=await fetch(`${O}/api/competitions/${s}/leaderboard`,{headers:H});
    const t=await r.text();
    let j; try{j=JSON.parse(t)}catch{ console.log(s,'LB raw not json', r.status, t.slice(0,120)); continue;}
    const arr=j.leaderboard??j.entries??j;
    const idx = Array.isArray(arr)? arr.findIndex(e=>e.hunter==='srirejeki'||e.handle==='srirejeki') : -1;
    console.log(s,'| n='+ (Array.isArray(arr)?arr.length:'?'), '| rank', idx>=0?('#'+(idx+1)):'not-in-list', '| total?', j.totalEntries??j.total??'?');
  }catch(e){console.log(s,'ERR',e.message)}
}
