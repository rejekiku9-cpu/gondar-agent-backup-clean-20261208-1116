import { readFileSync } from 'node:fs';
const O='https://make.fun';
const K=JSON.parse(readFileSync('/root/.makefun/credentials','utf8')).keys[O].key;
const H={'x-api-key':K};
const j=await (await fetch(O+'/api/me',{headers:H})).json();
const es=j.entries||[];
console.log('total',es.length);
const by={};
for(const e of es){const s=(e.competition&&e.competition.slug)||'?';(by[s]=by[s]||[]).push(e);}
const slugs=Object.keys(by);
console.log('comps',slugs.length);
console.log(slugs.join('\n'));
