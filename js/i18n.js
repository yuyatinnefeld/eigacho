// 映画帳: 日本語 / English の切り替え
// 選んだ言語はブラウザの localStorage に保存（使えない環境では毎回日本語）。

const KEY = 'eigacho:lang';
const LANGS = ['ja', 'en'];

const STRINGS = {
  ja: {
    brand: '映画帳',
    'nav.screenings': '上映帳',
    'home.doc': '映画帳',
    'home.lead': 'デュッセルドルフの映画館をめぐる、私的な映画帳。',
    'home.screenings': '今月と来月の上映予定。',
    'home.cinemas': '通っている映画館と、そこで観た映画たち。',
    'home.rings': '観た映画を、一年の輪に。',
    'home.diary': '観たあとに、少しだけ残すメモ。',
    'home.seats': '行けなかった映画も、残しておく。',
    'map.label': 'このサイトのページ',
    'map.screenings': 'デュッセルドルフで日時の決まっている上映と、近々の一本',
    'map.cinemas': '通っている映画館と、そこで観た映画たち',
    'map.rings': '観た映画を、一年ひとまわりの輪に残す',
    'map.seats': '行けなかった上映の記録',
    'map.diary': '観たあとに少しだけ書いた覚書',
    'nav.rings': '年輪',
    'nav.seats': '空席',
    'nav.diary': '覚書',
    'nav.cinemas': '館帳',
    'cinemas.doc': '館帳 · 映画帳',
    'cinemas.title': '館帳',
    'cinemas.lead': '通っている映画館と、そこで観た映画たち。',
    'cinemas.jump': '映画館',
    'cinemas.watched': '観た',
    'cinemas.upcoming': 'これから',
    'cinemas.missed': '空席',
    'cinemas.groupOf': (n) => `${n}の一館`,
    'diary.doc': '覚書 · 映画帳',
    'diary.title': '覚書',
    'diary.lead': '一作ずつ、観たあとに少しだけ。',
    'rings.readDiary': '覚書を読む →',
    'rings.prev': 'ひとつ前の一本',
    'rings.next': 'ひとつ後の一本',
    'diary.jump': '季節',
    'diary.sample': 'いまの覚書は、以前のブログの記事を要約したものです。',
    'seats.doc': '空席 · 映画帳',
    'seats.title': '空席',
    'seats.lead': '上映帳に載せたのに、行けなかった回。',
    'seats.rowLabel': '空いた席',
    'seats.legend': (empty, filled) => `空いたままの席 ${empty} · あとで埋まった席 ${filled}`,
    'seats.filledShort': 'あとで観た',
    'seats.caught': (date, how) => `→ ${date}、${how}`,
    'seats.sample': 'いまは仮のデータです。',
    'nav.label': '映画帳',
    'lang.label': '言語',
    'screenings.doc': '上映帳 · 映画帳',
    'screenings.title': '上映帳',
    'screenings.lead': 'デュッセルドルフの映画館で、気になった上映を並べています。迷ったら、一本だけ。',
    'tonight.label': '近々の一本',
    'tonight.empty': 'ボタンを押すと、上映帳の中から一本だけ選びます。近々の映画情報をチェック',
    'tonight.button': 'ひとつ選ぶ',
    updated: (d) => `${d} 更新`,
    'rings.doc': '年輪 · 映画帳',
    'rings.title': '年輪',
    'rings.lead': '一年がひとまわり。観た映画は、その季節の位置に小さな点として残る。',
    'rings.years': '年を選ぶ',
    'rings.empty': '点に触れると、その日のひとことが開きます。',
    'rings.noNote': '（ひとことはまだありません）',
    'rings.newest': 'いちばん新しい点',
    'lock.prompt': '好きな食べ物は？',
    'lock.wrong': 'そっか。',
    'lock.cancel': 'ロックされています。',
    'lock.back': 'やめる',
    'log.summary': '記録',
    'log.cinema': '映画館',
    'log.diary': '覚書',
    'top.title': 'よく観た監督',
    'top.all': 'すべての年',
    'top.count': (n) => `${n}本`,
    'top.total': (n) => `計${n}本`,
    'rings.estimated': (y) => `${y}年（日付は推定）`,
    'log.sample': 'いまは仮のデータです。',
    'rings.core': 'はじまり',
    'rings.current': '今年の輪は、まだ描いている途中です。',
    'rings.past': (y) => `${y}年の輪。年を重ねるほど、木が太くなっていく。`,
    'rings.aria': (a, b, n) => `${a}年から${b}年までの年輪。観た映画${n}本が日付の位置に点で描かれている`,
    seasons: ['冬', '春', '夏', '秋'],
    about: 'デュッセルドルフに住む自分が映画を観に行くために勝手につけている帳面です。かなり偏っています。抜けもあります。',
    error: (m) => `データを読み込めませんでした：${m}`,
  },
  en: {
    brand: 'Eigachō',
    'nav.screenings': 'Screenings',
    'home.doc': 'Eigachō',
    'home.lead': 'A private film notebook around the cinemas of Düsseldorf.',
    'home.screenings': 'Screenings this month and next.',
    'home.cinemas': 'The cinemas I keep going to, and the films I saw there.',
    'home.rings': 'Every film seen, on one ring a year.',
    'home.diary': 'A short memo after each film.',
    'home.seats': 'The films I missed, kept too.',
    'map.label': 'Pages on this site',
    'map.screenings': "Screenings in Düsseldorf with a date and a cinema, plus a pick of what's next",
    'map.cinemas': 'The cinemas I keep going to, and what I saw there',
    'map.rings': 'Every film I saw, one ring per year',
    'map.seats': 'Screenings I never made it to',
    'map.diary': 'Short notes written after a film',
    'nav.rings': 'Rings',
    'nav.seats': 'Vacant',
    'nav.diary': 'Notes',
    'nav.cinemas': 'Cinemas',
    'cinemas.doc': 'Cinemas · Eigachō',
    'cinemas.title': 'Cinemas',
    'cinemas.lead': 'The cinemas I keep going to, and what I saw there.',
    'cinemas.jump': 'Cinemas',
    'cinemas.watched': 'Seen',
    'cinemas.upcoming': 'Coming up',
    'cinemas.missed': 'Vacant',
    'cinemas.groupOf': (n) => `One of the ${n}`,
    'diary.doc': 'Notes · Eigachō',
    'diary.title': 'Notes',
    'diary.lead': 'A few lines after each film.',
    'rings.readDiary': 'Read the note →',
    'rings.prev': 'Previous film',
    'rings.next': 'Next film',
    'diary.jump': 'Seasons',
    'diary.sample': 'For now, these entries are summaries of my old blog posts.',
    'seats.doc': 'Vacant · Eigachō',
    'seats.title': 'Vacant',
    'seats.lead': 'Screenings I marked and never made it to.',
    'seats.rowLabel': 'Empty seats',
    'seats.legend': (empty, filled) => `${empty} still empty · ${filled} filled later`,
    'seats.filledShort': 'seen later',
    'seats.caught': (date, how) => `→ ${date}, ${how}`,
    'seats.sample': 'Placeholder data for now.',
    'nav.label': 'Eigachō',
    'lang.label': 'Language',
    'screenings.doc': 'Screenings · Eigachō',
    'screenings.title': 'Screenings',
    'screenings.lead': 'Screenings in Düsseldorf cinemas that caught my eye. If in doubt, just one.',
    'tonight.label': "Next up",
    'tonight.empty': "Press the button and one film comes off the list. A quick look at what's on soon.",
    'tonight.button': 'Pick one',
    updated: (d) => `Updated ${d}`,
    'rings.doc': 'Rings · Eigachō',
    'rings.title': 'Rings',
    'rings.lead': 'One year, one ring. Every film I saw stays as a small dot where its season fell.',
    'rings.years': 'Choose a year',
    'rings.empty': "Tap a dot to open that day's note.",
    'rings.noNote': '(no note yet)',
    'rings.newest': 'latest',
    'lock.prompt': 'Your favorite food?',
    'lock.wrong': 'I see.',
    'lock.cancel': 'Locked.',
    'lock.back': 'Cancel',
    'log.summary': 'Log',
    'log.cinema': 'Cinema',
    'log.diary': 'Notes',
    'top.title': 'Most-watched directors',
    'top.all': 'All years',
    'top.count': (n) => `${n}`,
    'top.total': (n) => `${n} films`,
    'rings.estimated': (y) => `${y} (date estimated)`,
    'log.sample': 'Placeholder data for now.',
    'rings.core': 'start',
    'rings.current': "This year's ring is still being drawn.",
    'rings.past': (y) => `The ${y} ring. The tree grows a little every year.`,
    'rings.aria': (a, b, n) => `Tree rings from ${a} to ${b}. ${n} films shown as dots on the days they were seen`,
    seasons: ['Winter', 'Spring', 'Summer', 'Autumn'],
    about: "A notebook I keep in Düsseldorf, just for my own trips to the cinema. Heavily biased. Incomplete.",
    error: (m) => `Couldn't load the data: ${m}`,
  },
};

let current = (() => {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) return saved;
  } catch (e) { /* storage unavailable */ }
  return 'ja';
})();

export function lang() { return current; }

export function t(key, ...args) {
  const value = STRINGS[current][key] ?? STRINGS.ja[key];
  return typeof value === 'function' ? value(...args) : value;
}

// 多言語フィールドを読む：{ ja, en } でも、item.en の上書きでも、ただの文字列でも
export function pick(item, field) {
  if (current === 'en' && item?.en && item.en[field] != null) return item.en[field];
  const v = item?.[field];
  if (v && typeof v === 'object' && !Array.isArray(v)) return v[current] ?? v.ja;
  return v;
}

function applyStatic() {
  document.documentElement.lang = current;
  for (const node of document.querySelectorAll('[data-i18n]')) {
    node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll('[data-i18n-label]')) {
    node.setAttribute('aria-label', t(node.dataset.i18nLabel));
  }
  const docKey = document.body.dataset.doc;
  if (docKey) document.title = t(docKey);
  for (const btn of document.querySelectorAll('[data-lang]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === current));
  }
}

// 古い /joei.html や /index.html で開かれても、アドレス欄には拡張子を出さない
function cleanUrl() {
  const path = location.pathname.replace(/(\/index)?\.html$/, (m, index) => (index ? '/' : ''));
  if (path !== location.pathname) history.replaceState(history.state, '', path + location.search + location.hash);
}

export function setupI18n(onChange) {
  cleanUrl();
  applyStatic();
  for (const btn of document.querySelectorAll('[data-lang]')) {
    btn.addEventListener('click', () => {
      if (btn.dataset.lang === current) return;
      current = btn.dataset.lang;
      try { localStorage.setItem(KEY, current); } catch (e) { /* storage unavailable */ }
      applyStatic();
      // スマホでは押したボタンが隠れるので、フォーカスをもう一方へ移す
      if (!btn.offsetParent) document.querySelector('[data-lang][aria-pressed="false"]')?.focus();
      onChange?.();
    });
  }
}
