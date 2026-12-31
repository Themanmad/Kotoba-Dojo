/* =====================================================================
   THE SHELL: behaviour modelled on shadcn/ui components, written for this framework-free app.
   · ask()     Alert Dialog: replaces the browser's confirm() pop-ups
   · toast()   (01-helpers) gets an Undo action, as in Sonner
   · nav       the browser's Back and Forward move between screens, and a refresh keeps your place
   · sheetUx   Drawer: focus stays in the word panel, and a swipe down closes it
   · cmd       Command: Ctrl/⌘K or "/" finds any screen, word, kanji or grammar point
   ===================================================================== */

/* ---------- Alert Dialog ---------- */
/** resolves true for yes, false for no / Escape / Back. The safe choice has the focus. */
function ask({ title, body = '', yes = 'Continue', no = 'Cancel', danger = false }) {
  return new Promise(done => {
    const old = document.querySelector('dialog.ask'); if (old) old.close();
    const from = document.activeElement, d = document.createElement('dialog');
    d.className = 'ask'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'askT'); if (body) d.setAttribute('aria-describedby', 'askB');
    d.innerHTML = `<h2 id="askT">${esc(title)}</h2>${body ? `<p id="askB">${esc(body)}</p>` : ''}<div class="ask-btns"><button class="btn line" data-a="0">${esc(no)}</button><button class="btn${danger ? ' danger' : ''}" data-a="1">${esc(yes)}</button></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) d.close(b.dataset.a); });
    d.addEventListener('close', () => { d.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); done(d.returnValue === '1'); });
    document.body.appendChild(d); d.showModal(); d.querySelector('[data-a="0"]').focus();
  });
}
const dialogOpen = () => document.querySelector('dialog[open]');

/* ---------- Back, Forward and refresh ---------- */
const nav = { cur: null, i: 0, trail: [], busy: false, t: 0 };
const NAV_VIEWS = ['home', 'learn', 'review', 'library', 'practice', 'progress', 'path', 'kana', 'vocab', 'kanji', 'grammar', 'exam', 'search', 'settings', 'books', 'conj', 'read', 'play', 'chat', 'school', 'expr', 'topics', 'lists', 'text', 'explore', 'welcome'];
/** a round, lesson or test in progress: whether leaving would lose your place, and how to clear it */
function navTask() {
  const s = S.session, v = S.view, mid = (i, n) => i > 0 && i < n;
  if (s) return { name: 'session', exam: s.mode === 'exam' && !s.done, mid: !s.done && (s.idx > 0 || !!s.answered || !!(s.hist && s.hist.length) || !!(s.results && s.results.length)), clear() { stopExamTimer(); S.session = null; } };
  if (v === 'lesson' && S.lesson) { const L = S.lesson; return { name: 'lesson', mid: L.i > 0 && L.steps[L.i] !== 'done', clear() { S.lesson = null; } }; }
  if (v === 'place' && S.place) return { name: 'place', mid: S.place.stage === 'run', clear() { S.place = null; } };
  if (v === 'school' && S.sch && S.sch.run) { const r = S.sch.run; return { name: 'class', mid: mid(r.i, r.rounds.length), clear() { r.i = 0; S.sch.run = null; } }; }
  if (v === 'grammar' && S.gw) { const W = S.gw; return { name: 'gwork', mid: mid(W.i, W.qs.length), clear() { S.gw = null; } }; }
  if (v === 'books' && S.gk) { const G2 = S.gk; return { name: 'genki', mid: mid(G2.i, G2.qs.length), clear() { S.gk = null; } }; }
  if (v === 'conj' && S.cj) { const C = S.cj; return { name: 'conj', mid: C.log.length > 0 && C.log.length < C.list.length, clear() { S.cj = null; } }; }
  if (v === 'write' && S.wr) { const W = S.wr; return { name: 'write', mid: mid(W.i, W.items.length), clear() { S.wr = null; } }; }
  if (v === 'shadow' && S.sh) { const H = S.sh; return { name: 'shadow', mid: mid(H.i, H.items.length), clear() { shClear(); if (curAudio) { try { curAudio.pause(); } catch (e) {} } S.sh = null; } }; }
  return null;
}
/** the screen you're on, small enough to keep in the history entry */
function navHere() {
  const v = S.view, task = navTask(), snap = { view: v, vtab: S.vtab };
  if (v === 'vocab' && S.vtab === 'sit') snap.sit = S.sit;
  if (v === 'grammar') snap.gp = S.gp || null;
  if (v === 'books') { snap.bk = S.bk || null; }
  if (v === 'read') snap.rd = S.rd || null;
  if (v === 'expr') snap.ex = (S.ex && S.ex.lesson) || null;
  if (v === 'school') snap.g = (S.sch && S.sch.g) || null;
  if (v === 'settings') snap.st = S.setTab || 'you';
  const { vtab, st, ...place } = snap;
  return { key: task ? '~' + task.name : JSON.stringify(place), task: task ? task.name : '', snap };
}
const navUrl = h => { const v = h.snap.view; return location.pathname + location.search + (v === 'home' || !NAV_VIEWS.includes(v) ? '' : '#/' + v + (v === 'vocab' && !h.task ? '/' + h.snap.vtab : '')); };
function navWrite(how, h) {
  // a task can't be rebuilt from the address, so its entry remembers the screen it was started from
  const par = nav.trail[nav.i - 1], snap = h.task ? (par ? par.snap : { view: 'home' }) : h.snap;
  try { history[how + 'State']({ kdNav: 1, i: nav.i, snap }, '', navUrl(h.task ? { snap, task: '' } : h)); } catch (e) {}
}
function navWait(fn) { nav.busy = true; clearTimeout(nav.t); nav.t = setTimeout(() => { if (nav.busy) { nav.busy = false; navSync(); } }, 700); fn(); }
/** called after every render: records a new screen in the browser history */
function navSync() {
  if (nav.busy || sheetClosing || $('#sheet').classList.contains('open')) return;
  const h = navHere(), c = nav.cur;
  if (!c) { nav.cur = nav.trail[nav.i] = h; navWrite('replace', h); return; }
  if (h.key === c.key) { if (JSON.stringify(h.snap) !== JSON.stringify(c.snap)) { c.snap = h.snap; navWrite('replace', c); } return; }
  if (c.task) {   // a finished or closed round leaves no entry behind
    const par = nav.trail[nav.i - 1];
    if (par && !h.task && par.key === h.key) { par.snap = h.snap; nav.i--; nav.trail.length = nav.i + 1; nav.cur = par; return navWait(() => history.back()); }
    nav.cur = nav.trail[nav.i] = h; navWrite('replace', h); return;
  }
  nav.i++; nav.trail.length = nav.i; nav.cur = nav.trail[nav.i] = h; navWrite('push', h);
}
function navApply(snap, y) {
  S.session = null; const v = snap && (NAV_VIEWS.includes(snap.view) || snap.view === 'anki') ? snap.view : 'home';
  S.view = v; if (snap && ['cards', 'learn', 'test', 'browse', 'sit'].includes(snap.vtab)) S.vtab = snap.vtab;
  if (v === 'vocab') S.sit = snap.sit || null;
  if (v === 'grammar') { S.gp = snap.gp || null; S.gw = null; S.gtry = null; S.gshow = false; }
  if (v === 'books') { S.bk = snap.bk || null; S.gk = null; }
  if (v === 'read') { S.rd = snap.rd || null; S.rdAns = []; }
  if (v === 'expr' && S.ex) S.ex.lesson = snap.ex || null;
  if (v === 'school' && S.sch) { S.sch.g = snap.g || null; S.sch.run = null; }
  if (v === 'settings') S.setTab = snap.st || 'you';
  if (v === 'conj') S.cj = null;
  const all = v === 'vocab' && S.vtab === 'sit' && DATA.mode === 'full' && LV.some(l => !isLoaded('vocab', l));
  render(); window.scrollTo(0, y || 0);
  if (all) loadAllVocab().then(render, render);
}
function navFromHash() {
  const m = /^#\/([a-z]+)(?:\/([a-z]+))?$/.exec(location.hash); if (!m || !NAV_VIEWS.includes(m[1])) return null;
  return { view: m[1], vtab: m[2] || (m[1] === 'vocab' ? 'cards' : S.vtab) };
}
async function navPop(e) {
  if (nav.busy) { nav.busy = false; clearTimeout(nav.t); return navSync(); }
  const dlg = dialogOpen(); if (dlg) { dlg.close(); return navWait(() => history.forward()); }
  const st = e.state && e.state.kdNav ? e.state : null, task = navTask();
  const land = () => {
    const i = st ? st.i : nav.i + 1, snap = st ? st.snap : navFromHash() || { view: 'home' }, known = nav.trail[i];
    if (task) task.clear();
    nav.i = i; nav.cur = null; navApply(snap, known && known.y);
  };
  if (task && st && st.i < nav.i && (task.mid || task.exam)) {
    navWait(() => history.forward());   // stay put while asking
    const yes = await ask(task.exam ? { title: 'Leave the exam?', body: 'Your answers so far will be lost.', yes: 'Leave', no: 'Keep going', danger: true }
      : { title: 'Stop here?', body: task.name === 'lesson' ? 'You can start this lesson again any time.' : task.name === 'place' ? 'The level check starts over next time.' : 'Cards you’ve already answered are saved.', yes: 'Stop', no: 'Keep going' });
    if (!yes || navTask() === null) return;
    const n = st.i - nav.i; nav.busy = true; land(); navWait(() => history.go(n));
    return;
  }
  land();
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (nav.cur && !nav.busy) nav.cur.y = window.scrollY; }, { passive: true });
/* first screen: where you were before a refresh, or the screen in the link */
(() => {
  const st = history.state, snap = st && st.kdNav ? st.snap : navFromHash();
  if (st && st.kdNav) nav.i = st.i || 0;
  if (!snap || needsSetup() || !NAV_VIEWS.includes(snap.view)) return;
  S.view = snap.view; if (['cards', 'learn', 'test', 'browse', 'sit'].includes(snap.vtab)) S.vtab = snap.vtab;
  if (snap.gp) S.gp = snap.gp; if (snap.bk) S.bk = snap.bk; if (snap.rd) { S.rd = snap.rd; S.rdAns = []; } if (snap.sit) S.sit = snap.sit; if (snap.st) S.setTab = snap.st;
})();

/* ---------- Drawer: focus and swipe for the word panel ---------- */
let sheetFrom = null;
const shellParts = () => [...document.querySelectorAll('header.top, main, nav.tabs')];
function sheetOpened(first, label) {
  const p = document.querySelector('#sheet .sheet'); if (!p) return;
  p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', label); p.tabIndex = -1;
  if (first) { const a = document.activeElement; sheetFrom = a && a !== document.body ? { el: a, id: a.dataset ? a.dataset.open : '' } : null; p.classList.add('enter'); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.remove('enter'))); }
  shellParts().forEach(x => { x.inert = true; }); p.focus({ preventScroll: true });
}
function sheetClosed() {
  shellParts().forEach(x => { x.inert = false; });
  const f = sheetFrom; sheetFrom = null; if (!f) return;
  const el = f.el.isConnected ? f.el : f.id ? [...document.querySelectorAll('[data-open]')].find(x => x.dataset.open === f.id) : null;
  if (el) el.focus({ preventScroll: true });
}
(() => {
  const sh = $('#sheet'); let g = null;
  const yOf = p => new DOMMatrixReadOnly(getComputedStyle(p).transform).m42;
  const put = (p, y) => { p.style.transform = `translateY(${y}px)`; const bg = sh.querySelector('.sheet-bg'); if (bg) bg.style.opacity = Math.max(0, 1 - y / p.offsetHeight); };
  sh.addEventListener('touchstart', e => {
    const p = e.target.closest('.sheet'); if (!p || e.touches.length > 1 || window.innerWidth >= 900 || e.target.closest('canvas, input, textarea, .kw-pad')) { g = null; return; }
    const base = yOf(p); if (base > 0) { clearTimeout(p._t); p.classList.remove('settle'); put(p, base); }   // caught on its way out
    g = { p, base, x: e.touches[0].clientX, y: e.touches[0].clientY, on: base > 0, top: p.scrollTop <= 0 || !!e.target.closest('.sheet-nav'), ly: e.touches[0].clientY, lt: e.timeStamp, v: 0 };
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dy = t.clientY - g.y, dx = t.clientX - g.x;
    if (!g.on) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (!g.top || dy <= 0 || Math.abs(dx) > dy) { g = null; return; }
      g.on = true; g.y = t.clientY; g.p.classList.remove('settle');
      return e.cancelable && e.preventDefault();
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - g.lt; if (dt > 0) g.v = 0.6 * ((t.clientY - g.ly) / dt) + 0.4 * g.v; g.ly = t.clientY; g.lt = e.timeStamp;
    put(g.p, Math.max(0, g.base + dy));
  }, { passive: false });
  const up = e => {
    if (!g || !g.on) { g = null; return; }
    const { p, v } = g, y = yOf(p), stale = e.timeStamp - g.lt > 90; g = null;
    const out = e.type !== 'touchcancel' && ((!stale && v > 0.45) || y > p.offsetHeight * 0.4);
    p.classList.add('settle'); put(p, out ? p.offsetHeight : 0);
    clearTimeout(p._t); p._t = setTimeout(() => { if (!p.isConnected) return; if (out) App.closeSheet(); else { p.classList.remove('settle'); p.style.transform = ''; const bg = sh.querySelector('.sheet-bg'); if (bg) bg.style.opacity = ''; } }, 280);
  };
  sh.addEventListener('touchend', up); sh.addEventListener('touchcancel', up);
})();

/* ---------- recently opened words, kanji and grammar ---------- */
let recent = (() => { const r = store.get('recent', []); return Array.isArray(r) ? r.filter(x => typeof x === 'string').slice(0, 12) : []; })();
function recentAdd(id) { if (recent[0] === id) return; recent = [id, ...recent.filter(x => x !== id)].slice(0, 12); store.set('recent', recent); }
const recentItems = n => recent.map(id => itemById(id)).filter(Boolean).slice(0, n);
const itemMean = x => String(x.kind === 'kanji' ? (x.mean || []).slice(0, 2).join(', ') : x.kind === 'grammar' ? x.m || '' : x.m || (x.senses && x.senses[0] ? x.senses[0].g.slice(0, 2).join(', ') : '') || x.ro || '').split(';')[0];
/** Search before you type: what you looked up last */
function searchStart() {
  const r = recentItems(8);
  return `${r.length ? `<h2 class="fs-h">Looked up recently</h2><div class="list">${r.map(x => `<button class="row fs-row" data-open="${esc(x.id)}"><b class="jp" lang="ja">${esc(itemLabel(x))}</b><span>${esc(itemMean(x))}</span></button>`).join('')}</div>` : ''}
  <h2 class="fs-h">Ways to search</h2>
  <div class="fs-try">${[['食べる', 'Japanese'], ['taberu', 'romaji'], ['eat', 'English'], ['食', 'one kanji, for the words that use it']].map(([q, d]) => `<button onclick="App.searchTry('${q}')"><b class="jp">${q}</b><span>${d}</span></button>`).join('')}</div>`;
}

/* ---------- Command: jump to anything ---------- */
const CMD = { q: '', i: 0, rows: [], d: null, from: null, busy: false };
function cmdAll() {
  const due = dueCount(), kid = settings.kid, go = (v, t) => () => App.go(v, t);
  const P = (g, t, k, run) => ({ g, t, k, run }), st = tab => () => App.go('settings', tab);
  return [
    ...(due ? [{ ...P('復', `Review ${fmtN(due)} card${due === 1 ? '' : 's'}`, 'due flashcards start srs', () => { App.go('review'); startReview('due', 'all'); }), grp: 'Start' }] : []),
    { ...P('続', 'Next lesson', 'continue path jlpt course start', () => { const u = nextUnit('jlpt'); if (u) App.lesson(u.id); else App.go('path'); }), grp: 'Start' },
    { ...P('問', 'Word quiz', 'test vocabulary practice', go('vocab', 'test')), grp: 'Start' },
    { ...P('活', 'Conjugation drill', 'verb forms adjectives te masu', go('conj')), grp: 'Start' },
    { ...P('試', 'Mock exam', 'jlpt test timed', go('exam')), grp: 'Start' },
    { ...P('家', 'Home', 'dashboard today', go('home')), grp: 'Go to' },
    { ...P('学', 'Learn', 'courses lessons', go('learn')), grp: 'Go to' },
    { ...P('道', 'JLPT course', 'path lessons', go('path')), grp: 'Go to' },
    { ...P('校', 'School', 'kids preschool grades', go('school')), grp: 'Go to' },
    { ...P('本', 'Textbooks', 'genki basic kanji book', go('books')), grp: 'Go to' },
    { ...P('言', 'Everyday expressions', 'slang phrases casual polite', go('expr')), grp: 'Go to' },
    { ...P('習', 'Review', 'due schedule custom session upcoming', go('review')), grp: 'Go to' },
    { ...P('か', 'Kana', 'hiragana katakana alphabet', go('kana')), grp: 'Go to' },
    { ...P('語', 'Words', 'vocabulary list browse', go('vocab', 'browse')), grp: 'Go to' },
    { ...P('場', 'Situations', 'travel restaurant phrases', go('vocab', 'sit')), grp: 'Go to' },
    { ...P('漢', 'Kanji', 'characters strokes', go('kanji')), grp: 'Go to' },
    { ...P('文', 'Grammar', 'patterns points', go('grammar')), grp: 'Go to' },
    { ...P('読', 'Reading', 'passages', go('read')), grp: 'Go to' },
    { ...P('析', 'Read your own text', 'paste analyse', go('text')), grp: 'Go to' },
    { ...P('星', 'My lists', 'starred saved', go('lists')), grp: 'Go to' },
    { ...P('進', 'Progress', 'stats heatmap wall streak', go('progress')), grp: 'Go to' },
    ...(kid ? [] : [{ ...P('話', 'Chat', 'talk conversation', go('chat')), grp: 'Go to' }]),
    { ...P('町', 'Play', 'game town', go('play')), grp: 'Go to' },
    ...(settings.skin === 'terminal' ? [] : [{ ...P(isDark() ? '明' : '暗', isDark() ? 'Light mode' : 'Dark mode', 'theme appearance light dark', () => App.toggleTheme()), grp: 'Settings' }]),
    { ...P('姿', 'Change the design', 'theme skin dojo station terminal sakura ocean clay look', st('look')), grp: 'Settings' },
    { ...P('設', 'Study settings', 'furigana romaji audio new cards goal vacation pitch', st('study')), grp: 'Settings' },
    { ...P('札', 'My words and Anki decks', 'import custom apkg', st('words')), grp: 'Settings' },
    { ...P('保', 'Back up or restore progress', 'export import download reset', st('data')), grp: 'Settings' },
    { ...P('鍵', 'Keyboard shortcuts', 'keys help', () => App.keysHelp()), grp: 'Settings' }
  ];
}
function cmdRows(q0) {
  const q = q0.trim().toLowerCase(), all = cmdAll();
  if (!q) return [...recentItems(4).map(x => ({ grp: 'Looked up recently', jp: itemLabel(x), t: itemMean(x), run: () => openSheet(x.id) })), ...all.filter(c => c.grp === 'Start' || ['Library', 'Words', 'Kanji', 'Grammar', 'Progress'].includes(c.t))];
  const words = q.split(/\s+/), rank = c => { const t = c.t.toLowerCase(), h = t + ' ' + c.k; return words.every(w => h.split(/[^a-z]+/).some(p => p.startsWith(w))) ? (t.startsWith(q) ? 2 : t.split(' ').some(p => p.startsWith(q)) ? 1 : 0) + 1 : 0; };
  const cmds = all.map(c => [rank(c), c]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]);
  const r = searchFind(q0.trim()), item = (grp, x) => ({ grp, jp: itemLabel(x), rd: x.r && x.r !== x.w && !x.kind ? x.r : '', t: itemMean(x), run: () => openSheet(x.id) });
  const found = [...r.words.slice(0, 7).map(x => item('Words', x[1])), ...r.kanji.slice(0, 4).map(x => item('Kanji', x)), ...r.grammar.slice(0, 4).map(x => item('Grammar', x))];
  const jp = /[぀-ヿ㐀-鿿]/.test(q0), top = cmds.map(c => ({ ...c, grp: 'Screens and actions' }));
  const more = found.length || jp ? [{ grp: 'Search', g: '探', t: `All results for “${q0.trim()}”`, run: () => App.searchTry(q0.trim()) }] : [];
  return [...top, ...found, ...more];
}
function cmdDraw() {
  const d = CMD.d; if (!d) return; CMD.rows = cmdRows(CMD.q); CMD.i = Math.min(CMD.i, Math.max(0, CMD.rows.length - 1));
  let last = '';
  d.querySelector('#cmdL').innerHTML = CMD.rows.length ? CMD.rows.map((r, i) => `${r.grp !== last ? `${last ? '</div>' : ''}<div role="group" aria-label="${esc(last = r.grp)}"><div class="cmd-g" aria-hidden="true">${esc(r.grp)}</div>` : ''}<button type="button" role="option" id="cmd${i}" tabindex="-1" data-i="${i}" aria-selected="${i === CMD.i}">${r.jp ? `<b class="jp" lang="ja">${esc(r.jp)}</b>${r.rd ? `<i class="jp" lang="ja">${esc(r.rd)}</i>` : ''}` : `<span class="cmd-k jp" lang="ja" aria-hidden="true">${r.g}</span>`}<span class="cmd-t">${esc(r.t)}</span></button>`).join('') + '</div>'
    : `<p class="cmd-none">${CMD.busy ? 'Loading every level…' : `Nothing matches “${esc(CMD.q.trim())}”. Try the dictionary form, romaji or an English word.`}</p>`;
  cmdMark();
}
function cmdMark() {
  const d = CMD.d; d.querySelectorAll('[role=option]').forEach(b => b.setAttribute('aria-selected', +b.dataset.i === CMD.i));
  const on = d.querySelector('#cmd' + CMD.i), inp = d.querySelector('input'); if (on) { inp.setAttribute('aria-activedescendant', on.id); on.scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant');
}
function cmdRun(i) { const r = CMD.rows[i]; if (!r) return; CMD.from = null; CMD.d.close(); if ($('#sheet').classList.contains('open') && !r.jp) App.closeSheet(); r.run(); }
function cmdOpen() {
  if (CMD.d || dialogOpen()) return;
  const d = CMD.d = document.createElement('dialog'); d.className = 'cmd'; d.setAttribute('aria-label', 'Find anything'); CMD.q = ''; CMD.i = 0; CMD.from = document.activeElement;
  d.innerHTML = `<div class="cmd-in">${ICON.search}<input type="text" role="combobox" aria-expanded="true" aria-controls="cmdL" aria-autocomplete="list" aria-label="Find a screen, word, kanji or grammar point" placeholder="Find a screen, word, kanji or grammar point" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="button" class="ghost" data-x aria-label="Close"><kbd>Esc</kbd></button></div><div id="cmdL" role="listbox" aria-label="Results"></div>`;
  const inp = d.querySelector('input'); let t = 0;
  inp.addEventListener('input', () => { CMD.q = inp.value; CMD.i = 0; clearTimeout(t); t = setTimeout(async () => { cmdDraw(); if (CMD.q.trim() && !CMD.busy && DATA.mode === 'full' && LV.some(l => !isLoaded('vocab', l))) { CMD.busy = true; try { await Promise.all([loadAllVocab(), loadGrammar(gLevels())]); } catch (e) {} CMD.busy = false; if (CMD.d === d) cmdDraw(); } }, 70); });
  d.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;   // Enter and arrows belong to the Japanese keyboard while it's converting
    const n = CMD.rows.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); CMD.i = (CMD.i + 1) % n; cmdMark(); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); CMD.i = (CMD.i - 1 + n) % n; cmdMark(); }
    else if (e.key === 'Enter' && !e.target.closest('[data-x]')) { e.preventDefault(); clearTimeout(t); if (CMD.q === inp.value) cmdDraw(); cmdRun(CMD.i); }
  });
  d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) return cmdRun(+b.dataset.i); if (e.target === d || e.target.closest('[data-x]')) d.close(); });
  d.addEventListener('close', () => { const f = CMD.from; CMD.d = null; d.remove(); if (f && f.isConnected) f.focus({ preventScroll: true }); });
  document.body.appendChild(d); d.showModal(); inp.focus(); cmdDraw();
}
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); const t = navTask(); if (CMD.d) CMD.d.close(); else if (!(t && t.exam)) cmdOpen(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || dialogOpen() || e.target.closest('input, textarea, select, [contenteditable]') || navTask() || S.view === 'play') return;
  if (e.key === '/') { e.preventDefault(); cmdOpen(); } else if (e.key === '?') { e.preventDefault(); App.keysHelp(); }
});

Object.assign(App, {
  /** the search buttons: the command menu with a keyboard, the Search page on a phone */
  find() { if (window.innerWidth >= 900 && matchMedia('(hover:hover) and (pointer:fine)').matches) cmdOpen(); else App.go('search'); },
  searchTry(q) { S.search.q = q; App.go('search'); App.search(q); },
  setTab(t) { S.setTab = t; render(); window.scrollTo(0, 0); const b = document.querySelector('.set-tabs [aria-selected=true]'); if (b) b.focus({ preventScroll: true }); },
  keysHelp() {
    if (dialogOpen()) return; const K = a => a.map(k => `<kbd>${k}</kbd>`).join(' '), mac = /Mac|iPhone|iPad/.test(navigator.platform);
    const row = (k, t) => `<div><dt>${K(k)}</dt><dd>${t}</dd></div>`, d = document.createElement('dialog'); d.className = 'ask keys'; d.setAttribute('aria-labelledby', 'keysT');
    d.innerHTML = `<h2 id="keysT">Keyboard shortcuts</h2><h3>Anywhere</h3><dl>${row([mac ? '⌘' : 'Ctrl', 'K'], 'Find anything')}${row(['/'], 'Find anything, outside a lesson')}${row(['Esc'], 'Close the panel or menu')}${row(['?'], 'Show this list')}</dl>
      <h3>Flashcards</h3><dl>${row(['Space'], 'Show the answer')}${row(['1', '2', '3', '4'], 'Again, Hard, Good, Easy')}${row(['←'], 'Back to the last card')}</dl>
      <h3>Quizzes and exams</h3><dl>${row(['1', '2', '3', '4'], 'Choose an answer')}${row(['Enter'], 'Next question')}${row(['←', '→'], 'Previous or next exam question')}</dl><div class="ask-btns"><button class="btn">Close</button></div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.btn')) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.appendChild(d); d.showModal();
  }
});
function setTabKey(e) {
  const bs = [...e.currentTarget.parentElement.children], i = bs.indexOf(e.currentTarget), to = { ArrowRight: (i + 1) % bs.length, ArrowLeft: (i - 1 + bs.length) % bs.length, Home: 0, End: bs.length - 1 }[e.key];
  if (to == null) return; e.preventDefault(); App.setTab(bs[to].id.slice(3));
}

/* ---------- new version: tell people instead of leaving them on an old copy ---------- */
let verAt = 0;
async function verCheck() {
  if (location.protocol !== 'https:' || Date.now() - verAt < 6e5) return; verAt = Date.now();
  try {
    const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }), live = Date.parse(r.headers.get('last-modified') || ''), mine = Date.parse(document.lastModified);
    if (r.ok && live - mine > 6e4 && !navTask()) toast('A new version is ready', () => location.reload(), 'Load it');
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
addEventListener('load', () => setTimeout(verCheck, 4000));
