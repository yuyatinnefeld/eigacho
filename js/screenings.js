import { loadData, el, workMeta, posterUrl, showError } from './data.js';
import { setupI18n, t, pick } from './i18n.js';

let reco = null;
let pool = [];
let lastPick = -1;

function filmCard(item) {
  const where = pick(item, 'where');
  const url = item.url;
  const art = el('div', { class: 'card-art' });
  const card = el('article', { class: 'card' }, art,
    el('div', { class: 'card-body' },
      el('span', { class: 'title' }, pick(item, 'title')),
      el('span', { class: 'meta' }, workMeta(pick(item, 'director'), item.year, item.countries)),
      el('span', { class: 'reason' }, pick(item, 'reason')),
      where ? el('span', { class: 'place' }, url ? el('a', { href: url, target: '_blank', rel: 'noopener' }, where) : where) : null,
    ),
  );
  const show = (src) => { if (src) art.replaceChildren(el('img', { src, alt: '', loading: 'lazy' })); };
  const term = item.en?.title ?? item.title;
  if (item.poster) show(item.poster);
  else if (item.year) posterUrl(term, item.year).then(show);
  return card;
}

function showTonight() {
  const box = document.getElementById('tonight');
  if (lastPick < 0) {
    box.replaceChildren(el('span', { class: 'empty' }, t('tonight.empty')));
    return;
  }
  const { item, section } = pool[lastPick];
  const where = pick(item, 'where');
  box.replaceChildren(
    el('div', { class: 'tonight-pick' },
      el('span', { class: 'title' }, pick(item, 'title')),
      el('span', { class: 'meta' }, workMeta(pick(item, 'director'), item.year, item.countries)),
      el('span', { class: 'chip' }, pick(section, 'title')),
    ),
    el('div', { class: 'reason' }, `${pick(item, 'reason')}${where ? ` — ${where}` : ''}`),
  );
}

function render() {
  const sections = reco.sections.filter((s) => s.picks.length > 0);

  document.getElementById('shelves').replaceChildren(...sections.map((s) => el('section', { class: 'shelf' },
    el('h2', { class: 'rule' }, pick(s, 'title')),
    pick(s, 'sub') ? el('div', { class: 'sub' }, pick(s, 'sub')) : null,
    el('div', { class: 'picks' }, s.picks.map(filmCard)),
  )));

  const updated = reco.updatedAt ? reco.updatedAt.replaceAll('-', '.') : '';
  document.getElementById('footnote').textContent = updated ? t('updated', updated) : '';

  // 今日の一本：同じ作品が複数の列にあっても一度だけ
  const seen = new Set();
  pool = [];
  for (const s of sections) {
    for (const p of s.picks) {
      if (seen.has(p.url || p.title)) continue;
      seen.add(p.url || p.title);
      pool.push({ item: p, section: s });
    }
  }
  showTonight();
}

document.getElementById('pick').addEventListener('click', () => {
  if (!pool.length) return;
  let next = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && next === lastPick) next = (next + 1) % pool.length;
  lastPick = next;
  showTonight();
});

setupI18n(() => reco && render());

loadData(['recommendations'])
  .then(({ recommendations }) => { reco = recommendations; render(); })
  .catch((e) => showError(document.getElementById('shelves'), e));
