import { t, lang } from './i18n.js';

// 映画帳: データ読み込みと共通ヘルパー
// データはすべて data/ 配下の静的JSON。

const DATA_FILES = {
  log: 'data/log.enc.json',
  logPublic: 'data/log.public.json',
  recommendations: 'data/recommendations.json',
  missed: 'data/missed.json',
  cinemas: 'data/cinemas.json',
};

const SUPPORTED_SCHEMA = 1;

// 監督名 → 監督帳(kantokucho.com)のID。data/directors.json は tools/link_directors.py で生成
let directorIds = {};

export function directorLink(name) {
  const id = name && directorIds[name];
  if (!id) return name || '';
  if (Array.isArray(id)) {
    const [sep, parts] = id;
    return parts.flatMap(([label, pid], i) => (i ? [sep, directorLink1(label, pid)] : [directorLink1(label, pid)]));
  }
  return directorLink1(name, id);
}

function directorLink1(name, id) {
  return el('a', { class: 'director-link', href: `https://kantokucho.com/${lang()}/d/${id}/`, target: '_blank', rel: 'noopener' }, name);
}

// 区切り「 · 」で連結(監督名はリンクになりうるのでノード配列で返す)
export function joinMeta(parts) {
  return parts.filter(Boolean).flatMap((p, i) => (i ? [' · ', p] : [p]));
}

// 入力欄つきのダイアログ。閉じるときにフォーカスを外して、スマホのキーボードを引っ込める
function ask(label, withInput) {
  return new Promise((resolve) => {
    const input = withInput ? el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', enterkeyhint: 'go', 'aria-label': label }) : null;
    const dlg = el('dialog', { class: 'lock' },
      el('form', { method: 'dialog' },
        el('p', {}, label),
        input,
        el('div', { class: 'lock-actions' },
          withInput ? el('button', { type: 'button', class: 'lock-cancel', onclick: () => dlg.close('cancel') }, t('lock.back')) : null,
          el('button', { type: 'submit', class: 'button', value: 'ok' }, 'OK'),
        ),
      ),
    );
    dlg.addEventListener('close', () => {
      input?.blur();
      document.activeElement?.blur();
      const answer = dlg.returnValue === 'ok' ? (input ? input.value : '') : null;
      dlg.remove();
      resolve(answer);
    });
    document.body.append(dlg);
    dlg.showModal();
    input?.focus();
  });
}

// 暗号化されたJSON(tools/encrypt-log.mjs)を、パスワードで復号する。パスワードはタブを閉じるまで覚える
async function decryptJson(box, file, silent) {
  const unb64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
  for (;;) {
    let pw = null;
    try { pw = sessionStorage.getItem('eigacho.pw'); } catch { /* 保存できなくても続ける */ }
    if (!pw && silent) throw new Error('locked');
    if (!pw) pw = await ask(t('lock.prompt'), true);
    if (pw === null) throw new Error(`${file}: ${t('lock.cancel')}`);
    try {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(box.salt), iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data));
      try { sessionStorage.setItem('eigacho.pw', pw); } catch { /* 同上 */ }
      return JSON.parse(new TextDecoder().decode(buf));
    } catch {
      try { sessionStorage.removeItem('eigacho.pw'); } catch { /* 同上 */ }
      if (silent) throw new Error('locked');
      await ask(t('lock.wrong'), false);
      throw Object.assign(new Error(`${file}: ${t('lock.cancel')}`), { wrong: true });
    }
  }
}

export async function loadData(names, { silent = false } = {}) {
  directorIds = await fetch('data/directors.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const entries = await Promise.all(names.map(async (name) => {
    const res = await fetch(DATA_FILES[name], { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${DATA_FILES[name]} を読めませんでした (${res.status})`);
    let json = await res.json();
    if (json.enc) json = await decryptJson(json, DATA_FILES[name], silent);
    if (json.schema !== SUPPORTED_SCHEMA) {
      throw new Error(`${DATA_FILES[name]} のschema ${json.schema} には未対応です`);
    }
    return [name, json];
  }));
  return Object.fromEntries(entries);
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const SVG_NS = 'http://www.w3.org/2000/svg';
export function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function workMeta(director, year, countries) {
  return joinMeta([directorLink(director), year, (countries || []).join('/')]);
}

// 鑑賞記録を、日付順（古い順）のリストにする
export function watchedEntries(log) {
  const L = lang();
  const pickText = (v) => (v && typeof v === 'object' ? (v[L] ?? v.ja) : v);
  return log.items
    .map((item, i) => {
      const dateObj = new Date(`${item.date}T12:00:00`);
      return {
        ...item,
        key: `${item.date}|${pickText(item.title) ?? i}`,
        anchor: `d-${item.date}-${String(item.title?.en ?? item.title?.ja ?? item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
        filmYear: item.year,
        dateObj,
        year: dateObj.getFullYear(),
        month: dateObj.getMonth(),
        idx: i,
        titleEn: item.title?.en ?? pickText(item.title),
        title: pickText(item.title),
        director: pickText(item.director),
        whereText: pickText(item.where),
      };
    })
    .sort((a, b) => a.dateObj - b.dateObj);
}

export function seasonOf(month) {
  const [winter, spring, summer, autumn] = t('seasons');
  if (month === 11 || month <= 1) return winter;
  if (month <= 4) return spring;
  if (month <= 7) return summer;
  return autumn;
}

export function mmdd(dateObj) {
  return `${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;
}

export function showError(container, error) {
  container.replaceChildren(el('p', { class: 'note-box' }, t('error', error.message)));
  console.error(error);
}

// ポスター: Wikipedia(キー不要)の記事サムネイルから引く。画像は保存せず、URLだけタブ内に覚える
export async function posterUrl(term, year) {
  const k = `eigacho.poster|${term}|${year}`;
  try { const c = sessionStorage.getItem(k); if (c !== null) return c; } catch { /* 覚えられなくても続ける */ }
  let url = '';
  try {
    const api = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&origin=*&srsearch=';
    const hit = (await (await fetch(`${api}${encodeURIComponent(`${term} ${year} film`)}`)).json()).query.search[0];
    const norm = (v) => v.replace(/\(.*?\)/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (hit && norm(term).includes(norm(hit.title))) {
      const sum = await (await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`)).json();
      if (sum.thumbnail && /film|movie/i.test(`${hit.title} ${sum.description || ''}`)) url = sum.thumbnail.source;
    }
  } catch { /* 取れなければ文字だけ */ }
  try { sessionStorage.setItem(k, url); } catch { /* 同上 */ }
  return url;
}
