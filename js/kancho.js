import { loadData, directorLink, watchedEntries, el, svgEl, showError } from './data.js';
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

// 館の頭文字を、見出しの色帯の上に濃い丸で置く
function facade(name) {
  return svgEl('svg', { class: 'hall-art', viewBox: '0 0 32 32', role: 'img', 'aria-label': name },
    svgEl('circle', { cx: 16, cy: 16, r: 14.5, fill: '#3A342C', stroke: '#3A342C', 'stroke-width': 2 }),
    svgEl('text', { x: 16, y: 22, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: '#FFFFFF', 'font-family': 'serif' }, name.charAt(0)),
  );
}

// 丸いラベルを押すと、その作品のリストが開く。同じ館で開けるのは一つだけ
function chipBar(sets) {
  const shown = sets.filter((x) => x.rows.length);
  const panels = shown.map((x) => el('ul', { class: 'hall-list', hidden: true }, x.rows));
  const buttons = shown.map((x, i) => el('button', {
    type: 'button', class: `hall-chip ${x.kind}`, 'aria-expanded': 'false',
    onclick: () => {
      const open = panels[i].hidden;
      panels.forEach((p, k) => { p.hidden = !(open && k === i); buttons[k].setAttribute('aria-expanded', String(open && k === i)); });
    },
  }, x.label, el('b', {}, String(x.rows.length))));
  return { bar: el('div', { class: 'hall-chips' }, buttons), panels };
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

  document.getElementById('halls').replaceChildren(...halls.map(({ c, seen, upcoming, missed }) => {
    const { bar, panels } = chipBar([
      { kind: 'seen', label: t('cinemas.watched'), rows: seen.map((e) => el('li', {},
        el('span', { class: 'hall-date' }, dot(e.date)),
        el('span', { class: 'hall-title' }, e.diary ? el('a', { href: `oboegaki#${e.anchor}` }, e.title) : e.title),
        el('span', { class: 'hall-meta' }, directorLink(e.director)),
      )) },
      { kind: 'up', label: t('cinemas.upcoming'), rows: upcoming.map((u) => el('li', {},
        el('span', { class: 'hall-title' }, u.url ? el('a', { href: u.url, target: '_blank', rel: 'noopener' }, u.title) : u.title),
        el('span', { class: 'hall-meta' }, u.when),
      )) },
      { kind: 'miss', label: t('cinemas.missed'), rows: missed.map((m) => el('li', {},
        el('span', { class: 'hall-date' }, dot(m.date)),
        el('span', { class: 'hall-title' }, el('a', { href: 'kuuseki' }, pick(m, 'title'))),
        el('span', { class: 'hall-meta' }, pick(m, 'excuse')),
      )) },
    ]);
    return el('section', { class: 'hall', id: c.id },
      el('h2', {}, facade(c.name), c.name, el('span', { class: 'hall-area' }, pick(c, 'area'))),
      el('div', { class: 'hall-intro' },
        el('div', { class: 'hall-intro-text' },
          bar,
          c.group ? el('p', { class: 'hall-of' }, el('a', { href: c.group.url, target: '_blank', rel: 'noopener' }, t('cinemas.groupOf', c.group.name))) : null,
          pick(c, 'note') ? el('p', { class: 'hall-note' }, pick(c, 'note')) : null,
          ...panels,
        ),
      ),
    );
  }));

  // 年輪や覚書から #館 で来たとき、その館まで送る
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

setupI18n(() => data && render());

loadData(['cinemas', 'logPublic', 'recommendations', 'missed'])
  .then((d) => { data = d; render(); })
  .catch((e) => showError(document.getElementById('halls'), e));
