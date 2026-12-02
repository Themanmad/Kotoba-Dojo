/* =====================================================================
   MY LISTS: words and kanji you star, words you save while reading,
   and the cards you keep missing. Saving a word puts it straight into
   your reviews; starring only bookmarks it.
   ===================================================================== */
Object.assign(ICON, { star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/></svg>' });
let lists = Object.assign({ star: [], saved: [] }, store.get('lists', {}));
const saveLists = () => store.set('lists', lists);
const isStar = id => lists.star.includes(id);
function listItems(name) {
  if (name === 'hard') return allCards().filter(x => rvBad(x.p)).map(x => x.item.kind === 'kread' ? x.item.kj : x.item).filter((x, i, a) => a.indexOf(x) === i);
  return (lists[name] || []).map(itemById).filter(Boolean);
}
/** put a word into the reviews as a new card that is due now */
function addToReview(x) {
  if (progress[x.id]) return false;
  progress[x.id] = { c: 0, w: 0, b: 0, d: Date.now(), t: Date.now(), l: x.lvl }; save();
  return true;
}
const starBtn = x => `<button class="starbtn${isStar(x.id) ? ' on' : ''}" onclick="App.star('${esc(x.id)}',this)" aria-pressed="${isStar(x.id)}">${ICON.star}<span>${isStar(x.id) ? 'Starred' : 'Star'}</span></button>`;
/** the actions under a word in the reading look-up */
function popActions(x) {
  if (!x || x.pseudo || !x.id) return '';
  const st = status(x.id);
  return `<div class="kp-acts"><span class="kp-st ${st}">${st === 'new' ? 'New to you' : st === 'known' ? 'Known' : 'In your reviews'}</span>
    ${st === 'new' ? `<button class="btn sm" onclick="App.saveWord('${esc(x.id)}',this)">Save to review</button>` : ''}${starBtn(x)}</div>`;
}
function vLists() {
  const tab = S.ltab || 'star', items = listItems(tab);
  const tabs = [['star', 'Starred', lists.star.length], ['saved', 'Saved', lists.saved.length], ['hard', 'Difficult', listItems('hard').length]];
  const words = items.filter(x => x.kind === 'vocab');
  const row = x => `<button class="row" data-open="${esc(x.id)}"><i class="dot ${status(x.id)}"></i><span class="rw jp">${x.kind === 'kanji' ? x.k : x.kind === 'grammar' ? esc(itemLabel(x)) : ruby(x.f || x.w)}</span><span class="rm">${esc(x.m || '')}</span><span class="lvl">${esc(lvName(x.lvl))}</span></button>`;
  const why = { star: 'Words and kanji you starred. Starring doesn’t schedule anything: study them here whenever you like.', saved: 'Words you saved while reading. Each one went into your reviews as a new card.', hard: 'Cards you’ve missed at least three times, more often than you’ve got them right. Worked out from your answers.' }[tab];
  return `<h1>My lists</h1><p class="sub">${why}</p>
  <div class="seg ltabs" role="tablist">${tabs.map(([v, l, n]) => `<button role="tab" aria-selected="${v === tab}" class="${v === tab ? 'on' : ''}" onclick="App.ltab('${v}')">${l} <span class="muted">${n}</span></button>`).join('')}</div>
  ${items.length ? `<div class="btnrow">${items.length >= 2 ? `<button class="btn" onclick="App.listCards('${tab}')">Flashcards</button>` : ''}${words.length >= 4 ? `<button class="btn sec" onclick="App.listQuiz('${tab}')">Quiz the words</button>` : ''}</div>
    <div class="list">${items.map(row).join('')}</div>`
  : `<div class="card empty-state"><p>${tab === 'star' ? 'Nothing starred yet. Open any word or kanji and tap Star.' : tab === 'saved' ? 'Nothing saved yet. In Reading, tap a word and choose Save to review.' : 'No difficult cards. Nice.'}</p>${tab === 'saved' ? `<button class="btn sec" onclick="App.go('read')">Open Reading</button>` : ''}</div>`}`;
}
Object.assign(App, {
  ltab(v) { S.ltab = v; render(); },
  star(id, btn) {
    const on = !isStar(id);
    lists.star = on ? [id, ...lists.star] : lists.star.filter(x => x !== id); saveLists();
    if (btn) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); const s = btn.querySelector('span'); if (s) s.textContent = on ? 'Starred' : 'Star'; }
    toast(on ? 'Starred. Find it in Library → My lists' : 'Removed from Starred');
    if (S.view === 'lists') render();
  },
  saveWord(id, btn) {
    const x = itemById(id); if (!x) return;
    const added = addToReview(x);
    if (!lists.saved.includes(id)) { lists.saved.unshift(id); saveLists(); }
    if (btn) { btn.disabled = true; btn.textContent = added ? 'Saved' : 'Already in reviews'; const st = btn.parentElement.querySelector('.kp-st'); if (st) { st.textContent = 'In your reviews'; st.className = 'kp-st learning'; } }
    toast(added ? 'Saved. It’s in your reviews now' : 'Already in your reviews');
  },
  listCards(name) {
    const items = listItems(name); if (items.length < 2) return;
    S.back = { view: 'lists' };
    const queue = shuffle(items).slice(0, 40);
    S.session = { mode: 'cards', kind: 'mix', queue, idx: 0, flipped: false, counts: [0, 0, 0, 0], total: queue.length, hist: [], custom: null, rv: { list: name }, back: S.back }; S.back = null;
    render(); window.scrollTo(0, 0);
  },
  listQuiz(name) { const w = listItems(name).filter(x => x.kind === 'vocab'); if (w.length < 4) return; S.back = { view: 'lists' }; startLearn('vocab', null, w); }
});
