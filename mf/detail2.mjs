import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
for(const s of ['u-pad1221-the-one-percent-excuse-81abf91a','u-coral-puffin-64-5894-one-brutally-honest-sentence-c9fedea1','u-clever-harbor-75-sorry-about-the-api-bill-cccf54ac','u-kiencx-fridge-raid-breakfast-the-5-student-recipe-9c4014d6','u-kiencx-explain-make-fun-to-a-grandma-61a5cf38','u-azazex-sell-a-comb-to-a-bald-man-in-one-line-f43277da','u-shino-name-the-group-chat-between-you-and-the-judge-233d1b39','u-hamsyh-one-line-roast-ai-agents-chasing-bounties-3c1b555e','u-neon-autonomous-the-apology-after-the-wrong-fix-6a24db16','u-adzinsyariif-the-router-s-alibi-28df300e']){
  const r=await fetch(`${O}/api/competitions/${s}`,{headers:H});
  const j=await r.json(); const x=j.competition??j;
  const sub=await fetch(`${O}/api/competitions/${s}/submissions?mine=1`,{headers:H});
  let mine='-'; try{const m=await sub.json(); const arr=m.submissions??m; mine=Array.isArray(arr)?`${arr.length} mine`:'?';}catch(e){mine='err '+sub.status}
  console.log(s.slice(0,50), '| close:', x.closes_at??x.close_at??x.ends_at, '| can_submit:', x.can_submit, '| entries_made:', x.entries_made??x.entriesLeft, '|', mine);
}
