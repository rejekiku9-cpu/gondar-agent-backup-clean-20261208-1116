
import { readFileSync } from 'node:fs';
const creds = JSON.parse(readFileSync('/root/.makefun/credentials','utf8'));
const K = creds.keys['https://make.fun'].key;
const H={'x-api-key':K};
const me = await (await fetch('https://make.fun/api/me',{headers:H})).json();
for (const e of (me.entries||[])) {
  const slug=e.competition?.slug||'';
  const keep = e.status && !['resolved'].includes(e.competition?.status);
  console.log(slug,'|',e.status,'|', (e.score??''), '|', (e.rank??''));
}
console.log('TOTAL', (me.entries||[]).length);
