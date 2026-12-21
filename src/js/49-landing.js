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
let lpQ = 0;
function vWelcome() {
  if (!LATE.ready) loadLate();
  const sum = kind => LV.reduce((n, l) => n + (levelTotal(kind, l) || 0), 0);
  const nums = [[sum('vocab'), 'words with readings'], [sum('kanji'), 'kanji'], [sum('grammar'), 'grammar points'], [typeof EXPR !== 'undefined' ? EXPR.length : 0, 'everyday expressions']].filter(n => n[0] > 0);
  const feat = [
    ['cards', 'Reviews at the right moment', 'The FSRS scheduler brings each word back just before you’d forget it, so a few minutes a day add up.'],
    ['ear', 'Real voices', 'Native recordings of words and sentences. No robot voice.'],
    ['chat', 'How people actually talk', 'Everyday expressions with who you can say them to, and practice that tells “correct but odd” apart from wrong.'],
    ['town', 'School, from preschool up', 'Picture games for beginners and kids, then grade by grade to university-level seminars.'],
    ['exam', 'JLPT N5 to N1', 'Words, kanji and grammar sorted by level, with mock exams when you’re ready.'],
    ['check', 'Free, private, offline', 'No account. Your progress stays on your device, and the app works without internet once loaded.']
  ];
  const t = TESTIMONIALS, cur = t.length ? t[((lpQ % t.length) + t.length) % t.length] : null;
  const share = `https://github.com/Themanmad/Kotoba-Dojo/issues/new?${new URLSearchParams({ title: 'Testimonial', labels: 'testimonial', body: 'How has Kotoba Dojo helped you? (Please also say how you’d like to be named, and that it’s OK to show this in the app.)\n\n' })}`;
  return `<div class="lp">
  <section class="card lp-hero"><p class="lp-kana jp" aria-hidden="true">言葉道場</p><h1>Learn Japanese a little every day, the way it’s really spoken</h1>
    <p>Kotoba Dojo is a free Japanese course for JLPT N5 to N1: kana, words, kanji, grammar and everyday expressions, with reviews timed so you remember.</p>
    <div class="lp-cta"><button class="btn" onclick="App.go('home')">Start learning</button><button class="btn line" onclick="document.getElementById('lp-how').scrollIntoView({behavior:'smooth'})">How it works</button></div></section>
  <section class="card lp-sec"><h2>Why Japanese is hard to keep</h2><p>Most learners hit the same three walls.</p>
    <div class="lp-prob"><div><b class="n">1</b><span>You learn a word, and a week later it’s gone.</span></div><div><b class="n">2</b><span>Textbook sentences don’t sound like the Japanese you hear.</span></div><div><b class="n">3</b><span>Thousands of kanji, and no idea where to start.</span></div></div></section>
  <section class="lp-sec" id="lp-how"><h2>What Kotoba Dojo does about it</h2>
    <div class="lp-feat">${feat.map(([ic, h, p]) => `<div class="card"><span class="ic">${ICON[ic] || ''}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div></section>
  ${nums.length ? `<section class="card lp-sec"><h2>What’s inside</h2><p>Counted from the lists this app has loaded right now.</p><div class="lp-nums">${nums.map(([n, l]) => `<div><b>${fmtN(n)}</b><span>${esc(l)}</span></div>`).join('')}</div></section>` : ''}
  <section class="card lp-sec" aria-roledescription="carousel" aria-label="What learners say"><h2>What learners say</h2>
    ${cur ? `<div class="lp-q" aria-live="polite"><blockquote>“${esc(cur.q)}”</blockquote><cite>${esc(cur.name)}${cur.role ? ` · ${esc(cur.role)}` : ''}</cite></div>
      ${t.length > 1 ? `<div class="lp-qnav"><button onclick="App.lpQ(-1)" aria-label="Previous">‹</button><span class="muted" aria-live="polite">${((lpQ % t.length) + t.length) % t.length + 1} of ${t.length}</span><button onclick="App.lpQ(1)" aria-label="Next">›</button></div>` : ''}`
      : `<p class="lp-empty">No testimonials yet. Kotoba Dojo only shows real ones, with permission. Has it helped you? <a href="${esc(share)}" target="_blank" rel="noopener">Share yours on GitHub</a>.</p>`}</section>
  <section class="card lp-end"><h2>Ready for your first five minutes?</h2><p class="muted">Start with kana, or take the short check to find your level.</p><div class="lp-cta"><button class="btn" onclick="App.go('home')">Start learning</button><button class="btn line" onclick="App.go('school')">Try School</button></div></section>
  </div>`;
}
Object.assign(App, { lpQ(d) { lpQ += d; render(); } });
