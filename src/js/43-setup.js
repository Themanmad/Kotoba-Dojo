/* =====================================================================
   FIRST-RUN SETUP: a card at the top of Home for someone who hasn't studied yet.
   Three choices, all changeable later in Settings:
     focus      what they're learning for; shapes Today's practice and the Practice screen
     daily goal minutes a day (the existing goal)
     start      brand new (kana first), placement check, or a JLPT level they pick
   ===================================================================== */
const FOCUS = [['all', 'All-round'], ['jlpt', 'JLPT exam'], ['talk', 'Conversation'], ['read', 'Reading']];
const needsSetup = () => !settings.setupDone && !Object.keys(progress).length;
function setupCard() {
  if (!needsSetup()) return '';
  const f = settings.focus || 'all', g = String(settings.goalMin || 15);
  return `<section class="card setup" aria-labelledby="setup-h"><h2 id="setup-h">Welcome. Let’s set up your dojo</h2>
    <p>Three quick choices. You can change any of them later in Settings.</p>
    <div class="label">What are you learning for?</div>${seg(FOCUS, f, 'App.setFocus')}
    <div class="label">How much time a day?</div>${seg([['10', '10 min'], ['15', '15 min'], ['20', '20 min'], ['30', '30 min']], g, 'App.goalSet')}
    <div class="label">Where are you starting?</div>
    <div class="setup-start">
      <button class="btn" onclick="App.setupStart('new')">I’m brand new<small>Start with hiragana</small></button>
      <button class="btn sec" onclick="App.setupStart('place')">I know some Japanese<small>Take the 5-minute placement check</small></button>
    </div>
    <div class="label">Or pick your JLPT level</div>${seg(LV.map(l => [l, l]), '', 'App.setupLevel')}
    <button class="ghost setup-skip" onclick="App.setupStart('skip')">Skip for now</button></section>`;
}
function focusRow() {
  return `<div class="set"><div><b>Learning focus</b><span>Leans Today’s practice and the Practice screen toward this</span></div>${seg(FOCUS, settings.focus || 'all', 'App.setFocus').replace('class="seg"', 'class="seg wrap4"')}</div>`;
}
Object.assign(App, {
  setFocus(v) { settings.focus = v; saveSettings(); store.set('todaySkill', null); render(); },
  setupStart(how) {
    settings.setupDone = true; saveSettings();
    if (how === 'new') { settings.kanaScript = 'h'; saveSettings(); App.go('kana'); }
    else if (how === 'place') App.placeStart();
    else render();
  },
  setupLevel(l) {
    settings.setupDone = true; settings.levels = [l]; settings.glevels = [l]; saveSettings();
    Promise.all([loadSel(), loadGrammar()]).catch(() => {}).then(() => { toast(`Set to ${l}. Lessons and drills now use ${l}`); render(); });
  }
});
