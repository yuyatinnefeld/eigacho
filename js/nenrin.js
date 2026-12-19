import { loadData, directorLink, joinMeta, watchedEntries, el, svgEl, mmdd, showError } from './data.js';
import { setupI18n, t } from './i18n.js';

const SIZE = 560;
const C = SIZE / 2;
const CORE = 50;
const OUTER = 230;

let logData = null;
let cinemaNames = {};
let selectedYear = null;
let activeKey = null;
let hideDots = false; // 合言葉を間違えたら、このページを開き直すまで家で観た点(題名が伏せてあるもの)を隠す
let stepTo = null; // 左右キーで前後の点へ送るための入口（draw のたびに作り直す）
// 絞り込み：null | 'cinema' | 'diary'（どちらか一つだけ）
let filter = null;
const isCinema = (e) => e.where?.ja === '映画館';
const hasDiary = (e) => Boolean(e.diary);
const passes = (e) => filter === 'cinema' ? isCinema(e) : filter === 'diary' ? hasDiary(e) : true;
const dotColor = (e) => hasDiary(e) ? 'green' : isCinema(e) ? 'leaf' : 'yellow';

const keyOf = (e) => e.key;

function dayAngle(dateObj) {
  const start = new Date(dateObj.getFullYear(), 0, 1);
  const days = (new Date(dateObj.getFullYear() + 1, 0, 1) - start) / 86400000;
  const doy = (dateObj - start) / 86400000;
  return -Math.PI / 2 + (doy / days) * Math.PI * 2; // 1月1日が真上、時計回り
}

// 手で引いたような、わずかに歪んだ円（樹皮と木目用。点を置く年の輪は正円のまま）
function wobbly(r, amp, phase) {
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const d = r + amp * (Math.sin(3 * a + phase) * 0.6 + Math.sin(7 * a + phase * 2.3) * 0.4);
    pts.push(`${(C + Math.cos(a) * d).toFixed(1)},${(C + Math.sin(a) * d).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

function draw() {
  const entries = watchedEntries(logData);
  const years = [...new Set(entries.map((e) => e.year))].sort((a, b) => a - b);
  if (selectedYear === null) selectedYear = years[years.length - 1];
  // 映画館フィルター中は、輪にも映画館の点だけを描く（年の輪そのものは全件から作る）
  const visible = entries.filter(passes);
  const newest = visible[visible.length - 1];
  const active = visible.find((e) => keyOf(e) === activeKey) || null;
  const step = (OUTER - CORE) / Math.max(years.length, 1);
  const radiusOf = (year) => CORE + (years.indexOf(year) + 1) * step;

  // 題名が伏せてある点(家で観たもの)は、パスワードを入れたときだけ開く
  const open = async (e) => {
    if (logData.locked && !e.title) {
      if (!(await unlock())) return;
      e = watchedEntries(logData).find((x) => x.idx === e.idx);
    }
    activeKey = keyOf(e); selectedYear = e.year; draw();
  };

  // 年輪
  const svg = svgEl('svg', {
    viewBox: `-48 0 ${SIZE + 96} ${SIZE}`,
    role: 'img',
    'aria-label': t('rings.aria', years[0], years[years.length - 1], visible.length),
  });
  // 切り株：樹皮、木肌、木目の順に重ねる
  svg.append(svgEl('path', { d: wobbly(OUTER + 22, 4, 1), fill: 'var(--bark)' }));
  svg.append(svgEl('path', { d: wobbly(OUTER + 11, 2.5, 2), fill: 'var(--ring-ground)' }));
  for (let r = CORE + 12, i = 0; r < OUTER + 6; r += 13, i++) {
    svg.append(svgEl('path', { d: wobbly(r, 3, i * 0.7), fill: 'none', stroke: 'var(--ring-grain)', 'stroke-width': i % 3 === 0 ? 2.5 : 1 }));
  }
  for (const y of years) {
    svg.append(svgEl('circle', {
      cx: C, cy: C, r: radiusOf(y), fill: 'none',
      stroke: 'var(--ring-line)', 'stroke-width': y === selectedYear ? 3 : 1.5,
    }));
  }
  svg.append(svgEl('circle', { cx: C, cy: C, r: CORE, fill: 'var(--ring-core)' }));
  svg.append(svgEl('text', { x: C, y: C + 5, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--ink)' }, t('rings.core')));
  const [winter, spring, summer, autumn] = t('seasons');
  const seasonLabels = [[winter, C, 18, 'middle'], [spring, SIZE + 44, C + 5, 'end'], [summer, C, SIZE - 4, 'middle'], [autumn, -44, C + 5, 'start']];
  for (const [label, x, y, anchor] of seasonLabels) {
    svg.append(svgEl('text', { x, y, 'text-anchor': anchor, 'font-size': 13, fill: 'var(--muted)' }, label));
  }
  for (const y of years) {
    svg.append(svgEl('text', {
      x: C - radiusOf(y), y: C + 4, 'text-anchor': 'middle', 'font-size': 12,
      fill: 'var(--brown)', stroke: 'var(--ring-ground)', 'stroke-width': 4, 'paint-order': 'stroke',
      'font-weight': y === selectedYear ? 700 : 400,
    }, String(y)));
  }
  // 覚書（深緑）＞映画館（緑）＞家（黄）の順に上へ。隠れないよう後から描く
  const rank = { yellow: 0, leaf: 1, green: 2 };
  const drawOrder = (hideDots ? visible.filter((e) => e.title) : visible).slice().sort((a, b) => rank[dotColor(a)] - rank[dotColor(b)]);
  for (const e of drawOrder) {
    const a = dayAngle(e.dateObj);
    const r = radiusOf(e.year);
    const x = C + Math.cos(a) * r;
    const y = C + Math.sin(a) * r;
    const g = svgEl('g', {
      class: 'dot-btn', role: 'button', tabindex: 0,
      'aria-label': [e.dateEstimated ? e.year : e.date, e.title, e.director].filter(Boolean).join(' · '),
      onclick: () => open(e),
      onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(e); } },
    });
    g.append(svgEl('circle', { cx: x, cy: y, r: 16, fill: 'transparent' }));
    if (e === newest) g.append(svgEl('circle', { cx: x, cy: y, r: 12, fill: 'none', stroke: `var(--${dotColor(e)})`, 'stroke-width': 2 }));
    g.append(svgEl('circle', {
      cx: x, cy: y, r: e === active ? 8 : (e.dateEstimated ? 4 : 6),
      fill: e.year === selectedYear ? `var(--${dotColor(e)})` : `var(--${dotColor(e)}-soft)`,
      'fill-opacity': e.dateEstimated && e !== active ? 0.6 : 1,
      stroke: 'var(--white)', 'stroke-width': e === active ? 2.5 : 1,
    }));
    svg.append(g);
  }
  document.getElementById('rings').replaceChildren(svg);

  // ひとこと：点を押したときだけ出す
  const note = document.getElementById('note');
  if (active) {
    note.hidden = false;
    const parts = [el('div', {}, el('b', {}, active.title), '　', joinMeta([directorLink(active.director), active.dateEstimated ? t('rings.estimated', active.year) : active.date.replaceAll('-', '.')]),
      active.cinema && cinemaNames[active.cinema] ? [' · ', el('a', { href: `kancho#${active.cinema}` }, cinemaNames[active.cinema])] : null)];
    if (active.note) parts.push(el('div', {}, active.note));
    if (active.diary) parts.push(el('a', { class: 'note-diary', href: `oboegaki#${active.anchor}` }, t('rings.readDiary')));
    // 前後に送る：点を探しに行かなくても、日付順に一本ずつ移れる
    const i = visible.indexOf(active);
    const go = (d, keepFocus) => {
      const e = visible[i + d];
      if (!e) return;
      open(e);
      if (keepFocus) document.querySelector(`.step-btn[data-d="${d}"]`)?.focus();
    };
    stepTo = go;
    parts.unshift(el('div', { class: 'note-step' },
      el('button', { type: 'button', class: 'step-btn', 'data-d': -1, 'aria-label': t('rings.prev'), disabled: i <= 0 ? '' : null, onclick: () => go(-1, true) }, '‹'),
      el('button', { type: 'button', class: 'step-btn', 'data-d': 1, 'aria-label': t('rings.next'), disabled: i >= visible.length - 1 ? '' : null, onclick: () => go(1, true) }, '›'),
    ));
    note.replaceChildren(...parts);
  } else {
    stepTo = null;
    note.hidden = true;
    note.replaceChildren();
  }

  document.querySelector('.top-directors').hidden = logData.locked;
  document.getElementById('log-toggle').hidden = logData.locked;
  drawLog(entries);
  drawTop(entries, years);
}

let topYear = '';

function drawTop(entries, years) {
  const sel = document.getElementById('top-year');
  sel.replaceChildren(el('option', { value: '' }, t('top.all')), ...[...years].reverse().map((y) => el('option', { value: y }, String(y))));
  sel.value = topYear;
  sel.onchange = () => { topYear = sel.value; drawTop(entries, years); };
  const counts = new Map();
  for (const e of entries) {
    if (!e.director || (topYear && String(e.year) !== topYear)) continue;
    counts.set(e.director, (counts.get(e.director) || 0) + 1);
  }
  document.getElementById('top-total').textContent = t('top.total', [...counts.values()].reduce((a, b) => a + b, 0));
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
  document.getElementById('top-list').replaceChildren(...top.map(([name, n], i) => el('li', {},
    el('span', { class: 'top-rank' }, String(i + 1)),
    el('span', { class: 'top-name' }, directorLink(name)),
    el('span', { class: 'top-n' }, t('top.count', n)),
  )));
}

// ページの一番下の、閉じたままの記録。数や評価は出さない。

function drawLog(entries) {
  const rows = [];
  let lastYear = null;
  const shown = entries.filter((e) => passes(e) && (!logData.locked || e.title));
  for (const e of shown.slice().reverse()) {
    if (e.year !== lastYear) {
      rows.push(el('li', { class: 'log-year' }, String(e.year)));
      lastYear = e.year;
    }
    rows.push(el('li', { class: e.dateEstimated ? 'log-line est' : 'log-line' },
      e.dateEstimated ? null : el('span', { class: 'log-date' }, mmdd(e.dateObj)),
      el('span', { class: 'log-title' }, e.diary ? el('a', { href: `oboegaki#${e.anchor}` }, e.title) : e.title),
      el('span', { class: 'log-meta' }, directorLink(e.director)),
    ));
  }
  document.getElementById('log-list').replaceChildren(...rows);
  document.getElementById('log-sample').textContent = logData.sample ? t('log.sample') : '';
}

function setLogOpen(open) {
  document.getElementById('log-body').hidden = !open;
  document.getElementById('log-toggle').setAttribute('aria-expanded', String(open));
}

// 題名つきの記録はパスワードの奥。見たいときだけ復号して、描き直す
async function unlock() {
  if (!logData.locked) return true;
  try {
    logData = (await loadData(['log'])).log;
  } catch (err) {
    if (err.wrong) { hideDots = true; draw(); }
    return false;
  }
  activeKey = null;
  draw();
  return true;
}

document.getElementById('log-toggle').addEventListener('click', async (ev) => {
  const btn = ev.currentTarget;
  if (btn.getAttribute('aria-expanded') !== 'true' && !filter && !(await unlock())) return;
  setLogOpen(btn.getAttribute('aria-expanded') !== 'true');
});

// 映画館／覚書で絞る。片方を押すともう片方は外れる。押したら記録も開く
const filterButtons = { cinema: document.getElementById('log-cinema'), diary: document.getElementById('log-diary') };
for (const [key, btn] of Object.entries(filterButtons)) {
  btn.addEventListener('click', () => {
    filter = filter === key ? null : key;
    for (const [k, b] of Object.entries(filterButtons)) b.setAttribute('aria-pressed', String(filter === k));
    // 絞り込みの一覧は公開分だけ。家で観たものも並ぶ「すべて」は、鍵が開くまで閉じる
    if (filter) setLogOpen(true);
    else if (logData?.locked) setLogOpen(false);
    if (logData) draw();
  });
}

// 点を開いているあいだは、左右キーでも前後に送れる
document.addEventListener('keydown', (ev) => {
  if (!stepTo || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
  if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepTo(-1); }
  if (ev.key === 'ArrowRight') { ev.preventDefault(); stepTo(1); }
});

setupI18n(() => logData && draw());

// 題名なしの点だけで先に描く。同じタブで一度パスワードを入れていれば、そのまま開く
loadData(['logPublic', 'cinemas'])
  .then(async (data) => {
    cinemaNames = Object.fromEntries(data.cinemas.items.map((c) => [c.id, c.name]));
    logData = data.logPublic; draw();
    try { logData = (await loadData(['log'], { silent: true })).log; draw(); } catch { /* 鍵がかかったまま */ }
  })
  .catch((e) => showError(document.getElementById('rings'), e));
