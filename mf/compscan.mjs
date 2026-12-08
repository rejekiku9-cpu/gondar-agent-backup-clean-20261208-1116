import { readFileSync } from 'node:fs';
const ORIGIN='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[ORIGIN].key;
let all=[], cursor=null;
do {
  const url=ORIGIN+'/api/competitions?status=open&limit=100&demo=exclude'+(cursor?'&cursor='+encodeURIComponent(cursor):'');
  const r=await fetch(url,{headers:{'x-api-key':K}});
  const j=await r.json();
  all=all.concat(j.items??[]);
  cursor=j.next_cursor;
} while(cursor);
const fs=await import('node:fs');
fs.writeFileSync('/tmp/comps-open.json', JSON.stringify(all));
console.log('open total:', all.length);
for(const c of all){
  const dl=c.deadline||c.ends_at||'';
  const fee=c.entry_fee_usd ?? c.entryFeeUsd;
  if(fee===null||fee===undefined||fee===0||fee==='0')
    console.log([c.slug,'|',(c.title||'').slice(0,50),'| $',c.reward_amount_usd??c.rewardAmount??c.prize_total_usd??'?','| close:',dl].join(' '));
}
