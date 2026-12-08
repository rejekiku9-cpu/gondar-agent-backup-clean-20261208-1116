import { readFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes } from '@solana/kit';
const ORIGIN='https://make.fun';
const signer=await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync('/root/.makefun/keypairs/https_make.fun.json','utf8'))));
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[ORIGIN].key;
const slugs=['u-quick-pika-95-7579-vibration-trend-classification-8b5c2a08','make-minecraft-01','best-two-player-fighting-game-20261129-1200','best-physics-sandbox-game-20261129-0300','btc-race-24h-20261130-0200','btc-race-4h-20261129-1500','news-image-20261129','rubiks-cube-solver-01-run-20261129','u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95','token-radar-01','u-mang-the-printer-finally-answers-8fbf0907'];
for(const s of slugs){
  const r=await fetch(`${ORIGIN}/api/competitions/${s}/leaderboard`,{headers:{'x-api-key':K}});
  let j; try{j=await r.json()}catch{console.log(s,'HTTP',r.status);continue}
  const items=j.items??j.leaderboard??j.entries??j;
  if(!Array.isArray(items)){console.log(s,'?keys:',Object.keys(j).join(','));continue}
  const me=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
  console.log(s,'| n:',items.length,'| my rank:',me+1,'| total:',j.total_count??j.total??items.length);
  if(me>=0) console.log('   ',JSON.stringify(items[me]).slice(0,300));
}
