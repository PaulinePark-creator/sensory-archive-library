/* Sensory Archive Library — app.js
   Views: intro · library · s-<id> · collect · card · letters · letter-<id>  (hash routes) */
{
const ON_CLAUDE = !!(window.claude && window.claude.use); // claude.ai 아티팩트 안인지, 일반 웹(Vercel)인지
if (ON_CLAUDE) document.documentElement.classList.add('on-claude');
const SHARE_BASE = ON_CLAUDE ? 'https://claude.ai/artifact/D4cesVuAWJZsMWehDeNJFT' : location.origin + '/';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const LANG = {ko:['한국어','Korean'],ja:['日本語','Japanese'],sv:['Svenska','Swedish'],fr:['Français','French'],ca:['Català','Catalan'],pt:['Português','Portuguese'],it:['Italiano','Italian'],de:['Deutsch','German'],nb:['Norsk','Norwegian'],es:['Español','Spanish'],en:['English','English'],fi:['Suomi','Finnish'],ru:['Русский','Russian'],is:['Íslenska','Icelandic']};
const FONT = l => l === 'ja' ? 'var(--jp)' : l === 'ko' ? 'var(--kr)' : 'var(--disp)';
const CFONT = l => l === 'ja' ? '"Noto Serif JP"' : l === 'ko' ? '"Noto Serif KR"' : '"Bodoni Moda"';
const CITIES = [['', '위치 기록 안 함'], ['Seoul, KR', '서울', 37.57, 126.98], ['Busan, KR', '부산', 35.18, 129.08], ['Jeju, KR', '제주', 33.5, 126.53], ['Fukuoka, JP', '후쿠오카', 33.59, 130.4], ['Tokyo, JP', '도쿄', 35.68, 139.69], ['Kyoto, JP', '교토', 35.01, 135.77], ['Stockholm, SE', '스톡홀름', 59.33, 18.07], ['Paris, FR', '파리', 48.86, 2.35], ['Barcelona, ES', '바르셀로나', 41.39, 2.17], ['Lisbon, PT', '리스본', 38.72, -9.14], ['Rome, IT', '로마', 41.9, 12.5], ['Munich, DE', '뮌헨', 48.14, 11.58], ['Tromsø, NO', '트롬쇠', 69.65, 18.96], ['New York, US', '뉴욕', 40.71, -74.0], ['London, UK', '런던', 51.51, -0.13]];

let ALLW = [], D = null, W = {}, SP = [], USER = [], db = null, assets = null, downloads = null, sample = null;
const img = id => 'img/' + id + '.jpg';
const pad = (n, k = 3) => String(n).padStart(k, '0');

/* ---------- capabilities (light up when ready) ---------- */
const cap = name => (window.claude?.use ? window.claude.use(name).catch(() => null) : Promise.resolve(null));
cap('db').then(x => { db = x; if (db) watchArchive(); });
cap('assets').then(x => assets = x);
cap('downloads').then(x => downloads = x);
cap('sample').then(x => sample = x);

/* ---------- data ---------- */
fetch('data.json').then(r => r.json()).then(d => {
  D = d; d.words.forEach(w => { w.col = 'light'; W[w.id] = w; });
  ALLW = [...d.words];
  for (const c of COLLECTIONS) { c.list = c.id === 'light' ? d.words : (c.words || []).map(([id, original, reading, lang, definition_ko]) => ({id, original, reading, lang, definition_ko, col: c.id, upcoming: true})); if (c.id !== 'light') c.list.forEach(w => { W[w.id] = w; ALLW.push(w); }); }
  SP = d.specimens.map((s, i) => ({...s, no: i + 1}));
  initStatic(); route();
});

function initStatic() {
  $$('img[data-src]').forEach(el => el.src = img(el.dataset.src));
  $('#r-place').innerHTML = CITIES.map((c, i) => `<option value="${i}">${c[1]}</option>`).join('');
  $('#ex').innerHTML = ['49759127', '79132095', '78766976', '71354662', '132616046', '57878341', '102154607', '175153981', '43485711', '92230318', '122428555'].map(id => `<button data-id="${id}" aria-label="예시 표본 ${id}"><img alt="" src="${img(id)}"></button>`).join('');
  buildHome(); buildCollection();
}

/* ---------- router ---------- */
let view = 'home';
addEventListener('hashchange', route);
const NAV_OF = {home: 'home', library: 'library', word: 'library', capture: 'capture', card: 'capture', collection: 'collection', spec: 'collection'};
function show(v, tone) {
  view = v;
  $$('.view').forEach(s => s.classList.remove('on'));
  document.body.dataset.tone = tone; document.body.dataset.view = v;
  $$('#nav nav a').forEach(a => a.classList.toggle('cur', a.dataset.n === NAV_OF[v]));
}
function route() {
  if (!D) return;
  const qv = new URLSearchParams(location.search).get('v');
  if (qv && !location.hash) { history.replaceState(null, '', location.pathname + '#' + qv); }
  let h = location.hash.slice(1);
  if (h === 'archive') { show('home', 'light'); $('#v-home').classList.add('on'); playHero(); requestAnimationFrame(() => $('.arch').scrollIntoView()); return; }
  if (h === 'collect') h = 'capture'; if (h === 'intro') h = 'home';
  stopCard(); arcActive = false; libActive = false;
  if (h.startsWith('w-') && W[h.slice(2)]) { show('word', 'light'); $('#v-word').classList.add('on'); renderWord(W[h.slice(2)]); scrollTo(0, 0); }
  else if (h.startsWith('s-')) { const s = findSpec(h.slice(2)); if (!s) return go('collection'); show('spec', 'dark'); $('#v-spec').classList.add('on'); renderSpec(s); scrollTo(0, 0); }
  else if (h === 'library') { show('library', 'light'); $('#v-lib').classList.add('on'); libActive = true; buildLibrary(); scrollTo(0, 0); libScroll(); requestAnimationFrame(libLoop); }
  else if (h === 'capture') { show('capture', 'light'); $('#v-collect').classList.add('on'); scrollTo(0, 0); }
  else if (h === 'collection') { show('collection', 'light'); $('#v-coll').classList.add('on'); arcActive = true; buildCollection(); requestAnimationFrame(arcLoop); scrollTo(0, 0); }
  else if (h === 'card') { if (!cardState) return go('capture'); show('card', 'light'); $('#v-card').classList.add('on'); startCard(); scrollTo(0, 0); }
  else if (h === 'letters') { show('letters', 'light'); $('#v-letters').classList.add('on'); scrollTo(0, 0); }
  else if (h.startsWith('letter-')) { show('recv', 'dark'); $('#v-recv').classList.add('on'); openLetter(h.slice(7)); scrollTo(0, 0); }
  else { show('home', 'light'); $('#v-home').classList.add('on'); playHero(); }
}
const go = h => { location.hash = h; };
const findSpec = id => SP.find(s => s.id === id) || USER.find(s => s.id === id);
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const pool = () => [...SP, ...USER];
const specsOf = id => pool().filter(s => s.words.includes(id));
const isLat = w => !['ja', 'ko'].includes(w.lang);

/* acrylic word card */
// 표본 단어 표기: 로마자 단어는 첫 글자를 필기체로, 한·중·일 단어는 그로테스크 그대로
function wordHTML(w) {
  const t = String(w.original || '');
  if (!isLat(w)) return `<span class="sw-word cjk" lang="${w.lang}" style="font-family:${FONT(w.lang)}">${esc(t)}</span>`;
  const ch = [...t];
  return `<span class="sw-word" lang="${w.lang}"><span class="ini">${esc(ch[0])}</span>${esc(ch.slice(1).join(''))}</span>`;
}
const colorVars = c => `--cc:${c.color};--ci:${c.ink}`;
const COL = id => COLLECTIONS.find(c => c.id === id) || COLLECTIONS[0];
function acr(w, photo, opt = {}) {
  const c = COL(w.col);
  const bg = photo ? `--img:url('${esc(photo)}')` : `--img:linear-gradient(160deg,${c.tint[0]},${c.tint[1]})`;
  const rd = (w.reading || '').split(' · ').pop();
  return `<a class="acr${opt.dark ? ' dk' : ''}${w.upcoming ? ' soon' : ''}" href="#w-${w.id}" style="${bg}" aria-label="${esc(w.original)} — ${esc(w.definition_ko)}"${opt.tab === false ? ' tabindex="-1" aria-hidden="true"' : ''}>
    <span class="ph"></span><span class="gl"></span>
    ${opt.count != null ? `<span class="cnt">${opt.count ? pad(opt.count, 2) : '—'}</span>` : ''}
    <span class="in"><span class="tag">${LANG[w.lang][1]}</span><b class="wd${isLat(w) ? ' lat' : ''}${w.original.length > 8 ? ' long' : ''}">${wordHTML(w)}</b>
    <span class="rd">${esc(rd || LANG[w.lang][0])}${opt.def ? `<span class="df" style="display:block">${esc(w.definition_ko)}</span>` : ''}</span></span></a>`;
}

/* ---------- HOME: collage hero ---------- */
// x%, y%, width(vw), ratio, depth(0 앞 · 1 중간 · 2 뒤), 단어 id, 어둡게, 모바일 숨김
// 제목·버튼이 있는 가운데(가로 24–76%, 세로 30–76%)에는 흐린 뒤쪽 카드만 둔다
const SLOTS = [
  [6, 15, 8, '3/4', 2, 'wi-01', 0, 1], [15, 24, 11, '3/4', 0, 'ja-001', 0, 0], [27, 12, 8.5, '4/3', 1, 'ko-001', 1, 0], [38, 21, 6.5, '1/1', 2, 'so-01', 0, 1],
  [50, 11, 10, '4/3', 0, 'ca-001', 1, 0], [61, 22, 7, '3/4', 2, 'ra-02', 0, 1], [71, 12, 8, '4/3', 1, 'wd-03', 0, 1], [84, 24, 11, '3/4', 0, 'it-001', 0, 0],
  [95, 11, 7, '1/1', 2, 'wa-01', 0, 1],
  [6, 43, 9, '4/3', 1, 'wa-02', 0, 1], [16, 57, 7, '3/4', 2, 'ea-01', 0, 1], [4, 70, 8, '3/4', 2, 'ra-01', 0, 1],
  [92, 45, 9.5, '3/4', 0, 'nb-001', 1, 1], [84, 63, 7.5, '4/3', 2, 'wi-02', 0, 1], [96, 71, 8, '3/4', 1, 'so-04', 0, 1],
  [33, 39, 7, '4/3', 2, 'ko-002', 0, 1], [67, 37, 6.5, '3/4', 2, 'ja-003', 0, 1], [42, 69, 6, '4/3', 2, 'wd-02', 0, 1], [60, 64, 6, '1/1', 2, 'fr-001', 0, 1],
  [12, 83, 12, '4/3', 0, 'ko-002', 0, 0], [26, 91, 7.5, '3/4', 1, 'pt-001', 1, 0], [37, 81, 7, '4/3', 2, 'ea-04', 0, 1], [64, 90, 8, '4/3', 1, 'de-001', 0, 0],
  [77, 81, 12.5, '4/3', 0, 'sv-001', 0, 0], [90, 90, 9, '4/3', 2, 'wa-04', 0, 1], [3, 92, 7, '1/1', 2, 'wd-05', 0, 1], [54, 86, 6, '3/4', 2, 'so-02', 0, 1],
  [22, 69, 7.5, '4/3', 1, 'fr-001', 0, 0], [79, 41, 6, '4/3', 2, 'ra-04', 0, 1], [47, 27, 5.5, '1/1', 2, 'wi-03', 0, 1]
];
function buildHome() {
  const words = D.words;
  $('#hcards').innerHTML = SLOTS.map(([x, y, w, r, d, wid, dk, mh], i) => {
    const word = W[wid] || words[i % words.length], sp = word.upcoming ? [] : specsOf(word.id), ph = sp.length ? img(sp[i % sp.length].id) : '';
    const fx = (50 - x) * 4 + 'px', fy = (50 - y) * 3 + 'px';
    const dl = Math.round(80 + d * 40 + ((i * 37) % 11) * 28);
    return `<div class="hc${mh ? ' m-hide' : ''}" data-d="${d}" style="--dx:${((x - 50) / 50).toFixed(2)};--dy:${((y - 50) / 50).toFixed(2)};--z:${[620, 360, 160][d]};--x:${x}%;--y:${y}%;--w:${w}vw;--r:${r};--fx:${fx};--fy:${fy};--dl:${dl}ms">${acr(word, ph, {dark: dk && ph, tab: d === 0 ? undefined : false})}</div>`;
  }).join('');
  $('#wgrid').innerHTML = words.map(w => { const sp = specsOf(w.id); return acr(w, sp.length ? img(sp[0].id) : '', {count: sp.length, def: true}); }).join('');
  $('#arch-meta').textContent = `빛에 관한 감각언어 ${words.length}개, ${new Set(words.map(w => w.lang)).size}개 언어, 표본 ${pool().length}장. 단어를 누르면 그 이름으로 채집된 장면이 모두 펼쳐집니다.`;
}
let heroScrollRaf = 0;
function heroScroll() {
  heroScrollRaf = 0;
  if (view !== 'home' || RM.matches) return;
  const w = $('#hero-wrap'), span = w.offsetHeight - innerHeight;
  const p = span > 0 ? clamp((scrollY - w.offsetTop) / span) : 0;
  $('#hero').style.setProperty('--p', p.toFixed(4));
}
addEventListener('scroll', () => { if (!heroScrollRaf) heroScrollRaf = requestAnimationFrame(heroScroll); }, {passive: true});
addEventListener('resize', () => heroScroll());
let heroPlayed = false, mxT = 0, myT = 0, mx = 0, my = 0, heroRaf = 0;
function playHero() {
  const h = $('#hero');
  if (heroPlayed || RM.matches) { h.classList.add('in', 'live'); heroPlayed = true; return; }
  heroPlayed = true; h.classList.remove('in');
  requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('in')));
  setTimeout(() => h.classList.add('live'), 2000);
}
addEventListener('pointermove', e => {
  if (view !== 'home' || RM.matches || e.pointerType !== 'mouse') return;
  mxT = (e.clientX / innerWidth - .5) * -24; myT = (e.clientY / innerHeight - .5) * -16;
  if (!heroRaf) heroRaf = requestAnimationFrame(heroTick);
});
function heroTick() {
  mx += (mxT - mx) * .12; my += (myT - my) * .12;
  const h = $('#hero'); h.style.setProperty('--mx', mx.toFixed(2) + 'px'); h.style.setProperty('--my', my.toFixed(2) + 'px');
  heroRaf = Math.abs(mxT - mx) + Math.abs(myT - my) > .05 ? requestAnimationFrame(heroTick) : 0;
}

/* ---------- WORD: every specimen kept under this name ---------- */
function renderWord(w) {
  const sp = specsOf(w.id), rd = (w.reading || '').split(' · ').pop(), c = COL(w.col);
  const roman = rd ? rd.charAt(0).toUpperCase() + rd.slice(1) : LANG[w.lang][0];
  $('#wd-crumb').innerHTML = `Word / ${esc(w.id)} <span class="ctag" style="${colorVars(c)}">${esc(c.name)} ${c.no}</span>`;
  $('#wd-h').innerHTML = wordHTML(w);
  $('#wd-gloss').textContent = `${roman} · ${w.definition_ko}`;
  $('#wd-cnt').textContent = `감각언어와 연결된 채집 표본 후보 · ${sp.length}`;
  $('#wd-shots').innerHTML = sp.length
    ? `<div class="spg">${sp.map((s, i) => `<a href="#s-${esc(s.id)}" aria-label="${esc(w.original)} 표본 ${pad(i + 1, 2)}${s.place ? ', ' + esc(s.place) : ''}"><img alt="" loading="lazy" src="${esc(s.src || img(s.id))}"><span>Specimen ${pad(i + 1, 2)} ↗</span></a>`).join('')}</div>`
    : w.upcoming
      ? `<div class="spg-empty"><p>${esc(c.name)} ${c.no} 컬렉션은 아직 열리지 않았어요. 이 단어는 이름만 먼저 서가에 꽂아 두었고, 컬렉션이 열리면 표본을 모으기 시작합니다.</p><a class="btn" href="#library">Library로 돌아가기</a></div>`
      : `<div class="spg-empty"><p>아직 이 이름으로 채집된 장면이 없어요. ${esc(w.question_ko || '')}</p><a class="btn solid" href="#capture">첫 장면 채집하기</a></div>`;
}


/* ---------- LIBRARY: 모든 컬렉션의 단어를 한 바퀴 서가로 ---------- */
let libActive = false, libBuilt = false, rot = 0, rotT = 0, featI = -1, hoverI = -1, rcs = [];
function buildLibrary() {
  if (libBuilt) return; libBuilt = true;
  const N = ALLW.length;
  $('#ring').innerHTML = ALLW.map((w, i) => {
    const c = COL(w.col), sp = w.upcoming ? [] : specsOf(w.id), ph = sp.length ? img(sp[0].id) : '';
    const rd = (w.reading || '').split(' · ').pop() || '';
    const face = cls => `<div class="f${cls}">${ph ? '<i class="bg"></i><i></i>' : ''}<span>${esc(c.name)} ${c.no}</span><b class="${w.original.length > 8 ? 'long' : ''}" lang="${w.lang}" style="font-family:${FONT(w.lang)}">${esc(w.original)}</b><em>${esc(rd)}</em></div>`;
    return `<div class="rc" data-i="${i}" style="--a:${(i * 360 / N).toFixed(3)}deg;--t1:${c.tint[0]};--t2:${c.tint[1]}${ph ? `;--img:url('${esc(ph)}')` : ''}">${face('')}${face(' b')}</div>`;
  }).join('');
  rcs = $$('#ring .rc');
  let start = 0;
  $('#lib-bar').insertAdjacentHTML('beforeend', COLLECTIONS.map(c => { const b = `<button data-c="${c.id}" data-i="${start}" style="--n:${c.list.length}">${c.no} ${esc(c.name)}</button>`; c.start = start; start += c.list.length; return b; }).join(''));
  $('#road').innerHTML = COLLECTIONS.map(c => `<a href="#lg-${c.id}" data-s="${c.status}" style="--t1:${c.tint[0]};--t2:${c.tint[1]}"><small>${c.no}</small><b>${esc(c.name)}</b><span>${esc(c.ko)} · 단어 ${c.list.length}개</span><em class="st">${c.status === 'open' ? 'Open' : c.status === 'next' ? 'Next' : 'Coming'}</em></a>`).join('');
  $('#lib-groups').innerHTML = COLLECTIONS.map(c => `<div class="grp" id="lg-${c.id}"><h4>${c.no} ${esc(c.name)} <small>${c.status === 'open' ? '열림 · 표본 ' + pool().length + '장' : '표본 준비 중'}</small></h4><div class="ws">${c.list.map(w => { const sp = w.upcoming ? [] : specsOf(w.id); return acr(w, sp.length ? img(sp[0].id) : '', {def: true}); }).join('')}</div></div>`).join('');
  $('#road').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); });
  const toIndex = i => { const w = $('#lib-wrap'), span = w.offsetHeight - innerHeight; scrollTo({top: w.offsetTop + span * (i / N) + 1, behavior: RM.matches ? 'auto' : 'smooth'}); };
  $('#lib-bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) toIndex(+b.dataset.i); });
  const scene = $('#lib-scene');
  scene.addEventListener('pointerover', e => { const c = e.target.closest('.rc'); hoverI = c ? +c.dataset.i : -1; });
  scene.addEventListener('pointerleave', () => { hoverI = -1; });
  scene.addEventListener('click', e => { const c = e.target.closest('.rc'); if (c) go('w-' + ALLW[+c.dataset.i].id); });
  let dr = null;
  scene.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; dr = {x: e.clientX, y: scrollY}; });
  scene.addEventListener('pointermove', e => { if (!dr) return; scrollTo(0, dr.y - (e.clientX - dr.x) * 3); });
  addEventListener('pointerup', () => { dr = null; });
}
function libScroll() {
  if (!libActive) return;
  const w = $('#lib-wrap'), span = w.offsetHeight - innerHeight, p = span > 0 ? clamp((scrollY - w.offsetTop) / span) : 0;
  rotT = -90 - p * 360 * (ALLW.length - 1) / ALLW.length;
  $('#lib-knob').style.setProperty('--kx', (p * 100).toFixed(2) + '%');
}
addEventListener('scroll', () => { if (libActive) libScroll(); }, {passive: true});
function libLoop() {
  if (!libActive) return;
  rot += RM.matches ? rotT - rot : (rotT - rot) * .12;
  $('#ring').style.setProperty('--rot', rot.toFixed(3) + 'deg');
  const N = ALLW.length, base = Math.round(((-90 - rot) / 360) * N);
  const fi = hoverI >= 0 ? hoverI : ((base % N) + N) % N;
  if (fi !== featI) { if (rcs[featI]) rcs[featI].classList.remove('feat'); featI = fi; rcs[fi].classList.add('feat'); peek(ALLW[fi]); }
  requestAnimationFrame(libLoop);
}
function peek(w) {
  const c = COL(w.col), sp = w.upcoming ? [] : specsOf(w.id), rd = (w.reading || '').split(' · ').pop() || '';
  $('#lib-peek').innerHTML = `<div class="th" style="--t1:${c.tint[0]};--t2:${c.tint[1]}">${sp.length ? `<img alt="" src="${esc(img(sp[0].id))}">` : `<b lang="${w.lang}" style="font-family:${FONT(w.lang)}">${esc(w.original)}</b>`}</div><p><b lang="${w.lang}">${esc(w.original)}</b>${esc([rd, LANG[w.lang][1], c.name + ' ' + c.no].filter(Boolean).join(' · '))}<br>${esc(w.definition_ko)}</p>`;
  if ($('#lib-name').textContent !== c.name) { $('#lib-no').textContent = c.no; $('#lib-name').textContent = c.name; $('#lib-sub').textContent = `${c.ko} · 단어 ${c.list.length}개 — 전체 ${ALLW.length}개 감각언어, 스크롤하면 서가가 돌아갑니다`; }
  $$('#lib-bar button').forEach(b => b.classList.toggle('on', b.dataset.c === c.id));
}
addEventListener('resize', () => libScroll());

/* ---------- COLLECTION: photos first, names held back ---------- */
let arcItems = [], arcEls = [], apos = -1, atarget = -1, arcActive = false, revealed = new Set(), lastA = -1;
function buildCollection() {
  arcItems = pool();
  $('#rail').innerHTML = arcItems.map((s, i) => `<button class="ai" data-i="${i}" aria-label="장면 ${i + 1}"><img alt="" loading="lazy" src="${esc(s.src || img(s.id))}"></button>`).join('');
  arcEls = $$('#rail .ai');
  $('#gq').innerHTML = arcItems.map((s, i) => `<button data-i="${i}" aria-label="장면 ${i + 1}로 이동"><img alt="" loading="lazy" src="${esc(s.src || img(s.id))}"><span class="chip ${revealed.has(s.id) ? '' : 'hid'}">${revealed.has(s.id) ? s.words.map(id => esc(W[id].original)).join(' · ') : '?'}</span></button>`).join('');
  $('#co-k').textContent = `Collection 01 — Light · ${arcItems.length} scenes`;
  if (atarget < 0) atarget = apos = Math.floor(arcItems.length / 2) - 1;
  atarget = apos = clamp(atarget, 0, arcItems.length - 1); lastA = -1; arcLayout();
}
function arcLayout() {
  const small = innerWidth < 700, step = small ? .27 : .165, R = small ? 560 : 1000, Cz = R - (small ? 320 : 450);
  arcEls.forEach((el, i) => {
    const d = i - apos, th = d * step;
    if (Math.abs(th) > 1.32) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = '';
    el.style.transform = `translate3d(0,0,${Cz}px) rotateY(${-th}rad) translateZ(${-R}px)`;
    el.style.zIndex = 100 + Math.round(Math.abs(d) * 2);
  });
  const ci = clamp(Math.round(apos), 0, arcItems.length - 1);
  if (ci !== lastA) { lastA = ci; arcEls.forEach((e, i) => e.classList.toggle('cur', i === ci)); renderArcCur(); }
}
function renderArcCur() {
  const s = arcItems[lastA]; if (!s) return;
  $('#co-meta').textContent = `${pad(lastA + 1)} / ${pad(arcItems.length)} · ${s.place || '장소 기록 없음'}${s.when ? ' · ' + s.when.slice(11, 16) : ''}`;
  if (revealed.has(s.id)) showNames(s); else { $('#co-q').textContent = '이름은 감춰 두었습니다. 장면을 먼저 보고, 떠오르는 말을 생각한 뒤에 확인해 보세요.'; $('#co-rev').innerHTML = '<button class="btn solid" id="co-show">이 빛의 이름 보기</button>'; }
}
function showNames(s) {
  revealed.add(s.id);
  $('#co-q').innerHTML = `${s.words.length > 1 ? '이 장면에는 이름이 여럿 붙어 있어요.' : '이 장면의 이름이에요.'} <a href="#s-${esc(s.id)}">표본 기록 보기</a>`;
  $('#co-rev').innerHTML = s.words.map(id => acr(W[id], s.src || img(s.id))).join('');
  const chip = $(`#gq button[data-i="${arcItems.indexOf(s)}"] .chip`);
  if (chip) { chip.classList.remove('hid'); chip.textContent = s.words.map(id => W[id].original).join(' · '); }
}
$('#co-rev').addEventListener('click', e => { if (e.target.closest('#co-show')) showNames(arcItems[lastA]); });
$('#gq').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; atarget = +b.dataset.i; $('#v-coll').scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); });
function arcLoop() {
  if (!arcActive) return;
  apos += RM.matches ? (atarget - apos) : (atarget - apos) * .1;
  if (Math.abs(atarget - apos) < .0005) apos = atarget;
  arcLayout(); requestAnimationFrame(arcLoop);
}
const arcEl = $('#arc');
arcEl.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return; e.preventDefault(); atarget = clamp(atarget + (e.deltaX || e.deltaY) * .004, 0, arcItems.length - 1); }, {passive: false});
let adrag = null;
arcEl.addEventListener('pointerdown', e => { adrag = {x: e.clientX, t: atarget, moved: 0, id: e.pointerId}; arcEl.setPointerCapture(e.pointerId); arcEl.classList.add('drag'); });
arcEl.addEventListener('pointermove', e => { if (!adrag) return; const dx = e.clientX - adrag.x; adrag.moved = Math.max(adrag.moved, Math.abs(dx)); atarget = clamp(adrag.t - dx * (innerWidth < 700 ? .012 : .006), 0, arcItems.length - 1); });
const endDrag = e => {
  if (!adrag) return; arcEl.classList.remove('drag');
  if (adrag.moved < 6) { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ai'); if (el) { const i = +el.dataset.i; if (i === lastA) { if (!revealed.has(arcItems[i].id)) showNames(arcItems[i]); else go('s-' + arcItems[i].id); } else atarget = i; } }
  else atarget = Math.round(atarget);
  adrag = null;
};
arcEl.addEventListener('pointerup', endDrag); arcEl.addEventListener('pointercancel', () => { if (adrag) { atarget = Math.round(atarget); adrag = null; arcEl.classList.remove('drag'); } });
addEventListener('keydown', e => {
  if (view !== 'collection' || e.target.closest('input,textarea,select')) return;
  if (e.key === 'ArrowRight') { atarget = clamp(Math.round(atarget) + 1, 0, arcItems.length - 1); e.preventDefault(); }
  if (e.key === 'ArrowLeft') { atarget = clamp(Math.round(atarget) - 1, 0, arcItems.length - 1); e.preventDefault(); }
});
addEventListener('resize', () => { if (arcActive) { lastA = -1; arcLayout(); } });

/* ---------- SPECIMEN ---------- */
function fmtWhen(w) { if (!w) return '기록 없음'; const [d, t] = w.split(' '); const [y, m, dd] = d.split('-'); return `${y}.${m}.${dd}${t ? ' ' + t : ''}`; }
function renderSpec(s) {
  const w = W[s.words[0]], src = s.src || img(s.id);
  $('#sp-bg').style.backgroundImage = `url("${src}")`;
  $('#sp-frame').innerHTML = `<img alt="${esc(w.original)} 표본 사진" src="${esc(src)}">` + (s.user ? `<div class="credit">채집자 표본${s.place ? ' · ' + esc(s.place) : ''}</div>` : `<div class="credit">Photo: ${esc(s.author)} · <a href="${esc(s.page)}" target="_blank" rel="noopener">${esc(s.license)}</a> · Wikimedia Commons</div>`);
  const others = s.words.slice(1).map(id => W[id]);
  const sibs = [...SP, ...USER].filter(x => x.words.includes(w.id));
  const wx = s.wx, cxt = s.ctx;
  const kv = [['촬영 시각', s.timeNote || (fmtWhen(s.when) + (s.user ? '' : ' (현지)'))], ['장소', s.place || '기록 없음']];
  if (cxt) kv.push(['태양 고도 · 방위', `${cxt.sun_alt}° · ${Math.round(cxt.sun_az)}° (${cxt.sun_az < 180 ? '동' : '서'})`], [cxt.nearest_solar_event === 'sunrise' ? '일출과의 차이' : '일몰과의 차이', cxt.solar_event_delta_min + '분'], ['달', cxt.moon_alt > 0 ? '떠 있음' : '지평선 아래']);
  if (wx) kv.push(['기온', wx.t + ' °C'], ['상대습도', wx.rh + ' %'], ['풍속', wx.wind + ' m/s'], ['운량', wx.cloud + ' %'], ['직달일사', wx.dni + ' W/m²']);
  if (s.metrics) Object.entries(s.metrics).slice(0, 4).forEach(([k, v]) => kv.push([k, v]));
  $('#sp-text').innerHTML = `<a class="back" href="#w-${w.id}">← ${esc(w.original)}의 모든 장면</a> <a class="back" href="#collection" style="margin-left:14px">컬렉션</a>
    <div class="no"><span>${s.user ? '채집자 표본' : 'SPECIMEN N° ' + pad(s.no)}</span><span>${LANG[w.lang][0]} · ${LANG[w.lang][1]}</span><span>${w.mode === 'pilot' ? '자동 판별 파일럿 단어' : w.mode === 'context' ? '시각·방향 연관어' : '직접 선택 전시어'}</span></div>
    <div class="w" style="font-family:${FONT(w.lang)}">${esc(w.original)}</div>
    <div class="rd">${esc(w.reading || '')}</div>
    <p class="df">${esc(w.definition_ko)}</p>
    <div class="ask"><p>Who does this moment remind you of?<span>이 순간, 누가 떠오르나요?</span></p><div class="row"><button class="btn solid" id="sp-send">이 순간으로 편지 쓰기</button></div></div>
    ${others.length ? `<h4>이 장면에 함께 붙은 감각언어</h4><p style="margin:0;font-size:22px">${others.map(o => `<span style="font-family:${FONT(o.lang)}">${esc(o.original)}</span>`).join(' · ')}</p>` : ''}
    <h4>표본 메타데이터${cxt ? ' — 태양·달은 촬영 시각과 위치로 계산' : ''}${wx ? ', 기상은 Open-Meteo ERA5 재분석값(격자 평균)' : ''}</h4>
    <dl class="kv">${kv.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <h4>판별 단서와 혼동 장면</h4>
    <div class="clue"><p>보이는 것 — ${esc(w.evidence)}</p><p>헷갈리는 것 — ${esc(w.confusers)}</p></div>
    <h4>같은 단어의 다른 표본 ${sibs.length}</h4>
    <div class="sibs">${sibs.map(x => `<a href="#s-${esc(x.id)}" class="${x.id === s.id ? 'on' : ''}"><img alt="" src="${esc(x.src || img(x.id))}"></a>`).join('')}</div>
    <h4>정의 출처</h4><p class="small">${/^https:/.test(w.source) ? `<a href="${esc(w.source)}" target="_blank" rel="noopener">${esc(decodeURI(w.source).slice(0, 70))}…</a>` : esc(w.source)}</p>`;
  $('#sp-send').onclick = async () => {
    const im = await loadImage(src);
    cardState = {media: im, isVideo: false, word: w.id, cands: s.words, when: s.when ? s.when.replace(' ', 'T') : '', place: s.place || '', src, photoBlob: null, fromArchive: s.id};
    go('card');
  };
}
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/* ---------- COLLECT: capture + analysis ---------- */
let cap0 = null; // {media, isVideo, blob, exif}
async function takeSafe(f, spec) {
  $$('.st').forEach(x => { x.className = 'st'; x.querySelector('.out').innerHTML = ''; });
  stepUI(0, '<span class="small">사진 읽는 중…</span>');
  try { await takeFile(f, spec); }
  catch (e) { const st = $('.st.on') || $$('.st')[0]; st.className = 'st err done'; st.querySelector('.out').innerHTML = `사진을 분석하지 못했어요 (${esc(e?.message || e || '알 수 없는 오류')}). JPG·PNG 사진이나 짧은 MP4 영상으로 다시 올려 주세요.`; $('#drop').classList.remove('busy'); }
}
$('#file').addEventListener('change', async e => { const f = e.target.files[0]; if (f) await takeSafe(f); e.target.value = ''; });
$('#ex').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = findSpec(b.dataset.id);
  const blob = await (await fetch(img(b.dataset.id))).blob();
  await takeSafe(new File([blob], b.dataset.id + '.jpg', {type: 'image/jpeg'}), s);
});
['dragover', 'drop'].forEach(t => $('#drop').addEventListener(t, async e => { e.preventDefault(); if (t === 'drop' && e.dataTransfer.files[0]) await takeSafe(e.dataTransfer.files[0]); }));

async function takeFile(f, archiveSpec) {
  const isVideo = f.type.startsWith('video');
  const url = URL.createObjectURL(f);
  let media;
  if (isVideo) {
    media = document.createElement('video'); media.src = url; media.muted = true; media.loop = true; media.playsInline = true;
    await new Promise(r => media.addEventListener('loadeddata', r, {once: true}));
  } else media = await loadImage(url).catch(() => { throw new Error('이 형식의 사진은 브라우저에서 열 수 없어요 (HEIC 등)'); });
  const drop = $('#drop');
  drop.querySelectorAll('img,video').forEach(n => n.remove());
  $('#drop-ph').style.display = 'none';
  const el = isVideo ? media : media.cloneNode(); if (isVideo) media.play().catch(() => 0);
  drop.prepend(el);
  let exif = {};
  if (!isVideo) try { exif = readExif(await f.arrayBuffer()); } catch (_) { }
  if (archiveSpec) { exif.time = archiveSpec.when ? archiveSpec.when.replace(' ', 'T') : exif.time; if (archiveSpec.lat) { exif.lat = archiveSpec.lat; exif.lon = archiveSpec.lon; } }
  if (!exif.time) exif.time = toLocalIso(new Date(f.lastModified || Date.now()));
  cap0 = {media, isVideo, blob: f, exif, url, place: archiveSpec?.place || '', city: null};
  const near = exif.lat != null ? nearestCity(exif.lat, exif.lon) : null;
  $('#r-place').value = String(Math.max(0, near ? CITIES.findIndex(c => c[0] === near) : 0));
  await analyze();
}
const toLocalIso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

function stepUI(i, html, done) {
  const st = $$('.st')[i];
  st.classList.toggle('on', !done); st.classList.toggle('done', !!done);
  if (html != null) st.querySelector('.out').innerHTML = html;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

let RES = null; // 마지막 분석 결과
async function analyze() {
  $('#result').classList.remove('on');
  $$('.st').forEach(s => { s.className = 'st'; s.querySelector('.out').innerHTML = ''; });
  $('#drop').classList.add('busy');
  $('#drop .ov')?.remove();
  // 0 · 영역 분할
  stepUI(0, '<span class="small">SegFormer-B0 (ADE20K) 모델 준비 중…</span>');
  try {
    await SAL.loadModel(p => stepUI(0, `<span class="small">모델 내려받는 중 ${Math.round(p * 100)}% (15MB, 처음 한 번)</span>`));
  } catch (e) { stepUI(0, '모델을 불러오지 못했어요: ' + esc(e.message || e), true); $('#drop').classList.remove('busy'); return; }
  const frameEl = cap0.isVideo ? await videoFrame(cap0.media, 0.1) : cap0.media;
  const id = SAL.toImageData(frameEl);
  const seg = await SAL.segment(id);
  const {f, masks} = SAL.features(id, seg);
  const ov = SAL.overlay(id, masks); ov.className = 'ov'; $('#drop').appendChild(ov);
  stepUI(0, bars([['수면', f.water_ratio], ['하늘', f.sky_ratio], ['나무', f.tree_ratio], ['지면', f.ground_ratio], ['산', f.mountain_ratio]]) +
    '<div class="legend"><b class="sw" style="--c:#5096ff"></b>수면 <b class="sw" style="--c:#fff"></b>하늘 <b class="sw" style="--c:#50dc78"></b>나무 <b class="sw" style="--c:#e6aa5a"></b>지면 <b class="sw" style="--c:#be8cff"></b>산</div>', true);
  // 1 · 빛 변수
  const raw = SAL.rawScores(f);
  let turnover = null;
  if (cap0.isVideo) turnover = await glintTurnover(cap0.media, masks.water);
  const lv = [['수면 빛점 밀도', clamp(f.glint_density / 60), f.glint_density.toFixed(1)], ['수면 밝은 면적', clamp(f.water_highlight_ratio / .3), pct(f.water_highlight_ratio)],
    ['하늘 난색 비율', clamp(f.sky_warm_ratio / .4), pct(f.sky_warm_ratio)], ['수관 틈 주변 나무', f.tree_near_gap_ratio, pct(f.tree_near_gap_ratio)],
    ['지면 명암 차', clamp(f.ground_contrast / .5), f.ground_contrast.toFixed(2)], ['하늘 어두운 푸른빛', f.sky_dark_blue_ratio, pct(f.sky_dark_blue_ratio)]];
  if (turnover != null) lv.push(['빛점 교체율 (영상)', turnover, pct(turnover)]);
  stepUI(1, bars(lv) + '<div class="small" style="margin-top:6px">각 변수는 해당 영역 안에서만 계산해요 (research/03 통합연구표)</div>', true);
  // 2 · 시간·태양
  const ex = cap0.exif;
  let lat = ex.lat ?? null, lon = ex.lon ?? null, geoSrc = lat != null ? 'GPS' : '';
  if (lat == null && cap0.city) { lat = cap0.city[2]; lon = cap0.city[3]; geoSrc = '장소 선택'; }
  const t = ex.time ? new Date(ex.time + (ex.offset || '')) : null;
  const ctx = SAL.context(t, lat, lon);
  stepUI(2, `<div>촬영 ${esc((ex.time || '').replace('T', ' '))} ${ex.fromExif ? '(EXIF)' : '(파일 시각)'}</div>` +
    (ctx.known ? `<div>태양 고도 <b>${ctx.sun_alt}°</b> · 방위 ${ctx.sun_az}° (${ctx.sun_az < 180 ? '동쪽' : '서쪽'}) · 가장 가까운 ${ctx.nearest_solar_event === 'sunrise' ? '일출' : '일몰'}과 ${ctx.solar_event_delta_min}분 · 달 ${ctx.moon_alt > 0 ? '떠 있음' : '지평선 아래'} <span class="small">(${geoSrc})</span></div>`
      : '<div class="small">위치를 몰라 태양 위치를 계산하지 못했어요. 아래에서 장소를 고르면 다시 계산해요.</div>'), true);
  // 3 · 단어 규칙 + AI
  stepUI(3, '<span class="small">측정값을 단어 규칙에 대입하고, Claude 비전으로 한 번 더 확인하는 중…</span>');
  const dec = SAL.decide(raw, ctx, D.rules, D.thresholds, {clipped_ratio: f.clipped_ratio});
  let ai = null;
  if (sample) ai = await askClaude(f, ctx).catch(() => null);
  RES = {f, raw, ctx, dec, ai, turnover};
  const cands = fuse(dec, ai, ctx);
  const nearN = cands.list.filter(c => c.src === 'near').length;
  stepUI(3, nearN && nearN === cands.list.length ? `<div class="small">판별 기준을 넘은 단어는 없어요 · 가까운 단어 ${nearN}개를 보여 드려요</div>` : cands.list.length ? `<div class="small">측정 판별 ${cands.list.filter(c => c.src === 'measured').length} · 측정 후보 ${cands.list.filter(c => c.src === 'hint').length} · AI 추천 ${cands.list.filter(c => c.src === 'ai').length} · 확인 질문 ${cands.ask.length}${sample || !ON_CLAUDE ? '' : ' · Claude 비전 연결 안 됨'}</div>` : '<div class="small">확실한 감각언어를 찾지 못했어요</div>', true);
  $('#drop').classList.remove('busy');
  showResult(cands);
}
const pct = v => (v * 100).toFixed(v < .1 ? 1 : 0) + '%';
async function videoFrame(v, at) { v.pause(); v.currentTime = at; await new Promise(r => v.addEventListener('seeked', r, {once: true})); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); v.play().catch(() => 0); return c; }
async function glintTurnover(v, water) { // H3: 같은 수면 마스크에서 프레임 사이 빛점 마스크의 1−IoU 평균
  const dur = Math.min(v.duration || 1, 3), ms = [];
  for (let i = 0; i < 6; i++) {
    const fr = await videoFrame(v, .1 + dur * i / 6), id = SAL.toImageData(fr), {width: w, height: h, data} = id, n = w * h, L = new Float32Array(n);
    for (let j = 0; j < n; j++) L[j] = (.2126 * data[j * 4] + .7152 * data[j * 4 + 1] + .0722 * data[j * 4 + 2]) / 255;
    const m = new Uint8Array(n); for (let j = 0; j < n; j++) if (water[j] && L[j] > .8) m[j] = 1; ms.push(m);
  }
  let s = 0, k = 0; for (let i = 1; i < ms.length; i++) { let x = 0, u = 0; for (let j = 0; j < ms[i].length; j++) { const a = ms[i - 1][j], b = ms[i][j]; if (a || b) { u++; if (a !== b) x++; } } if (u > 10) { s += x / u; k++; } }
  return k ? s / k : null;
}
function fuse(dec, ai, ctx) {
  const list = [], ask = [];
  for (const w of D.words.map(x => x.id)) {
    const d = dec[w], a = ai?.map[w] ?? 0;
    if (d.decision === 'yes') { list.push({id: w, src: 'measured', score: 1, reason: d.reason}); continue; }
    if (d.decision === 'no' && (d.reason || '').startsWith('현상은 맞지만')) continue;
    if (d.decision === 'no' && a < .85) continue;          // 측정으로 배제된 단어는 AI가 아주 확신할 때만 되살림
    if (a >= .6) {
      const [ok, why] = SAL.ruleCheck(w, ctx, D.rules);
      if (ok === false) continue;
      if (ok === null && D.rules.words[w].unknown_context === 'ask') { ask.push({id: w, reason: ai.reasons[w] || ''}); continue; }
      list.push({id: w, src: 'ai', score: a, reason: ai.reasons[w] || ''});
    } else if (d.decision === 'ask') ask.push({id: w, reason: d.reason});
    else if (d.decision === 'abstain' && (D.thresholds[d.phenomenon]?.n_pos || 0) >= 5 && D.thresholds[d.phenomenon].reject != null && d.raw > D.thresholds[d.phenomenon].reject) {
      const [ok] = SAL.ruleCheck(w, ctx, D.rules);
      if (ok === false || (ok === null && D.rules.words[w].unknown_context !== 'allow')) continue;
      list.push({id: w, src: 'hint', score: .5, reason: '측정값이 기준 사이에 있어요. 확인이 필요해요'});
    }
  }
  for (const c in D.rules.implies) { if (c.startsWith('_')) continue; const hit = list.find(x => x.id === c); if (hit) for (const p of D.rules.implies[c]) if (!list.find(x => x.id === p)) list.push({id: p, src: hit.src, score: hit.score * .99, reason: `상위어 (${W[c].original})`, implied: true}); }
  list.sort((x, y) => ({measured: 3, ai: 2, hint: 1}[y.src] - {measured: 3, ai: 2, hint: 1}[x.src]) || !!x.implied - !!y.implied || y.score - x.score);
  const ask2 = ask.filter(q => !list.find(x => x.id === q.id));
  if (!list.length && !ask2.length && RES?.f) nearWords(RES.f).forEach(id => list.push({id, src: 'near', score: .2, reason: '측정값이 판별 기준에는 못 미쳐요. 사진에서 가장 가까운 단어예요'}));
  return {list, ask: ask2};
}
// 판별 기준을 넘는 단어가 없을 때: 보이는 영역과 빛의 값으로 가까운 단어를 최대 3개 제안 (확신 낮음으로 표시)
function nearWords(f) {
  const s = [];
  if (f.water_ratio > .04) { s.push(['ko-001', .3 + f.glint_density / 60 + f.water_highlight_ratio * 3]); s.push(['it-001', .2 + f.water_highlight_ratio * 3]); }
  if (f.sky_ratio > .08 && f.sky_warm_ratio > .04) s.push(['ko-002', .3 + f.sky_warm_ratio * 2]);
  if (f.tree_ratio > .12) s.push(['ja-001', .2 + f.tree_near_gap_ratio]);
  if (f.sky_dark_blue_ratio > .25) { s.push(['pt-001', f.sky_dark_blue_ratio]); s.push(['ca-001', f.sky_dark_blue_ratio * .8]); }
  if (f.sky_ratio > .2 && f.sky_dark_blue_ratio <= .25) s.push(['fr-001', .1 + f.sky_ratio * .4]);
  return s.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id).filter(id => W[id]);
}
async function askClaude(f, ctx) {
  const blob = await shrink();
  const dict = D.words.map(w => ({id: w.id, word: w.original, lang: w.lang, meaning_ko: w.definition_ko, visible_evidence: w.evidence, confusers: w.confusers}));
  const prompt = `You label nature photographs with "sensory words" — words from several languages for specific natural light phenomena.
Look at the attached photo and decide which dictionary words truly fit by their dictionary definition. Several may fit (a sunset over rippling water = 노을 + 윤슬). If none clearly fits, return an empty list. Never force a word: blinds' shadows are not 木漏れ日, street-lamp reflections are not 윤슬, orange walls are not 노을, a mountain lake mirroring the landscape is not riverbero (that word means reflected light/glare), Alpenglühen needs glowing mountain peaks.
Dictionary: ${JSON.stringify(dict)}
Context: ${ctx.known ? `solar elevation ${ctx.sun_alt}°, sun azimuth ${ctx.sun_az}°, moon ${ctx.moon_alt > 0 ? 'up' : 'down'}` : 'time/location unknown'}. Measured: water ${(f.water_ratio * 100).toFixed(0)}% of frame, small glints ${f.glint_density.toFixed(1)}/10k water px, warm sky ${(f.sky_warm_ratio * 100).toFixed(0)}%, trees ${(f.tree_ratio * 100).toFixed(0)}%.
Reply with JSON only: {"scene_ko":"one short Korean sentence describing what you see","candidates":[{"id":"<dictionary id>","confidence":0.0-1.0,"reason_ko":"short Korean reason naming the visible evidence"}]}`;
  const res = await sample.json(prompt, {images: [blob], modelTier: 'default'});
  const map = {}; (res?.candidates || []).forEach(c => { if (W[c.id]) map[c.id] = clamp(+c.confidence || 0); });
  return {map, scene: String(res?.scene_ko || ''), reasons: Object.fromEntries((res?.candidates || []).map(c => [c.id, String(c.reason_ko || '')]))};
}
async function shrink() {
  const c = document.createElement('canvas'); const el = cap0.isVideo ? await videoFrame(cap0.media, .1) : cap0.media;
  const sw = el.videoWidth || el.naturalWidth || el.width, sh = el.videoHeight || el.naturalHeight || el.height, k = Math.min(1, 1024 / Math.max(sw, sh));
  c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
}
function bars(rows) {
  const h = `<div class="bars">${rows.map(([k, v, lab, lang]) => `<div class="bar"><span ${lang ? `style="font-family:${FONT(lang)};font-size:15px"` : ''}>${esc(k)}</span><s><u style="width:0" data-w="${Math.round(clamp(v) * 100)}"></u></s><em>${esc(lab ?? Math.round(clamp(v) * 100) + '%')}</em></div>`).join('')}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar u[data-w]').forEach(u => { u.style.width = u.dataset.w + '%'; u.removeAttribute('data-w'); })));
  return h;
}

let pickState = null;
function showResult(c) {
  pickState = {c, chosen: c.list[0]?.id || null};
  renderAlts(); renderPick();
  $('#r-note').textContent = '측정 판별은 정답 라벨 52장으로 기준값을 정한 파일럿이고, AI 추천은 Claude 비전의 판단이에요. 어느 쪽이든 최종 단어는 직접 확인해 주세요.';
  $('#result').classList.add('on');
  $('#result').scrollIntoView({behavior: 'smooth', block: 'nearest'});
}
function renderAlts() {
  const {c} = pickState;
  $('#r-alts').innerHTML = c.list.map(x => `<button data-id="${x.id}" style="font-family:${FONT(W[x.id].lang)}">${esc(W[x.id].original)} <span class="badge ${x.src}">${x.src === 'measured' ? '측정' : x.src === 'hint' ? '측정 후보' : x.src === 'near' ? '가까운 단어' : 'AI'}</span></button>`).join('') +
    c.ask.map(q => `<span class="askq"><span style="font-family:${FONT(W[q.id].lang)}">${esc(W[q.id].original)}</span> — ${esc(W[q.id].question_ko)} <button data-yes="${q.id}">예</button></span>`).join('') +
    `<select id="r-all" aria-label="직접 고르기"><option value="">직접 고르기…</option>${D.words.map(w => `<option value="${w.id}">${esc(w.original)} · ${esc(w.definition_ko)}</option>`).join('')}</select>`;
}
function renderPick() {
  const {chosen, c} = pickState;
  const ai = RES.ai;
  if (!chosen) {
    $('#r-w').textContent = '—'; $('#r-w').style.fontFamily = 'var(--disp)';
    $('#r-rd').textContent = '아직 이름을 붙이기 어려운 장면';
    $('#r-why').textContent = (ai?.scene ? ai.scene + ' ' : '') + (c.ask.length ? '시각을 알려주시면 단어를 정할 수 있어요.' : '확신할 만한 감각언어를 찾지 못했어요. 아래 "직접 고르기"에서 단어를 고르면 카드를 만들 수 있어요.');
    $('#r-go').disabled = true; $('#r-go').style.opacity = .4;
  } else {
    const w = W[chosen], x = c.list.find(v => v.id === chosen);
    $('#r-w').textContent = w.original; $('#r-w').style.fontFamily = FONT(w.lang);
    $('#r-rd').textContent = `${w.reading || ''}${w.reading ? ' · ' : ''}${LANG[w.lang][1]} — ${w.definition_ko}`;
    $('#r-why').textContent = [x ? ({measured: '측정 판별: ', hint: '측정 후보: ', ai: 'AI 추천: ', near: ''}[x.src] + x.reason) : '직접 선택', ai?.scene].filter(Boolean).join(' · ');
    $('#r-go').disabled = false; $('#r-go').style.opacity = 1;
  }
  const top = c.list.find(v => v.id === chosen);
  $('#result .found').textContent = !chosen ? '아직 이름을 찾지 못했어요' : top?.src === 'near' ? '가장 가까운 감각언어' : 'You discovered';
  $$('#r-alts button[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === chosen));
}
$('#r-alts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.yes) { const id = b.dataset.yes; pickState.c.ask = pickState.c.ask.filter(q => q.id !== id); pickState.c.list.unshift({id, src: 'ai', score: 1, reason: '사용자 확인'}); pickState.chosen = id; renderAlts(); renderPick(); return; }
  pickState.chosen = b.dataset.id; renderPick();
});
$('#r-alts').addEventListener('change', e => { if (e.target.id === 'r-all' && e.target.value) { pickState.chosen = e.target.value; renderPick(); } });
$('#r-place').addEventListener('change', () => { if (!cap0) return; const c = CITIES[+$('#r-place').value]; cap0.city = c[2] != null ? c : null; if (!cap0.exif.lat && RES) analyze(); });
$('#r-go').addEventListener('click', () => {
  if (!pickState?.chosen) return;
  const c = CITIES[+$('#r-place').value];
  cardState = {media: cap0.media, isVideo: cap0.isVideo, word: pickState.chosen, when: cap0.exif.time, place: c[0] || cap0.place || '', photoBlob: cap0.blob, metrics: RES.f};
  go('card');
});

/* ---------- EXIF (DateTimeOriginal, OffsetTime, GPS) ---------- */
function readExif(buf) {
  const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return {};
  let o = 2;
  while (o < v.byteLength - 4) {
    const mk = v.getUint16(o), len = v.getUint16(o + 2);
    if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
    o += 2 + len;
  }
  return {};
}
function parseTiff(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
  const str = (p, n) => { let s = ''; for (let i = 0; i < n - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
  const ifd = off => { const out = {}, n = u16(t + off); for (let i = 0; i < n; i++) { const e = t + off + 2 + i * 12; out[u16(e)] = {type: u16(e + 2), count: u32(e + 4), at: e + 8}; } return out; };
  const val = en => { const sz = {2: 1, 3: 2, 4: 4, 5: 8}[en.type] * en.count; return sz > 4 ? t + u32(en.at) : en.at; };
  const rat = (p, i) => u32(p + i * 8) / u32(p + i * 8 + 4);
  const r = {}; const i0 = ifd(u32(t + 4));
  if (i0[0x8769]) { const ex = ifd(u32(i0[0x8769].at)); if (ex[0x9003]) { const s = str(val(ex[0x9003]), ex[0x9003].count); r.time = s.slice(0, 4) + '-' + s.slice(5, 7) + '-' + s.slice(8, 10) + 'T' + s.slice(11, 16); r.fromExif = true; } if (ex[0x9011]) r.offset = str(val(ex[0x9011]), ex[0x9011].count); }
  if (i0[0x8825]) { const g = ifd(u32(i0[0x8825].at)); if (g[2] && g[4]) { const la = val(g[2]), lo = val(g[4]); let lat = rat(la, 0) + rat(la, 1) / 60 + rat(la, 2) / 3600, lon = rat(lo, 0) + rat(lo, 1) / 60 + rat(lo, 2) / 3600; if (g[1] && String.fromCharCode(v.getUint8(g[1].at)) === 'S') lat = -lat; if (g[3] && String.fromCharCode(v.getUint8(g[3].at)) === 'W') lon = -lon; r.lat = lat; r.lon = lon; } }
  return r;
}
function sunPos(date, lat, lon) {
  const jd = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5, rad = Math.PI / 180;
  const g = ((357.529 + .98560028 * jd) % 360) * rad, q = (280.459 + .98564736 * jd) % 360;
  const L = ((q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) % 360) * rad, e = (23.439 - .00000036 * jd) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * jd) % 24, H = ((gmst * 15 + lon) % 360) * rad - ra, la = lat * rad;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H));
  return {alt: alt / rad, az: ((az / rad) + 360) % 360};
}
function nearestCity(lat, lon) { let b = null, bd = 1e9; CITIES.slice(1).forEach(c => { const d = Math.hypot(c[2] - lat, (c[3] - lon) * Math.cos(lat * Math.PI / 180)); if (d < bd) { bd = d; b = c[0]; } }); return bd < .7 ? b : null; }

/* ---------- CARD ---------- */
let cardState = null, raf = 0, t0 = 0, cardNo = '';
const cv = $('#cv'), cx = cv.getContext('2d');
async function startCard() {
  const s = cardState, w = W[s.word];
  cardNo = 'N° ' + pad(SP.length + USER.length + 1, 4);
  await Promise.all([`600 100px ${CF(w.lang)}`, '500 30px "Inter Tight"', '600 100px "Inter Tight"', '700 72px "Inter Tight"', '400 100px "Great Vibes"', '400 40px Pretendard'].map(f => document.fonts.load(f, w.original + (w.reading || '') + w.definition_ko + 'SENSORY 0123').catch(() => 0)));
  $('#b-no').textContent = cardNo; $('#b-wd').textContent = w.original;
  $('#back').style.setProperty('--bgimg', `url("${s.src || (s.photoBlob ? URL.createObjectURL(s.photoBlob) : '')}")`);
  $('#c-sub').textContent = `${w.original} — 앞면에는 자연의 순간이, 뒷면에는 당신의 마음이 담깁니다.`;
  $('#out').classList.remove('on'); $('#flip').classList.remove('back'); lastLink = '';
  syncBack();
  if (s.isVideo) s.media.play().catch(() => 0);
  t0 = performance.now(); cancelAnimationFrame(raf);
  const loop = now => { drawCard((now - t0) / 1000); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}
function stopCard() { cancelAnimationFrame(raf); raf = 0; }
function fmtCardDate(iso) {
  if (!iso) return ''; const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const y = iso.slice(0, 4), m = +iso.slice(5, 7), d = iso.slice(8, 10), t = iso.slice(11, 16);
  return [t, `${d} ${M[m - 1] || ''} ${y}`];
}
const CF = l => l === 'ja' ? '"Noto Sans JP"' : l === 'ko' ? 'Pretendard, "Noto Sans KR"' : '"Inter Tight"';
const blurCv = document.createElement('canvas'); blurCv.width = 54; blurCv.height = 96;
const bx = blurCv.getContext('2d');
function metaText(text, x, y, align = 'left', alpha = .92) {
  cx.save(); cx.font = '500 26px "Inter Tight", sans-serif'; cx.textAlign = align; cx.fillStyle = `rgba(255,255,255,${alpha})`;
  cx.shadowColor = 'rgba(0,0,0,.35)'; cx.shadowBlur = 10; cx.fillText(text, x, y); cx.restore();
}
function sunburst(x, y, R, color) { // 12갈래 둥근 햇살
  cx.save(); cx.translate(x, y); cx.fillStyle = color;
  for (let i = 0; i < 12; i++) {
    cx.save(); cx.rotate(i * Math.PI / 6);
    const r0 = R * .34, r1 = R, w0 = R * .045, w1 = R * .12;
    cx.beginPath(); cx.moveTo(-w0, -r0); cx.lineTo(w0, -r0); cx.lineTo(w1, -r1 + w1); cx.arc(0, -r1 + w1, w1, 0, Math.PI, true); cx.closePath(); cx.fill();
    cx.restore();
  }
  cx.restore();
}
function drawWord(w, x, y, maxW) {
  const t = String(w.original), lat = isLat(w);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  if (!lat) {
    let fs = 210;
    do { cx.font = `600 ${fs}px ${CF(w.lang)}, sans-serif`; fs -= 6; } while (cx.measureText(t).width > maxW && fs > 60);
    if ('letterSpacing' in cx) cx.letterSpacing = '-4px';
    cx.fillText(t, x, y); if ('letterSpacing' in cx) cx.letterSpacing = '0px'; return;
  }
  const ch = [...t], ini = ch[0], rest = ch.slice(1).join('');
  let fs = 200, wi, wr;
  const measure = () => {
    cx.font = `400 ${Math.round(fs * 1.32)}px "Great Vibes", cursive`; if ('letterSpacing' in cx) cx.letterSpacing = '0px'; wi = cx.measureText(ini).width;
    cx.font = `600 ${fs}px "Inter Tight", sans-serif`; if ('letterSpacing' in cx) cx.letterSpacing = `${-fs * .045}px`; wr = cx.measureText(rest).width;
  };
  measure(); while (wi + wr + fs * .02 > maxW && fs > 60) { fs -= 6; measure(); }
  const x0 = x - (wi + wr + fs * .02) / 2, align = cx.textAlign; cx.textAlign = 'left';
  cx.font = `400 ${Math.round(fs * 1.32)}px "Great Vibes", cursive`; if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.fillText(ini, x0, y + fs * .06);
  cx.font = `600 ${fs}px "Inter Tight", sans-serif`; if ('letterSpacing' in cx) cx.letterSpacing = `${-fs * .045}px`;
  cx.fillText(rest, x0 + wi + fs * .02, y);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px'; cx.textAlign = align;
}
function drawCard(t) {
  const s = cardState, w = W[s.word], Wd = 1080, Hd = 1920, el = s.media;
  const sw = s.isVideo ? el.videoWidth : el.naturalWidth, sh = s.isVideo ? el.videoHeight : el.naturalHeight;
  cx.clearRect(0, 0, Wd, Hd); cx.fillStyle = '#222'; cx.fillRect(0, 0, Wd, Hd);
  if (sw) {
    const z = 1.04 + .03 * Math.sin(t * .35), k = Math.max(Wd / sw, Hd / sh) * z, dw = sw * k, dh = sh * k;
    cx.drawImage(el, (Wd - dw) / 2 + Math.sin(t * .2) * 12, (Hd - dh) / 2, dw, dh);
    bx.drawImage(cv, 0, 0, 54, 96);
  }
  let g = cx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g; cx.fillRect(0, 0, Wd, 420);
  if ('letterSpacing' in cx) cx.letterSpacing = '2px';
  metaText('SENSORY ARCHIVE LIBRARY', 84, 120); metaText(cardNo, Wd - 84, 120, 'right');
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  // 반투명 아크릴 판: 뒤 사진을 흐리게 비추고, 그 위에 미니멀한 검은 글씨
  const px = 84, pw = Wd - 168, ph = 700, py = Hd - 84 - ph, r = 56;
  cx.save(); cx.shadowColor = 'rgba(0,0,0,.28)'; cx.shadowBlur = 60; cx.shadowOffsetY = 24; rr(px, py, pw, ph, r); cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fill(); cx.restore();
  cx.save(); rr(px, py, pw, ph, r); cx.clip();
  cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(blurCv, 0, 0, 54, 96, 0, 0, Wd, Hd);
  g = cx.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, 'rgba(255,255,255,.66)'); g.addColorStop(.5, 'rgba(255,255,255,.44)'); g.addColorStop(1, 'rgba(255,255,255,.56)');
  cx.fillStyle = g; cx.fillRect(px, py, pw, ph);
  cx.restore();
  rr(px + 1, py + 1, pw - 2, ph - 2, r); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 2.5; cx.stroke();
  const col = COL(w.col);
  // 사진 위 왼쪽 위: 언어 이름을 컬렉션 색으로 (참고: Tokyo 카드의 "Japan")
  cx.save(); cx.textAlign = 'left'; cx.font = '700 72px "Inter Tight", sans-serif';
  if ('letterSpacing' in cx) cx.letterSpacing = '-2px';
  cx.shadowColor = 'rgba(0,0,0,.25)'; cx.shadowBlur = 18; cx.fillStyle = col.color;
  cx.fillText(LANG[w.lang][1], 84, 236);
  cx.font = '500 30px "Inter Tight", sans-serif'; cx.fillStyle = 'rgba(255,255,255,.92)'; if ('letterSpacing' in cx) cx.letterSpacing = '3px';
  cx.fillText(`${col.name.toUpperCase()} ${col.no}`, 88, 286);
  cx.restore();
  // 아크릴 판 위: 컬렉션 표식(빛 = 햇살 문양)
  sunburst(Wd / 2, py + 96, 46, col.color);
  // 원어: 첫 글자 필기체 + 그로테스크
  cx.fillStyle = '#111'; cx.textAlign = 'center';
  drawWord(w, Wd / 2, py + 330, pw - 140);
  if ('letterSpacing' in cx) cx.letterSpacing = '3px';
  const rd = (w.reading || '').split(' · ').pop();
  cx.font = '500 30px "Inter Tight", sans-serif'; cx.fillStyle = 'rgba(17,17,17,.7)';
  cx.fillText((rd || LANG[w.lang][0]).toUpperCase(), Wd / 2, py + 420);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  cx.font = '400 38px Pretendard, "Noto Sans KR", sans-serif'; cx.fillStyle = 'rgba(17,17,17,.86)';
  wrap(w.definition_ko, Wd / 2, py + 510, pw - 160, 54);
  // 날짜 · 장소
  const [tm, dt] = fmtCardDate(s.when) || ['', ''];
  cx.font = '500 24px "Inter Tight", sans-serif'; cx.fillStyle = 'rgba(17,17,17,.6)';
  cx.textAlign = 'left'; cx.fillText([tm, dt].filter(Boolean).join('  '), px + 56, py + ph - 52);
  cx.textAlign = 'right'; cx.fillText(s.place || `${COL(w.col).name.toUpperCase()} ${COL(w.col).no}`, px + pw - 56, py + ph - 52);
}
function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function wrap(text, x, y, maxW, lh) { let line = ''; const out = []; for (const ch of text) { if (cx.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch; } out.push(line); out.forEach((l, i) => cx.fillText(l.trim(), x, y + i * lh)); }

function syncBack() {
  $('#b-to').textContent = 'To. ' + ($('#l-to').value || '');
  $('#b-msg').textContent = $('#l-msg').value || '여기에 쓴 글이 카드 뒷면에 담깁니다.';
  $('#b-fr').textContent = 'From. ' + ($('#l-from').value || '');
}
['l-to', 'l-msg', 'l-from'].forEach(id => $('#' + id).addEventListener('input', syncBack));
$('#flip').addEventListener('click', () => $('#flip').classList.toggle('back'));
$('#a-flip').addEventListener('click', () => $('#flip').classList.toggle('back'));
$('#lf').addEventListener('submit', e => e.preventDefault());

const canvasBlob = (type = 'image/png', q) => new Promise(r => cv.toBlob(r, type, q));
function outMsg(html) { $('#out').innerHTML = html; $('#out').classList.add('on'); }
async function save(filename, blob, fallbackImg) {
  if (downloads) { try { await downloads.save({filename, data: blob}); outMsg(`<b>${esc(filename)}</b> 저장을 요청했어요.`); return; } catch (e) { if (e?.code === 'declined' || e?.name === 'AbortError') return; } }
  outMsg(`이 화면에서는 바로 저장할 수 없어요. 아래 이미지를 길게 누르거나 오른쪽 클릭해 저장하세요.${fallbackImg ? `<img alt="카드 이미지" src="${fallbackImg}">` : ''}`);
}
$('#a-png').addEventListener('click', async () => { const b = await canvasBlob(); await save('sensory-card-' + cardState.word + '.png', b, URL.createObjectURL(b)); });
$('#a-vid').addEventListener('click', async () => {
  if (!cv.captureStream || !window.MediaRecorder) return outMsg('이 브라우저는 영상 녹화를 지원하지 않아요. 이미지 저장을 이용해 주세요.');
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find(x => MediaRecorder.isTypeSupported(x)) || '';
  const rec = new MediaRecorder(cv.captureStream(30), type ? {mimeType: type, videoBitsPerSecond: 8e6} : {});
  const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  outMsg('5초 동안 카드를 녹화하는 중…');
  rec.start(); await sleep(5200); rec.stop(); await new Promise(r => rec.onstop = r);
  const blob = new Blob(chunks, {type: rec.mimeType || 'video/webm'});
  await save('sensory-card-' + cardState.word + (blob.type.includes('mp4') ? '.mp4' : '.webm'), blob);
});
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
async function photoAsset() {
  const s = cardState;
  if (s.fromArchive) return {src: img(s.fromArchive)};
  const c = document.createElement('canvas'), el = s.media, sw = s.isVideo ? el.videoWidth : el.naturalWidth, sh = s.isVideo ? el.videoHeight : el.naturalHeight, k = Math.min(1, 1280 / Math.max(sw, sh));
  c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
  const a = await assets.upload(blob);
  return {asset: a.id};
}
/* 바로 보내기: 편지 링크를 만들고(가능하면) → 휴대폰은 시스템 공유 창(카드 이미지 + 문구 + 링크), 그 외에는 이미지 저장 + 문구 복사 */
let lastLink = '';
['l-to', 'l-msg', 'l-from', 'l-pub'].forEach(id => $('#' + id).addEventListener('change', () => { lastLink = ''; }));
async function webPhoto() { // Vercel: 사진을 줄여 data URL로 (API 한도 1.8MB 안쪽)
  const s = cardState;
  if (s.fromArchive) return {src: img(s.fromArchive)};
  const el = s.media, sw = s.isVideo ? el.videoWidth : el.naturalWidth, sh = s.isVideo ? el.videoHeight : el.naturalHeight;
  for (const [max, q] of [[1280, .82], [1000, .75], [800, .7]]) {
    const k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/jpeg', q); if (d.length < 1.3e6) return {image: d};
  }
  throw new Error('사진 용량이 너무 커요');
}
async function ensureLink() {
  if (lastLink) return lastLink;
  if (!ON_CLAUDE) {
    outMsg('편지 링크를 만드는 중…');
    const s = cardState, p = await webPhoto();
    const r = await fetch('/api/letters', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({word: s.word, to: $('#l-to').value.trim().slice(0, 40), from: $('#l-from').value.trim().slice(0, 40), msg: $('#l-msg').value.trim().slice(0, 600), when: s.when || '', place: s.place || '', ...p})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.id) throw new Error(j.error || '링크를 만들지 못했어요');
    lastLink = SHARE_BASE + '#letter-' + j.id;
    return lastLink;
  }
  if (!db || (!assets && !cardState.fromArchive)) return '';
  outMsg('편지 링크를 만드는 중…');
  const p = await photoAsset(), id = rid(), s = cardState;
  await db.doc('letters/' + id).set({word: s.word, to: $('#l-to').value.trim().slice(0, 40), from: $('#l-from').value.trim().slice(0, 40), msg: $('#l-msg').value.trim().slice(0, 600), when: s.when || '', place: s.place || '', ...p, created: Date.now()});
  if ($('#l-pub').checked && !s.fromArchive) await publishSpecimen(p);
  lastLink = (SHARE_BASE || '') + '#letter-' + id;
  return lastLink;
}
function shareText(link) {
  const w = W[cardState.word], to = $('#l-to').value.trim();
  return `${to ? to + ', ' : ''}오늘 본 빛에는 이름이 있대. ${w.original} — ${w.definition_ko}${link ? '\n' + link : ''}`;
}
function linkBox(link, err = '') {
  const note = ON_CLAUDE ? '받는 사람은 claude.ai에 로그인하면 편지를 열 수 있어요.' : '받는 사람은 이 링크로 바로 편지를 열 수 있어요.';
  return link ? `<div class="link"><input readonly value="${esc(link)}" id="o-link" aria-label="편지 링크"><button class="btn" id="o-copy">복사</button></div><p class="small">${note}</p>` : `<p class="small">${ON_CLAUDE ? '편지 링크는 claude.ai에 로그인한 상태에서만 만들어져요. ' : `편지 링크를 만들지 못했어요${err ? ' (' + esc(err) + ')' : ''}. `}지금은 카드 이미지와 문구로 보냅니다.</p>`;
}

function wireCopy(link) { const b = $('#o-copy'); if (b) b.onclick = () => navigator.clipboard.writeText(link).then(() => b.textContent = '복사됨', () => $('#o-link').select()); }
async function sendTo(kind, btn) {
  if (!cardState) return;
  btn.disabled = true;
  let link = '';
  let linkErr = '';
  try { link = await ensureLink(); } catch (e) { link = ''; linkErr = String(e?.message || e || ''); }
  const text = shareText(link);
  try {
    if (kind === 'copy') {
      let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (_) { }
      outMsg((ok ? `문구${link ? '와 링크' : ''}를 복사했어요. 카카오톡이나 DM 대화창에 붙여 넣으세요.` : '아래 링크를 길게 눌러 복사하세요.') + linkBox(link, linkErr)); wireCopy(link); return;
    }
    if (kind === 'ig') { try { await navigator.clipboard.writeText(text); } catch (_) { } }
    const blob = await canvasBlob('image/jpeg', .9), file = new File([blob], `sensory-card-${cardState.word}.jpg`, {type: 'image/jpeg'});
    const data = {title: 'Sensory Archive Library', text};
    let shared = false;
    try {
      if (navigator.canShare && navigator.canShare({...data, files: [file]})) { await navigator.share({...data, files: [file]}); shared = true; }
      else if (navigator.share) { await navigator.share(link ? {...data, url: link} : data); shared = true; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    const app = kind === 'kakao' ? '카카오톡' : '인스타그램';
    if (shared) { outMsg(`공유 창에서 ${app}을 골라 보냈어요.${kind === 'ig' ? ' 인스타그램은 사진만 전달될 수 있어서 문구와 링크를 복사해 두었어요. DM 창에 붙여 넣으세요.' : ''}` + linkBox(link, linkErr)); wireCopy(link); return; }
    let copied = false; try { await navigator.clipboard.writeText(text); copied = true; } catch (_) { }
    await save(file.name, blob, URL.createObjectURL(blob));
    outMsg(`이 화면에서는 공유 창을 열 수 없어서 카드 이미지를 저장했어요.${copied ? ` 문구${link ? '와 링크' : ''}도 복사했으니 ${app} 대화창에 이미지와 함께 붙여 넣으세요.` : ''}` + linkBox(link, linkErr)); wireCopy(link);
  } finally { btn.disabled = false; }
}
$$('.sbtn').forEach(b => b.addEventListener('click', () => sendTo(b.dataset.to, b)));
async function publishSpecimen(p) {
  const s = cardState, m = s.metrics;
  const metrics = m ? {'빛점 밀도': m.glintDensity.toFixed(1), '상단 난색': (m.warmTop * 100).toFixed(0) + '%', '녹색 영역': (m.green * 100).toFixed(0) + '%', '평균 밝기': m.meanL.toFixed(2)} : null;
  await db.doc('specimens/' + rid()).set({word: s.word, words: [s.word], when: s.when ? s.when.replace('T', ' ') : '', place: s.place || '', ...p, metrics, created: Date.now()});
}
$('#l-pub').addEventListener('change', async e => {
  if (!e.target.checked || !cardState || $('#l-msg').value.trim()) return;
  if (!db || (!assets && !cardState.fromArchive)) { outMsg('컬렉션에 공개하려면 claude.ai 로그인이 필요해요.'); e.target.checked = false; return; }
  if (cardState.fromArchive) { outMsg('아카이브의 표본은 이미 공개되어 있어요.'); e.target.checked = false; return; }
  outMsg('컬렉션에 표본을 올리는 중…');
  try { await publishSpecimen(await photoAsset()); outMsg('컬렉션에 공개했어요. 정확한 위치 대신 도시만 기록됩니다. <a href="#collection">컬렉션에서 보기</a>'); } catch (err) { outMsg('올리지 못했어요: ' + esc(err?.message || err)); e.target.checked = false; }
});

/* ---------- shared archive from db ---------- */
function watchArchive() {
  try {
    db.collection('specimens').orderBy('created', 'desc').limit(80).onSnapshot(snap => {
      USER = snap.docs.map(d => { const x = d.data(); if (!W[x.word]) return null; return {id: 'u' + d.id, user: true, words: [x.word], when: x.when || '', place: String(x.place || ''), src: x.asset ? '/_blob/' + x.asset : x.src ? String(x.src) : '', metrics: x.metrics || null}; }).filter(x => x && x.src);
      if (D) { buildHome(); buildCollection(); if (view === 'word') renderWord(W[location.hash.slice(3)]); }
    }, () => 0);
  } catch (_) { }
}

/* ---------- RECEIVE ---------- */
const DEMO = {word: 'ca-001', to: '지우에게', from: '시은', src: img('132616046'), place: '', msg: '해가 다 지고 나서도 하늘이 한참 파랬어.\n이 시간에 이름이 있다는 걸 오늘 처음 알았어. 카탈루냐 말로 llostre래.\n요즘 늦게까지 일한다고 했잖아. 퇴근길에 한 번만 고개 들어 봐.', demo: true};
async function openLetter(id) {
  const v = $('#v-recv'); v.classList.remove('open', 'reveal');
  let L = null;
  if (id === 'demo') L = DEMO;
  else {
    if (!ON_CLAUDE) {
      try { const r = await fetch('/api/letters/' + encodeURIComponent(id)); if (r.ok) { const x = await r.json(); L = {...x, src: x.image || x.src || ''}; } } catch (_) { }
    } else {
    if (!db) { await sleep(1500); }
    if (!db) { $('#rv-sub').textContent = '이 편지를 열려면 claude.ai에 로그인해 주세요.'; return; }
    }
    if (ON_CLAUDE) try { const snap = await db.doc('letters/' + id).get(); if (snap.exists) { const x = snap.data(); L = {...x, src: x.asset ? '/_blob/' + x.asset : String(x.src || '')}; } } catch (_) { }
    if (!L || !W[L.word]) { $('#rv-sub').textContent = '편지를 찾지 못했어요. 링크를 다시 확인해 주세요.'; return; }
  }
  const w = W[L.word];
  $('#rv-thumb').src = L.src;
  $('#rv-img').innerHTML = `<img alt="" src="${esc(L.src)}">`;
  $('#rv-w').textContent = w.original; $('#rv-w').style.fontFamily = FONT(w.lang);
  $('#rv-rd').textContent = `${(w.reading || '').split(' · ').pop()}${w.reading ? ' · ' : ''}${LANG[w.lang][1]}`;
  $('#rv-df').textContent = w.definition_ko;
  $('#rv-demo').textContent = L.demo ? '예시 편지입니다' : '';
  $('#rv-to').textContent = 'To. ' + (L.to || ''); $('#rv-msg').textContent = L.msg || ''; $('#rv-fr').textContent = 'From. ' + (L.from || '');
  $('#rv-hint').textContent = hintFor(w);
  $('#rv-card').onclick = () => { v.classList.add('open'); document.body.dataset.tone = 'light'; requestAnimationFrame(() => requestAnimationFrame(() => v.classList.add('reveal'))); };
}
function hintFor(w) {
  return ({sky_glow: '해가 뜨거나 지기 20분 전, 탁 트인 쪽 하늘을 보세요.', water_glints: '바람이 조금 부는 맑은 날, 해를 마주 보고 강이나 바다를 보세요.', sunlight_through_trees: '맑은 날 오전이나 오후, 잎이 무성한 나무 아래에서 위를 올려다보세요.', twilight: '해가 진 직후 20–30분, 동쪽 하늘이 가장 파랗습니다.', moonlight: '보름 무렵 맑은 밤, 불빛이 적은 곳에서.', moonlight_path: '보름달이 낮게 뜬 밤, 달 쪽으로 물가를 보세요.', cloud_break: '비가 그친 직후, 구름이 갈라지는 쪽을 보세요.', reflected_light: '해가 낮을 때 물이나 유리 표면을 비스듬히 보세요.', alpine_glow: '일출·일몰 무렵 해 반대편의 눈 덮인 봉우리를 보세요.', aurora_borealis: '고위도 지역의 맑고 어두운 겨울밤, 북쪽 하늘을 보세요.'})[w.phenomenon] + ' 당신이 있는 곳에서도 이 빛을 만날 수 있어요.';
}
}
