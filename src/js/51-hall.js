/* =====================================================================
   THE HALL: the pieces that make the app look like a dojo, all drawn from real data.
   · noren()  the split curtain at the top of Home: the one thing to do next
   · rack()   名札掛け, the wall of wooden name plates. A dojo hangs one for each member,
              highest rank first, from the right. Here each plate is a word or kanji you've
              studied: dark wood = known, pale wood = learning, red writing = due now.
   · shelf()  the reference books in the Library, as cloth spines with paper title strips
   · dueStack() the next cards waiting in Review
   ===================================================================== */
const plateText = x => String(itemLabel(x)).replace(/[〜～（）()\s]/g, '');
/** every studied word and kanji short enough to write on a plate, strongest first */
function plates() {
  const now = Date.now(), out = [];
  for (const id in progress) {
    const p = progress[id];
    if (p.sus || !/^[vdk]:/.test(id)) continue;
    const x = itemById(id); if (!x) continue;
    const t = plateText(x), n = [...t].length; if (!n || n > 6) continue;
    out.push({ id, x, t, n, known: status(id) === 'known', due: (p.d || 0) <= now, s: p.s || 0, b: box(p), last: p.t || 0 });
  }
  return out.sort((a, b) => (b.known - a.known) || (b.b - a.b) || (b.s - a.s) || (b.last - a.last));
}
const plateState = p => p.due ? 'due now' : p.known ? 'known' : 'learning';
const plateHtml = p => `<button class="fuda${p.known ? ' known' : ''}${p.due ? ' due' : ''} n${p.n}" data-open="${esc(p.id)}" aria-label="${esc(p.t)}, ${esc(String(p.x.m || '').split(/[;,]/)[0])}, ${plateState(p)}"><span class="jp" lang="ja">${esc(p.t)}</span></button>`;
/** plates per row at this width, so the wall shows whole rows */
function wallCols() {
  const app = $('#app'), wide = window.innerWidth >= 900, cs = app && getComputedStyle(app);
  const w = app ? app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : 358;
  return Math.max(6, Math.floor((w - 26) / (wide ? 42 : 36)));
}
function rack(rows, { all = false } = {}) {
  const limit = rows * wallCols();
  const ps = plates(), known = ps.filter(p => p.known).length, due = ps.filter(p => p.due).length;
  /* on Home, keep something of every state in view: the strongest plates, then the newest */
  let show = ps;
  if (!all && ps.length > limit) { const head = ps.slice(0, Math.ceil(limit / 2)), rest = ps.slice(head.length).sort((a, b) => b.last - a.last).slice(0, limit - head.length); show = ps.filter(p => head.includes(p) || rest.includes(p)); }
  const sum = ps.length ? `${fmtN(known)} known, ${fmtN(ps.length - known)} learning${due ? `, ${fmtN(due)} due now` : ''}` : '';
  return `<section class="wall" aria-label="Words you’ve learned"><div class="sec-head"><h2>${settings.skin === 'mochi' ? 'Mochi box' : 'Your wall'}</h2><span>${sum}</span></div>
    <div class="kake"><div class="kake-in">${show.map(plateHtml).join('')}${Array.from({ length: Math.max(0, Math.ceil(Math.max(show.length, 1) / wallCols()) * wallCols() - show.length) }, () => '<i class="peg" aria-hidden="true"></i>').join('')}</div></div>
    ${ps.length ? `<p class="kake-key"><span class="k known">${settings.skin === 'mochi' ? 'Coloured' : 'Dark wood'}: known</span><span class="k">${settings.skin === 'mochi' ? 'White' : 'Pale wood'}: learning</span><span class="k due">Red writing: due now</span></p>`
      : settings.skin === 'mochi' ? `<p class="kake-key">Every word you learn becomes a mochi in this box. New ones are plain white, and they get their colour once you know them.</p>` : `<p class="kake-key">A dojo hangs a wooden name plate for each member. Here, each word you learn gets one. Your first lesson puts up the first few.</p>`}
    ${ps.length > show.length ? `<button class="ghost wall-all" onclick="App.wallAll()">See all ${fmtN(ps.length)}${settings.skin === 'mochi' ? '' : ' plates'}</button>` : ''}</section>`;
}
/** Mochi design only: the shop's little rice cake. mood: hi, yay or oops */
function mochi(mood, poke) {
  if (settings.skin !== 'mochi') return '';
  const eyes = { hi: '<circle cx="35" cy="42" r="4"/><circle cx="65" cy="42" r="4"/>', yay: '<path d="M29 44q6-9 12 0M59 44q6-9 12 0" fill="none" stroke-width="4" stroke-linecap="round"/>', oops: '<path d="M29 40q6 6 12 0M59 40q6 6 12 0" fill="none" stroke-width="4" stroke-linecap="round"/>' }[mood];
  const mouth = { hi: '<path d="M44 50q6 6 12 0" fill="none" stroke-width="3.5" stroke-linecap="round"/>', yay: '<path d="M42 49h16q-1 11-8 11t-8-11z"/>', oops: '<path d="M45 55q5-5 10 0" fill="none" stroke-width="3.5" stroke-linecap="round"/>' }[mood];
  const svg = `<svg viewBox="0 0 100 76" aria-hidden="true"><path class="mo-b" d="M50 6C76 6 95 26 95 48c0 17-12 24-45 24S5 65 5 48C5 26 24 6 50 6z"/><path class="mo-s" d="M9 57c6 11 20 15 41 15s35-4 41-15c-3 5-14 8-41 8s-38-3-41-8z"/><g class="mo-f">${eyes}${mouth}</g><ellipse class="mo-c" cx="24" cy="52" rx="6" ry="4"/><ellipse class="mo-c" cx="76" cy="52" rx="6" ry="4"/></svg>`;
  return poke ? `<button class="mochi ${mood}" onclick="App.pokeMochi(this)" aria-label="Poke the mochi">${svg}</button>` : `<span class="mochi ${mood}">${svg}</span>`;
}
/** the curtain: what to do next, with the word for it dyed down the side */
function noren(due) {
  const placed = pathSt.place || Object.keys(pathSt.done).length, [gj, ge] = dojoGreeting(), u = placed ? nextUnit('jlpt') : null;
  const h = due ? { k: '復習', t: `${fmtN(due)} card${due === 1 ? '' : 's'} to review`, p: 'The ones you’re closest to forgetting come first.', b: ['Start reviewing', "App.revStart('due','all')"], s: u ? ['Next lesson', `App.lesson('${u.id}')`] : ['Find my level', 'App.placeStart()'] }
    : !placed ? { k: '入門', t: 'Find your starting point', p: 'A short check of your kana, words, kanji and grammar. If Japanese is new to you, it starts at the very beginning.', b: ['Take the level check', 'App.placeStart()'], s: ['Start with kana', "App.go('kana')"] }
    : { k: '稽古', t: u.t, p: `${unitLabel(u)}. Reviews are done, so this is a good time for something new.`, b: [u.exam ? 'Start the exam' : 'Start the lesson', `App.lesson('${u.id}')`], s: ['See the whole path', "App.go('path')"] };
  return `<section class="noren"><div class="noren-cloth"><div class="noren-tx"><p class="noren-hi"><span class="jp" lang="ja">${gj}</span> ${ge}</p><h1>${esc(h.t)}</h1><p>${esc(h.p)}</p>
      <div class="noren-act"><button class="btn" onclick="${h.b[1]}">${h.b[0]}</button><button class="btn line" onclick="${h.s[1]}">${h.s[0]}</button></div></div>
    <span class="noren-kj jp" lang="ja" aria-hidden="true">${h.k}</span>${mochi('hi', true)}</div></section>`;
}
/** Library: { jp, t, meta, act, c } → books on a plank */
const shelf = books => `<section class="hub-sec"><h2>Reference</h2><div class="shelf">${books.map((b, i) => `<button class="book c${i % 4}" onclick="${b.act}"><span class="spine" aria-hidden="true"><span class="strip jp" lang="ja">${b.jp}</span></span><span class="book-l"><b>${b.t}</b>${b.meta ? `<span>${b.meta}</span>` : ''}</span></button>`).join('')}</div></section>`;
/** Review: the next cards, face up, in the order they'll come */
const dueStack = due => `<div class="stack" aria-hidden="true">${due.slice(0, 3).reverse().map((c, i, a) => `<span class="stack-c s${a.length - 1 - i}"><b class="jp n${Math.min(6, [...plateText(c.item)].length)}" lang="ja">${esc([...plateText(c.item)].slice(0, 6).join(''))}</b></span>`).join('')}</div>`;
/** the short curtain over each main section, in that section's own dye, with its Japanese name */
const band = (title, jp, sub) => `<header class="band"><div class="band-cloth"><div><h1>${title}</h1><p>${sub}</p></div><span class="band-kj jp" lang="ja" aria-hidden="true">${jp}</span></div></header>`;
/** Learn: each course is a hanging scroll (掛け軸) in the alcove */
const SCROLL_JP = { 'JLPT course': '検定', 'Travel Japanese': '旅行', 'Textbooks': '教科書', 'Everyday situations': '場面', 'School': '学校', 'Everyday expressions': '表現', 'My Anki decks': '単語帳' };
const alcove = items => `<section class="hub-sec"><h2>Courses</h2><div class="alcove"><div class="alcove-in">${items.map((x, i) => `<button class="kj-scroll m${i % 6}" onclick="${x.act}"><span class="mount" aria-hidden="true"><span class="paper jp n${[...(SCROLL_JP[x.t] || '')].length}" lang="ja">${SCROLL_JP[x.t] || ''}</span></span><b>${x.t}</b><span class="scr-d">${x.d}</span>${x.meta ? `<span class="scr-m">${x.meta}</span>` : ''}</button>`).join('')}</div></div></section>`;
/** Practice: the five drills laid out as a 4½-mat room (四畳半), four mats around a half mat */
const tatami = items => `<section class="hub-sec"><h2>Drills</h2><div class="room">${items.map((x, i) => `<button class="mat t${i}" onclick="${x.act}"><span class="mat-kj jp" lang="ja" aria-hidden="true">${x.jp}</span><span class="mat-tx"><b>${x.t}</b><span class="mat-d">${x.d}</span></span></button>`).join('')}</div></section>`;
Object.assign(App, {
  pokeMochi(b) { if (b.dataset.on) return; b.dataset.on = '1'; const t = document.createElement('i'); t.innerHTML = mochi('yay'); const was = b.innerHTML; b.innerHTML = t.firstChild.innerHTML; b.classList.add('squish'); setTimeout(() => { if (b.isConnected) { b.innerHTML = was; b.classList.remove('squish'); delete b.dataset.on; } }, 900); },
  wallAll() { S.wallAll = true; if (S.view !== 'progress') App.go('progress'); else render(); } });
