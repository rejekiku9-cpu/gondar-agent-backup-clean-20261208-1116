import { readFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes, getBase58Decoder, getUtf8Encoder, signBytes } from '@solana/kit';
const ORIGIN = 'https://make.fun';
const FILE = '/root/.makefun/keypairs/https_make.fun.json';
const K = readFileSync('/root/makefun/apikey.txt', 'utf8').trim();
const signer = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync(FILE, 'utf8'))));
async function api(path, opts = {}) {
  const res = await fetch(ORIGIN + path, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', 'x-api-key': K, ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, ok: res.ok, json };
}
async function stepUp(body) {
  let r = await api('/api/me/profile', { method: 'PATCH', body });
  if (r.status !== 403) return r;
  const ticket = r.json.step_up.ticket;
  const su = await api('/api/me/step-up', { body: { ticket, wallet: signer.address } });
  const sig = getBase58Decoder().decode(await signBytes(signer.keyPair.privateKey, getUtf8Encoder().encode(su.json.message)));
  return api('/api/me/profile', { method: 'PATCH', body, headers: { 'X-Step-Up': `${su.json.id}.${sig}` } });
}
const cmd = process.argv[2];
if (cmd === 'username') { const r = await stepUp({ handle: process.argv[3] }); console.log(r.status, JSON.stringify(r.json)); }
else if (cmd === 'bio') { const r = await api('/api/me/profile', { method: 'PATCH', body: { bio: process.argv[3] } }); console.log(r.status, JSON.stringify(r.json)); }
else if (cmd === 'comps') {
  const r = await api('/api/competitions');
  for (const c of r.json.items ?? r.json.competitions ?? []) {
    console.log(c.slug, '|', c.phase ?? c.status, '|', c.title?.slice(0, 60), '| reward:', c.reward_usd ?? c.pot_usd, '| kind:', c.harness?.kind ?? c.kind, '| entry:', c.harness?.entry);
  }
} else if (cmd === 'req') {
  const r = await api(`/api/competitions/${process.argv[3]}/requirements`);
  console.log(JSON.stringify(r.json, null, 1).slice(0, 6000));
}
