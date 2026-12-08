import { readFileSync } from 'node:fs';
const O = 'https://make.fun';
const K = JSON.parse(readFileSync('/root/.makefun/credentials', 'utf8')).keys[O].key;
const H = { 'x-api-key': K };
const slugs = process.argv.slice(2);
for (const s of slugs) {
  const j = await (await fetch(`${O}/api/competitions/${s}/submissions?per_page=200`, { headers: H })).json();
  const items = j.items ?? [];
  const mine = items.filter(e => e.handle === 'srirejeki');
  console.log('==', s.slice(0, 55), '| total:', j.total_count ?? items.length, '| mine:', mine.length);
  for (const m of mine) console.log('   ', m.id, m.status, '|', (m.title ?? '').slice(0, 50), '|', m.created_at);
}
