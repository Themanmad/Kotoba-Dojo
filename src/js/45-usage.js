/* =====================================================================
   USAGE: words by topic, collocations, and common mistakes.
   The data (44-usage-data.js) is hand-written and loads just after the first screen,
   with Chat and Play. Until it arrives these sections simply don't show.
   ===================================================================== */
Object.assign(ICON, { topics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>' });
const usageReady = () => typeof TOPICS !== 'undefined';
let SEQV = null, SEQN = -1;
function seqIndex() {
  if (SEQV && SEQN === V.length) return SEQV;
  SEQV = new Map(); SEQN = V.length;
  for (const x of V) if (x.kind === 'vocab' && x.seq && !SEQV.has(x.seq)) SEQV.set(x.seq, x);
  return SEQV;
}
/** a reference [seq, 'spelling|reading'] matches item x */
function refIs(ref, x) {
  if (!x || x.kind !== 'vocab') return false;
  if (ref[0]) return x.seq === ref[0];
  const [k, r] = ref[1].includes('|') ? ref[1].split('|') : ['', ref[1]];
  return x.r === r && (!k || x.w === k || x.alt === k || (x.alt && String(x.alt).split(/[、,;]/).includes(k)) || (x.w === r && !k));
}
/** the app's word for a reference, or null when that word isn't in the loaded levels */
function refItem(ref) {
  if (ref[0]) { const x = seqIndex().get(ref[0]); if (x) return x; }
  return V.find(x => refIs([0, ref[1]], x)) || null;
}

/* ---------- on the word page ---------- */
function usageWordHtml(x) {
  if (!usageReady() || x.kind !== 'vocab') return '';
  const col = COLLOC.filter(c => c[2].some(r => refIs(r, x)));
  const notes = WNOTES.filter(n => refIs(n[0], x));
  let h = '';
  if (col.length) h += `<div class="us-sec"><div class="us-h">Used with</div>${col.map(([p, e]) => `<div class="us-col"><span class="jp">${ruby(p)}</span><span>${esc(e)}</span></div>`).join('')}</div>`;
  if (notes.length) h += notes.map(([, n, a, b]) => `<div class="us-sec us-note"><div class="us-h">Watch out</div><p>${esc(n)}</p>${mistakePair(a, b)}</div>`).join('');
  return h;
}
/** a sentence with its （notes） kept out of the strike-through */
const mkSent = s => { const m = /^(.*?)((?:（[^）]*）)*)$/.exec(s), lead = /^（[^）]*）/.exec(m[1]);
  const note = t => t ? `<small class="mk-c">${ruby(t)}</small>` : '';
  return note(lead ? lead[0] : '') + `<span class="mk-s">${ruby(lead ? m[1].slice(lead[0].length) : m[1])}</span>` + note(m[2]); };
const mistakePair = (a, b) => a ? `<div class="mk"><div class="mk-x"><b aria-label="Avoid">✗</b><span class="jp">${mkSent(a)}</span></div><div class="mk-o"><b aria-label="Better">✓</b><span class="jp">${mkSent(b)}</span></div></div>` : '';

/* ---------- on the grammar page ---------- */
function gMistakes(g) { return usageReady() ? GMISTAKES[g.t] || [] : []; }
function gMistakesHtml(g, n) {
  const ms = gMistakes(g); if (!ms.length) return '';
  return `<section class="gsec"><h3><span>${n}</span>Common mistakes</h3>${ms.map(([a, b, why]) => `<div class="us-mk">${mistakePair(a, b)}<p>${esc(why)}</p></div>`).join('')}</section>`;
}

/* ---------- topics ---------- */
function topicWords(t) { const out = []; for (const r of t.w) { const x = refItem(r); if (x && !out.includes(x)) out.push(x); } return out; }
function vTopics() {
  if (!usageReady()) return lateWait();
  if (!rvEnsure()) return `<h1>Words by topic</h1><div class="card empty-state" role="status"><p>Loading words from every level…</p></div>`;
  const t = S.topic && TOPICS.find(x => x.id === S.topic);
  if (t) return vTopic(t);
  return `<h1>Words by topic</h1><p class="sub">Everyday words grouped by theme, picked by hand from the JLPT lists. Learn a theme at a time, or use one before a trip or a conversation.</p>
  <div class="tp-grid">${TOPICS.map(t => { const ws = topicWords(t), known = ws.filter(x => status(x.id) === 'known').length, started = ws.filter(x => status(x.id) !== 'new').length;
    return `<button class="tp-tile" onclick="App.topicOpen('${t.id}')"><b>${esc(t.name)}</b><span>${ws.length} words${started ? ` · ${known} known` : ''}</span><i class="tp-bar" aria-hidden="true"><em style="width:${ws.length ? Math.round(known / ws.length * 100) : 0}%"></em></i></button>`; }).join('')}</div>`;
}
function vTopic(t) {
  const ws = topicWords(t), byLv = LV.map(l => [l, ws.filter(x => x.lvl === l)]).filter(r => r[1].length), other = ws.filter(x => !LV.includes(x.lvl));
  const row = x => `<button class="row" data-open="${esc(x.id)}"><i class="dot ${status(x.id)}"></i><span class="rw jp">${ruby(x.f || x.w)}</span><span class="rm">${esc(x.m || '')}</span></button>`;
  const fresh = ws.filter(x => !progress[x.id]).length;
  return `<button class="ghost back" onclick="App.topicOpen('')">‹ All topics</button><h1>${esc(t.name)}</h1>
  <p class="sub">${ws.length} words. ${fresh ? `${fresh} you haven’t started.` : 'You’ve started all of them.'} Flashcards add new ones at your daily new-card limit; the quiz uses all of them.</p>
  <div class="btnrow"><button class="btn" onclick="App.topicCards('${t.id}')">Flashcards</button>${ws.length >= 4 ? `<button class="btn sec" onclick="App.topicQuiz('${t.id}')">Quiz</button>` : ''}</div>
  ${byLv.map(([l, xs]) => `<div class="label">${l} · ${xs.length}</div><div class="list">${xs.map(row).join('')}</div>`).join('')}
  ${other.length ? `<div class="label">From your textbooks and decks · ${other.length}</div><div class="list">${other.map(row).join('')}</div>` : ''}`;
}
Object.assign(App, {
  topicOpen(id) { S.topic = id || null; if (S.view !== 'topics') App.go('topics'); else { render(); window.scrollTo(0, 0); } },
  topicCards(id) { const t = TOPICS.find(x => x.id === id); const ws = t && topicWords(t); if (!ws || ws.length < 2) return; S.back = { view: 'topics' }; startCards('vocab', false, ws); },
  topicQuiz(id) { const t = TOPICS.find(x => x.id === id); const ws = t && topicWords(t); if (!ws || ws.length < 4) return; S.back = { view: 'topics' }; startLearn('vocab', null, ws); }
});
