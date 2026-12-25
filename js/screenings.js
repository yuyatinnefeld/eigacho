import { loadData, el, workMeta, posterUrl, showError } from './data.js';
import { setupI18n, t, pick } from './i18n.js';

let reco = null;
const FILMKUNST = ['Atelier', 'Bambi', 'Cinema', 'Metropol', 'VierLinden Open Air'];
let onlyFk = true;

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

function render() {
  // month 付きの棚は「今月」と「来月」だけ表示
  const now = new Date().getMonth() + 1;
  const shown = [now, now % 12 + 1];
  // 上映館のある棚はFilmkunstkinosの会場だけに絞る（会場未定の「注目」棚はそのまま）
  const isFk = (p) => FILMKUNST.some((v) => (p.where || '').includes(v));
  const sections = reco.sections
    .filter((s) => !s.month || shown.includes(s.month))
    .map((s) => (!onlyFk || s.key === 'upcoming' ? s : { ...s, picks: s.picks.filter(isFk) }))
    .filter((s) => s.picks.length > 0);

  document.getElementById('shelves').replaceChildren(...sections.map((s) => el('section', { class: 'shelf' },
    el('h2', { class: 'rule' }, pick(s, 'title')),
    pick(s, 'sub') ? el('div', { class: 'sub' }, pick(s, 'sub')) : null,
    el('div', { class: 'picks' }, s.picks.map(filmCard)),
  )));

  const updated = reco.updatedAt ? reco.updatedAt.replaceAll('-', '.') : '';
  document.getElementById('footnote').textContent = updated ? t('updated', updated) : '';
}

const fkBtn = document.getElementById('fk-filter');
fkBtn.addEventListener('click', () => {
  onlyFk = !onlyFk;
  fkBtn.setAttribute('aria-pressed', String(onlyFk));
  render();
});
setupI18n(() => reco && render());

loadData(['recommendations'])
  .then(({ recommendations }) => { reco = recommendations; render(); })
  .catch((e) => showError(document.getElementById('shelves'), e));
