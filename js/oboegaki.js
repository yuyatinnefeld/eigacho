import { loadData, directorLink, joinMeta, watchedEntries, posterUrl, el, mmdd } from './data.js';
import { setupI18n, t, lang } from './i18n.js';

let log = null;
let cinemaNames = {};

// 季節の見出し。冬は12月〜2月で、12月はその次の年の冬に入れる
function seasonKey(dateObj) {
  const m = dateObj.getMonth();
  const year = m === 11 ? dateObj.getFullYear() + 1 : dateObj.getFullYear();
  const s = m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
  return { id: `${['winter', 'spring', 'summer', 'autumn'][s]}-${year}`, label: `${year} ${t('seasons')[s]}` };
}

function render() {
  const entries = watchedEntries(log).filter((e) => e.diary).reverse();
  const container = document.getElementById('diary');
  const jump = [];
  const nodes = [];
  let lastSeason = null;

  for (const e of entries) {
    const season = seasonKey(e.dateObj);
    if (season.id !== lastSeason) {
      nodes.push(el('h2', { class: 'diary-season', id: season.id }, season.label));
      jump.push(el('a', { href: `#${season.id}` }, season.label));
      lastSeason = season.id;
    }
    const body = e.diary[lang()] ?? e.diary.ja ?? [];
    // 一作ごとに折りたたむ。閉じているときは書き出しの一行だけ見せる
    const art = el('div', { class: 'entry-art' });
    if (e.filmYear) posterUrl(e.titleEn, e.filmYear).then((src) => { if (src) art.replaceChildren(el('img', { src, alt: '', loading: 'lazy' })); });
    nodes.push(el('details', { class: 'entry', id: e.anchor },
      el('summary', { class: 'entry-head' }, art,
        el('div', { class: 'entry-info' },
          el('div', { class: `entry-date${e.where?.ja === '映画館' ? ' cinema' : ''}` },
            [`${e.year}.${mmdd(e.dateObj)}`, cinemaNames[e.cinema] || e.whereText].filter(Boolean).join(' · ')),
          el('span', { class: 'entry-title' }, e.title),
          el('div', { class: 'entry-meta' }, joinMeta([directorLink(e.director), e.filmYear])),
          body[0] ? el('div', { class: 'entry-preview' }, body[0]) : null,
        ),
      ),
      el('div', { class: 'entry-full' }, body.map((para) => el('p', { class: 'entry-body' }, para))),
    ));
  }

  document.getElementById('season-jump').replaceChildren(...jump);
  container.replaceChildren(...nodes);
  document.getElementById('diary-sample').textContent = log.diarySample ? t('diary.sample') : '';

  // 年輪から来たときは、その作品まで送る
  openTarget();
}

// 年輪や記録から飛んできたら、その作品を開いて送る
function openTarget() {
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (!target || !target.classList.contains('entry')) return;
  document.querySelectorAll('.entry.is-target').forEach((n) => n.classList.remove('is-target'));
  target.classList.add('is-target');
  target.open = true;
  target.scrollIntoView();
}
window.addEventListener('hashchange', openTarget);

setupI18n(() => log && render());

loadData(['logPublic', 'cinemas'])
  .then((data) => {
    cinemaNames = Object.fromEntries(data.cinemas.items.map((c) => [c.id, c.name]));
    log = data.logPublic; render();
  })
  .catch((e) => {
    document.getElementById('diary').replaceChildren(el('p', { class: 'note-box' }, t('error', e.message)));
  });
