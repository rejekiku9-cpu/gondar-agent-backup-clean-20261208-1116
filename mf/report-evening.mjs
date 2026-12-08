import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
// our open entries
const seen=new Map(); let before=null;
for(let i=0;i<10;i++){
  const j=await (await fetch(O+`/api/me?limit=100${before?`&before=${encodeURIComponent(before)}`:''}`,{headers:H})).json();
  const arr=j.entries||[]; if(!arr.length) break;
  for(const s of arr) if(!seen.has(s.id)) seen.set(s.id,s);
  const nb=arr[arr.length-1].created_at; if(nb===before) break; before=nb; if(seen.size>=182) break;
}
const perSlug=new Map();
for(const s of seen.values()){ const sl=s.competition?.slug; if(sl&&!perSlug.has(sl)) perSlug.set(sl,s); }
const fs=await import('node:fs');
const openComps=JSON.parse(fs.readFileSync('/tmp/comps-open.json','utf8'));
const compInfo=new Map(openComps.map(c=>[c.slug,c]));
const results=[];
for(const [slug,entry] of perSlug){
  const c0=compInfo.get(slug); if(!c0) continue; // not open anymore
  const r=await fetch(`${O}/api/competitions/${slug}/leaderboard`,{headers:H});
  let rank=null,total='?',blind=false,note='';
  if(r.status===200){
    const j=await r.json();
    const rows=j.entries||[];
    total=j.total_count??rows.length;
    const idx=rows.findIndex(e=>e.handle==='srirejeki'||(e.submission_id??'')===entry.id);
    if(idx>=0) rank=idx+1;
    if(j.metrics_withheld||j.blind_rounds_note||j.view==='blind'){blind=true; note=(j.blind_rounds_note||'').slice(0,60);}
  }
  results.push({slug,title:c0.title.slice(0,45),deadline:c0.deadline,prize:c0.reward_amount_usd,paidPlaces:c0.paidPlaces??(c0.prizeBands?.length),rank,blind,note,entryStatus:entry.status,entryId:entry.id});
}
results.sort((a,b)=>new Date(a.deadline)-new Date(b.deadline));
for(const x of results){
  console.log([x.deadline,'WIB',new Date(x.deadline).toISOString().slice(11,16),'| rank:',x.rank??(x.blind?'BLIND':'belum ada rank'),'| paid:',x.paidPlaces,'| $'+x.prize,'|',x.slug.slice(0,55),'| entry:',x.entryStatus].join(' '));
  if(x.note)console.log('   note:',x.note);
}
// free comps open without our entry, soonest deadline
const ours=new Set(perSlug.keys());
const cand=openComps.filter(c=>!ours.has(c.slug)&&(c.entry_fee_usd==null||c.entry_fee_usd===0)&&new Date(c.deadline)>Date.now())
  .sort((a,b)=>new Date(a.deadline)-new Date(b.deadline)).slice(0,12);
console.log('\n--- FREE BELUM DIGARAP (soonest) ---');
for(const c of cand) console.log(c.deadline,'WIB',new Date(c.deadline).toISOString().slice(11,16),'| $'+(c.reward_amount_usd??'?'),'|',c.slug.slice(0,60),'|',(c.title||'').slice(0,45));
