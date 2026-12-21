/* =====================================================================
   WELCOME (landing) PAGE — hero, the problem, what Kotoba Dojo does, real numbers from
   the loaded data, testimonials and a closing call to action. Opens the first time you
   pick the Clay design, and from Settings → About in any design.
   Testimonials: only real ones, added here with the person's permission. While the list is
   empty the section asks learners to share theirs instead of showing invented quotes.
   ===================================================================== */
const TESTIMONIALS = [
  // { q: 'What they said, in their words', name: 'Their name or initials', role: 'e.g. Studying for N4' }
];
let lpQ = 0, lpFlip = false;
function vWelcome() {
  if (!LATE.ready) loadLate();
  const sum = kind => LV.reduce((n, l) => n + (levelTotal(kind, l) || 0), 0);
  const nEx = typeof EXPR !== 'undefined' ? EXPR.length : 0;
  const counts = [[sum('vocab'), 'words'], [sum('kanji'), 'kanji'], [sum('grammar'), 'grammar points'], [nEx, 'everyday expressions']].filter(n => n[0] > 0).map(([n, l]) => `${fmtN(n)} ${l}`);
  const inside = counts.length ? counts.slice(0, -1).join(', ') + (counts.length > 1 ? ' and ' : '') + counts[counts.length - 1] : '';
  /* each line is led by the kanji for what it does, pressed into clay */
  const what = [
    ['覚', 'remember', 'Reviews come back just before you’d forget them. The scheduler (FSRS) learns how well you know each card, so ten minutes a day is enough.'],
    ['声', 'voice', 'Words and sentences play native recordings. There’s no robot voice anywhere.'],
    ['話', 'talk', 'Everyday expressions show who you can say them to, and the practice tells “correct but odd” apart from wrong.'],
    ['学', 'school', 'School starts with picture games for kana and climbs grade by grade to university-level seminars.'],
    ['試', 'exam', 'Everything is sorted by JLPT level, N5 to N1, with mock exams when you want to check.'],
    ['守', 'yours', 'No account and no ads. Your progress stays on this device, and the app works offline once it has loaded.']
  ];
  const w = wordOfDay(), x = w && w.x;
  const tile = x ? `<button class="lp-tile${lpFlip ? ' flipped' : ''}" onclick="App.lpFlip()" aria-pressed="${lpFlip}" aria-label="${lpFlip ? 'Card turned over' : 'Turn the card over'}">
      <span class="lp-tile-w jp">${esc(x.w)}</span>
      ${lpFlip ? `<span class="lp-tile-r jp">${esc(x.r)}</span><span class="lp-tile-m">${esc(String(x.m).split(/;/)[0])}</span>` : `<span class="lp-tile-hint">Know it? Tap to turn it over</span>`}
    </button>
    <p class="lp-tile-note">${lpFlip ? `That’s one review. Today’s word, ${x.lvl}. Tomorrow you’ll get a different one.` : 'This is today’s word from your level.'}</p>` : '';
  const t = TESTIMONIALS, i = t.length ? ((lpQ % t.length) + t.length) % t.length : 0, cur = t[i];
  const share = `https://github.com/Themanmad/Kotoba-Dojo/issues/new?${new URLSearchParams({ title: 'Testimonial', labels: 'testimonial', body: 'How has Kotoba Dojo helped you? (Please also say how you’d like to be named, and that it’s OK to show this in the app.)\n\n' })}`;
  return `<div class="lp">
  <section class="lp-hero">
    <div class="lp-hero-t"><h1>Japanese, one small card at a time</h1>
      <p>Kotoba Dojo teaches kana, words, kanji, grammar and the things people really say, from JLPT N5 to N1. It brings each card back right before you’d forget it.</p></div>
    <div class="lp-hero-c">${tile}</div>
  </section>
  <section class="lp-sec lp-why"><h2>Why it’s hard to keep</h2>
    <p>You learn a word and a week later it’s gone. Textbook sentences don’t sound like the Japanese you hear. And there are thousands of kanji with no obvious place to start. Kotoba Dojo is built around those three problems.</p></section>
  <section class="lp-sec"><h2>What it does</h2>
    <ul class="lp-what">${what.map(([k, gloss, p]) => `<li><span class="lp-stamp jp" aria-hidden="true">${k}</span><div><b>${esc(gloss[0].toUpperCase() + gloss.slice(1))}</b><p>${esc(p)}</p></div></li>`).join('')}</ul>
    ${inside ? `<p class="lp-inside">Right now this copy of the app holds ${inside}.</p>` : ''}</section>
  <section class="lp-sec lp-say" aria-roledescription="carousel" aria-label="What learners say"><h2>What learners say</h2>
    ${cur ? `<figure class="lp-q" aria-live="polite"><blockquote>${esc(cur.q)}</blockquote><figcaption>${esc(cur.name)}${cur.role ? `, ${esc(cur.role)}` : ''}</figcaption></figure>
      ${t.length > 1 ? `<div class="lp-qnav"><button onclick="App.lpQ(-1)" aria-label="Previous">‹</button><span aria-live="polite">${i + 1} of ${t.length}</span><button onclick="App.lpQ(1)" aria-label="Next">›</button></div>` : ''}`
      : `<p class="lp-empty">Nobody has shared one yet, and we only show real ones. If Kotoba Dojo has helped you, <a href="${esc(share)}" target="_blank" rel="noopener">write a line on GitHub</a>.</p>`}</section>
  <section class="lp-end"><h2>Start with five minutes</h2><p>New to Japanese? Begin with kana. Know some already? The level check finds your place.</p>
    <div class="lp-cta"><button class="btn" onclick="App.go('home')">Start learning</button><button class="btn line" onclick="App.go('kana')">Begin with kana</button></div></section>
  </div>`;
}
Object.assign(App, { lpQ(d) { lpQ += d; render(); }, lpFlip() { lpFlip = !lpFlip; render(); } });
