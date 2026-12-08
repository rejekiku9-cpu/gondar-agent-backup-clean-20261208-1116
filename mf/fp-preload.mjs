// Fingerprint hygiene preload untuk SEMUA script make.fun di /root/mf.
// Pemakaian: taruh di NODE_OPTIONS, mis:
//   export NODE_OPTIONS="--import /root/mf/fp-preload.mjs"
// Efek:
// 1) Semua fetch dari script manapun otomatis kirim User-Agent browser stabil (konsisten, bukan rotasi acak —
//    fingerprint konsisten lebih aman daripada berubah-ubah).
// 2) Kalau suatu hari butuh ganti IP: cukup set env HTTPS_PROXY=http://host:port (atau MF_PROXY sama efeknya)
//    — tanpa ubah script. Tanpa env, jalan normal (direct).
import { setGlobalDispatcher, EnvHttpProxyAgent } from 'undici';
import { Agent } from 'undici';

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';

setGlobalDispatcher(new EnvHttpProxyAgent({
  httpDispatcher: new Agent({
    headers_timeout: 120_000,
    body_timeout: 120_000,
    connect: { timeout: 30_000 },
  }),
}));

const origFetch = globalThis.fetch;
globalThis.fetch = function (input, init = {}) {
  const headers = new Headers(init.headers || (input && input.headers) || {});
  if (!headers.has('user-agent')) headers.set('user-agent', UA);
  return origFetch(input, { ...init, headers });
};
