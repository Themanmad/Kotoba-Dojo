/* =====================================================================
   PROGRESS: what you actually remember, not points.
   Everything here is computed from your own records on this device: the spaced-repetition
   cards, the daily activity log (time and answers) and the review log (true retention).
   Nothing is estimated or filled in: a section with no data says so.
   ===================================================================== */
const dKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pctTxt = r => r.pct == null ? '—' : r.pct + '%';
function cardTotals() {
  const t = { vocab: [0, 0], kanji: [0, 0], kread: [0, 0], grammar: [0, 0], kana: [0, 0], exr: [0, 0], exp: [0, 0] };
  for (const id in progress) {
    const k = id.startsWith('xr:') ? 'exr' : id.startsWith('xp:') ? 'exp' : id.startsWith('v:') || id.startsWith('d:') ? 'vocab' : id.startsWith('k:') ? 'kanji' : id.startsWith('ko:') || id.startsWith('kk:') ? 'kread' : id.startsWith('g:') ? 'grammar' : id.startsWith('a:') ? 'kana' : 'vocab';
    t[k][0]++; if (box(progress[id]) >= KNOWN_BOX) t[k][1]++;
  }
  return t;
}
function vProgress() {
  rvEnsure();
  const t = cardTotals(), r30 = retention(30), r7 = retention(7), st = streak();
  let min30 = 0; { const d = new Date(); for (let i = 0; i < 30; i++) { min30 += Math.floor(((actLog[dKey(d)] || {}).sec || 0) / 60); d.setDate(d.getDate() - 1); } }
  const tile = (v, l, s) => `<div class="pg-t"><b>${v}</b><span>${l}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const tiles = `<section class="pg-tiles" aria-label="Summary">
    ${tile(fmtN(t.vocab[1]), 'words known', `${fmtN(t.vocab[0] - t.vocab[1])} learning`)}
    ${tile(fmtN(t.kanji[1]), 'kanji meanings known', `${fmtN(t.kread[1])} readings known`)}
    ${tile(fmtN(t.grammar[1]), 'grammar points known', `${fmtN(t.grammar[0] - t.grammar[1])} learning`)}
    ${t.exr[0] ? tile(fmtN(t.exr[1]), 'expressions recognised', `${fmtN(t.exp[1])} you can use · ${fmtN(t.exr[0] - t.exr[1])} learning`) : ''}
    ${tile(pctTxt(r30), 'recall, last 30 days', r30.n ? `${fmtN(r30.n)} due reviews` : 'no due reviews yet')}
    ${tile(st, `day${st === 1 ? '' : 's'} streak`, '')}
    ${tile(fmtMin(min30), 'studied, last 30 days', '')}</section>`;
  return `<h1>Progress</h1><p class="sub">What you remember and how often you study, from your records on this device. Known means a card’s next review is at least two weeks away.</p>
  ${rack(4, { all: !!S.wallAll })}
  ${tiles}
  ${calendarCard()}
  ${retentionCard(r7, r30)}
  ${skillsCard()}
  ${levelsCard()}
  ${DATA.mode === 'full' ? kanjiMapCard() : ''}
  ${weakCard()}
  ${monthsCard()}`;
}
/* ---------- study calendar: the last 20 weeks ---------- */
function calendarCard() {
  const weeks = 20, end = new Date(); end.setHours(0, 0, 0, 0);
  const start = new Date(end); start.setDate(start.getDate() - end.getDay() - (weeks - 1) * 7);
  const val = e => e ? Math.max(Math.floor((e.sec || 0) / 60), e.r ? 1 : 0) : 0;
  const goal = settings.goalMin || 15, lvlOf = v => !v ? 0 : v < goal / 3 ? 1 : v < goal ? 2 : v < goal * 2 ? 3 : 4;
  let cells = '', active = 0, months = '', lastM = -1;
  for (let w = 0; w < weeks; w++) {
    const wd = new Date(start); wd.setDate(start.getDate() + w * 7);
    if (wd.getMonth() !== lastM) { months += `<span style="grid-column:${w + 1}">${wd.toLocaleDateString('en', { month: 'short' })}</span>`; lastM = wd.getMonth(); }
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start); dt.setDate(start.getDate() + w * 7 + d);
      if (dt > end) { cells += '<i class="cal-x"></i>'; continue; }
      const e = actLog[dKey(dt)], v = val(e); if (v) active++;
      cells += `<i class="cal-${lvlOf(v)}" title="${dt.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}: ${e ? `${Math.floor((e.sec || 0) / 60)} min, ${e.r || 0} answers` : 'no study'}"></i>`;
    }
  }
  return `<section class="card pg-cal"><div class="wk-head"><h2>Study calendar</h2><span>${active} active day${active === 1 ? '' : 's'}</span></div>
    <div class="cal-wrap"><div class="cal-m" aria-hidden="true">${months}</div><div class="cal" role="img" aria-label="Days studied over the last ${weeks} weeks: ${active}">${cells}</div></div>
    <div class="cal-key" aria-hidden="true">Less <i class="cal-0"></i><i class="cal-1"></i><i class="cal-2"></i><i class="cal-3"></i><i class="cal-4"></i> More · darkest is twice your ${goal}-minute goal</div></section>`;
}
/* ---------- retention: recall on cards that were due ---------- */
function retentionCard(r7, r30) {
  const rows = [['v', 'Words'], ['k', 'Kanji meanings'], ['r', 'Kanji readings'], ['g', 'Grammar'], ['a', 'Kana']].map(([k, l]) => [l, retention(30, k)]).filter(r => r[1].n);
  const target = Math.round(fRetention() * 100);
  if (!r30.n) return `<section class="card pg-c"><h2>Recall</h2><p class="pg-empty">Once cards come back for review, this shows how often you remember them when they’re due. Your target is ${target}%.</p></section>`;
  return `<section class="card pg-ret"><div class="wk-head"><h2>Recall on due reviews</h2><span>target ${target}%</span></div>
    <div class="pg-two"><div><b>${pctTxt(r7)}</b><span>last 7 days · ${fmtN(r7.n)}</span></div><div><b>${pctTxt(r30)}</b><span>last 30 days · ${fmtN(r30.n)}</span></div></div>
    ${rows.map(([l, r]) => barRow(l, r.pct, `${r.pct}% of ${fmtN(r.n)}`, r.pct < target - 10 ? 'low' : '')).join('')}
    <p class="pg-note">Far below target means cards come back too late or were learned too fast; far above means you could review less. You can change the target in Settings.</p></section>`;
}
const barRow = (l, pct, txt, cls = '') => `<div class="pg-bar ${cls}"><span class="pg-bl">${l}</span><span class="pg-bt" role="img" aria-label="${esc(l)}: ${esc(txt)}"><i style="width:${Math.max(0, Math.min(100, pct || 0))}%"></i></span><span class="pg-bv">${txt}</span></div>`;
/* ---------- skills outside flashcards ---------- */
function skillsCard() {
  const rows = [['L', 'Listening', 'words heard and picked or typed'], ['R', 'Reading', 'questions on reading passages'], ['X', 'Kanji in context', 'words read inside sentences'], ['S', 'Shadowing', 'sentences you said “got it” on'], ['E', 'Choosing the right expression', 'situation questions in Everyday expressions']]
    .map(([k, l, d]) => [l, d, retention(30, k)]);
  const any = rows.some(r => r[2].n);
  return `<section class="card pg-c"><div class="wk-head"><h2>Skills</h2><span>last 30 days</span></div>
    ${any ? rows.map(([l, d, r]) => r.n ? barRow(l, r.pct, `${r.pct}% of ${fmtN(r.n)}`) : `<div class="pg-bar none"><span class="pg-bl">${l}</span><span class="pg-bv">not practised yet: ${d}</span></div>`).join('')
    : '<p class="pg-empty">Practise listening, reading or shadowing and your accuracy shows here.</p>'}</section>`;
}
/* ---------- JLPT levels ---------- */
function levelsCard() {
  const parts = [['vocab', 'Words'], ['kanji', 'Kanji'], ['grammar', 'Grammar']];
  const rows = LV.map(l => [l, parts.map(([k, n]) => [n, levelStats(k, l)])]).filter(([, ps]) => ps.some(([, s]) => s.known + s.learning));
  if (!rows.length) return `<section class="card pg-c"><h2>By JLPT level</h2><p class="pg-empty">Start a lesson and your progress per level appears here.</p></section>`;
  return `<section class="card pg-lv"><h2>By JLPT level</h2>${rows.map(([l, ps]) => `<div class="pg-lvb"><span class="tag lv">${l}</span>
    ${ps.filter(([, s]) => s.total).map(([n, s]) => `<div class="pg-bar"><span class="pg-bl">${n}</span><span class="pg-bt two" role="img" aria-label="${n}: ${s.known} known, ${s.learning} learning of ${s.total}"><i style="width:${s.known / s.total * 100}%"></i><em style="width:${s.learning / s.total * 100}%"></em></span><span class="pg-bv">${fmtN(s.known)} / ${fmtN(s.total)}</span></div>`).join('')}</div>`).join('')}
    <p class="pg-note"><i class="pg-sw k"></i>known <i class="pg-sw l"></i>learning. Totals are the full JLPT lists in this app.</p></section>`;
}
/* ---------- kanji mastery map ---------- */
function kanjiMapCard() {
  const l = S.pgK || userLevel(), list = K.filter(k => k.lvl === l), ws = writeStatsSafe(), cx = ctxLog();
  const m = list.map(k => [k, kMastery(k, ws, cx)]), n = c => m.filter(r => r[1] === c).length;
  return `<section class="card pg-km"><div class="wk-head"><h2>Kanji map</h2><span>${fmtN(list.length)} kanji</span></div>
    ${seg(LV.map(x => [x, x]), l, 'App.pgK')}
    <div class="km-key"><span><i class="km-new"></i>Not started ${n('new')}</span><span><i class="km-learning"></i>Learning ${n('learning')}</span><span><i class="km-known"></i>Learned ${n('known')}</span><span><i class="km-hard"></i>Difficult ${n('hard')}</span></div>
    <div class="km">${m.map(([k, c]) => `<button class="km-${c} jp" data-open="${esc(k.id)}" aria-label="${esc(k.k)}: ${esc(k.m)}, ${c === 'hard' ? 'difficult' : c === 'known' ? 'learned' : c === 'new' ? 'not started' : 'learning'}">${k.k}</button>`).join('')}</div>
    <p class="pg-note">Learned: meaning and at least one reading are known. Difficult: missed often in any skill. Tap a kanji to see all six skills.</p></section>`;
}
/* ---------- where to put effort next ---------- */
function weakCard() {
  const tips = [], target = Math.round(fRetention() * 100);
  const kinds = [['v', 'word', "App.revStart('due','vocab')", 'Review due words'], ['k', 'kanji meaning', "App.revStart('due','kanji')", 'Review kanji'], ['r', 'kanji reading', "App.kReadDrill()", 'Drill readings'], ['g', 'grammar', "App.revStart('due','grammar')", 'Review grammar']];
  for (const [k, l, act, btn] of kinds) { const r = retention(30, k); if (r.n >= 20 && r.pct < target - 10) tips.push([`You recall ${r.pct}% of ${l} reviews, under your ${target}% target.`, act, btn]); }
  for (const [k, l, act, btn] of [['L', 'listening', 'App.todayListen()', 'Listen'], ['R', 'reading questions', "App.go('read')", 'Read a passage']]) { const r = retention(30, k); if (r.n >= 10 && r.pct < 70) tips.push([`Your ${l} accuracy is ${r.pct}% this month.`, act, btn]); }
  const hard = allCards().filter(x => rvBad(x.p)).length;
  if (hard >= 5) tips.push([`${hard} cards keep tripping you up.`, "App.revStart('hard','all')", 'Review difficult']);
  const t = cardTotals(); if (t.kanji[0] >= 10 && t.kread[0] < t.kanji[0] / 3) tips.push([`You’ve studied ${t.kanji[0]} kanji meanings but only ${t.kread[0]} readings.`, 'App.kReadDrill()', 'Drill readings']);
  const r = retention(30, 'L'); if (!r.n && t.vocab[0] >= 30) tips.push(['You haven’t practised listening this month.', 'App.todayListen()', 'Listen']);
  return `<section class="card pg-weak"><h2>Focus next</h2>${tips.length ? tips.slice(0, 4).map(([txt, act, b]) => `<div class="pg-tip"><span>${esc(txt)}</span><button class="btn sec sm" onclick="${act}">${b}</button></div>`).join('')
    : '<p class="pg-empty">Nothing stands out. Suggestions appear here when a skill falls behind, judged from at least a few weeks of answers.</p>'}</section>`;
}
/* ---------- the last six months ---------- */
function monthsCard() {
  const out = [], now = new Date();
  for (let i = 5; i >= 0; i--) {
    const m = new Date(now.getFullYear(), now.getMonth() - i, 1), pre = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    let sec = 0, r = 0, days = 0; for (const [k, e] of Object.entries(actLog)) if (k.startsWith(pre)) { sec += e.sec || 0; r += e.r || 0; if (e.r) days++; }
    out.push({ l: m.toLocaleDateString('en', { month: 'short' }), min: Math.floor(sec / 60), r, days });
  }
  if (!out.some(x => x.r)) return '';
  const useMin = out.some(x => x.min), v = x => useMin ? x.min : x.r, max = Math.max(1, ...out.map(v));
  return `<section class="card wk"><div class="wk-head"><h2>Month by month</h2><span>${useMin ? 'minutes studied' : 'answers'}</span></div>
    <div class="wk-cols m6" role="img" aria-label="${out.map(x => `${x.l}: ${v(x)} ${useMin ? 'minutes' : 'answers'}, ${x.days} days`).join('; ')}">${out.map((x, i) => `<div class="wk-col${i === 5 ? ' today' : ''}"><span class="wk-v">${v(x) || ''}</span><div class="wk-bar"><i style="height:${v(x) ? Math.max(5, Math.round(v(x) / max * 100)) : 0}%"></i></div><span class="wk-d">${x.l}</span></div>`).join('')}</div></section>`;
}
Object.assign(App, {
  pgK(l) { S.pgK = l; render(); },
  /** a learn round on the readings of kanji you've started */
  kReadDrill() {
    const mine = K.filter(k => progress[k.id] && (k.on.length || k.kun.length));
    if (mine.length < 2) return toast('Start a few kanji first');
    const qt = S.kf.qt; S.back = { view: S.view }; S.kf.qt = 'kread'; startLearn('kanji', null, mine); S.kf.qt = qt;
  }
});
