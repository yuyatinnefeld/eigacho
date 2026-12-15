import { t, lang } from './i18n.js';

// 映画帳: データ読み込みと共通ヘルパー
// データはすべて data/ 配下の静的JSON。

const DATA_FILES = {
  log: 'data/log.json',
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

export async function loadData(names) {
  directorIds = await fetch('data/directors.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const entries = await Promise.all(names.map(async (name) => {
    const res = await fetch(DATA_FILES[name], { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${DATA_FILES[name]} を読めませんでした (${res.status})`);
    const json = await res.json();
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
    .map((item) => {
      const dateObj = new Date(`${item.date}T12:00:00`);
      return {
        ...item,
        key: `${item.date}|${pickText(item.title)}`,
        anchor: `d-${item.date}-${String(item.title?.en ?? item.title?.ja ?? item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
        filmYear: item.year,
        dateObj,
        year: dateObj.getFullYear(),
        month: dateObj.getMonth(),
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
