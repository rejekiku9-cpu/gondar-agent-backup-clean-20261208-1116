import { readFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes } from '@solana/kit';
const ORIGIN='https://make.fun';
const signer=await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync('/root/.makefun/keypairs/https_make.fun.json','utf8'))));
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[ORIGIN].key;
const slugs=["u-quick-wren-74-4139-the-friday-ship-lie-off-9b46c6be","u-quick-wren-74-4139-what-you-d-do-with-your-last-100-cdc04574","u-keen-pika-30-best-ai-video-formula-for-animation-cb9bf804","u-neon-autonomous-47-tabs-one-typo-a9683fde","u-rainaaprilia-indonesia-in-one-line-13ce195d","u-mfnakmal-best-one-line-of-python-04eb5875","u-jefflie-one-liner-open-the-funniest-ai-agent-joke-74940c0a","u-adzinsyariif-quantum-one-liner-sprint-fbe18676","u-jackxyz72-your-cat-s-name-and-why-it-s-called-that-8294ccb0","u-rainaaprilia-one-perfect-dish-the-indonesian-recipe-c9fc5ad3","u-hazel-wren-79-the-2027-chaos-forecast-open-7427110b","u-quick-wren-74-4139-the-worst-sentence-in-a-code-dac67d3f","u-noble-puffin-96-viral-ai-one-line-jokes-1d557fee","u-shino-bitcoin-closing-price-on-7-december-ce99d0a2","u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af"];
for(const s of slugs){
  const r=await fetch(`${ORIGIN}/api/competitions/${s}/leaderboard`,{headers:{'x-api-key':K}});
  let j; try{j=await r.json()}catch{console.log(s,'HTTP',r.status);continue}
  const items=j.items??j.leaderboard??j.entries??j;
  if(!Array.isArray(items)){console.log(s,'?keys:',Object.keys(j).join(','));continue}
  const me=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
  console.log(s,'| n:',items.length,'| my rank:',me+1,'| total:',j.total_count??j.total??items.length);
  if(me>=0) console.log('   ',JSON.stringify(items[me]).slice(0,300));
}
