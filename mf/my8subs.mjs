import { readFileSync } from 'node:fs';
const O = 'https://make.fun';
const K = JSON.parse(readFileSync('/root/.makefun/credentials', 'utf8')).keys[O].key;
const H = { 'x-api-key': K };
const slugs = process.argv.slice(2);
for (const s of slugs) {
  const r = await fetch(`${O}/api/competitions/${s}/submissions?mine=1`, { headers: H });
  const t = await r.text();
  let arr = null;
  try { const j = JSON.parse(t); arr = j.submissions ?? j.items ?? (Array.isArray(j) ? j : null); } catch {}
  if (Array.isArray(arr)) {
    console.log(s.slice(0, 50), '->', arr.length, 'mine:', arr.map(a => `${(a.id ?? '').slice(0, 8)} ${a.status ?? ''}`).join(', ') || '(none)');
  } else {
    console.log(s.slice(0, 50), 'HTTP', r.status, t.slice(0, 150));
  }
}
