
import { readFileSync } from 'node:fs';
const creds = JSON.parse(readFileSync('/root/.makefun/credentials','utf8'));
const K = creds.keys['https://make.fun'].key;
for (const path of ['/api/me/entries?limit=100','/api/entries?limit=100&mine=1','/api/me/submissions?limit=100']) {
  const r = await fetch('https://make.fun'+path, {headers:{'x-api-key':K}});
  const t = await r.text();
  console.log('PATH', path, r.status, t.slice(0,300));
}
