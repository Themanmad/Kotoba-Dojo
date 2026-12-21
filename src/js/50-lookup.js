/* =====================================================================
   LOOK-UP: conjugated forms and your own texts.
   · Conjugation-aware search: 食べた, 行かなかった, 高くない find the dictionary word. The index is built
     by running the app's own conjugator (27-conjugation.js) over every verb and adjective, so a form is
     only recognised if the app itself would produce it — nothing is guessed from endings alone.
   · Read your own text: paste any Japanese. Words are found by the longest dictionary match (including
     conjugated forms), coloured by what you know, with coverage and a one-tap "add the new ones".
     There is no full morphological analyser in the browser, so splits are a best guess and say so.
   ===================================================================== */
let INFL = null, INFL_N = -1;
/** form → [{ x, form label }] for every verb and adjective in the loaded word lists */
function inflIndex() {
  if (INFL && INFL_N === V.length) return INFL;
  const m = new Map(), add = (s, x, label) => { if (!s || s === x.w || s === x.r) return; const k = String(s); const a = m.get(k) || []; if (!a.some(e => e.x === x && e.label === label)) a.push({ x, label }); m.set(k, a); };
  for (const x of V) {
    const forms = cjFormsFor(x); if (!forms.length) continue;
    for (const f of forms) {
      const c = conjugate(x, f); if (!c) continue;
      const label = CJF[f] ? CJF[f].label : f;
      add(c.w, x, label); add(c.r, x, label);
      for (const a of c.alt || []) { add(a.w, x, label); add(a.r, x, label); }
      if (f === 'te') for (const [suf, l] of [['いる', 'て-form + いる (is doing / has done)'], ['いた', 'て-form + いた (was doing)'], ['います', 'て-form + います (is doing, polite)'], ['る', 'て-form + る (spoken ている)'], ['た', 'て-form + た (spoken ていた)'], ['ください', 'て-form + ください (please do)']]) { add(c.w + suf, x, l); add(c.r + suf, x, l); }
    }
  }
  INFL = m; INFL_N = V.length;
  return m;
}
/** search: "食べた is the short past of 食べる" */
function inflSearchHtml(q0) {
  if (typeof cjFormsFor !== 'function' || !/[぀-ヿ㐀-鿿]/.test(q0)) return '';
  const hits = (inflIndex().get(q0) || inflIndex().get(kata2hira(q0)) || []).slice(0, 4);
  if (!hits.length) return '';
  return `<div class="label">${esc(q0)} is a form of</div><div class="list" style="margin-top:0">${hits.map(h => `<button class="row" data-open="${esc(h.x.id)}"><i class="dot ${status(h.x.id)}"></i><span class="rw jp">${ruby(h.x.f || h.x.w)}</span><span class="rm">${esc(h.label)} · ${esc(String(h.x.m).split(';')[0])}</span></button>`).join('')}</div>`;
}

/* ---------- read your own text ---------- */
let TXT = store.get('mytext', '');
let WORDIX = null, WORDIX_N = -1;
function wordIndex() {
  if (WORDIX && WORDIX_N === V.length) return WORDIX;
  const m = new Map();
  for (const x of V) for (const s of [x.w, x.alt, x.r]) {
    if (!s) continue;
    const k = String(s).replace(/[〜～]/g, '');
    // kana-only entries shorter than 2 are particles and the like: shown as plain text instead
    if (!/[一-鿿々]/.test(k) && k.length < 2) continue;
    const a = m.get(k); if (!a) m.set(k, [x]); else if (!a.includes(x)) a.push(x);
  }
  WORDIX = m; WORDIX_N = V.length; return m;
}
/** longest-match split: [{ t: text, x?: word, form?: label }] */
function splitText(text) {
  const W = wordIndex(), I = inflIndex(), out = []; let plainBuf = '';
  const flush = () => { if (plainBuf) { out.push({ t: plainBuf }); plainBuf = ''; } };
  for (let i = 0; i < text.length;) {
    const ch = text[i];
    if (!/[぀-ヿ㐀-鿿々ー]/.test(ch)) { plainBuf += ch; i++; continue; }
    let best = null;
    for (let L = Math.min(12, text.length - i); L >= 1; L--) {
      const s = text.slice(i, i + L);
      const w = W.get(s), f = I.get(s);
      if (w) { best = { t: s, x: pickWord(w, s) }; break; }
      if (f) { best = { t: s, x: f[0].x, form: f[0].label }; break; }
    }
    if (best) { flush(); out.push(best); i += best.t.length; } else { plainBuf += ch; i++; }
  }
  flush();
  return out;
}
/* several words share a spelling: prefer the one written that way, then the more common one */
const pickWord = (list, s) => list.slice().sort((a, b) => ((b.w === s) - (a.w === s)) || (b.freq - a.freq))[0];
function vText() {
  if (TXT.trim() && !rvEnsure()) return `<h1>Read your own text</h1><div class="card empty-state" role="status"><p>Loading the word lists for every level…</p></div>`;
  const toks = TXT.trim() ? splitText(TXT) : [];
  const words = toks.filter(t => t.x), uniq = [...new Map(words.map(t => [t.x.id, t.x])).values()];
  const st = id => status(id), known = uniq.filter(x => st(x.id) === 'known'), learning = uniq.filter(x => st(x.id) === 'learning'), fresh = uniq.filter(x => st(x.id) === 'new');
  const tokKnown = words.filter(t => st(t.x.id) !== 'new').length;
  const cover = words.length ? Math.round(100 * tokKnown / words.length) : 0;
  return `<h1>Read your own text</h1><p class="sub">Paste anything in Japanese: a message, an article, song notes, a page from a book. Words you know, are learning and haven’t met yet are marked, and you can add the new ones to your reviews.</p>
  <textarea id="mytext" class="txt-in jp" rows="6" lang="ja" placeholder="ここに日本語の文章を貼り付けてください" aria-label="Japanese text">${esc(TXT)}</textarea>
  <div class="btnrow"><button class="btn" onclick="App.txtGo()">Mark the words</button>${TXT ? `<button class="btn line" onclick="App.txtClear()">Clear</button>` : ''}</div>
  ${toks.length ? `<section class="card txt-out">
    <p class="txt-sum"><b>${cover}%</b> of the words here are ones you’ve studied. ${uniq.length} different words: ${known.length} known, ${learning.length} learning, ${fresh.length} new to you.</p>
    <div class="txt-legend"><span class="tw known">known</span><span class="tw learning">learning</span><span class="tw new">new</span></div>
    <div class="txt-body jp" lang="ja">${toks.map(t => t.x ? `<button class="tw ${st(t.x.id)}" data-open="${esc(t.x.id)}" title="${esc((t.form ? t.form + ' of ' + t.x.w + ': ' : '') + String(t.x.m).split(';')[0])}">${esc(t.t)}</button>` : esc(t.t).replace(/\n/g, '<br>')).join('')}</div>
    ${fresh.length ? `<h2>New to you (${fresh.length})</h2><div class="tr-items">${fresh.slice(0, 40).map(x => `<button class="tr-i jp" data-open="${esc(x.id)}" title="${esc(String(x.m).split(';')[0])}">${esc(x.w)}</button>`).join('')}</div>
      <button class="btn sec" onclick="App.txtAdd()">Add the ${fresh.length} new word${fresh.length === 1 ? '' : 's'} to my reviews</button>` : ''}
    <p class="xsrc">Words are found by matching the dictionary, including conjugated forms, without a full grammar parser, so now and then a word is split differently from how a Japanese reader would split it. Tap any word to check it.</p></section>` : ''}`;
}
Object.assign(App, {
  txtGo() { const el = $('#mytext'); TXT = el ? el.value.slice(0, 5000) : ''; store.set('mytext', TXT); if (TXT.trim() && DATA.mode === 'full' && typeof loadAllVocab === 'function') { const t = TXT; loadAllVocab().then(() => { if (TXT === t) render(); }); } render(); },
  txtClear() { TXT = ''; store.set('mytext', ''); render(); },
  txtAdd() {
    const toks = splitText(TXT), fresh = [...new Map(toks.filter(t => t.x && status(t.x.id) === 'new').map(t => [t.x.id, t.x])).values()];
    let n = 0; for (const x of fresh) if (addToReview(x)) n++;
    toast(`${n} word${n === 1 ? '' : 's'} added to your reviews`); render();
  }
});
