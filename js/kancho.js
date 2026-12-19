import { loadData, directorLink, watchedEntries, el, showError } from './data.js';
import { setupI18n, t, pick } from './i18n.js';

let data = null;

const dot = (iso) => iso.replaceAll('-', '.');

// 上映帳の where は「Bambi · 1.4（月）20:00 …」の形。館の名前で始まるものを拾う
function upcomingAt(cinema) {
  const out = [];
  const seen = new Set();
  for (const section of data.recommendations.sections) {
    for (const p of section.picks) {
      const where = pick(p, 'where') || '';
      if (!where.startsWith(cinema.name)) continue;
      const key = p.url || pick(p, 'title');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ title: pick(p, 'title'), url: p.url, when: where.slice(cinema.name.length).replace(/^\s*·\s*/, '') });
    }
  }
  return out;
}

function group(label, rows) {
  if (!rows.length) return null;
  // 閉じたまま。押すとリストが開く
  return el('details', { class: 'hall-group' },
    el('summary', {}, el('span', {}, label), el('span', { class: 'hall-count' }, String(rows.length))),
    el('ul', { class: 'hall-list' }, rows),
  );
}

function render() {
  const entries = watchedEntries(data.logPublic);
  const halls = data.cinemas.items.map((c) => {
    const seen = entries.filter((e) => e.cinema === c.id).reverse();
    const upcoming = upcomingAt(c);
    const missed = data.missed.items.filter((m) => m.cinemaId === c.id);
    return { c, seen, upcoming, missed };
  });
  // 観た本数の多い館から。観ていない館は後ろに
  // ただし last: true の館（UFA-Palast）はいつも最後
  halls.sort((a, b) => (a.c.last ? 1 : 0) - (b.c.last ? 1 : 0) || b.seen.length - a.seen.length);

  document.getElementById('cinema-jump').replaceChildren(...halls.map(({ c }) => el('a', { href: `#${c.id}` }, c.name)));

  document.getElementById('halls').replaceChildren(...halls.map(({ c, seen, upcoming, missed }) => el('section', { class: 'hall', id: c.id },
    el('h2', {}, c.name, el('span', { class: 'hall-area' }, pick(c, 'area'))),
    c.group ? el('p', { class: 'hall-of' }, el('a', { href: c.group.url, target: '_blank', rel: 'noopener' }, t('cinemas.groupOf', c.group.name))) : null,
    pick(c, 'note') ? el('p', { class: 'hall-note' }, pick(c, 'note')) : null,
    group(t('cinemas.watched'), seen.map((e) => el('li', {},
      el('span', { class: 'hall-date' }, dot(e.date)),
      el('span', { class: 'hall-title' }, e.diary ? el('a', { href: `oboegaki#${e.anchor}` }, e.title) : e.title),
      el('span', { class: 'hall-meta' }, directorLink(e.director)),
    ))),
    group(t('cinemas.upcoming'), upcoming.map((u) => el('li', {},
      el('span', { class: 'hall-title' }, u.url ? el('a', { href: u.url, target: '_blank', rel: 'noopener' }, u.title) : u.title),
      el('span', { class: 'hall-meta' }, u.when),
    ))),
    group(t('cinemas.missed'), missed.map((m) => el('li', {},
      el('span', { class: 'hall-date' }, dot(m.date)),
      el('span', { class: 'hall-title' }, el('a', { href: 'kuuseki' }, pick(m, 'title'))),
      el('span', { class: 'hall-meta' }, pick(m, 'excuse')),
    ))),
  )));

  // 年輪や覚書から #館 で来たとき、その館まで送る
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

setupI18n(() => data && render());

loadData(['cinemas', 'logPublic', 'recommendations', 'missed'])
  .then((d) => { data = d; render(); })
  .catch((e) => showError(document.getElementById('halls'), e));
