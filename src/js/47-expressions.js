/* =====================================================================
   EXPRESSIONS: the phrases people actually say, taught by situation.
   Content lives in 46-expr-data.js (loaded with late.js). Each expression has two
   review cards in the same FSRS store: xr:ID (recognise it) and xp:ID (say it from
   the situation). The "use" card only appears once the "recognise" card has settled.
   ===================================================================== */
const EX_REG = [
  ['Very formal', 'Bosses, clients, customers'],
  ['Polite', 'Teachers, colleagues, people you’ve just met'],
  ['Neutral', 'Fine with almost anyone'],
  ['Casual', 'Friends and family'],
  ['Very casual', 'Close friends; slang']
];
const EX_FN = { surprise: 'Surprise', reaction: 'Reactions', agreement: 'Agreeing', disagreement: 'Disagreeing', clarification: 'Asking again', uncertainty: 'Not sure', 'topic-shift': 'Changing topic', explaining: 'Explaining', empathy: 'Empathy', suggestion: 'Suggesting', declining: 'Saying no', frustration: 'Frustration', plans: 'Plans', routine: 'Daily life', food: 'Food', work: 'Work', smalltalk: 'Small talk', backchannel: 'Listening (aizuchi)', filler: 'Fillers' };
const EX_TY = { fixed: 'Set phrase', chunk: 'Chunk', frame: 'Sentence frame', reaction: 'Reaction', backchannel: 'Backchannel', filler: 'Filler', discourse: 'Discourse marker', ending: 'Sentence ending', contraction: 'Spoken contraction', 'casual-alt': 'Casual version', 'polite-alt': 'Polite version', slang: 'Slang' };
const exReady = () => typeof EXPR !== 'undefined';
let EXMAP = null;
const exMap = () => EXMAP || (EXMAP = Object.fromEntries(EXPR.map(x => [x.id, x])));
const EXI = {};
/** review item for xr:ID (recognise) or xp:ID (use) */
function exprItem(id) {
  if (EXI[id]) return EXI[id];
  if (!exReady()) return null;
  const x = exMap()[id.slice(3)]; if (!x) return null;
  return (EXI[id] = { id, kind: 'expr', use: id[1] === 'p', x, lvl: x.lv, w: plain(x.f), f: x.f, r: x.r, m: x.nat });
}
const exChecked = id => typeof EXPR_CHECKED !== 'undefined' && EXPR_CHECKED[id];
const EX_REPO = 'https://github.com/Themanmad/Kotoba-Dojo';
/** a pre-filled GitHub issue for one expression (nothing about the learner is included) */
const exReportUrl = x => `${EX_REPO}/issues/new?${new URLSearchParams({ title: `Expression: ${plain(x.f)} (${x.id})`, labels: 'expressions', body: `Expression: ${plain(x.f)} (${x.r})\nId: ${x.id}\nShown as: ${x.nat}\n\nWhat’s wrong or unnatural?\n\n\nWhat would a native speaker say instead (if anything)?\n\n` })}`;
/* recorded sentences that contain an expression (Tatoeba, CC BY / CC BY-SA recordings), built with the data */
let EXL = null, exlLoading = false;
function exListen() {
  if (EXL || exlLoading || DATA.mode !== 'full') return EXL;
  exlLoading = true;
  fetch('data/expr-listen.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => {
    EXL = d || {}; exlLoading = false;
    if (S.view === 'expr' && !S.session) render();
    const top = sheetStack[sheetStack.length - 1]; if (top && /^x[rp]:/.test(top.id)) renderSheet();
  });
  return null;
}
const exClips = id => (EXL && EXL[id]) || [];
const exClipHtml = c => `<div class="ex"><div style="flex:1"><div class="jp">${ruby(c.j, true)}</div><div class="en">${esc(c.e)}</div><a class="src" href="https://tatoeba.org/en/sentences/show/${encodeURIComponent(c.t)}" target="_blank" rel="noopener">Tatoeba #${esc(c.t)}</a><span class="src"> · 🎙 <a class="src" href="${esc(c.al || 'https://tatoeba.org/en/user/profile/' + encodeURIComponent(c.by || ''))}" target="_blank" rel="noopener">${esc(c.by || 'Tatoeba')}</a>, ${esc(c.lic || '')}</span></div>${sayBtn('s' + c.a)}</div>`;
const exCore = x => plain(x.f).replace(/[〜？！…。、（）()]/g, '').trim();
const hasExprCards = () => { for (const k in progress) if (k[0] === 'x' && k[2] === ':') return true; return false; };
const exStatus = id => { const r = status('xr:' + id), p = status('xp:' + id); return p === 'known' ? 'known' : r === 'new' ? 'new' : 'learning'; };
const regPill = r => `<span class="xreg r${r}" title="${esc(EX_REG[r][1])}">${EX_REG[r][0]}</span>`;
const regMeter = r => `<div class="xmeter" aria-label="Formality: ${EX_REG[r][0]}">${EX_REG.map((g, i) => `<i class="${i === r ? 'on' : ''}"><span>${g[0]}</span></i>`).join('')}</div><p class="xwho">${esc(EX_REG[r][1])}</p>`;

/** after a recognise card is answered: once it has settled, the use card joins the reviews */
function exAfter(item) {
  if (!item || item.kind !== 'expr' || item.use) return;
  const p = progress[item.id], pid = 'xp:' + item.x.id;
  if (p && box(p) >= 2 && !progress[pid]) { const u = exprItem(pid); if (u) { addToReview(u); toast('New card: now say “' + item.x.nat + '” yourself'); } }
}

/* ---------- the expression page (detail sheet and flashcard back) ---------- */
function exWords(x) {
  if (typeof V === 'undefined') return [];
  const parts = x.bd.map(b => plain(b[0]).replace(/[〜]/g, '')).filter(p => p.length >= 2 || /[一-鿿]/.test(p)), out = [];
  for (const p of parts) { const w = V.find(v => v.w === p || (v.r === p && !/[一-鿿]/.test(p) && v.w === v.r)); if (w && !out.includes(w)) out.push(w); }
  return out.slice(0, 5);
}
function exprDetail(item) {
  exListen();
  const x = item.x, alts = x.alt.map(a => exMap()[a]).filter(Boolean), words = exWords(x), lesson = EXPR_LESSONS.find(l => l.ex.includes(x.id));
  const row = (k, v) => v ? `<div class="xrow"><b>${k}</b><span>${esc(v)}</span></div>` : '';
  return `<div class="detail force xd">
    <div class="dtop"><div class="xd-jp jp">${ruby(x.f, true)}</div></div>${settings.romaji ? `<div class="proma">${esc(toRomaji(x.r))}</div>` : ''}
    <div class="xd-nat">${esc(x.nat)}</div>
    <div class="tags"><span class="tag lv">${x.lv}</span>${x.ty.map(t => `<span class="tag">${esc(EX_TY[t] || t)}</span>`).join('')}</div>
    ${regMeter(x.reg)}
    <div class="xrows">${row('Literally', x.lit)}${row('Means', x.mean)}${row('Feel', x.nu)}${row('When', x.sit)}</div>
    <div class="mini">Piece by piece</div><div class="xbd">${x.bd.map(b => `<div><span class="jp">${ruby(b[0], true)}</span><span>${esc(b[1])}</span></div>`).join('')}</div>
    <div class="mini">In a conversation</div><div class="xdlg" id="xdlg-${esc(x.id)}">${x.dlg.map(d => `<div class="xl"><b>${esc(d[0])}</b><div><span class="jp">${ruby(d[1], true)}</span><small>${esc(d[2])}</small></div></div>`).join('')}
      <button class="ghost xen-t" onclick="this.parentElement.classList.toggle('en-on');this.textContent=this.parentElement.classList.contains('en-on')?'Hide English':'Show English'">Show English</button></div>
    ${x.tb && plain(x.tb) !== plain(x.f) ? `<div class="us-sec"><div class="us-h">What textbooks often teach</div><p class="xtb"><span class="jp">${ruby(x.tb, true)}</span>. ${x.reg >= 3 ? 'That’s the polite version; between friends this expression sounds more natural.' : x.reg === 0 ? 'This expression is the more respectful choice with bosses and customers.' : 'This expression is closer to what people actually say here.'}</p></div>` : ''}
    ${exClips(x.id).length ? `<div class="mini">Hear it in real sentences</div>${exClips(x.id).map(exClipHtml).join('')}<p class="xsrc">Recorded by Tatoeba volunteers. These sentences contain the expression, but weren’t written for this lesson.</p>` : ''}
    ${x.mk ? `<div class="us-sec us-note"><div class="us-h">Watch out</div><p>${esc(x.mk)}</p></div>` : ''}
    ${x.pr ? `<div class="us-sec"><div class="us-h">How it sounds</div><p>${esc(x.pr)}</p></div>` : ''}
    ${alts.length ? `<div class="mini">Similar, but different</div><div class="xalts">${alts.map(a => `<button class="xalt" data-open="xr:${esc(a.id)}"><span class="jp">${ruby(a.f, true)}</span>${regPill(a.reg)}<small>${esc(a.nat)}</small></button>`).join('')}</div>` : ''}
    ${words.length ? `<div class="mini">Words in it</div><div class="xalts">${words.map(w => `<button class="xalt" data-open="${esc(w.id)}"><span class="jp">${ruby(w.f || w.w, true)}</span><small>${esc(String(w.m || '').split(/[;,]/)[0])}</small></button>`).join('')}</div>` : ''}
    <div class="btnrow">${status('xr:' + x.id) === 'new' ? `<button class="btn" onclick="App.exSave('${esc(x.id)}',this)">Add to my reviews</button>` : `<button class="btn" disabled>In your reviews</button>`}${starBtn({ id: 'xr:' + x.id })}${lesson && !(S.view === 'expr' && S.ex && S.ex.lesson === lesson.id) ? `<button class="btn line" onclick="App.exLesson('${lesson.id}')">Lesson: ${esc(lesson.t)}</button>` : ''}</div>
    <div class="mini">${recLine(item.id)}</div>
    <p class="xsrc">${exChecked(x.id) ? `✓ Written for Kotoba Dojo and checked by a native speaker (${esc(exChecked(x.id))}).` : 'Written for Kotoba Dojo. Not yet checked by a native speaker.'} The dialogue has no recording${exClips(x.id).length ? ', but the sentences above do' : ''}. <a href="${esc(exReportUrl(x))}" target="_blank" rel="noopener">Report a problem with this expression</a> (opens GitHub).</p>
  </div>`;
}
/* ---------- flashcards ---------- */
const exSide = item => item.use ? 'Say it' : 'Expression';
const exHint = item => item.use ? 'Say it in Japanese, at this level of politeness. Other expressions can fit too; the back shows the close ones.' : 'What does it mean, and who would you say it to?';
const exFront = item => item.use
  ? `<div class="xsit">${esc(item.x.sit)}</div><div class="pmean">${esc(item.x.nat)}</div><div class="xfr">${regPill(item.x.reg)}</div>`
  : `<div class="pword jp">${ruby(item.x.f)}</div>${settings.romaji ? `<div class="proma">${esc(toRomaji(item.x.r))}</div>` : ''}`;

/* ---------- search, word pages, grammar pages ---------- */
function exSearch(q0) {
  if (!exReady()) return [];
  const q = q0.toLowerCase(), jp = /[぀-ヿ㐀-鿿]/.test(q0), qh = kata2hira(q0).replace(/[〜？！…。、]/g, '');
  const out = [];
  for (const x of EXPR) {
    let s = 0;
    if (jp) { const c = exCore(x); if (c === qh || x.r.replace(/、/g, '') === qh) s = 100; else if (qh.length >= 2 && (c.includes(qh) || x.r.includes(qh))) s = 50; else if (qh.length >= 2 && x.dlg.some(d => plain(d[1]).includes(qh))) s = 10; }
    else if (q.length >= 3) { const en = `${x.nat} ${x.mean} ${x.lit}`.toLowerCase(); if (toRomaji(x.r).replace(/[、 ]/g, '') === q.replace(/ /g, '')) s = 90; else if (x.nat.toLowerCase().includes(q)) s = 60; else if (en.includes(q)) s = 30; }
    if (s) out.push([s, x]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, 8).map(r => r[1]);
}
const exRow = x => `<button class="row" data-open="xr:${esc(x.id)}"><i class="dot ${exStatus(x.id)}"></i><span class="rw jp">${ruby(x.f)}</span><span class="rm">${esc(x.nat)}</span>${regPill(x.reg)}</button>`;
function exSearchHtml(q0) {
  if (!exReady()) { loadLate(); return ''; }
  const r = exSearch(q0);
  return r.length ? `<div class="label">Expressions</div><div class="list" style="margin-top:0">${r.map(exRow).join('')}</div>` : '';
}
/** on a word page: expressions that contain the word */
function exForWord(w) {
  if (!exReady() || !w || !w.w || (w.w.length < 2 && !/[一-鿿]/.test(w.w))) return '';
  const hits = EXPR.filter(x => exCore(x).includes(w.w) || x.bd.some(b => plain(b[0]) === w.w)).slice(0, 4);
  return hits.length ? `<div class="us-sec"><div class="us-h">In everyday expressions</div><div class="xalts">${hits.map(x => `<button class="xalt" data-open="xr:${esc(x.id)}"><span class="jp">${ruby(x.f, true)}</span>${regPill(x.reg)}<small>${esc(x.nat)}</small></button>`).join('')}</div></div>` : '';
}
/** on a grammar page: spoken sentence frames built on the same pattern */
function exForGrammar(g) {
  if (!exReady()) return '';
  const t = plain((typeof gSplitTitle === 'function' && gSplitTitle(g.t).jp) || g.t).replace(/[〜～\s（）()]/g, '');
  if (t.length < 3) return '';
  const hits = EXPR.filter(x => x.ty.includes('frame') && (exCore(x).includes(t) || (exCore(x).length >= 3 && t.includes(exCore(x))))).slice(0, 3);
  return hits.length ? `<div class="mini">How people say it</div><div class="xalts">${hits.map(x => `<button class="xalt" data-open="xr:${esc(x.id)}"><span class="jp">${ruby(x.f, true)}</span>${regPill(x.reg)}<small>${esc(x.nat)}</small></button>`).join('')}</div>` : '';
}

/* ---------- Yui: natural alternatives and saving expressions ---------- */
/* textbook-polite lines a learner often types in a casual chat, and the expression friends use instead */
const EX_YUI = [[/^(本当|ほんとう|ホント)ですか/, 'honto'], [/^そうですか/, 'sounanda'], [/^そうですね/, 'souda-ne'], [/^お(腹|なか)が(す|空)きました/, 'onaka-suita'], [/^お(久|ひさ)しぶりです/, 'hisashiburi'], [/^(大変|たいへん)でしたね/, 'taihen-datta-ne'], [/^(残念|ざんねん)でしたね/, 'zannen-datta-ne'], [/^(気|き)にしないでください/, 'ki-ni-shinaide'], [/^ちょっと(待|ま)ってください/, 'chotto-matte'], [/^まだ(決|き)めていません/, 'mada-kimetenai']];
/** a register tip for a message in a casual chat: says it's correct, how it sounds, what friends say, and when the original is better */
function exYuiTip(text) {
  if (!exReady()) return null;
  const t = String(text).trim();
  for (const [re, id] of EX_YUI) {
    const m = re.exec(t); if (!m || !/^[。、！？!?…ー〜\s]*$/.test(t.slice(m[0].length))) continue;   // only when that's the whole message
    const x = exMap()[id]; if (!x) continue;
    return { better: plain(x.f), ex: id, note: `「${m[0]}」 is correct and polite. Between friends it sounds a little distant; 「${plain(x.f)}」 is what friends say. Keep 「${m[0]}」 for teachers, colleagues and people you’ve just met.` };
  }
  return null;
}
/* everyday words whose expression sense (ちょっと… as a refusal, だから as "I told you") may not be the one she used */
const EX_NOCHIP = ['chotto', 'nanka', 'dakara', 'ano', 'maa', 'mou', 'tabun', 'eto'];
/** an expression in one of her messages you could save (at most one per message) */
function exInLine(text) {
  if (!exReady()) return null;
  const p = plain(String(text)).replace(/[〜？！…。、（）()?!\s]/g, '');
  let best = null;
  for (const x of EXPR) { if (x.ty.includes('frame') || EX_NOCHIP.includes(x.id)) continue; const c = exCore(x); if (c.length >= 3 && p.includes(c) && (!best || c.length > exCore(best).length)) best = x; }
  return best && status('xr:' + best.id) === 'new' ? best : null;
}
const exChip = x => x ? `<div class="cwords"><button class="cword" onclick="App.exSave('${esc(x.id)}',this)" title="Add this expression to your reviews"><b class="jp">${esc(plain(x.f))}</b> ${esc(x.nat)} <span class="cw-add">＋</span></button><button class="ghost xinfo" data-open="xr:${esc(x.id)}">What’s this?</button></div>` : '';

/* ---------- the Expressions section ---------- */
const exS = () => S.ex || (S.ex = { tab: 'lessons', lesson: null, f: { q: '', reg: 'all', fn: 'all', ty: 'all', lv: 'all', sit: 'all' }, ans: {} });
function vExpr() {
  const st = exS();
  if (st.lesson) return exLessonView(EXPR_LESSONS.find(l => l.id === st.lesson));
  const tabs = [['lessons', 'Situations'], ['all', 'All'], ['compare', 'Compare'], ['frames', 'Frames']];
  const body = st.tab === 'all' ? exAllView() : st.tab === 'compare' ? exCompareView() : st.tab === 'frames' ? exFramesView() : exLessonsView();
  exListen();
  const nChk = EXPR.filter(x => exChecked(x.id)).length;
  return `<h1>Everyday expressions</h1><p class="sub">What people actually say, and who you can say it to. ${EXPR.length} expressions in ${EXPR_LESSONS.length} situations, from polite to slang. ${nChk ? `${nChk} checked by a native speaker so far.` : 'Not yet checked by a native speaker.'}</p>
  <div class="seg ltabs xtabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" aria-selected="${v === st.tab}" class="${v === st.tab ? 'on' : ''}" onclick="App.exTab('${v}')">${l}</button>`).join('')}</div>
  ${body}`;
}
function exLessonsView() {
  return `<div class="xles">${EXPR_LESSONS.map(l => {
    const n = l.ex.filter(id => status('xr:' + id) !== 'new').length, k = l.ex.filter(id => exStatus(id) === 'known').length;
    return `<button class="xles-b" onclick="App.exLesson('${l.id}')"><span class="xles-t">${esc(l.t)}</span><span class="xles-p jp">${l.ex.slice(0, 3).map(id => esc(plain(exMap()[id].f))).join('　')}</span>
      <span class="xles-m"><span class="tag lv">${l.lv}</span>${l.ex.length} expressions${n ? ` · ${k ? `${k} known · ` : ''}${n} in reviews` : ''}</span><i class="xbar"><b style="width:${Math.round(100 * n / l.ex.length)}%"></b></i></button>`;
  }).join('')}</div>`;
}
function exLessonView(l) {
  if (!l) { exS().lesson = null; return vExpr(); }
  const xs = l.ex.map(id => exMap()[id]), qs = EXPR_PRACTICE[l.id] || [], st = exS(), fresh = l.ex.filter(id => status('xr:' + id) === 'new').length;
  return `<button class="ghost back" onclick="App.exLesson(null)">‹ Everyday expressions</button>
  <h1>${esc(l.t)}</h1><p class="sub">${esc(l.intro)}</p>
  <div class="btnrow"><button class="btn" onclick="App.exStudy('${l.id}')">${fresh ? `Learn these ${l.ex.length}` : 'Review these'}</button><button class="btn line" onclick="document.getElementById('xprac').scrollIntoView({behavior:'smooth'})">Practise the situation</button></div>
  <div class="list">${xs.map(exRow).join('')}</div>
  <section class="card xprac" id="xprac"><h2>What would you say?</h2><p class="muted">Pick the reply that fits. Some answers are correct Japanese but wrong for the situation; the feedback says when they would fit.</p>
    ${qs.map((q, i) => exQuestion(l.id, q, i, st.ans[l.id + ':' + i])).join('')}</section>
  ${exListenCard(l)}
  <p class="xsrc">Situations, dialogues and feedback were written for Kotoba Dojo${l.ex.every(exChecked) ? ' and checked by a native speaker' : '; not all of them have been checked by a native speaker yet'}. ${exListenable(l).length >= 2 ? 'The listening sentences are real recordings from Tatoeba.' : 'There aren’t enough licensed recordings for a listening exercise in this situation yet.'}</p>`;
}
const EX_VERDICT = [['bad', 'Doesn’t work here'], ['meh', 'Correct Japanese, but not right here'], ['ok', 'Natural here']];
/* ---------- listening: hear a recorded sentence, pick the expression in it ---------- */
const exListenable = l => EXL ? l.ex.filter(id => exClips(id).length) : [];
function exListenCard(l) {
  const ids = exListenable(l); if (ids.length < 2) return '';
  const st = exS(); let q = st.lq && st.lq.lid === l.id ? st.lq : null;
  if (!q) { q = st.lq = exListenNew(l, ids); }
  const done = q.chosen != null, right = done && q.opts[q.chosen] === q.id;
  return `<section class="card xprac" id="xlisten"><h2>Listen: which expression is in it?</h2><p class="muted">A real recording. Play it, then pick the expression you heard.</p>
    <div class="xlis">${sayBtn('s' + q.clip.a, 'say big')}${done ? `<div class="jp">${ruby(q.clip.j, true)}</div><div class="en">${esc(q.clip.e)}</div><span class="src">🎙 ${esc(q.clip.by || 'Tatoeba')}, ${esc(q.clip.lic || '')} · Tatoeba #${esc(q.clip.t)}</span>` : ''}</div>
    <div class="xq-o">${q.opts.map((id, k) => { const x = exMap()[id], cls = done ? (id === q.id ? ' ok' : k === q.chosen ? ' bad' : '') : ''; return `<button class="xopt${cls}" ${done ? 'disabled' : `onclick="App.exLAns(${k})"`}><span class="jp">${ruby(x.f, true)}</span>${done && id === q.id ? `<small><b>${right ? 'Yes.' : 'This one.'}</b> ${esc(x.nat)}</small>` : ''}</button>`; }).join('')}</div>
    ${done ? `<div class="btnrow"><button class="btn sec" onclick="App.exLNext()">Another sentence</button></div>` : ''}</section>`;
}
function exListenNew(l, ids) {
  const id = pick(ids), clip = pick(exClips(id));
  const heard = plain(clip.j).replace(/[〜？！…。、（）()?!\s]/g, '');
  const others = shuffle(l.ex.filter(x => x !== id && !heard.includes(exCore(exMap()[x])))).slice(0, 3);   // never offer a second right answer
  return { lid: l.id, id, clip, opts: shuffle([id, ...others]), chosen: null };
}
function exQuestion(lid, q, i, chosen) {
  const done = chosen != null;
  return `<div class="xq"><p class="xq-c">${esc(q.ctx)}</p>${q.line ? `<div class="xq-l"><b class="jp">${ruby(q.line[0], true)}</b><span class="jp">${ruby(q.line[1])}</span></div>` : ''}
    <div class="xq-o">${q.opts.map((o, k) => {
      const v = EX_VERDICT[o[1]], show = done;
      return `<button class="xopt${show ? ' ' + v[0] : ''}${k === chosen ? ' pick' : ''}" ${done ? 'disabled' : `onclick="App.exAns('${lid}',${i},${k})"`}><span class="jp">${esc(o[0])}</span>${show ? `<small><b>${v[1]}.</b> ${esc(o[2])}</small>` : ''}</button>`;
    }).join('')}</div></div>`;
}
function exFiltered() {
  const f = exS().f, q = f.q.trim().toLowerCase(), sit = f.sit !== 'all' && EXPR_LESSONS.find(l => l.id === f.sit);
  let xs = q ? exSearch(f.q.trim()).concat(EXPR.filter(x => !q || `${x.nat} ${x.mean}`.toLowerCase().includes(q))) : EXPR.slice();
  xs = xs.filter((x, i, a) => a.indexOf(x) === i);
  return xs.filter(x => (f.reg === 'all' || x.reg === +f.reg) && (f.fn === 'all' || x.fn.includes(f.fn)) && (f.ty === 'all' || x.ty.includes(f.ty)) && (f.lv === 'all' || x.lv === f.lv) && (!sit || sit.ex.includes(x.id)));
}
function exAllView() {
  const f = exS().f;
  const sel = (k, all, opts) => `<select onchange="App.exF('${k}',this.value)" aria-label="${all}"><option value="all">${all}</option>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(f[k]) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<input class="search" placeholder="Search: すごい, really, maji…" value="${esc(f.q)}" oninput="App.exQ(this.value)" autocomplete="off" autocapitalize="off" spellcheck="false">
  <div class="xfil">${sel('reg', 'Any formality', EX_REG.map((r, i) => [i, r[0]]))}${sel('sit', 'Any situation', EXPR_LESSONS.map(l => [l.id, l.t]))}${sel('fn', 'Any purpose', Object.entries(EX_FN))}${sel('ty', 'Any type', Object.entries(EX_TY))}${sel('lv', 'Any difficulty', ['N5', 'N4', 'N3'].map(l => [l, l]))}</div>
  <div id="exlist">${exListHtml()}</div>
  <p class="xsrc">Difficulty is a rough JLPT-style guess. There’s no frequency filter: we don’t have licensed counts from real conversation to base one on, and won’t guess.</p>`;
}
function exListHtml() { const xs = exFiltered(); return xs.length ? `<p class="muted">${xs.length} expression${xs.length === 1 ? '' : 's'}</p><div class="list">${xs.map(exRow).join('')}</div>` : '<div class="card empty-state"><p>No expressions match. Try clearing a filter.</p></div>'; }
function exCompareView() {
  const dots = (n, max) => `<span class="xdots" aria-label="${n} of ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  return `<p class="muted">Expressions that mean roughly the same thing, side by side. Politeness runs from very formal to very casual; strength is how much feeling it carries.</p>
  ${EXPR_COMPARE.map(c => `<section class="card xcmp"><h2>${esc(c.t)}</h2><div class="xcmp-h" aria-hidden="true"><span>Expression</span><span>Politeness</span><span>Strength</span><span>Who with</span><span>Use it for</span></div>
    ${c.rows.map(([id, reg, str, who, when]) => { const x = exMap()[id]; return `<button class="xcmp-r" data-open="xr:${esc(id)}"><span class="jp">${ruby(x.f, true)}</span><span>${regPill(reg)}</span><span>${dots(str, 3)}</span><span>${esc(who)}</span><span>${esc(when)}</span></button>`; }).join('')}</section>`).join('')}
  <p class="xsrc">Politeness and strength are our own teaching judgements, not measured. How often each is used isn’t shown: we have no licensed conversation data to measure it.</p>`;
}
function exFramesView() {
  return `<p class="muted">Patterns you fill in. Read the word, make the sentence in your head, then tap to check.</p>
  ${EXPR_FRAMES.map(fr => { const x = exMap()[fr.id]; return `<section class="card xfr-c"><div class="xfr-h"><span class="jp xfr-p">${esc(fr.pat)}</span>${regPill(x.reg)}</div><p class="xd-nat">${esc(x.nat)}</p><p class="muted">${esc(fr.how)}</p>
    <div class="xfr-ex">${fr.ex.map(([w, s, e]) => `<details><summary><span class="jp">${ruby(w, true)}</span><span class="muted">→ ?</span></summary><div><span class="jp">${ruby(s, true)}</span><small>${esc(e)}</small></div></details>`).join('')}</div>
    <div class="btnrow"><button class="btn line sm" data-open="xr:${esc(fr.id)}">About ${esc(fr.pat)}</button></div></section>`; }).join('')}`;
}
Object.assign(App, {
  exTab(t) { exS().tab = t; render(); },
  exLesson(id) { exS().lesson = id; if (S.view !== 'expr') S.view = 'expr'; App.closeSheet && App.closeSheet(); render(); window.scrollTo(0, 0); },
  exF(k, v) { exS().f[k] = v; const el = $('#exlist'); if (el) { el.innerHTML = exListHtml(); hydrate(el); } },
  exQ(v) { exS().f.q = v; const el = $('#exlist'); if (el) { el.innerHTML = exListHtml(); hydrate(el); } },
  exAns(lid, i, k) {
    const st = exS(), key = lid + ':' + i; if (st.ans[key] != null) return;
    const q = (EXPR_PRACTICE[lid] || [])[i]; if (!q) return;
    st.ans[key] = k; skillNote('E', q.opts[k][1] === 2); render();
  },
  exLAns(k) { const q = exS().lq; if (!q || q.chosen != null) return; q.chosen = k; skillNote('L', q.opts[k] === q.id); render(); },
  exLNext() { const st = exS(), l = EXPR_LESSONS.find(x => x.id === st.lesson); st.lq = l ? exListenNew(l, exListenable(l)) : null; render(); const el = $('#xlisten'); if (el) el.scrollIntoView({ block: 'nearest' }); },
  exSave(id, btn) {
    const it = exprItem('xr:' + id); if (!it) return;
    const added = addToReview(it);
    if (!lists.saved.includes(it.id)) { lists.saved.unshift(it.id); saveLists(); }
    if (btn) { btn.disabled = true; const b = btn.querySelector('.cw-add'); if (b) b.textContent = '✓'; else btn.textContent = added ? 'Added' : 'In your reviews'; }
    toast(added ? 'Added to your reviews' : 'Already in your reviews');
  },
  exStudy(lid) {
    const l = EXPR_LESSONS.find(x => x.id === lid); if (!l) return;
    const now = Date.now(), items = l.ex.map(id => exprItem('xr:' + id)).filter(Boolean);
    const due = l.ex.map(id => 'xp:' + id).filter(id => progress[id] && progress[id].d <= now).map(exprItem).filter(Boolean);
    const queue = items.filter(x => !progress[x.id] || progress[x.id].d <= now).concat(due);
    const q = queue.length ? queue : items;
    S.back = { view: 'expr' };
    S.session = { mode: 'cards', kind: 'mix', queue: q, idx: 0, flipped: false, counts: [0, 0, 0, 0], total: q.length, hist: [], custom: null, rv: { expr: lid }, back: S.back }; S.back = null;
    render(); window.scrollTo(0, 0);
  }
});
