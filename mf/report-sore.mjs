import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const g=async(u)=>{const r=await fetch(O+u,{headers:H});if(r.status!==200)return{err:r.status};return r.json()};
const me=await g('/api/me');
console.log('ME', JSON.stringify({handle:me.username||me.handle, wallet:me.wallet_address||me.wallet, usdc:me.usdc_balance??me.balance, credits:me.participation_credits??me.credits}));
const state=JSON.parse(readFileSync('/root/workspace/makefun-scan-state.json','utf8'));
const worked=state.worked||[];
const results=state.results||state.submissions||{};
console.log('worked count',worked.length);
const out=[];
for(const s of worked){
  const lb=await g(`/api/competitions/${s}/leaderboard`);
  if(lb.err){out.push([s,'LB'+lb.err]);continue}
  const items=lb.items??lb.leaderboard??lb.entries??lb;
  if(!Array.isArray(items)){out.push([s,'LB?',Object.keys(lb).join(',')]);continue}
  const i=items.findIndex(e=>JSON.stringify(e).includes('srirejeki'));
  out.push([s, i>=0?`rank ${i+1}/${lb.total_count??items.length}`:'not on LB', lb.total_count??items.length]);
}
console.log(out.map(r=>r.join(' | ')).join('\n'));
const cl=await g('/api/claims');
console.log('CLAIMS', JSON.stringify(cl).slice(0,800));
