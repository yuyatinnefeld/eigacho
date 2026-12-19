// private/log.json を暗号化して data/log.enc.json に書く。年輪の点だけ描ける、題名なしの data/log.public.json も書く。使い方: PW=パスワード node tools/encrypt-log.mjs
import { webcrypto as c } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const pw = process.env.PW;
if (!pw) { console.error('PW=パスワード を指定してください'); process.exit(1); }
const enc = new TextEncoder();
const salt = c.getRandomValues(new Uint8Array(16));
const iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync('private/log.json'));
const b64 = (b) => Buffer.from(b).toString('base64');
writeFileSync('data/log.enc.json', JSON.stringify({ enc: 1, salt: b64(salt), iv: b64(iv), data: b64(data) }) + '\n');
const full = JSON.parse(readFileSync('private/log.json', 'utf8'));
const items = full.items.map(({ date, where, cinema, checked, diary }) => ({ date, where, cinema, checked, ...(diary ? { diary: true } : {}) }));
writeFileSync('data/log.public.json', JSON.stringify({ schema: full.schema, locked: true, sample: full.sample, items }, null, 1) + '\n');
console.log('wrote data/log.enc.json, data/log.public.json');
