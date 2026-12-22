/* =====================================================================
   REVIEW: one place for everything the scheduler says is due.
   Words, kanji meanings, kanji readings, grammar and kana all live in the same FSRS
   store (`progress`), so a single flashcard session can take them mixed, oldest due first.
   Also here: the daily review limit, a 14-day forecast, cards you keep missing,
   cards you knew and then forgot (lapses), and custom sessions.
   ===================================================================== */
const RV_KINDS = [['vocab', 'Words'], ['kanji', 'Kanji meanings'], ['kread', 'Kanji readings'], ['grammar', 'Grammar'], ['kana', 'Kana'], ['expr', 'Expressions']];
const RV_SRC = [['due', 'Due now'], ['soon', 'Due in the next 3 days'], ['hard', 'Difficult'], ['lapsed', 'Forgotten lately'], ['recent', 'Learned this week']];
let rvLoading = null;
/** every card in the store that still maps to an item */
function allCards() {
  const out = [];
  for (const id in progress) { if (progress[id].sus) continue; const item = itemById(id); if (item) out.push({ id, p: progress[id], item }); }
  return out;
}
const rvDone = () => (revLog[today()] || {}).n || 0;
const rvLeft = () => +settings.revLimit > 0 ? Math.max(0, +settings.revLimit - rvDone()) : Infinity;
const rvBad = p => (p.w || 0) >= 3 && (p.w || 0) >= (p.c || 0) * 0.5 + 1;
function rvPool(src, kind, now = Date.now()) {
  let c = allCards();
  if (kind && kind !== 'all') c = c.filter(x => x.item.kind === kind);
  if (src === 'due') c = c.filter(x => (x.p.d || 0) <= now);
  else if (src === 'soon') c = c.filter(x => (x.p.d || 0) > now && x.p.d <= now + 3 * DAY);
  else if (src === 'hard') c = c.filter(x => rvBad(x.p));
  else if (src === 'lapsed') c = c.filter(x => (x.p.lx || 0) >= now - 14 * DAY);
  else if (src === 'recent') c = c.filter(x => (x.p.t || 0) >= now - 7 * DAY && box(x.p) < KNOWN_BOX);
  return c.sort((a, b) => (a.p.d || 0) - (b.p.d || 0));
}
/** cards due on each of the next `days` days; day 0 includes everything already overdue */
function forecast(days = 14) {
  const out = Array(days).fill(0), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  for (const { p } of allCards()) {
    const i = Math.max(0, Math.floor(((p.d || 0) - d0.getTime()) / DAY));
    if (i < days) out[i]++;
  }
  return out;
}
/** right / answered on due reviews over the last `days` days (today included) */
function retention(days, key) {
  let n = 0, ok = 0; const d = new Date();
  for (let i = 0; i < days; i++) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, e = revLog[k];
    if (e) { if (key) { const t = e[key]; if (t) { n += t[0]; ok += t[1]; } } else { n += e.n || 0; ok += e.ok || 0; } }
    d.setDate(d.getDate() - 1);
  }
  return { n, ok, pct: n ? Math.round(ok / n * 100) : null };
}
/** make sure every level's words and grammar are loaded, so cards from any level can be shown */
const lateReady = () => new Promise(res => { loadLate(); const t = setInterval(() => { if (LATE.ready || LATE.failed) { clearInterval(t); res(); } }, 120); });
function rvEnsure() {
  const late = !LATE.ready && !LATE.failed && hasExprCards();   // expression cards need late.js
  const need = DATA.mode === 'full' && (LV.some(l => !isLoaded('vocab', l) && !DATA.failed['vocab' + l]) || (grammarFull() && LV.some(l => !isLoaded('grammar', l) && !DATA.failed['grammar' + l])));
  if (!need && !late) return true;
  if (!rvLoading) rvLoading = Promise.all([need ? loadAllVocab() : null, need && grammarFull() ? loadGrammar(LV) : null, late ? lateReady() : null]).catch(() => {}).then(() => { rvLoading = null; if (['review', 'progress', 'topics', 'school', 'text'].includes(S.view) && !S.session) render(); });
  return false;
}
function startReview(src = 'due', kind = 'all') {
  if (!rvEnsure()) { toast('Loading your cards…'); rvLoading.then(() => startReview(src, kind)); return; }
  let list = rvPool(src, kind).map(x => x.item);
  if (src === 'due') { const left = rvLeft(); if (!left) return toast(`You’ve reached today’s limit of ${settings.revLimit} reviews. Change it below if you want more.`); list = list.slice(0, left); }
  else list = list.slice(0, 50);
  if (!list.length) return toast(src === 'due' ? 'Nothing is due right now' : 'No cards here yet');
  S.back = { view: 'review' };
  S.session = { mode: 'cards', kind: 'mix', queue: list, idx: 0, flipped: false, counts: [0, 0, 0, 0], total: list.length, hist: [], custom: null, rv: { src, kind }, back: S.back }; S.back = null;
  render(); window.scrollTo(0, 0);
}
/* ---------- the Review screen ---------- */
function vReview() {
  const ready = rvEnsure(), now = Date.now();
  if (!ready) return `<h1>Review</h1><div class="card empty-state" role="status"><p>Loading your cards from every level…</p></div>`;
  const cards = allCards(), due = cards.filter(x => (x.p.d || 0) <= now).sort((a, b) => (a.p.d || 0) - (b.p.d || 0)), left = rvLeft(), done = rvDone();
  const byKind = RV_KINDS.map(([k, l]) => [k, l, due.filter(x => x.item.kind === k).length]).filter(r => r[2]);
  const nextDue = cards.filter(x => (x.p.d || 0) > now).sort((a, b) => a.p.d - b.p.d)[0];
  const capNote = +settings.revLimit > 0 ? `${fmtN(done)} of ${fmtN(settings.revLimit)} reviews done today` : `${fmtN(done)} reviews done today`;
  let main;
  if (!cards.length) main = `<section class="card rv-main"><h2>Nothing to review yet</h2><p>Cards appear here once you start learning words, kanji, grammar or kana. Each one comes back just before you’re likely to forget it.</p><button class="btn" onclick="App.go('learn')">Start learning</button></section>`;
  else if (!due.length) main = `<section class="card rv-main"><h2>All caught up</h2><p>${nextDue ? `Your next card is due ${nextDue.p.d - now < DAY ? 'in ' + fmtIv(nextDue.p.d - now) : 'on ' + new Date(nextDue.p.d).toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' })}.` : ''} ${capNote}.</p></section>`;
  else main = `<section class="card rv-main has-stack">${dueStack(due)}<div class="rv-big"><b>${fmtN(due.length)}</b><span>card${due.length === 1 ? '' : 's'} due</span></div>
    <div class="rv-kinds">${byKind.map(([k, l, n]) => `<button class="chipbtn" onclick="App.revStart('due','${k}')" aria-label="Review ${n} ${l}">${l} <b>${n}</b></button>`).join('')}</div>
    ${left ? `<button class="btn" onclick="App.revStart('due','all')">Review ${left < due.length ? `the next ${fmtN(left)}` : 'all'}</button>` : `<p class="rv-cap">You’ve reached today’s limit. Raise it below if you want to keep going.</p>`}
    <p class="rv-sub">${capNote}. Oldest first, all kinds mixed.</p></section>`;
  const hard = cards.filter(x => rvBad(x.p)), lapsed = cards.filter(x => (x.p.lx || 0) >= now - 14 * DAY);
  const chip = x => `<button class="tr-i jp" data-open="${esc(x.item.id)}" title="${esc(x.item.m || '')}">${esc(itemLabel(x.item))}</button>`;
  const fixCard = (title, why, list, src) => list.length ? `<section class="card rv-fix"><h2>${title} <span class="muted">${list.length}</span></h2><p>${why}</p>
    <div class="tr-items">${list.slice(0, 14).map(chip).join('')}${list.length > 14 ? `<span class="tr-more">+${list.length - 14}</span>` : ''}</div>
    <button class="btn sec sm" onclick="App.revStart('${src}','all')">Review these now</button></section>` : '';
  return `<h1>Review</h1><p class="sub">Everything you’re learning, scheduled by FSRS so each card returns just before you’d forget it.</p>
  ${main}
  ${cards.length ? forecastCard() : ''}
  ${fixCard('Difficult', 'Cards you’ve missed at least three times, and more often than you’ve got them right.', hard, 'hard')}
  ${fixCard('Forgotten lately', 'Cards you knew well but missed in the last two weeks. A quick pass now puts them back on track.', lapsed, 'lapsed')}
  ${cards.length ? customCard() : ''}
  ${susCard()}
  ${limitsCard()}`;
}
/** suspended cards: listed so they can be brought back */
function susCard() {
  const sus = []; for (const id in progress) if (progress[id].sus) { const item = itemById(id); if (item) sus.push(item); }
  if (!sus.length) return '';
  return `<section class="card rv-fix"><h2>Suspended <span class="muted">${sus.length}</span></h2><p>Cards you’ve taken out of your reviews. Their history is kept; tap one to see it, or bring them all back on their old schedule.</p>
    <div class="tr-items">${sus.slice(0, 30).map(x => `<button class="tr-i jp" data-open="${esc(x.id)}">${esc(itemLabel(x))}</button>`).join('')}${sus.length > 30 ? `<span class="tr-more">+${sus.length - 30}</span>` : ''}</div>
    <button class="btn line sm" onclick="App.cardUnsusAll()">Unsuspend all</button></section>`;
}
function forecastCard() {
  const f = forecast(14), max = Math.max(5, ...f), d0 = new Date(), day = i => { const d = new Date(d0); d.setDate(d.getDate() + i); return i === 0 ? 'Today' : i === 1 ? 'Tmrw' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]; };
  const week = f.slice(0, 7).reduce((a, b) => a + b, 0);
  return `<section class="card wk rv-fc" aria-label="Reviews due over the next 14 days"><div class="wk-head"><h2>Coming up</h2><span>${fmtN(week)} in the next 7 days</span></div>
    <div class="fc-cols" role="img" aria-label="${f.map((n, i) => `${day(i)} ${n}`).join(', ')}">${f.map((n, i) => `<div class="wk-col${i === 0 ? ' today' : ''}"><span class="wk-v">${n || ''}</span><div class="wk-bar"><i style="height:${n ? Math.max(5, Math.round(n / max * 100)) : 0}%"></i></div><span class="wk-d">${i === 0 || i % 3 === 0 ? day(i) : ''}</span></div>`).join('')}</div></section>`;
}
function customCard() {
  const c = S.rvc || (S.rvc = { src: 'soon', kind: 'all' }), n = rvPool(c.src, c.kind).length;
  return `<section class="card rv-custom"><h2>Custom session</h2><p>Study outside the schedule: get ahead before a trip, or go over one kind of card. Ratings still update the schedule.</p>
    <div class="label">Which cards</div>${seg(RV_SRC.filter(r => r[0] !== 'due'), c.src, 'App.rvcSrc')}
    <div class="label">Kind</div>${seg([['all', 'All'], ...RV_KINDS], c.kind, 'App.rvcKind')}
    <button class="btn sec" onclick="App.revStart('${c.src}','${c.kind}')" ${n ? '' : 'disabled'}>${n ? `Start with ${Math.min(50, n)} card${n === 1 ? '' : 's'}` : 'No cards match'}</button></section>`;
}
function limitsCard() {
  return `<section class="card rv-lim"><h2>Daily limits</h2>
    <div class="label">Reviews a day</div>${seg([['100', '100'], ['200', '200'], ['500', '500'], ['0', 'No limit']], String(settings.revLimit || 0), 'App.revLimit')}
    <div class="label">New cards a day</div>${seg([['5', '5'], ['10', '10'], ['20', '20'], ['30', '30']], String(settings.newPerDay), 'App.newPerDay')}
    <p class="rv-sub">A limit keeps a missed day from turning into a mountain. Cards you don’t reach stay due and come first tomorrow.</p></section>`;
}
Object.assign(App, {
  revStart(src, kind) { startReview(src, kind); },
  rvcSrc(v) { S.rvc.src = v; render(); }, rvcKind(v) { S.rvc.kind = v; render(); },
  revLimit(v) { settings.revLimit = +v; saveSettings(); render(); }
});
Object.assign(App, {
  cardSus(id) {
    const p = progress[id]; if (!p) return;
    const on = !p.sus; suspendCard(id, on);
    toast(on ? 'Suspended: it won’t come up in reviews' : 'Back in your reviews');
    if (typeof renderSheet === 'function' && sheetStack.length) renderSheet(); render();
  },
  /** two taps: the first arms the button, the second (within 4 seconds) resets the card */
  cardReset(id, btn) {
    if (!progress[id]) return;
    if (btn && !btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to reset'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Reset'; } }, 4000); return; }
    delete progress[id]; save(); toast('Reset: it starts again as new');
    if (typeof renderSheet === 'function' && sheetStack.length) renderSheet(); render();
  },
  cardUnsusAll() { let n = 0; for (const id in progress) if (progress[id].sus) { wakeCard(id); n++; } save(); toast(`${n} card${n === 1 ? '' : 's'} back in your reviews`); render(); }
});
