/* =====================================================================
   KANJI SKILLS
   Knowing what a kanji means is not the same as reading it, or writing it. Each kanji
   now has six skills, tracked on their own:
     m    meaning      the kanji's own card, k:水 (as before)
     on   on'yomi      its own spaced-repetition card, ko:水
     kun  kun'yomi     its own spaced-repetition card, kk:水
     v    words        how many words written with it you know (from your word cards)
     ctx  in context   reading a word with it inside a real sentence (a record of answers)
     w    writing      clean writes in the writing practice, on separate days
   Reading questions used to move the meaning card. Now they move the reading cards only,
   and meaning questions move only the meaning card.
   ===================================================================== */
const KSK = [['m', 'Meaning'], ['on', 'On’yomi'], ['kun', 'Kun’yomi'], ['v', 'Words'], ['ctx', 'In context'], ['w', 'Writing']];
const kunKey = r => kata2hira(String(r)).replace(/[.\-]/g, '');

/* ---------- the two reading cards ---------- */
const KRI = {};
/** the reading card of kanji k: sk is 'on' or 'kun'. It sits in `progress` like any other card. */
function kReadItem(k, sk) {
  const id = (sk === 'on' ? 'ko:' : 'kk:') + k.k;
  const x = KRI[id] || (KRI[id] = { id, kind: 'kread', sk, k: k.k });
  x.kj = k; x.lvl = k.lvl; x.freq = k.freq; x.m = k.m;
  return x;
}
const kreadOf = id => { const k = KMAP[id.slice(3)]; return k ? kReadItem(k, id.startsWith('ko:') ? 'on' : 'kun') : null; };
/** the reading a reading card asks for (the most used one) */
const kAnswerReading = (k, sk) => sk === 'on' ? k.on[0] : (k.kun.find(r => !r.startsWith('-')) || k.kun[0]);

/* ---------- reading in context: a record of answers, not a card ---------- */
const ctxLog = () => store.get('kctx', {});
function ctxRec(k, ok) {
  const all = ctxLog(), o = all[k] || { c: 0, w: 0, d: 0, ld: '' };
  if (ok) { o.c++; if (o.ld !== today()) { o.d++; o.ld = today(); } } else o.w++;
  all[k] = o; store.set('kctx', all);
}

/* ---------- skill states: 'na' (this kanji has none), 'new', 'learning', 'known' ---------- */
function kWords(k) {
  const ws = V.filter(v => v.kind === 'vocab' && v.w.includes(k.k));
  let started = 0, known = 0;
  for (const v of ws) { const s = status(v.id); if (s !== 'new') started++; if (s === 'known') known++; }
  return { total: ws.length, started, known };
}
function kSkills(k) {
  const out = {};
  out.m = { st: status(k.id) };
  out.on = k.on.length ? { st: status('ko:' + k.k) } : { st: 'na' };
  out.kun = k.kun.length ? { st: status('kk:' + k.k) } : { st: 'na' };
  const w = kWords(k);
  out.v = { st: !w.total ? 'na' : w.known >= Math.min(2, w.total) ? 'known' : w.started ? 'learning' : 'new', note: w.total ? `${w.known} of ${w.total} words known` : 'no words with it in your levels' };
  const c = ctxLog()[k.k];
  out.ctx = { st: !c ? 'new' : c.d >= 3 && c.c >= (c.c + c.w) * 0.8 ? 'known' : 'learning', note: c ? `${c.c} right, ${c.w} wrong, on ${c.d} day${c.d === 1 ? '' : 's'}` : '' };
  const ws = writeStatsSafe()[k.k];
  out.w = { st: !ws || !ws.n ? 'new' : (ws.dd || 0) >= 3 ? 'known' : 'learning', note: ws ? `${ws.p || 0} clean of ${ws.n} writes` : '' };
  return out;
}
const kCardBad = id => { const p = progress[id]; return !!p && (p.w || 0) >= 3 && (p.w || 0) >= (p.c || 0) * 0.5 + 1; };
/** where a kanji sits on the mastery map (cheap: cards, writing and context only, so a grid of 1,000+ stays fast) */
function kMastery(k, ws = writeStatsSafe(), cx = ctxLog()) {
  if (kCardBad(k.id) || kCardBad('ko:' + k.k) || kCardBad('kk:' + k.k)) return 'hard';
  const m = status(k.id), on = status('ko:' + k.k), kun = status('kk:' + k.k);
  if (m === 'known' && (on === 'known' || kun === 'known')) return 'known';
  if (m !== 'new' || on !== 'new' || kun !== 'new' || (ws[k.k] && ws[k.k].n) || cx[k.k]) return 'learning';
  return 'new';
}
const writeStatsSafe = () => typeof writeStats === 'function' ? writeStats() : {};
const SK_LABEL = { new: 'Not started', learning: 'Learning', known: 'Known', na: 'Not used' };
function kSkillStrip(k) {
  const s = kSkills(k);
  return `<div class="ksk" role="list" aria-label="Your skills with ${esc(k.k)}">${KSK.map(([id, l]) => `<span class="ksk-i ${s[id].st}" role="listitem" title="${esc((s[id].note || '') )}"><i aria-hidden="true"></i><b>${l}</b><small>${SK_LABEL[s[id].st]}</small></span>`).join('')}</div>
    <p class="ksk-note">Each skill is tracked on its own. Known means its next review is at least two weeks away; for writing and reading in context, getting it right on three separate days.</p>`;
}

/* ---------- questions ---------- */
/** a sentence that contains a word written with kanji k, for "how is this word read here?" */
function ctxPick(k) {
  const c = [];
  for (const v of V) {
    if (v.kind !== 'vocab' || !v.r || !v.w.includes(k.k) || !v.ex || !v.ex.length) continue;
    const e = v.ex.find(e => e && e.j && plain(e.j).includes(v.w) && plain(e.j).length <= 60);
    if (e) c.push({ v, e, rank: (progress[v.id] ? 0 : 2) + (v.common ? 0 : 1) });
  }
  if (!c.length) return null;
  c.sort((a, b) => a.rank - b.rank);
  return pick(c.slice(0, 8));
}
function ctxQ(k, { v, e }, meta) {
  const right = kata2hira(v.r), seen = new Set([right]);
  // a reading that is also correct for this spelling (一日: いちにち / ついたち) can't be a wrong answer
  for (const x of V) if (x.w === v.w) seen.add(kata2hira(x.r));
  const opts = [];
  const add = r => { const h = kata2hira(r); if (opts.length < 3 && h && !seen.has(h)) { seen.add(h); opts.push(h); } };
  shuffle(V.filter(x => x.kind === 'vocab' && x.w !== v.w && x.w.includes(k.k))).forEach(x => add(x.r));
  if (opts.length < 3) shuffle(V.filter(x => x.kind === 'vocab' && /[一-龯]/.test(x.w) && Math.abs(x.r.length - v.r.length) <= 1).slice(0, 400)).forEach(x => add(x.r));
  const s = plain(e.j), i = s.indexOf(v.w);
  const sent = `${esc(s.slice(0, i))}<mark class="ctxw">${esc(v.w)}</mark>${esc(s.slice(i + v.w.length))}`;
  return { item: k, dir: 'kctx', jp: false, say: wordSay(v.r), au: v.au, recFn: ok => ctxRec(k.k, ok), ctxKey: k.k,
    hint: 'How is the highlighted word read in this sentence?',
    prompt: `<div class="ctxs jp">${sent}</div>${e.e ? `<div class="ctxe">${esc(e.e)}</div>` : ''}`,
    meta: `${meta}<span class="tag">in context</span>`, grid: false,
    opts: shuffle([{ html: `<span class="jp">${esc(right)}</span>`, ok: true }, ...opts.map(r => ({ html: `<span class="jp">${esc(r)}</span>`, ok: false }))]) };
}
/** on'yomi / kun'yomi / in-context questions for kanji k; null when k has nothing to ask */
function kSkillQ(k, dir) {
  const meta = `<span class="tag lv">${k.lvl}</span>${freqBadge(k.freq)}`;
  if (dir === 'kctx') { const c = ctxPick(k); if (c) return ctxQ(k, c, meta); dir = k.on.length ? 'k2on' : 'k2kun'; }
  if (dir === 'k2kun' && !k.kun.length) dir = 'k2on';
  if (dir === 'k2on' && !k.on.length) dir = k.kun.length ? 'k2kun' : null;
  if (!dir) return null;
  const sk = dir === 'k2on' ? 'on' : 'kun', right = kAnswerReading(k, sk), show = r => sk === 'on' ? esc(r) : kunHtml([r]);
  // a wrong answer may never be one of this kanji's real readings, on or kun
  const mine = new Set([...k.on.map(kunKey), ...k.kun.map(kunKey)]), seen = new Set(mine), wrong = [];
  const near = K.filter(x => x !== k && x.lvl === k.lvl), far = K.filter(x => x !== k);
  for (const x of shuffle(near).concat(shuffle(far).slice(0, 300))) {
    if (wrong.length >= 3) break;
    const r = sk === 'on' ? x.on[0] : x.kun.find(r => !r.startsWith('-')); if (!r) continue;
    const key = kunKey(r); if (seen.has(key)) continue; seen.add(key); wrong.push(r);
  }
  if (wrong.length < 3) return null;
  return { item: k, recItem: kReadItem(k, sk), dir, jp: false, say: '', au: null,
    hint: sk === 'on' ? 'Which is an on’yomi (the Chinese-derived reading) of this kanji?' : 'Which is a kun’yomi (the native Japanese reading) of this kanji?',
    prompt: `<div class="pkanji jp">${k.k}</div>`, meta: `${meta}<span class="tag">${sk === 'on' ? '音 on' : '訓 kun'}</span>`, grid: false,
    opts: shuffle([{ html: `<span class="jp">${show(right)}</span>`, ok: true }, ...wrong.map(r => ({ html: `<span class="jp">${show(r)}</span>`, ok: false }))]) };
}

/* ---------- reading cards in the flashcard review ---------- */
/** example words that use this kind of reading (水道 すいどう for on, 水 みず for kun), matched the same way as the kanji page */
function kreadExamples(k, sk) {
  return kReadGroups(k).filter(g => g.t === sk).flatMap(g => g.words).slice(0, 3);
}
function kreadFront(x) {
  return `<div class="pkanji jp">${x.k}</div><div class="kr-ask">${x.sk === 'on' ? 'On’yomi?' : 'Kun’yomi?'}</div>`;
}
function kreadBack(x) {
  const k = x.kj, list = x.sk === 'on' ? k.on : k.kun;
  return `<div class="kr-back"><div class="pkanji jp">${k.k}</div><div class="kr-ans jp">${x.sk === 'on' ? esc(list.join('、')) : kunHtml(list)}</div>
    <div class="kr-lab">${x.sk === 'on' ? 'On’yomi (音読み)' : 'Kun’yomi (訓読み)'} · ${esc(k.mean.slice(0, 3).join('; '))}</div>
    ${kreadExamples(k, x.sk).map(e => `<div class="kr-ex"><span class="jp">${esc(e.w)}</span> <span class="jp muted">${esc(e.r)}</span> ${esc(e.m)}</div>`).join('')}</div>`;
}
