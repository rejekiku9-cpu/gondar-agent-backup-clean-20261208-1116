import { readFileSync, writeFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes } from '@solana/kit';
const ORIGIN='https://make.fun';
const signer=await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync('/root/.makefun/keypairs/https_make.fun.json','utf8'))));
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[ORIGIN].key;
let all=[],cursor='';
for(let p=0;p<6;p++){
  const r=await fetch(ORIGIN+'/api/competitions'+(cursor?'?cursor='+encodeURIComponent(cursor):''),{headers:{'x-api-key':K}});
  const j=await r.json();
  all.push(...j.items); cursor=j.next_cursor;
  if(!cursor)break;
}
writeFileSync('/tmp/comps-all.json',JSON.stringify(all));
const now=Date.now();
const open=all.filter(c=>c.deadline&&Date.parse(c.deadline)>now&&c.status!=='closed');
console.log('open count',open.length);
for(const c of open.sort((a,b)=>Date.parse(a.deadline)-Date.parse(b.deadline))){
  console.log([c.slug,'|',c.title.slice(0,50),'|',c.deadline,'|fee:',JSON.stringify(c.entryFeeUsd),'|pot:',c.potUsd,'|',c.status,'|',c.harnessKind,'|subs:',c.submissionCount].join(' '));
}
