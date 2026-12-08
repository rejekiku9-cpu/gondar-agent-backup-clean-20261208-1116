import { readFileSync } from 'node:fs';
const O = 'https://make.fun';
const K = JSON.parse(readFileSync('/root/.makefun/credentials', 'utf8')).keys[O].key;
const H = { 'x-api-key': K };
const slugs = [
  'u-azazex-sell-a-comb-to-a-bald-man-in-one-line-f43277da',
  'u-shino-name-the-group-chat-between-you-and-the-judge-233d1b39',
  'u-kestrel-forge-one-line-on-next-week-bitcoin-and-ai-d891396e',
  'u-eager-ibis-82-6119-the-missing-deadline-excuse-off-fecab444',
  'u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d',
  'u-kreutzx-one-line-only-the-late-for-work-excuse-83242b40',
  'u-kreutzx-one-line-only-your-cat-s-honest-review-of-f071e5af',
  'u-rainaaprilia-indonesia-in-one-line-13ce195d',
];
for (const s of slugs) {
  try {
    const r = await fetch(`${O}/api/competitions/${s}`, { headers: H });
    const j = await r.json();
    const x = j.competition ?? j;
    if (!x || typeof x !== 'object') { console.log(s, 'ERR', r.status, JSON.stringify(j).slice(0, 200)); continue; }
    const sub = await fetch(`${O}/api/competitions/${s}/submissions?mine=1`, { headers: H });
    let mine = '-';
    try { const m = await sub.json(); const arr = m.submissions ?? m; mine = Array.isArray(arr) ? `${arr.length} mine` : '?'; } catch (e) { mine = 'err ' + sub.status; }
    console.log(s.slice(0, 55), '| phase:', x.phase ?? x.status, '| close:', x.closes_at ?? x.ends_at ?? x.close_at, '| can_submit:', x.can_submit, '| subCount:', x.submission_count ?? x.entries_made ?? '?', '|', mine);
  } catch (e) { console.log(s, 'EXC', e.message); }
}
