import { loadData, directorLink, joinMeta, el, showError } from './data.js';
import { setupI18n, t, pick } from './i18n.js';

let data = null;
let activeIndex = -1;

const dot = (iso) => iso.replaceAll('-', '.');

function render() {
  const items = data.items;
  const seats = document.getElementById('seats');
  const list = document.getElementById('list');

  // 座席の列：古い順に左から。あとで観た回は席が埋まる。
  const ordered = items.map((item, i) => ({ item, i })).reverse();
  seats.replaceChildren(...ordered.map(({ item, i }) => el('button', {
    type: 'button',
    class: `seat${item.caughtUp ? ' filled' : ''}${i === activeIndex ? ' active' : ''}`,
    'aria-label': `${dot(item.date)} ${pick(item, 'title')}${item.caughtUp ? ` · ${t('seats.filledShort')}` : ''}`,
    'aria-pressed': String(i === activeIndex),
    onclick: () => {
      activeIndex = activeIndex === i ? -1 : i;
      render();
      if (activeIndex >= 0) document.getElementById(`missed-${i}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
  })));

  const empty = items.filter((x) => !x.caughtUp).length;
  document.getElementById('legend').textContent = t('seats.legend', empty, items.length - empty);

  list.replaceChildren(...items.map((item, i) => el('li', { id: `missed-${i}`, class: i === activeIndex ? 'active' : null },
    el('span', { class: 'missed-date' }, dot(item.date)),
    el('span', { class: 'missed-main' },
      el('span', { class: 'missed-title' }, pick(item, 'title')),
      el('span', { class: 'missed-meta' }, joinMeta([directorLink(pick(item, 'director')), item.year, item.cinema])),
      el('span', { class: 'missed-excuse' }, pick(item, 'excuse')),
      item.caughtUp ? el('span', { class: 'missed-caught' }, t('seats.caught', dot(item.caughtUp.date), pick(item.caughtUp, 'how'))) : null,
    ),
  )));

  document.getElementById('footnote').textContent = data.sample ? t('seats.sample') : '';
}

setupI18n(() => data && render());

loadData(['missed'])
  .then((d) => { data = d.missed; render(); })
  .catch((e) => showError(document.getElementById('list'), e));
