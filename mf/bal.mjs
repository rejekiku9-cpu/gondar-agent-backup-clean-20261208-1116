import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const me=await g('/api/me');
console.log('ME', JSON.stringify(me).slice(0,600));
for(const u of ['/api/me/balance','/api/me/credits','/api/me/profile']){
  const r=await g(u); console.log(u, JSON.stringify(r).slice(0,400));
}
// finals: check competitions we entered whose deadline passed — look for results endpoint
const state=JSON.parse(readFileSync('/root/workspace/makefun-scan-state.json','utf8'));
const recent=['best-arcade-game-20261201-2000','best-gardening-game-20261201-2200','best-survival-game-20261130-2200','btc-race-24h-20261130-0200','btc-race-4h-20261129-1500','make-the-ai-judge-feel-thankful-20261127-1600','news-image-20261126','rubiks-cube-solver-01-run-20261129','tiny-checkers-01-run-20261201','tiny-spreadsheet-01-run-20261201','u-aldy998-the-funniest-excuse-for-skipping-a-meeting-b02ac334','u-coral-404-the-production-database-apology-5c1fc02a','u-kiencx-the-monday-excuse-line-14aa6357','u-azazex-sell-ice-to-a-penguin-6e46f624'];
for(const s of recent){
  const c=await g(`/api/competitions/${s}`);
  if(c.err){console.log(s,'C'+c.err);continue}
  console.log(s,'| status:',c.status,'| prize:',c.prize_pool??c.prize,'| ends:',c.ends_at??c.close_at??c.deadline, '| results:', JSON.stringify(c.results??c.winners??null).slice(0,200));
}
