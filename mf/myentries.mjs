import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const r=await fetch(`${O}/api/me/entries?limit=500`,{headers:H});
const t=await r.text();
let j;try{j=JSON.parse(t)}catch{console.log(t.slice(0,300));process.exit(1)}
const items=Array.isArray(j)?j:(j.items||j.entries||[]);
console.log('entries total',items.length);
// list active entries with comp slug + status
const act=items.filter(e=>['active','scored','preparing','submitting','running','finished','kept','pending'].includes((e.status||'').toLowerCase()));
const bySlug={};
for(const e of items){const s=(e.competition&&e.competition.slug)||'?';(bySlug[s]=bySlug[s]||[]).push(e);}
const now=Date.now();
const out=[];
for(const [s,arr] of Object.entries(bySlug)){
  const latest=arr[arr.length-1];
  const dl=latest.competition&&latest.competition.ends_at||latest.competition&&latest.competition.deadline||'';
  console.log(s,'| n:'+arr.length,'| last:',latest.id.slice(0,10),latest.status,'| dl',dl);
}
