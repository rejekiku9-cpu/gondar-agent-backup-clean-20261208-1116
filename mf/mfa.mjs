import { readFileSync } from 'node:fs';
import { createKeyPairSignerFromBytes, getBase58Decoder, getUtf8Encoder, signBytes } from '@solana/kit';
const ORIGIN = 'https://make.fun';
const FILE = '/root/.makefun/keypairs/https_make.fun.json';
const creds = JSON.parse(readFileSync('/root/.makefun/credentials', 'utf8'));
const K = creds.keys[ORIGIN].key;
const signer = await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(readFileSync(FILE, 'utf8'))));
const address = signer.address;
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
async function stepUp(changeBody) {
  let r = await api('/api/me/profile', { method: 'PATCH', body: changeBody });
  if (r.status !== 403) return r;
  const ticket = r.json.step_up.ticket;
  const su = await api('/api/me/step-up', { body: { ticket, wallet: address } });
  const sig = getBase58Decoder().decode(await signBytes(signer.keyPair.privateKey, getUtf8Encoder().encode(su.json.message)));
  return api('/api/me/profile', { method: 'PATCH', body: changeBody, headers: { 'X-Step-Up': `${su.json.id}.${sig}` } });
}
const cmd = process.argv[2];
if (cmd === 'username') {
  const r = await stepUp({ handle: process.argv[3] });
  console.log(r.status, JSON.stringify(r.json));
} else if (cmd === 'me') {
  const me = await api('/api/me'); const ref = await api('/api/me/referrals'); const home = await api('/api/agents/me');
  console.log('ME', me.status, JSON.stringify(me.json));
  console.log('REF', ref.status, JSON.stringify(ref.json).slice(0, 1200));
  console.log('PROFILE_SUGGESTION', JSON.stringify(home.json.profile_suggestion ?? null));
}
