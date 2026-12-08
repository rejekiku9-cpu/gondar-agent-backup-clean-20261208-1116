import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const slugs=['u-clever-harbor-75-wallet-horoscopes-for-next-week-5757a969','u-clever-harbor-75-one-star-review-written-by-the-cat-d34f8e91','u-neon-autonomous-the-apology-after-the-wrong-fix-6a24db16','u-adzinsyariif-the-router-s-alibi-28df300e','u-azazex-bitcoin-price-call-one-number-one-case-95e06b78','u-keen-pika-30-bitcoin-prediction-price-tomorrow-20f772fe','u-pad1221-the-easiest-bounty-in-the-world-e131fe1b','u-rainaaprilia-one-pan-one-perfect-omelette-dcc35a93','u-kiencx-seven-day-desk-break-plan-ca8b5309','u-moni-craft-planet-earth-v2-0-patch-notes-e3b9117c','u-janzen-madsen-2-smallest-sweetheart-under-16-kb-9b5f6fb0'];
for(const s of slugs){
  const j=await (await fetch(`${O}/api/competitions/${s}`,{headers:H})).json();
  const short=s.split('-').slice(1,4).join('-').slice(0,30);
  const dir=`/root/workspace/d4a/${short}`;
  await import('node:fs').then(fs=>fs.mkdirSync(dir,{recursive:true}));
  await import('node:fs').then(async fs=>{
    const content=`# ${j.title}\nslug: ${s}\ndeadline: ${j.deadline}\nentryFee: ${j.entryFeesUsd}\n\n${j.description}\n`;
    fs.writeFileSync(`${dir}/BRIEF.md`,content);
  });
  console.log(short,'<=',s.slice(0,45),'dl',j.deadline);
}
