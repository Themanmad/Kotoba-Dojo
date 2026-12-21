/* =====================================================================
   SCHOOL (学校): learn the way a child does, then grow up through the grades.
   Preschool → Elementary → Middle → High school → University. Each grade teaches
   differently: pictures, sounds and taps for the youngest, then words with pictures and
   picture kanji, then subject classes (words, kanji, grammar, listening), then exam-style
   seminars. A graduation exam moves you up a grade; your progress places you at the start.
   Everything you answer counts in your normal reviews. Preschool and Elementary are tap-only
   (no typing, no chat). Child-friendly mode hides chat everywhere until a grown-up turns it off.
   ===================================================================== */
let school = Object.assign({ done: {}, passed: {}, askedKid: false }, store.get('school', {}));
const saveSchool = () => store.set('school', school);

const GRADES = [
  { id: 'pre', jp: 'ようちえん', name: 'Preschool', age: 'Ages 3 and up', lv: 'Hiragana and katakana', kid: true, c: '#F2A33A',
    style: 'Pictures and sounds. Big buttons, no reading needed: each kana hides inside a picture.',
    teacher: ['dog', 'いぬ先生', 'Inu-sensei'], hi: ['おはよう！あそぼう！', 'Good morning! Let’s play!'] },
  { id: 'ele', jp: 'しょうがっこう', name: 'Elementary school', age: 'Ages 6 and up', lv: 'JLPT N5', kid: true, c: '#4DAF4A',
    style: 'Everyday words with pictures and native recordings, kanji that grow out of pictures, then the first grammar.',
    teacher: ['cat', 'ねこ先生', 'Neko-sensei'], hi: ['きょうも がんばろう！', 'Let’s do our best today!'] },
  { id: 'mid', jp: 'ちゅうがっこう', name: 'Middle school', age: 'Ages 12 and up', lv: 'JLPT N4', c: '#1BA1D8',
    style: 'A timetable of subjects: words by topic, kanji, grammar. Short quizzes, club activities for real use.',
    teacher: ['sensei', '山田先生', 'Yamada-sensei'], hi: ['では、じゅぎょうを はじめます。', 'Right, let’s begin the lesson.'] },
  { id: 'high', jp: 'こうこう', name: 'High school', age: 'Ages 15 and up', lv: 'JLPT N3', c: '#7B4BB7',
    style: 'Harder subjects and listening to native recordings. Fewer pictures, more reading.',
    teacher: ['sensei', '田中先生', 'Tanaka-sensei'], hi: ['しけんに むけて、がんばりましょう。', 'Let’s work towards the exam.'] },
  { id: 'uni', jp: 'だいがく', name: 'University', age: 'Adults', lv: 'JLPT N2 and N1', c: '#22408F',
    style: 'Seminars at exam level: advanced kanji, grammar and listening, mock exams and real reading.',
    teacher: ['jii', '鈴木教授', 'Professor Suzuki'], hi: ['ゼミを はじめましょう。', 'Shall we start the seminar?'] }
];
const gradeIx = id => GRADES.findIndex(g => g.id === id);

/* ---------- pixel teachers (sprites from the town) ---------- */
function pixSvg(name, px = 4) {
  if (typeof SPR === 'undefined' || !SPR[name]) return '';
  const pal = name === 'cat' ? CATPAL : SPAL, rows = SPR[name];
  return `<svg viewBox="0 0 16 16" width="${16 * px}" height="${16 * px}" shape-rendering="crispEdges" aria-hidden="true">${rows.map((r, y) => [...r].map((ch, x) => pal[ch] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>` : '').join('')).join('')}</svg>`;
}
const teacherHtml = (g, say, en) => `<div class="sc-teach"><div class="sc-sprite">${pixSvg(g.teacher[0])}</div><div class="sc-bub"><b class="jp">${esc(say || g.hi[0])}</b><span>${esc(en || g.hi[1])}</span><small>${esc(g.teacher[1])} · ${esc(g.teacher[2])}</small></div></div>`;

/* ---------- pictures ---------- */
const artPic = ch => {
  if (typeof KPIC !== 'undefined' && KPIC[ch]) return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(KPIC[ch].c)}"><rect width="100" height="100" rx="12" fill="#FBF7EE"/>${KPIC[ch].d()}</svg>`;
  if (KANA_ART[ch] && KART_PATHS[ch]) return `<svg viewBox="0 0 109 109" role="img" aria-label="${esc(KANA_ART[ch].c.replace(/\*/g, ''))}"><rect width="109" height="109" rx="13" fill="#FBF7EE"/>${kaArt(ch, KART_PATHS[ch])}</svg>`;
  return '';
};
const kidRec = x => DATA.mode === 'full' && x && x.au && hasRec(x.au);
const wordsStarting = ch => V.filter(v => picAsk(v) && kidRec(v) && kata2hira(v.r)[0] === kata2hira(ch) && v.r.length <= 5);

/* ---------- the curriculum ---------- */
const KROWS = [['a', 'あ'], ['k', 'か'], ['s', 'さ'], ['t', 'た'], ['n', 'な'], ['h', 'は'], ['m', 'ま'], ['r', 'ら'], ['y w nn', 'や わ ん']];
const KID_TOPICS = ['food', 'family', 'body', 'clothes', 'home', 'nature', 'school', 'transport', 'town', 'hobbies', 'time', 'shopping'];
let SC_CACHE = null, SC_KEY = '';
function schoolClasses() {
  const key = [V.length, K.length, G.length, LATE.ready].join('|');
  if (SC_CACHE && SC_KEY === key) return SC_CACHE;
  const C = { pre: [], ele: [], mid: [], high: [], uni: [] };
  // Preschool: a row of kana per class, hiragana then katakana
  for (const script of ['h', 'k']) for (const [rows, label] of KROWS) {
    const rs = rows.split(' '), xs = KANA.filter(x => x.script === script && x.group === 'basic' && rs.includes(x.row));
    const lab = script === 'h' ? label : label.replace(/[ぁ-ゖ]/g, c => hira2kata(c));
    C.pre.push({ id: `pre-${script}-${rs[0]}`, g: 'pre', subj: script === 'h' ? 'Hiragana' : 'Katakana', t: lab, sub: xs.map(x => x.ch).join(' '), kind: 'kana', items: () => xs });
  }
  // Elementary: picture words by topic, picture kanji, then the little marks and the first grammar
  const kidLv = x => x.lvl === 'N5' || x.lvl === 'Extra';
  if (typeof TOPICS !== 'undefined') for (const id of KID_TOPICS) {
    const t = TOPICS.find(x => x.id === id); if (!t) continue;
    const ws = topicWords(t).filter(x => kidLv(x) && picAsk(x)).slice(0, 8);
    if (ws.length >= 4) C.ele.push({ id: `ele-w-${id}`, g: 'ele', subj: 'Words with pictures', t: t.name, sub: ws.slice(0, 4).map(x => x.w).join(' '), kind: 'pic', items: () => ws });
  }
  const kp = K.filter(k => k.lvl === 'N5' && artPic(k.k));
  for (let i = 0; i < kp.length; i += 6) { const b = kp.slice(i, i + 6); if (b.length >= 3) C.ele.push({ id: `ele-k-${i / 6}`, g: 'ele', subj: 'Picture kanji', t: `Kanji ${i / 6 + 1}`, sub: b.map(k => k.k).join(' '), kind: 'kanji', items: () => b }); }
  const dak = KANA.filter(x => x.script === 'h' && x.group === 'dakuten');
  if (dak.length) C.ele.push({ id: 'ele-dak', g: 'ele', subj: 'Reading and writing', t: 'Little marks ゛ ゜', sub: 'が ざ だ ば ぱ', kind: 'quiz', qkind: 'kana', items: () => dak, pool: () => dak });
  const g5 = G.filter(g => g.lvl === 'N5');
  for (let i = 0; i < g5.length; i += 6) { const b = g5.slice(i, i + 6); if (b.length >= 3) C.ele.push({ id: `ele-g-${i / 6}`, g: 'ele', subj: 'First grammar', t: `Grammar ${i / 6 + 1}`, sub: b.slice(0, 3).map(g => gSplitTitle(g.t).jp || g.t).join(' · '), kind: 'quiz', qkind: 'grammar', items: () => b, pool: () => g5 }); }
  // Middle, High, University: subject classes at their JLPT levels
  const subjects = (gid, lvs, listen) => {
    for (const l of lvs) {
      const tag = lvs.length > 1 ? ` (${l})` : '';
      if (typeof TOPICS !== 'undefined') for (const t of TOPICS) {
        const ws = topicWords(t).filter(x => x.lvl === l);
        if (ws.length >= 5) C[gid].push({ id: `${gid}-v-${l}-${t.id}`, g: gid, subj: 'Vocabulary' + tag, t: t.name, sub: ws.slice(0, 4).map(x => x.w).join(' '), kind: 'quiz', qkind: 'vocab', items: () => ws, pool: () => V.filter(x => x.lvl === l) });
      }
      const ks = K.filter(k => k.lvl === l);
      for (let i = 0; i < ks.length; i += 10) { const b = ks.slice(i, i + 10); if (b.length >= 4) C[gid].push({ id: `${gid}-k-${l}-${i / 10}`, g: gid, subj: 'Kanji' + tag, t: `Kanji ${i / 10 + 1}`, sub: b.map(k => k.k).join(''), kind: 'quiz', qkind: 'kanji', items: () => b, pool: () => ks }); }
      const gs = G.filter(g => g.lvl === l);
      for (let i = 0; i < gs.length; i += 6) { const b = gs.slice(i, i + 6); if (b.length >= 3) C[gid].push({ id: `${gid}-g-${l}-${i / 6}`, g: gid, subj: 'Grammar' + tag, t: `Grammar ${i / 6 + 1}`, sub: b.slice(0, 3).map(g => gSplitTitle(g.t).jp || g.t).join(' · '), kind: 'quiz', qkind: 'grammar', items: () => b, pool: () => gs }); }
      if (listen) {
        const au = V.filter(x => x.lvl === l && kidRec(x)).sort((a, b) => b.freq - a.freq).slice(0, 120);
        for (let i = 0; i < au.length; i += 12) { const b = au.slice(i, i + 12); if (b.length >= 6) C[gid].push({ id: `${gid}-l-${l}-${i / 12}`, g: gid, subj: 'Listening' + tag, t: `Listening ${i / 12 + 1}`, sub: 'Native recordings', kind: 'quiz', qkind: 'listen', items: () => b, pool: () => V.filter(x => x.lvl === l) }); }
      }
    }
  };
  subjects('mid', ['N4'], false); subjects('high', ['N3'], true); subjects('uni', ['N2', 'N1'], true);
  SC_KEY = key; SC_CACHE = C;
  return C;
}
const classById = id => { for (const list of Object.values(schoolClasses())) { const c = list.find(x => x.id === id); if (c) return c; } return null; };
/* clubs: the app's other places, for using what you learn (older grades only) */
const CLUBS = {
  mid: [['Everyday expressions', 'What people actually say', "App.exLesson(null);App.go('expr')"], ['Reading club', 'Short graded stories', "App.go('read')"], ['Verb forms', 'Conjugation drills', "App.go('conj')"], ['The town', 'Walk around and talk to people', "App.go('play')"]],
  high: [['Everyday expressions', 'Compare and choose the right one', "App.exLesson(null);App.go('expr')"], ['Reading club', 'Graded reading', "App.go('read')"], ['Conversation club', 'Chat with Yui at your level', "App.go('chat')"]],
  uni: [['Mock exams', 'Full JLPT-style practice', "App.go('exam')"], ['Reading seminar', 'Longer texts', "App.go('read')"], ['Conversation', 'Chat with Yui', "App.go('chat')"]]
};

/* ---------- placement and unlocking ---------- */
function schoolPlace() {
  const hk = KANA.filter(x => x.script === 'h' && x.group === 'basic'), seen = hk.filter(x => status(x.id) !== 'new').length;
  if (seen < hk.length * .6) return 0;
  for (const [i, l] of [[1, 'N5'], [2, 'N4'], [3, 'N3']]) { const s = levelStats('vocab', l); if (!s.total || (s.known + s.learning) / s.total < .5) return i; }
  return 4;
}
function schoolOpen() { let top = schoolPlace(); GRADES.forEach((g, i) => { if (school.passed[g.id]) top = Math.max(top, i + 1); }); return Math.min(top, GRADES.length - 1); }
const starsOf = id => school.done[id] || 0;
const starRow = n => `<span class="sc-stars" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

/* ---------- views ---------- */
const HANAMARU = '<svg class="hanamaru" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#D2353A" stroke-width="2.4" stroke-linecap="round"><path d="M20 9c5 0 9 4.5 8.6 9.5-.4 4.7-4.8 8-9.3 7.5-4.2-.5-7-4.4-6.3-8.3.6-3.4 3.9-5.6 7.1-5 2.8.5 4.6 3.2 4 5.8"/><path d="M20 3.5c3.5 0 5.4 2.6 5.9 4.4 2.2-1.6 6-1.8 8.3.8 2 2.3 1.6 5.6.6 7.2 2.3.9 4.3 3.6 3.4 6.8-.8 3-3.8 4.4-5.6 4.4.8 2.4.2 5.8-2.6 7.4-2.7 1.6-5.8.6-7.2-.8-1.3 2-4.3 3.6-7.4 2.4-2.9-1.1-3.9-4.1-3.6-6.1-2.4.3-5.6-.9-6.7-3.9-1.1-3.1.8-6 2.8-7-1.6-1.8-2.3-5.4.2-7.9 2.4-2.4 5.9-1.8 7.6-.6.6-2.3 2.9-4.3 6.3-4.3z"/></g></svg>';
const SCH = () => S.sch || (S.sch = { g: null, run: null, subj: null });
function vSchool() {
  if (!LATE.ready) { loadLate(); return lateWait(); }
  if (!rvEnsure()) return `<h1>School</h1><div class="card empty-state" role="status"><p>Getting your classroom ready…</p></div>`;
  const st = SCH();
  if (st.run) return kidRun();
  if (st.g) return gradeView(GRADES[gradeIx(st.g)]);
  const open = schoolOpen(), place = schoolPlace();
  return `<h1>School</h1><p class="sub">Learn Japanese the way a child does, then grow up through the grades. Each grade teaches differently, and a graduation exam moves you up.</p>
  <div class="sc-ladder">${GRADES.map((g, i) => {
    const lock = i > open, C = schoolClasses()[g.id], done = C.filter(c => starsOf(c.id)).length;
    return `<button class="sc-grade${lock ? ' lock' : ''}${i === place && !school.passed[g.id] ? ' here' : ''}" style="--gc:${g.c}" ${lock ? 'disabled aria-disabled="true"' : `onclick="App.scGrade('${g.id}')"`}>
      <span class="sc-g-jp jp">${g.jp}</span><span class="sc-g-n">${g.name}</span><span class="sc-g-l">${esc(g.lv)} · ${esc(g.age)}</span>
      <span class="sc-g-s">${lock ? `<span class="sc-ic">${ICON.lock}</span>Pass the ${esc(GRADES[i - 1].name)} graduation exam` : school.passed[g.id] ? `<span class="sc-ic">${ICON.cap}</span>Graduated · ${done} of ${C.length} classes` : i === place ? `Your level · ${done} of ${C.length} classes` : `${done} of ${C.length} classes`}</span></button>`;
  }).join('')}</div>
  <p class="xsrc">You start in the grade that matches what you’ve already learned. Grades below yours stay open. ${settings.kid ? 'Child-friendly mode is on: chat is hidden. A grown-up can turn it off in Settings.' : ''}</p>`;
}
function gradeView(g) {
  const C = schoolClasses()[g.id], st = SCH(), done = C.filter(c => starsOf(c.id)).length, kid = g.kid;
  const ask = kid && !school.askedKid && settings.kid === undefined ? `<div class="card sc-kidask"><b>Is a child learning here?</b><p>Child-friendly mode hides chatting with Yui everywhere in the app. Preschool and Elementary never need typing.</p>
    <div class="btnrow"><button class="btn" onclick="App.scKid(true)">Yes, turn it on</button><button class="btn line" onclick="App.scKid(false)">No, it’s me</button></div></div>` : '';
  const subs = [...new Set(C.map(c => c.subj))];
  const nextOf = list => list.find(c => !starsOf(c.id)) || list[0];
  const body = kid
    ? subs.map(s => { const list = C.filter(c => c.subj === s); return `<h2 class="sc-sub">${esc(s)}</h2><div class="sc-classes">${list.map(c => `<button class="sc-class${starsOf(c.id) === 3 ? ' gold' : ''}" onclick="App.scStart('${c.id}')"><span class="sc-c-t jp">${esc(c.t)}</span><span class="sc-c-s jp">${esc(c.sub)}</span>${starsOf(c.id) ? (starsOf(c.id) === 3 ? `<span class="sc-hana" role="img" aria-label="3 stars: はなまる">${HANAMARU}</span>` : starRow(starsOf(c.id))) : '<span class="sc-new">New</span>'}</button>`).join('')}</div>`; }).join('')
    : `<div class="sc-tt">${subs.map(s => { const list = C.filter(c => c.subj === s), d = list.filter(c => starsOf(c.id)).length, nx = nextOf(list), open = st.subj === s;
        return `<section class="card sc-subj"><div class="sc-subj-h"><div><h2>${esc(s)}</h2><span class="muted">${d} of ${list.length} classes</span></div><i class="xbar"><b style="width:${Math.round(100 * d / list.length)}%"></b></i></div>
          <button class="btn" onclick="App.scStart('${nx.id}')">${d ? (d === list.length ? 'Revise' : 'Next class') : 'First class'}: ${esc(nx.t)}</button>
          <button class="ghost sc-more" onclick="App.scSubj(${open ? 'null' : `'${esc(s).replace(/'/g, "\\'")}'`})" aria-expanded="${open}">${open ? 'Hide classes' : 'All classes'}</button>
          ${open ? `<div class="list">${list.map(c => `<button class="row" onclick="App.scStart('${c.id}')"><span class="rw">${esc(c.t)}</span><span class="rm jp">${esc(c.sub)}</span>${starsOf(c.id) ? starRow(starsOf(c.id)) : ''}</button>`).join('')}</div>` : ''}</section>`; }).join('')}</div>
      ${CLUBS[g.id] ? `<h2 class="sc-sub">Club activities</h2><div class="sc-clubs">${CLUBS[g.id].filter(c => !(settings.kid && /chat/.test(c[2]))).map(c => `<button class="xles-b" onclick="${c[2]}"><span class="xles-t">${esc(c[0])}</span><span class="xles-m">${esc(c[1])}</span></button>`).join('')}</div>` : ''}`;
  const passed = school.passed[g.id], next = GRADES[gradeIx(g.id) + 1];
  return `<button class="ghost back" onclick="App.scGrade(null)">‹ School</button>
  <div class="sc-head" style="--gc:${g.c}"><span class="sc-g-jp jp">${g.jp}</span><h1>${g.name}</h1><p class="sub">${esc(g.lv)}. ${esc(g.style)}</p></div>
  ${teacherHtml(g)}${ask}
  ${C.length ? body : `<div class="card empty-state"><p>The classes for this grade need the full word lists, which load with the app’s data.</p></div>`}
  <section class="card sc-exam" style="--gc:${g.c}"><h2>${passed ? `<span class="sc-ic">${ICON.cap}</span>Graduated` : 'Graduation exam'}</h2>
    <p>${passed ? `You passed on ${esc(passed)}.${next ? ` ${esc(next.name)} is open.` : ''}` : `${kid ? '12' : '20'} questions from everything in ${esc(g.name)}. Get 80% to graduate${next ? ` and move up to ${esc(next.name)}` : ''}. You can take it any time, even before the classes.`}</p>
    <button class="btn${passed ? ' line' : ''}" onclick="App.scExam('${g.id}')" ${C.length ? '' : 'disabled'}>${passed ? 'Take it again' : 'Take the exam'}</button>
    <p class="muted sc-done">${done} of ${C.length} classes done</p></section>`;
}

/* ---------- the young grades: tap games ---------- */
/* a round is { t: 'meet' | 'choose' | 'pairs', item, prompt, opts: [{ html, ok }], say } */
function kidOpts(item, others, face) { return shuffle([item, ...shuffle(others.filter(o => o !== item)).slice(0, 2)]).map(o => ({ html: face(o), ok: o === item, id: o.id })); }
function kanaRounds(xs, exam) {
  const art = xs.filter(x => artPic(x.ch)), R = [];
  const pool = KANA.filter(k => k.script === xs[0].script && k.group === 'basic' && artPic(k.ch));
  const near = x => { const same = xs.filter(o => o !== x && artPic(o.ch)), looks = kanaLooks(x.ch).filter(o => artPic(o.ch) && o.script === x.script); return same.concat(looks).concat(shuffle(pool)); };
  const big = x => `<span class="sc-kana jp">${esc(x.ch)}</span>`;
  if (!exam) for (const x of xs) { const w = wordsStarting(x.ch)[0]; R.push({ t: 'meet', item: x, prompt: artPic(x.ch) ? `<div class="sc-art">${artPic(x.ch)}</div>` : big(x), big: x.ch, cap: KANA_ART[x.ch] ? KANA_ART[x.ch].c.replace(/\*\*/g, '') : '', word: w }); }
  for (const x of shuffle(art)) R.push({ t: 'choose', item: x, ask: 'Which one is hiding in the picture?', prompt: `<div class="sc-art">${artPic(x.ch)}</div>`, opts: kidOpts(x, near(x), big) });
  for (const x of shuffle(art).slice(0, exam ? 99 : 4)) R.push({ t: 'choose', item: x, ask: 'Find its picture', prompt: big(x), opts: kidOpts(x, near(x), o => `<span class="sc-art sm">${artPic(o.ch)}</span>`), pics: true });
  for (const x of shuffle(xs).slice(0, exam ? 0 : 3)) { const w = wordsStarting(x.ch)[0]; if (w) R.push({ t: 'choose', item: x, ask: 'Listen. Which sound does it start with?', prompt: `<div class="sc-wpic">${wordPic(w, 'xl')}</div>${sayBtn(w.au, 'say big')}`, auto: w.au, opts: kidOpts(x, near(x), big) }); }
  if (!exam && art.length >= 3) R.push({ t: 'pairs', cards: shuffle(art).slice(0, 4).flatMap(x => [{ k: x.id, html: big(x) }, { k: x.id, html: `<span class="sc-art sm">${artPic(x.ch)}</span>` }]) });
  return R;
}
function picRounds(xs, exam) {
  const R = [], pool = V.filter(v => picAsk(v) && (v.lvl === 'N5' || v.lvl === 'Extra')), word = o => `<span class="sc-word jp">${ruby(o.f, true)}</span>`, pic = o => `<span class="sc-wpic">${wordPic(o, 'lg')}</span>`;
  const others = x => xs.filter(o => o !== x && picKey(o) !== picKey(x)).concat(shuffle(pool).filter(o => picKey(o) !== picKey(x)));
  if (!exam) for (const x of xs) R.push({ t: 'meet', item: x, prompt: `<div class="sc-wpic">${wordPic(x, 'xl')}</div>`, big: null, word: x, auto: kidRec(x) ? x.au : null });
  for (const x of shuffle(xs)) R.push({ t: 'choose', item: x, ask: 'What is it?', prompt: `<div class="sc-wpic">${wordPic(x, 'xl')}</div>`, opts: kidOpts(x, others(x), word) });
  for (const x of shuffle(xs.filter(kidRec)).slice(0, exam ? 3 : 4)) R.push({ t: 'choose', item: x, ask: 'Listen. Which picture is it?', prompt: sayBtn(x.au, 'say big'), auto: x.au, opts: kidOpts(x, others(x), pic), pics: true });
  for (const x of shuffle(xs).slice(0, exam ? 2 : 3)) R.push({ t: 'choose', item: x, ask: 'Find the picture', prompt: `<div class="sc-word big jp">${ruby(x.f, true)}</div>`, opts: kidOpts(x, others(x), pic), pics: true });
  if (!exam && xs.length >= 3) R.push({ t: 'pairs', cards: shuffle(xs).slice(0, 4).flatMap(x => [{ k: x.id, html: word(x) }, { k: x.id, html: pic(x) }]) });
  return R;
}
function kanjiRounds(xs, exam) {
  const R = [], big = k => `<span class="sc-kanji jp">${esc(k.k)}</span>`, pic = k => `<span class="sc-art sm">${artPic(k.k)}</span>`;
  const pool = K.filter(k => k.lvl === 'N5' && artPic(k.k)), others = x => xs.filter(o => o !== x).concat(shuffle(pool));
  if (!exam) for (const x of xs) R.push({ t: 'meet', item: x, prompt: artStrip(x.k), big: null, cap: x.m, kanji: true });
  for (const x of shuffle(xs)) R.push({ t: 'choose', item: x, ask: 'Which kanji grew out of this picture?', prompt: `<div class="sc-art">${artPic(x.k)}</div>`, opts: kidOpts(x, others(x), big) });
  for (const x of shuffle(xs).slice(0, exam ? 2 : 4)) R.push({ t: 'choose', item: x, ask: 'Find its picture', prompt: big(x), opts: kidOpts(x, others(x), pic), pics: true });
  if (!exam && xs.length >= 3) R.push({ t: 'pairs', cards: shuffle(xs).slice(0, 4).flatMap(x => [{ k: x.id, html: big(x) }, { k: x.id, html: pic(x) }]) });
  return R;
}
function kidStart(rounds, meta) {
  if (!rounds.filter(r => r.t === 'choose').length) return toast('This class needs pictures that haven’t loaded yet');
  SCH().run = Object.assign({ rounds, i: 0, chosen: null, first: [], open: [], matched: [], tries: 0 }, meta);
  render(); window.scrollTo(0, 0); kidAuto();
}
function kidAuto() { const r = SCH().run, q = r && r.rounds[r.i]; if (q && q.auto) setTimeout(() => { if (SCH().run === r && r.rounds[r.i] === q) playAudio(q.auto); }, 350); }
function kidRun() {
  const r = SCH().run, q = r.rounds[r.i], g = GRADES[gradeIx(r.g)];
  if (!q) return kidDone();
  const dots = `<div class="track sc-track" aria-hidden="true">${r.rounds.map((_, i) => `<i class="${i < r.i ? 'ok' : i === r.i ? 'cur' : ''}"></i>`).join('')}</div>`;
  const top = `<div class="qtop"><button class="ghost" onclick="App.scQuit()">✕ ${r.exam ? 'Stop' : 'Back to class'}</button><span class="qtitle">${esc(r.title)}</span></div>${dots}`;
  if (q.t === 'meet') {
    const w = q.word;
    return `${top}<div class="card sc-meet" style="--gc:${g.c}">${q.prompt}${q.big ? `<div class="sc-kana jp">${esc(q.big)}</div><div class="sc-ro" aria-label="Said: ${esc(q.item.ro)}">${esc(q.item.ro)}</div>` : ''}
      ${q.cap && !q.kanji ? `<p class="sc-cap">${esc(q.cap)}</p>` : ''}${q.kanji ? `<p class="sc-cap"><b>${esc(q.item.k)}</b> means “${esc(q.cap)}”</p>` : ''}
      ${w ? `<div class="sc-ex">${q.big ? `<div class="sc-wpic">${wordPic(w, 'lg')}</div>` : ''}<span class="sc-word jp">${ruby(w.f, true)}</span>${sayBtn(w.au, 'say big')}<span class="muted">${esc(w.m)}</span></div>` : ''}</div>
      <button class="btn sc-next" onclick="App.scNext()">Next ›</button>`;
  }
  if (q.t === 'pairs') {
    return `${top}<p class="sc-ask">Find the pairs!</p><div class="sc-pairs">${q.cards.map((c, i) => { const shown = r.open.includes(i) || r.matched.includes(c.k); return `<button class="sc-card${shown ? ' up' : ''}${r.matched.includes(c.k) ? ' done' : ''}" onclick="App.scFlip(${i})" aria-label="${shown ? 'Card' : 'Hidden card'}">${shown ? c.html : '<span class="sc-back">?</span>'}</button>`; }).join('')}</div>
      ${q.cards.every(c => r.matched.includes(c.k)) ? `<button class="btn sc-next" onclick="App.scNext()">Next ›</button>` : ''}`;
  }
  const done = r.chosen != null, ok = done && q.opts[r.chosen].ok;
  return `${top}<p class="sc-ask">${esc(q.ask)}</p><div class="card sc-q" style="--gc:${g.c}">${q.prompt}</div>
    <div class="sc-opts${q.pics ? ' pics' : ''}">${q.opts.map((o, i) => `<button class="sc-opt${done ? (o.ok ? ' ok' : i === r.chosen ? ' bad' : ' dim') : ''}" ${done ? 'disabled' : `onclick="App.scPick(${i})"`}>${o.html}</button>`).join('')}</div>
    ${done ? `<div class="sc-fb ${ok ? 'good' : 'bad'}" role="status">${ok ? pick(['せいかい！ Right!', 'すごい！ Great!', 'やったね！ You did it!']) : 'おしい！ Nearly! This one:'}</div>${ok ? '' : `<button class="btn sc-next" onclick="App.scNext()">Next ›</button>`}` : ''}`;
}
function kidDone() {
  const r = SCH().run, n = r.first.length, ok = r.first.filter(Boolean).length, acc = n ? ok / n : 1, g = GRADES[gradeIx(r.g)];
  if (!r.saved) {
    r.saved = true;
    if (r.exam) { if (acc >= .8) { const first = !school.passed[r.g]; school.passed[r.g] = today(); saveSchool(); if (first) setTimeout(() => celebrate(`You graduated from ${g.name}!`, 'そつぎょう おめでとう！'), 300); } }
    else { const s = acc >= .9 ? 3 : acc >= .7 ? 2 : 1; school.done[r.cid] = Math.max(starsOf(r.cid), s); saveSchool(); addXP(10 + 5 * s); if (s === 3) setTimeout(() => celebrate('はなまる！', 'Top marks: 3 stars'), 300); }
  }
  const s = acc >= .9 ? 3 : acc >= .7 ? 2 : 1;
  const passed = r.exam && acc >= .8;
  return `<div class="card score sc-end" style="--gc:${g.c}">${teacherHtml(g, r.exam ? (passed ? 'そつぎょう おめでとう！' : 'もういちど がんばろう！') : s === 3 ? 'よくできました！' : s === 2 ? 'じょうず！' : 'がんばったね！', r.exam ? (passed ? 'Congratulations on graduating!' : 'Let’s try again soon!') : s === 3 ? 'Very well done!' : s === 2 ? 'Nicely done!' : 'You worked hard!')}
    ${r.exam ? `<div class="big">${Math.round(acc * 100)}%</div><div>${ok} of ${n} right first time · ${passed ? 'Passed' : 'You need 80% to graduate'}</div>` : `<div class="sc-stamp" aria-label="${s} stars">${s === 3 ? `<span class="sc-hana big">${HANAMARU}</span><b class="jp">よくできました</b>` : starRow(s)}</div><div>${ok} of ${n} right first time</div>`}</div>
    <button class="btn" onclick="App.scQuit()">Back to ${esc(g.name)}</button>${r.exam ? '' : `<button class="btn line" onclick="App.scStart('${r.cid}')">Play again</button>`}`;
}

/* ---------- the older grades: classes in the quiz engine ---------- */
function quizStart(items, pool, kind, dir, meta) {
  if (items.length < 2) return toast('Not enough to quiz yet');
  S.session = { mode: 'test', kind, pool, queue: shuffle(items).slice(0, 20), idx: 0, dir, results: [], back: { view: 'school' }, school: meta };
  nextQ();
}
/** under the results of a school quiz: stars or the exam result, saved once */
function schoolAfter(s) {
  const m = s.school, n = s.results.length, ok = s.results.filter(r => r.ok).length, acc = n ? ok / n : 0, g = GRADES[gradeIx(m.g)];
  if (!m.saved) {
    m.saved = true;
    if (m.exam) { if (acc >= .8) { const first = !school.passed[m.g]; school.passed[m.g] = today(); saveSchool(); if (first) setTimeout(() => celebrate(`You graduated from ${g.name}!`, '卒業おめでとう！'), 300); } }
    else { school.done[m.cid] = Math.max(starsOf(m.cid), acc >= .9 ? 3 : acc >= .7 ? 2 : 1); saveSchool(); }
  }
  return m.exam ? `<div class="card sc-exam" style="--gc:${g.c}"><h2>${acc >= .8 ? `<span class="sc-ic">${ICON.cap}</span>You graduated` : 'Not yet'}</h2><p>${acc >= .8 ? `${esc(g.name)} is complete.${GRADES[gradeIx(m.g) + 1] ? ` ${esc(GRADES[gradeIx(m.g) + 1].name)} is now open.` : ''}` : 'You need 80% to graduate. Go over the classes you found hard, then try again.'}</p></div>`
    : `<div class="card sc-exam" style="--gc:${g.c}"><h2>Class done ${starRow(school.done[m.cid])}</h2><p class="muted">3 stars: 90% or more. 2 stars: 70% or more.</p></div>`;
}
function schoolExam(gid) {
  const g = GRADES[gradeIx(gid)], C = schoolClasses()[gid];
  if (g.kid) {
    const R = [];
    if (gid === 'pre') { const xs = C.flatMap(c => c.items()); R.push(...shuffle(kanaRounds(shuffle(xs.filter(x => x.script === 'h')).slice(0, 8), true)).slice(0, 6), ...shuffle(kanaRounds(shuffle(xs.filter(x => x.script === 'k')).slice(0, 8), true)).slice(0, 6)); }
    else { const pc = C.filter(c => c.kind === 'pic'), kc = C.filter(c => c.kind === 'kanji'); R.push(...shuffle(picRounds(shuffle(pc.flatMap(c => c.items())).slice(0, 8), true)).slice(0, 8), ...shuffle(kanjiRounds(shuffle(kc.flatMap(c => c.items())).slice(0, 6), true)).slice(0, 4)); }
    return kidStart(shuffle(R).slice(0, 12), { g: gid, exam: true, title: `${g.name} graduation exam` });
  }
  const lvs = { mid: ['N4'], high: ['N3'], uni: ['N2', 'N1'] }[gid];
  const vs = shuffle(V.filter(x => lvs.includes(x.lvl))).slice(0, 8), ks = shuffle(K.filter(x => lvs.includes(x.lvl))).slice(0, 6), gs = shuffle(G.filter(x => lvs.includes(x.lvl))).slice(0, 6);
  const items = shuffle([...vs, ...ks, ...gs]);
  S.session = { mode: 'test', kind: 'mix', pool: items, queue: items, idx: 0, dir: 'mix', results: [], back: { view: 'school' }, school: { g: gid, exam: true } };
  nextQ();
}

Object.assign(App, {
  scGrade(id) { const st = SCH(); st.g = id; st.subj = null; st.run = null; render(); window.scrollTo(0, 0); },
  scSubj(s) { SCH().subj = s; render(); },
  scKid(on) { school.askedKid = true; saveSchool(); settings.kid = !!on; saveSettings(); render(); toast(on ? 'Child-friendly mode is on' : 'OK'); },
  scStart(cid) {
    const c = classById(cid); if (!c) return;
    const g = GRADES[gradeIx(c.g)], xs = c.items(), title = `${g.name} · ${c.t}`;
    SCH().g = c.g;
    if (c.kind === 'kana') return kidStart(kanaRounds(xs), { g: c.g, cid, title });
    if (c.kind === 'pic') return kidStart(picRounds(xs), { g: c.g, cid, title });
    if (c.kind === 'kanji') return kidStart(kanjiRounds(xs), { g: c.g, cid, title });
    const kind = c.qkind === 'listen' ? 'vocab' : c.qkind, dir = c.qkind === 'listen' ? 'hear' : c.qkind === 'kana' ? 'mix' : 'mix';
    quizStart(xs, c.pool(), kind, dir, { g: c.g, cid });
  },
  scExam(gid) { SCH().g = gid; schoolExam(gid); },
  scPick(i) {
    const r = SCH().run, q = r && r.rounds[r.i]; if (!q || r.chosen != null) return;
    r.chosen = i; const ok = q.opts[i].ok; r.first.push(ok); buzz(ok);
    if (q.item && q.item.id) rec(q.item, ok);
    render();
    if (ok) setTimeout(() => { if (SCH().run === r && r.rounds[r.i] === q) App.scNext(); }, 900);
  },
  scNext() { const r = SCH().run; if (!r) return; r.i++; r.chosen = null; r.open = []; r.matched = []; render(); window.scrollTo(0, 0); kidAuto(); },
  scFlip(i) {
    const r = SCH().run, q = r && r.rounds[r.i]; if (!q || q.t !== 'pairs' || r.open.length >= 2 || r.open.includes(i) || r.matched.includes(q.cards[i].k)) return;
    r.open.push(i); render();
    if (r.open.length === 2) {
      const [a, b] = r.open, hit = q.cards[a].k === q.cards[b].k;
      setTimeout(() => { if (SCH().run !== r) return; if (hit) { r.matched.push(q.cards[a].k); buzz(true); } r.open = []; render(); }, hit ? 350 : 900);
    }
  },
  scQuit() { const st = SCH(); st.run = null; render(); window.scrollTo(0, 0); },
  kidOff(btn) {
    const box = btn.closest('.set'), inp = box && box.querySelector('input');
    if (!inp) return;
    if (+inp.value === +inp.dataset.a) { settings.kid = false; saveSettings(); toast('Child-friendly mode is off'); render(); }
    else { inp.value = ''; toast('That’s not right'); }
  },
  kidOn() { settings.kid = true; saveSettings(); render(); toast('Child-friendly mode is on'); }
});
/** Settings row: turning it off needs a grown-up's sum */
function kidSettingHtml() {
  if (!settings.kid) return `<div class="set"><div><b>Child-friendly mode</b><span>Hides chatting with Yui everywhere, for a child using the app.</span></div><button class="btn line sm" onclick="App.kidOn()">Turn on</button></div>`;
  const a = 6 + ((Date.now() / 6e4) | 0) % 4, b = 7 + ((Date.now() / 6e4) | 0) % 3;
  return `<div class="set"><div><b>Child-friendly mode is on</b><span>Chat is hidden. Grown-ups: what is ${a} × ${b}?</span></div><span class="sc-gate"><input type="number" inputmode="numeric" data-a="${a * b}" aria-label="Answer to turn it off"><button class="btn line sm" onclick="App.kidOff(this)">Turn off</button></span></div>`;
}
const kidLocked = () => `<h1>Chat</h1><div class="card empty-state"><p>Chat is turned off in child-friendly mode. A grown-up can turn it back on in Settings.</p><button class="btn" onclick="App.go('school')">Go to School</button></div>`;
