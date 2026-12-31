/* =====================================================================
   CHAT: practise typing Japanese with a friend who texts like Japanese people really do
   (casual forms, dropped particles, 笑/w, emoji, まじ/やばい/それな), not textbook Japanese.
   It runs on Claude through the learner's own Anthropic API key: the key stays in this
   browser and messages go straight from the browser to Anthropic. Nothing passes through the site.
   Each reply comes with furigana, an English translation on tap, new words to save, and a gentle
   "more natural" suggestion when the learner's own message was off.
   ===================================================================== */
const CHAT_PEOPLE = {
  friend: { name: 'ゆい', av: '🌸', who: 'Yui, 22, a university student in Tokyo', how: 'casual タメ口 like close friends on LINE' },
  polite: { name: 'けんた', av: '🍙', who: 'Kenta, 27, an office worker in Yokohama you met recently', how: 'friendly light です/ます the way people text a newer acquaintance, relaxed and natural, never stiff' },
  kansai: { name: 'あかり', av: '🐙', who: 'Akari, 24, works at a café in Osaka', how: 'casual Kansai-ben (やん, めっちゃ, ほんま, 〜へん, 〜やで, なんでやねん) like close friends on LINE' }
};
const CHAT_MODELS = [['claude-haiku-5-5', 'Claude Haiku 5.5', 'Fast and cheapest'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5', 'More natural, costs more']];
const chatCfg = () => Object.assign({ model: 'claude-haiku-5-5', who: 'friend', mode: 'free' }, store.get('chatcfg', {}));
const chatMode = () => chatCfg().mode === 'ai' ? 'ai' : 'free';
const CHAT = { msgs: store.get(chatMode() === 'ai' ? 'chat' : 'chatfree', []), busy: false, err: '', setup: false, en: {}, roma: false };
const chatKeyGet = () => { try { return localStorage.getItem('kd-anthropic-key') || ''; } catch (e) { return ''; } };
const chatKeySet = k => { try { k ? localStorage.setItem('kd-anthropic-key', k) : localStorage.removeItem('kd-anthropic-key'); } catch (e) {} };
const chatSave = () => store.set(chatMode() === 'ai' ? 'chat' : 'chatfree', CHAT.msgs.slice(-80));

/** words the learner knows, so the friend writes at their level (deck words first) */
function chatKnown() {
  const pick = V.filter(x => status(x.id) === 'known' || (x.dk && progress[x.id]));
  return shuffle(pick).slice(0, 120).map(x => x.w).join('、');
}
function chatSystem() {
  const c = chatCfg(), p = CHAT_PEOPLE[c.who] || CHAT_PEOPLE.friend, lvl = userLevel(), known = chatKnown();
  return `You are ${p.who}. You are texting on LINE with a friend who is learning Japanese (around JLPT ${lvl}). Your style: ${p.how}.
Write the way Japanese people really text, not textbook Japanese:
- Short messages: usually one or two lines. Sometimes two short bubbles on separate lines.
- Natural spoken forms: drop particles where natives do (それ見た？ 明日ひま？), endings like よ ね じゃん けど かな わ, contractions like 〜てる 〜ちゃう 〜なきゃ 〜とく.
- Texting habits, used naturally and not in every message: 笑 or w, ！？, 〜, the odd emoji (😂🙏✨😭), words like まじ, やばい, それな, うける, ほんと？, めっちゃ, ちょっと→ちょい, おけ, りょ.
- Be warm and curious: react to what they said, share a little about yourself, and ask one thing back so the chat keeps going.
- Keep vocabulary mostly at their level, with at most one or two harder words per message.${known ? ` Words they already know include: ${known}.` : ''}
- Never use romaji. Never explain grammar inside your message. Don't switch to English: if they write in English or look stuck, answer in simple casual Japanese (the app shows them a translation).
- Stay in character as a real person. If asked whether you are an AI, say honestly that you're an AI chat partner in the app, then carry on chatting.
Reply with one JSON object and nothing else:
{"reply":"your message","furi":"the same message with the reading of every word containing kanji written as {漢字|かんじ}","en":"a natural English translation of your message","fix":null,"words":[]}
- "fix": only if their last message had a real mistake or sounded unnatural or textbook-stiff: {"better":"how a Japanese friend would write it","note":"one or two short, kind sentences in English: say whether their version was correct Japanese, how it sounds (e.g. polite but distant between friends), why yours is more natural, and when their original would be the better choice"}. Otherwise null. Never flag a correct polite sentence as a mistake: call it correct, then offer the casual version.
- "words": up to 3 words from your message they might not know, as {"w":"word","r":"reading in hiragana","m":"short English meaning"}. Use [] if none.`;
}
function chatParse(text) {
  const t = String(text || '').trim(), a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { const j = JSON.parse(t.slice(a, b + 1)); if (j && j.reply) return j; } catch (e) {} }
  return { reply: t.replace(/^```(json)?|```$/g, '').trim(), furi: '', en: '', fix: null, words: [] };
}
async function chatSend(text, hidden) {
  const key = chatKeyGet(); if (!key) { CHAT.setup = true; render(); return; }
  if (CHAT.busy) return;
  const t = String(text || '').trim(); if (!t) return;
  CHAT.msgs.push({ me: 1, t, hidden: !!hidden, at: Date.now() }); CHAT.busy = true; CHAT.err = ''; chatSave(); render(); chatScroll();
  const hist = CHAT.msgs.slice(-24).map(m => m.me ? { role: 'user', content: m.t } : { role: 'assistant', content: JSON.stringify({ reply: m.reply, furi: m.furi || '', en: m.en || '', fix: null, words: [] }) });
  while (hist.length && hist[0].role !== 'user') hist.shift();
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: chatCfg().model, max_tokens: 700, system: chatSystem(), messages: hist })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (data.error && data.error.message) || '';
      CHAT.err = r.status === 401 ? 'Anthropic didn’t accept this API key. Check it under ⚙︎ Chat settings.' : r.status === 429 ? 'Too many messages at once. Wait a moment and try again.'
        : r.status >= 500 ? 'Claude is busy right now. Try again in a moment.' : `Anthropic said: ${msg || 'error ' + r.status}`;
      CHAT.msgs.pop();   // let them resend it
    } else {
      const out = chatParse((data.content || []).filter(c => c.type === 'text').map(c => c.text).join(''));
      const last = CHAT.msgs[CHAT.msgs.length - 1];
      if (out.fix && out.fix.better && last && last.me && !last.hidden) last.fix = { better: String(out.fix.better), note: String(out.fix.note || '') };
      CHAT.msgs.push({ me: 0, reply: String(out.reply), furi: String(out.furi || ''), en: String(out.en || ''), words: Array.isArray(out.words) ? out.words.slice(0, 3).filter(w => w && w.w) : [], at: Date.now() });
    }
  } catch (e) { CHAT.err = 'Couldn’t reach Anthropic. Check your connection and try again.'; CHAT.msgs.pop(); }
  CHAT.busy = false; chatSave(); render(); chatScroll();
}
const chatScroll = () => setTimeout(() => { const el = $('#chatlog'); if (el) el.scrollTop = el.scrollHeight; window.scrollTo(0, document.body.scrollHeight); }, 30);

/* ---------- typing in romaji: ka → か, KA → カ, kka → っか, nn → ん ---------- */

/* ---------- the page ---------- */
function vChat() {
  const c = chatCfg(), mode = chatMode(), free = mode === 'free', key = chatKeyGet();
  const p = free ? CHAT_PEOPLE.friend : CHAT_PEOPLE[c.who] || CHAT_PEOPLE.friend;
  const setup = `<div class="card chat-setup"><b>AI chat settings</b>
    <p class="muted" style="font-size:13.5px">AI chat uses Claude, Anthropic’s AI, so it can talk about anything. It needs your own Anthropic API key (console.anthropic.com → API keys). The key is saved only in this browser, and messages go straight from this browser to Anthropic. Use is billed to your Anthropic account. Free chat needs none of this.</p>
    <label class="cs-row"><span>API key</span><input id="chatKey" type="password" autocomplete="off" placeholder="sk-ant-…" value="${key ? '••••••••' + esc(key.slice(-4)) : ''}" onfocus="if(this.value.startsWith('••'))this.value=''"></label>
    <label class="cs-row"><span>Model</span><select onchange="App.chatCfg('model', this.value)">${CHAT_MODELS.map(([v, l, h]) => `<option value="${v}"${c.model === v ? ' selected' : ''}>${l}: ${h}</option>`).join('')}</select></label>
    <div class="cs-row"><span>Chat with</span>${seg(Object.entries(CHAT_PEOPLE).map(([k, v]) => [k, v.name]), c.who, 'App.chatWho')}</div>
    <div class="muted" style="font-size:13px;margin:4px 0 10px">${esc((CHAT_PEOPLE[c.who] || p).who)}. Texts in ${esc((CHAT_PEOPLE[c.who] || p).how)}.</div>
    <div class="btnrow"><button class="btn" onclick="App.chatKeySave()">Save</button>${key ? `<button class="btn line" onclick="App.chatKeyDel()">Remove key</button>` : ''}</div></div>`;
  const starters = ['こんにちは！', '週末なにしてた？', '好きなアニメある？', '最近なに食べた？', '日本行ったことある？', 'おすすめの曲ある？'];
  const bubble = (m, i) => {
    if (m.hidden) return '';
    if (m.me) return `<div class="bub me"><div class="bt jp">${esc(m.t)}</div></div>${m.fix ? `<div class="cfix"><span class="cf-k">${m.fix.better ? 'More natural' : 'Tip'}</span>${m.fix.better ? `<span class="jp">${esc(m.fix.better)}</span>` : ''}${m.fix.note ? `<small>${esc(m.fix.note)}</small>` : ''}${m.fix.ex && exReady() ? exChip(exMap()[m.fix.ex]) : ''}</div>` : ''}`;
    const show = CHAT.en[i];
    return `<div class="bub"><span class="who">${p.av} ${esc(p.name)}</span><div class="bt jp">${(m.furi && m.furi.includes('{') ? ruby(fillFuri(m.furi), true) : ruby(fillFuri(m.reply), true)).replace(/\n/g, '<br>')}</div>
      ${m.en ? `<button class="ghost len${show ? ' on' : ''}" onclick="App.chatEn(${i})">${show ? esc(m.en) : 'English'}</button>` : ''}
      ${(m.words || []).length ? `<div class="cwords">${m.words.map((w, j) => `<button class="cword" onclick="App.chatWord(${i}, ${j})" title="Add to My words"><b class="jp">${esc(w.w)}</b> ${w.r && w.r !== w.w ? `<span class="jp">${esc(w.r)}</span>` : ''} ${esc(w.m || '')} <span class="cw-add">＋</span></button>`).join('')}</div>` : ''}${exChip(exInLine(m.reply))}</div>`;
  };
  const shown = CHAT.msgs.filter(m => !m.hidden);
  const t = free ? offTopic(OFF.topic) : null, node = t && t.n[OFF.node];
  const tchip = x => `<button class="chip${OFF.topic === x.id && node && !node.end ? ' on' : ''}${(OFF.done || {})[x.id] ? ' did' : ''}" onclick="App.chatTopic('${x.id}')" title="${esc(x.en)}"><span class="jp">${ruby(x.t, true)}</span></button>`;
  const topics = `<div class="ctopics">${OFF_TOPICS.map(tchip).join('')}</div>`;
  const grouped = `<div class="ctgroups">${OFF_GROUPS.map(([g, ids]) => `<div class="ctg"><b>${esc(g)}</b><div class="ctopics">${ids.map(id => offTopic(id)).filter(Boolean).map(x => tchip(x).replace('</span></button>', `</span><small>${esc(x.en)}</small></button>`)).join('')}</div></div>`).join('')}</div>`;
  const opts = free && node && !node.end && !CHAT.busy && node.o ? `<div class="copts">${node.o.map((o, k) => `<button class="copt" onclick="App.chatOpt(${k})"><span class="jp">${ruby(o[0], true)}</span><small>${esc(o[1])}</small></button>`).join('')}</div>` : '';
  const empty = free
    ? `<div class="chat-empty"><p>Pick something to talk about with ${p.av} ${esc(p.name)}:</p>${grouped}</div>`
    : `<div class="chat-empty"><p>Say hi, or pick something to start with:</p><div class="chips">${starters.map(x => `<button class="chip" onclick="App.chatSay('${x}')">${x}</button>`).join('')}</div></div>`;
  return `<div class="chat-head"><div><h1>Chat</h1><p class="sub">${free ? `Text with ${p.av} ${esc(p.name)} the way Japanese friends really text. Type your own reply or tap a suggestion. Tap “English” if you’re stuck.` : `Text with ${p.av} ${esc(p.name)} about anything. Tap “English” if you’re stuck.`}</p></div>
      <div class="ch-tools">${!free ? `<button class="ghost" onclick="App.chatSetup()">⚙︎ AI settings</button>` : ''}${shown.length ? `<button class="ghost" onclick="App.chatClear()">New chat</button>` : ''}</div></div>
    ${seg([['free', 'Free chat'], ['ai', 'AI chat (your API key)']], mode, 'App.chatModeSet')}
    ${!free && (!key || CHAT.setup) ? setup : ''}
    ${free && shown.length ? topics : ''}
    <div class="chatlog" id="chatlog">${shown.length ? CHAT.msgs.map(bubble).join('') : empty}
      ${CHAT.busy ? `<div class="bub typing"><span class="who">${p.av} ${esc(p.name)}</span><div class="bt"><i></i><i></i><i></i></div></div>` : ''}</div>
    ${CHAT.err ? `<p class="note warn">${esc(CHAT.err)}</p>` : ''}
    ${opts}${free && node && node.end && !CHAT.busy ? `<p class="note" style="text-align:center">Pick another topic above to keep chatting.</p>` : ''}
    <div class="chat-in"><textarea id="chatIn" rows="1" lang="ja" placeholder="${CHAT.roma ? 'Type romaji: genki? → げんき？' : 'メッセージを入力…'}" oninput="App.chatType(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();App.chatGo()}"></textarea>
      <button class="ghost roma${CHAT.roma ? ' on' : ''}" onclick="App.chatRoma()" title="Type in romaji and it turns into kana">${CHAT.roma ? 'あ' : 'A'}</button>
      <button class="btn" onclick="App.chatGo()"${CHAT.busy ? ' disabled' : ''}>Send</button></div>
    <p class="note" style="font-size:12px">No Japanese keyboard? Tap <b>A</b> to type in romaji: <i>arigatou</i> → ありがとう, capitals give katakana: <i>KO-HI-</i> → コーヒー.</p>`;
}
const chatApp = {
  chatSetup() { CHAT.setup = !CHAT.setup; render(); },
  chatKeySave() { const v = ($('#chatKey') || {}).value || ''; if (v && !v.startsWith('••')) chatKeySet(v.trim()); CHAT.setup = false; CHAT.err = ''; render(); toast(chatKeyGet() ? 'Chat is ready' : 'Add your API key to chat'); },
  async chatKeyDel() { if (!await ask({ title: 'Remove your API key?', body: 'It’s deleted from this browser. You can paste it again later.', yes: 'Remove key', danger: true })) return; chatKeySet(''); render(); },
  chatCfg(k, v) { const c = chatCfg(); c[k] = v; store.set('chatcfg', c); render(); },
  chatWho(v) { App.chatCfg('who', v); },
  async chatClear() { if (CHAT.msgs.length && !await ask({ title: 'Start a new chat?', body: 'This one will be cleared.', yes: 'New chat', no: 'Keep this one' })) return; CHAT.msgs = []; CHAT.en = {}; CHAT.err = ''; if (chatMode() === 'free') { OFF.topic = null; OFF.node = null; offSave(); } chatSave(); render(); },
  chatModeSet(v) { const c = chatCfg(); c.mode = v; store.set('chatcfg', c); CHAT.msgs = store.get(v === 'ai' ? 'chat' : 'chatfree', []); CHAT.en = {}; CHAT.err = ''; CHAT.busy = false; render(); },
  chatTopic(id) { if (CHAT.busy) return; offEnter(id); render(); chatScroll(); },
  chatOpt(k) { const t = offTopic(OFF.topic), node = t && t.n[OFF.node], o = node && node.o && node.o[k]; if (!o || CHAT.busy) return; offReply(plain(o[0])); },
  chatEn(i) { CHAT.en[i] = !CHAT.en[i]; render(); },
  chatRoma() { CHAT.roma = !CHAT.roma; render(); setTimeout(() => { const t = $('#chatIn'); if (t) t.focus(); }, 0); },
  chatType(el) { if (CHAT.roma) { const v = romaToKana(el.value); if (v !== el.value) el.value = v; } el.style.height = 'auto'; el.style.height = Math.min(140, el.scrollHeight) + 'px'; },
  chatGo() { const el = $('#chatIn'); if (!el || CHAT.busy) return; const v = (CHAT.roma ? romaToKana(el.value, true) : el.value).trim(); if (!v) return; el.value = ''; if (chatMode() === 'free') { if (!OFF.topic) offEnter('intro'); offReply(v); } else chatSend(v); },
  chatSay(t) { chatSend(t); },
  chatWord(i, j) {
    const m = CHAT.msgs[i], x = m && (m.words || [])[j]; if (!x) return;
    if (VMAP['v:' + x.w + '|' + (x.r || x.w)] || custom.some(c => plain(c[0]) === x.w)) { toast('Already in your words'); return; }
    custom.push([furi(x.w, x.r || x.w), x.r || x.w, x.m || '', 'custom', 'MY', 3]); store.set('custom', custom); rebuild();
    if (!settings.levels.includes('MY')) { settings.levels.push('MY'); saveSettings(); }
    toast(`Added ${x.w} to My words`);
  }
};
Object.assign(App, chatApp);   // this file loads after the main script
/* =====================================================================
   FREE CHAT (no API, works offline): Yui texts the way a Japanese friend does on LINE.
   Hand-written conversations on everyday topics. You can type anything: the app reads
   yes / no, picks out the thing you mention (a food, a place, a name) and Yui reacts to it,
   or tap one of the suggested replies. It also checks your message and shows the casual
   version when you use textbook です/ます with a friend.
   Node: b = Yui's lines [jp, en, (jp, en without {x})]; o = suggested replies [jp, en, next];
   y / n / a = where a typed yes / no / anything else goes; cap = remember what they mention
   ('x') or their name; go = carry straight on; end = the topic is finished.
   ===================================================================== */
const OFF_TOPICS = [
  { id: 'intro', t: 'はじめまして', en: 'Meeting someone new', n: {
    start: { b: [['はじめまして〜！ゆいです😊', 'Nice to meet you! I’m Yui 😊'], ['{東京|とうきょう}で{大学生|だいがくせい}やってる！{名前|なまえ}なんていうの？', 'I’m a uni student in Tokyo! What’s your name?']], cap: 'name', o: [['よろしくね！', 'Nice to meet you!', 'from']], a: 'from' },
    from: { b: [['{name}ね！よろしく〜🙌', '{name}! Nice to meet you 🙌', 'よろしくね〜🙌', 'Nice to meet you 🙌'], ['どこ{出身|しゅっしん}？', 'Where are you from?']], cap: 'x', o: [['アメリカだよ', 'The US', 'from2'], ['イギリス！', 'The UK!', 'from2'], ['インドだよ〜', 'India~', 'from2']], a: 'from2' },
    from2: { b: [['{x}！いいな〜、{行|い}ってみたい✨', '{x}! Nice, I’d love to go ✨', 'そうなんだ！いいな〜✨', 'Oh really! Nice ✨'], ['{日本語|にほんご}どのくらい{勉強|べんきょう}してるの？', 'How long have you been studying Japanese?']], o: [['まだ{始|はじ}めたばっかり', 'I only just started', 'beg'], ['{一年|いちねん}くらい', 'About a year', 'mid'], ['{結構|けっこう}{長|なが}いよ', 'Quite a while', 'long']], a: 'mid' },
    beg: { b: [['え、{始|はじ}めたばっかりでこれ{打|う}てるの？すごっ！', 'Wait, you just started and you can type this? Wow!'], ['なんで{日本語|にほんご}やろうと{思|おも}ったの？', 'What made you want to learn Japanese?']], o: [['アニメが{好|す}きだから！', 'Because I love anime!', 'why_anime'], ['{日本|にほん}に{行|い}きたいから', 'Because I want to go to Japan', 'why_trip'], ['{仕事|しごと}で{使|つか}いたい', 'I want to use it for work', 'why_work']], a: 'why_other' },
    mid: { b: [['{一年|いちねん}！ちゃんと{続|つづ}いててえらい👏', 'A year! Great that you’ve kept it up 👏'], ['なんで{日本語|にほんご}やろうと{思|おも}ったの？', 'What made you want to learn Japanese?']], o: [['アニメが{好|す}きだから！', 'Because I love anime!', 'why_anime'], ['{日本|にほん}に{行|い}きたいから', 'Because I want to go to Japan', 'why_trip'], ['{仕事|しごと}で{使|つか}いたい', 'I want to use it for work', 'why_work']], a: 'why_other' },
    long: { b: [['まじで？どうりで{上手|じょうず}だと{思|おも}った笑', 'Really? No wonder you’re good lol'], ['なんで{日本語|にほんご}やろうと{思|おも}ったの？', 'What made you want to learn Japanese?']], o: [['アニメが{好|す}きだから！', 'Because I love anime!', 'why_anime'], ['{日本|にほん}に{行|い}きたいから', 'Because I want to go to Japan', 'why_trip'], ['{仕事|しごと}で{使|つか}いたい', 'I want to use it for work', 'why_work']], a: 'why_other' },
    why_anime: { b: [['わかる〜！アニメで{覚|おぼ}えた{言葉|ことば}とかある？笑', 'I get it! Any words you learned from anime? lol']], o: [['「やばい」とか笑', 'Stuff like “yabai” lol', 'end'], ['「なんで」とか', 'Like “nande”', 'end'], ['{特|とく}にないかも', 'Not really', 'end']], a: 'end' },
    why_trip: { b: [['いいね！{日本|にほん}{来|き}たら{案内|あんない}するよ〜😆', 'Nice! If you come to Japan I’ll show you around 😆']], o: [['ほんと？ありがとう！', 'Really? Thanks!', 'end'], ['{絶対|ぜったい}{行|い}く！', 'I’m definitely going!', 'end']], a: 'end' },
    why_work: { b: [['えらい！{仕事|しごと}で{使|つか}えたらかっこいいよね', 'Respect! It’s cool if you can use it at work']], o: [['がんばる！', 'I’ll do my best!', 'end'], ['まだまだだけどね笑', 'Still a long way to go lol', 'end']], a: 'end' },
    why_other: { b: [['なるほど〜！いいね', 'I see! Nice']], go: 'end' },
    end: { b: [['{日本語|にほんご}でチャットするの{楽|たの}しいね😊', 'Chatting in Japanese is fun 😊'], ['また{話|はな}そ〜！', 'Let’s talk again!']], end: true } } },
  { id: 'weekend', t: '{週末|しゅうまつ}', en: 'The weekend', n: {
    start: { b: [['ねえねえ', 'Hey hey'], ['{週末|しゅうまつ}なにしてた？', 'What did you do at the weekend?']], cap: 'x', o: [['{家|いえ}でゴロゴロしてた笑', 'Lazed around at home lol', 'home'], ['{友達|ともだち}と{出|で}かけた！', 'Went out with friends!', 'out'], ['ずっと{仕事|しごと}だった…', 'Worked the whole time…', 'work']], a: 'misc' },
    home: { b: [['わかる〜笑 {最高|さいこう}じゃん', 'Same lol, that’s the best'], ['なんか{見|み}た？', 'Watch anything?']], o: [['アニメ{見|み}てた', 'Watched anime', 'anime'], ['YouTubeばっかり笑', 'Just YouTube lol', 'yt'], ['{寝|ね}てた笑', 'Slept lol', 'sleep']], a: 'yt' },
    out: { b: [['いいね！どこ{行|い}ったの？', 'Nice! Where did you go?']], cap: 'x', o: [['カフェ{行|い}った', 'Went to a café', 'place'], ['{映画|えいが}{見|み}に{行|い}った', 'Went to see a movie', 'movie'], ['ショッピング！', 'Shopping!', 'place']], a: 'place' },
    place: { b: [['{x}いいな〜！{楽|たの}しかった？', '{x} sounds nice! Was it fun?', 'いいな〜！{楽|たの}しかった？', 'Nice! Was it fun?']], y: 'fun', n: 'notfun', o: [['めっちゃ{楽|たの}しかった！', 'Super fun!', 'fun'], ['まあまあかな', 'So-so', 'notfun']], a: 'fun' },
    movie: { b: [['え、なに{見|み}たの？', 'Oh, what did you see?']], cap: 'x', o: [['アクション{映画|えいが}', 'An action movie', 'movie2'], ['アニメの{映画|えいが}！', 'An anime movie!', 'movie2'], ['{忘|わす}れた笑', 'Forgot lol', 'movie2']], a: 'movie2' },
    movie2: { b: [['いいな〜！{最近|さいきん}{映画館|えいがかん}{行|い}ってないわ', 'Nice! I haven’t been to the cinema lately'], ['また{面白|おもしろ}いのあったら{教|おし}えて！', 'Tell me if you find a good one!']], go: 'end' },
    fun: { b: [['よかったじゃん😆', 'Glad to hear 😆'], ['{今度|こんど}{私|わたし}も{誘|さそ}ってよ〜笑', 'Invite me next time lol']], o: [['いいよ！{一緒|いっしょ}に{行|い}こう', 'Sure! Let’s go together', 'end'], ['じゃあ{来週|らいしゅう}どう？', 'How about next week?', 'end']], a: 'end' },
    notfun: { b: [['そっか〜笑 そういう{日|ひ}もあるよね', 'I see lol, some days are like that']], go: 'end' },
    work: { b: [['え、{週末|しゅうまつ}も？おつかれ〜😭', 'The weekend too? You must be tired 😭'], ['ちゃんと{休|やす}めてる？', 'Are you getting enough rest?']], y: 'rest', n: 'norest', o: [['うん、{大丈夫|だいじょうぶ}', 'Yeah, I’m fine', 'rest'], ['あんまり{休|やす}めてない…', 'Not really resting…', 'norest']], a: 'rest' },
    rest: { b: [['ならよかった！むりしないでね', 'Good! Don’t overdo it']], go: 'end' },
    norest: { b: [['えー{心配|しんぱい}…{今日|きょう}は{早|はや}く{寝|ね}なよ〜', 'Oh no, I’m worried… go to bed early today']], go: 'end' },
    anime: { b: [['なに{見|み}てたの？', 'What were you watching?']], cap: 'x', o: [['{新|あたら}しいアニメ', 'A new anime', 'anime2'], ['{昔|むかし}のアニメ', 'An old one', 'anime2'], ['ジブリ！', 'Ghibli!', 'anime2']], a: 'anime2' },
    anime2: { b: [['{x}いいね〜！{私|わたし}もアニメ{好|す}き🥰', '{x}, nice! I love anime too 🥰', 'いいね〜！{私|わたし}もアニメ{好|す}き🥰', 'Nice! I love anime too 🥰']], go: 'end' },
    yt: { b: [['わかる笑 {気|き}づいたら{夜|よる}になってるやつ', 'Same lol, before you know it it’s night']], go: 'end' },
    sleep: { b: [['{寝|ね}るの{大事|だいじ}！笑', 'Sleep is important! lol']], go: 'end' },
    misc: { b: [['へー！いいじゃん', 'Oh nice!'], ['{楽|たの}しかった？', 'Was it fun?']], y: 'fun', n: 'notfun', o: [['めっちゃ{楽|たの}しかった！', 'Super fun!', 'fun'], ['まあまあかな', 'So-so', 'notfun']], a: 'fun' },
    end: { b: [['{次|つぎ}の{週末|しゅうまつ}もいい{感|かん}じになるといいね〜✨', 'Hope next weekend’s a good one too ✨']], end: true } } },
  { id: 'food', t: 'ごはん', en: 'Food', n: {
    start: { b: [['お{腹|なか}すいた〜🍙', 'I’m hungry 🍙'], ['{今日|きょう}なに{食|た}べた？', 'What did you eat today?']], cap: 'x', o: [['ラーメン！', 'Ramen!', 'ate'], ['パンとコーヒー', 'Bread and coffee', 'ate'], ['まだなにも{食|た}べてない', 'Haven’t eaten anything yet', 'none']], n: 'none', a: 'ate' },
    ate: { b: [['{x}いいな〜！おいしかった？', '{x}, nice! Was it good?', 'いいな〜！おいしかった？', 'Nice! Was it good?']], y: 'good', n: 'bad', o: [['めっちゃおいしかった', 'Really good', 'good'], ['ふつうかな笑', 'Just okay lol', 'bad']], a: 'good' },
    none: { b: [['え、ちゃんと{食|た}べなきゃだめだよ〜！', 'Hey, you have to eat properly!'], ['なに{食|た}べたい？', 'What do you feel like eating?']], cap: 'x', o: [['すし！', 'Sushi!', 'want'], ['{焼肉|やきにく}', 'Yakiniku', 'want'], ['なんでもいい笑', 'Anything lol', 'want']], a: 'want' },
    want: { b: [['{x}いいね！{私|わたし}も{食|た}べたくなってきた笑', '{x}, nice! Now I want some too lol', 'いいね！{私|わたし}もお{腹|なか}すいてきた笑', 'Nice! Now I’m getting hungry too lol']], go: 'fav' },
    good: { b: [['いいな〜！{今度|こんど}{私|わたし}も{食|た}べてみる', 'Nice! I’ll try it next time']], go: 'fav' },
    bad: { b: [['そっか笑 そういう{日|ひ}もある', 'I see lol, it happens']], go: 'fav' },
    fav: { b: [['{日本|にほん}の{食|た}べ{物|もの}でなにが{一番|いちばん}{好|す}き？', 'What’s your favourite Japanese food?']], cap: 'x', o: [['すし', 'Sushi', 'fav2'], ['ラーメン', 'Ramen', 'fav2'], ['{食|た}べたことない…', 'Never had any…', 'never']], a: 'fav2' },
    fav2: { b: [['{x}わかる〜！{最高|さいこう}だよね', '{x}, same! It’s the best', 'わかる〜！{最高|さいこう}だよね', 'Same! It’s the best'], ['{私|わたし}はたこ{焼|や}き{派|は}笑', 'I’m team takoyaki lol']], go: 'end' },
    never: { b: [['えー！じゃあ{日本|にほん}{来|き}たら{絶対|ぜったい}{食|た}べてね', 'What! You have to try it when you come to Japan']], go: 'end' },
    end: { b: [['{話|はな}してたらお{腹|なか}すいた笑 なんか{食|た}べてくる〜', 'Talking about it made me hungry lol, off to eat']], end: true } } },
  { id: 'japan', t: '{日本|にほん}{旅行|りょこう}', en: 'Travelling to Japan', n: {
    start: { b: [['{日本|にほん}{来|き}たことある？', 'Have you been to Japan?']], y: 'yes', n: 'no', o: [['あるよ！', 'Yes!', 'yes'], ['まだない', 'Not yet', 'no']], a: 'no' },
    yes: { b: [['まじ？どこ{行|い}った？', 'Really? Where did you go?']], cap: 'x', o: [['{東京|とうきょう}', 'Tokyo', 'where'], ['{京都|きょうと}と{大阪|おおさか}', 'Kyoto and Osaka', 'where'], ['{北海道|ほっかいどう}', 'Hokkaido', 'where']], a: 'where' },
    where: { b: [['{x}いいじゃん！なにが{一番|いちばん}よかった？', '{x}, nice! What was the best part?', 'いいじゃん！なにが{一番|いちばん}よかった？', 'Nice! What was the best part?']], o: [['ごはん！', 'The food!', 'best'], ['{景色|けしき}がきれいだった', 'The views were beautiful', 'best'], ['みんな{優|やさ}しかった', 'Everyone was kind', 'best']], a: 'best' },
    best: { b: [['わかる〜！また{来|き}てね😊', 'I get that! Come again 😊']], go: 'end' },
    no: { b: [['そうなんだ！{行|い}ってみたいところある？', 'I see! Anywhere you want to go?']], cap: 'x', o: [['{東京|とうきょう}に{行|い}きたい', 'I want to go to Tokyo', 'plan'], ['{京都|きょうと}！', 'Kyoto!', 'plan'], ['{富士山|ふじさん}{見|み}たい', 'I want to see Mt Fuji', 'plan']], a: 'plan' },
    plan: { b: [['{x}いいね！', '{x}, nice!', 'いいね！', 'Nice!'], ['いつごろ{来|く}る{予定|よてい}？', 'When are you thinking of coming?']], o: [['{来年|らいねん}かな', 'Next year maybe', 'when'], ['お{金|かね}{貯|た}まったら笑', 'Once I’ve saved up lol', 'when'], ['まだわかんない', 'Don’t know yet', 'when']], a: 'when' },
    when: { b: [['{来|き}たら{連絡|れんらく}してね！おいしいお{店|みせ}{教|おし}える〜', 'Message me when you come! I’ll show you good places to eat']], go: 'end' },
    end: { b: [['{日本語|にほんご}{話|はな}せたら{旅行|りょこう}もっと{楽|たの}しくなるよ✨', 'Travel’s even more fun when you can speak Japanese ✨']], end: true } } },
  { id: 'gym', t: '{運動|うんどう}', en: 'Exercise', n: {
    start: { b: [['{最近|さいきん}{運動|うんどう}してる？', 'Been exercising lately?']], y: 'yes', n: 'no', o: [['ジム{行|い}ってる！', 'I go to the gym!', 'gym'], ['{走|はし}ってるよ', 'I run', 'run'], ['ぜんぜんしてない笑', 'Not at all lol', 'no']], a: 'yes' },
    yes: { b: [['えらい！なにしてるの？', 'Respect! What do you do?']], o: [['ジム{行|い}ってる', 'I go to the gym', 'gym'], ['{走|はし}ってる', 'I run', 'run']], a: 'gym' },
    gym: { b: [['ジムかっこいい！{週|しゅう}{何回|なんかい}{行|い}ってるの？', 'The gym, cool! How many times a week?']], o: [['{週|しゅう}{3回|さんかい}くらい', 'About 3 times a week', 'gym2'], ['ほぼ{毎日|まいにち}', 'Almost every day', 'gym2'], ['たまに笑', 'Sometimes lol', 'gym2']], a: 'gym2' },
    gym2: { b: [['すごっ！{私|わたし}も{行|い}かなきゃ…', 'Wow! I need to go too…'], ['{筋肉痛|きんにくつう}やばくない？笑', 'Isn’t the muscle soreness crazy? lol']], y: 'sore', n: 'nosore', o: [['やばい笑', 'It’s crazy lol', 'sore'], ['もう{慣|な}れた', 'I’m used to it', 'nosore']], a: 'sore' },
    sore: { b: [['だよね笑 がんばって💪', 'Right lol, keep it up 💪']], go: 'end' },
    nosore: { b: [['プロじゃん笑💪', 'You’re a pro lol 💪']], go: 'end' },
    run: { b: [['いいね！どのくらい{走|はし}るの？', 'Nice! How far do you run?']], o: [['5キロくらい', 'About 5 km', 'run2'], ['30{分|ぷん}くらい', 'About 30 minutes', 'run2'], ['{気分|きぶん}しだい笑', 'Depends on my mood lol', 'run2']], a: 'run2' },
    run2: { b: [['すごい！{私|わたし}1キロでもう{無理|むり}笑', 'Amazing! I’m done after 1 km lol']], go: 'end' },
    no: { b: [['わかる笑 {私|わたし}もぜんぜん…', 'Same lol, me neither…'], ['{今度|こんど}{一緒|いっしょ}に{散歩|さんぽ}でもしよ〜', 'Let’s at least go for a walk together sometime']], o: [['いいね！', 'Sounds good!', 'end'], ['{散歩|さんぽ}ならできる笑', 'A walk I can manage lol', 'end']], a: 'end' },
    end: { b: [['{体|からだ}{大事|だいじ}にしてこ〜✨', 'Let’s look after ourselves ✨']], end: true } } },
  { id: 'plans', t: '{遊|あそ}びの{約束|やくそく}', en: 'Making plans', n: {
    start: { b: [['ねえ、{今度|こんど}の{土曜日|どようび}ひま？', 'Hey, are you free this Saturday?']], y: 'free', n: 'busy', o: [['ひまだよ！', 'I’m free!', 'free'], ['ごめん、{予定|よてい}ある', 'Sorry, I’ve got plans', 'busy'], ['{夜|よる}ならいけるかも', 'Maybe in the evening', 'free']], a: 'free' },
    free: { b: [['やった！どっか{行|い}こうよ〜', 'Yay! Let’s go somewhere'], ['なにしたい？', 'What do you want to do?']], cap: 'x', o: [['カフェ{行|い}きたい', 'I want to go to a café', 'what'], ['カラオケ！', 'Karaoke!', 'what'], ['{買|か}い{物|もの}しよう', 'Let’s go shopping', 'what']], a: 'what' },
    busy: { b: [['そっか〜{残念|ざんねん}😢', 'Oh, that’s a shame 😢'], ['じゃあ{日曜日|にちようび}は？', 'What about Sunday then?']], y: 'free', n: 'later', o: [['{日曜日|にちようび}ならいいよ', 'Sunday works', 'free'], ['{日曜日|にちようび}もちょっと…', 'Sunday’s a bit…', 'later']], a: 'free' },
    later: { b: [['おけ！また{今度|こんど}にしよ〜', 'OK! Another time then']], go: 'end' },
    what: { b: [['{x}いいね！さんせい🙌', '{x}, nice! I’m in 🙌', 'いいね！さんせい🙌', 'Nice! I’m in 🙌'], ['{何時|なんじ}にする？', 'What time?']], o: [['1{時|じ}は？', 'How about 1?', 'time'], ['{午後|ごご}3{時|じ}くらい', 'Around 3pm', 'time'], ['{何時|なんじ}でもいいよ', 'Any time’s fine', 'time']], a: 'time' },
    time: { b: [['おけ！じゃあ{駅|えき}の{前|まえ}で{待|ま}ち{合|あ}わせね', 'OK! Let’s meet in front of the station'], ['{遅|おく}れないでよ〜笑', 'Don’t be late lol']], o: [['りょ！', 'Got it!', 'end'], ['{楽|たの}しみ！', 'Can’t wait!', 'end'], ['ゆいこそ笑', 'You too lol', 'end']], a: 'end' },
    end: { b: [['{楽|たの}しみにしてる〜😊', 'Looking forward to it 😊']], end: true } } },
  { id: 'day', t: '{学校|がっこう}・{仕事|しごと}', en: 'School and work', n: {
    start: { b: [['{今日|きょう}{学校|がっこう}か{仕事|しごと}だった？', 'Did you have school or work today?']], o: [['{仕事|しごと}だった', 'I had work', 'work'], ['{学校|がっこう}だった', 'I had school', 'school'], ['{休|やす}みだった！', 'I had the day off!', 'off']], a: 'work' },
    work: { b: [['おつかれさま〜！{忙|いそが}しかった？', 'Good work today! Was it busy?']], y: 'busy', n: 'calm', o: [['めっちゃ{忙|いそが}しかった', 'Really busy', 'busy'], ['そうでもない', 'Not really', 'calm']], a: 'busy' },
    busy: { b: [['えー{大変|たいへん}だったね😭', 'Oh no, that sounds rough 😭'], ['{今日|きょう}はゆっくり{休|やす}んでね', 'Take it easy tonight']], go: 'end' },
    calm: { b: [['いいな〜{平和|へいわ}な{日|ひ}笑', 'Nice, a peaceful day lol']], go: 'end' },
    school: { b: [['なに{勉強|べんきょう}してるの？', 'What are you studying?']], cap: 'x', o: [['{英語|えいご}', 'English', 'study'], ['{数学|すうがく}', 'Maths', 'study'], ['{日本語|にほんご}だよ！', 'Japanese!', 'study']], a: 'study' },
    study: { b: [['{x}かぁ！{難|むずか}しくない？', '{x}, huh! Isn’t it hard?', 'そうなんだ！{難|むずか}しくない？', 'Oh really! Isn’t it hard?']], y: 'hard', n: 'easy', o: [['{難|むずか}しい…', 'It’s hard…', 'hard'], ['{楽|たの}しいよ', 'It’s fun', 'easy']], a: 'hard' },
    hard: { b: [['わかる…でもがんばってるのえらい👏', 'I get it… but you’re working hard, respect 👏']], go: 'end' },
    easy: { b: [['{楽|たの}しいのが{一番|いちばん}だね！', 'Having fun is what matters!']], go: 'end' },
    off: { b: [['いいな〜！なにしてたの？', 'Lucky! What did you do?']], o: [['ずっと{寝|ね}てた笑', 'Slept the whole time lol', 'offx'], ['{日本語|にほんご}{勉強|べんきょう}してた', 'Studied Japanese', 'offx'], ['{出|で}かけてた', 'Went out', 'offx']], a: 'offx' },
    offx: { b: [['いい{休|やす}みじゃん😊', 'Sounds like a good day off 😊']], go: 'end' },
    end: { b: [['{明日|あした}もがんばろうね〜', 'Let’s do our best tomorrow too']], end: true } } },
  { id: 'hobby', t: '{趣味|しゅみ}', en: 'Hobbies', n: {
    start: { b: [['{最近|さいきん}ハマってることある？', 'Into anything lately?']], cap: 'x', o: [['ゲーム！', 'Games!', 'hobby'], ['{音楽|おんがく}', 'Music', 'music'], ['{料理|りょうり}', 'Cooking', 'hobby']], a: 'hobby' },
    hobby: { b: [['{x}いいね！どれくらいハマってるの？笑', '{x}, nice! How into it are you? lol', 'いいね！どれくらいハマってるの？笑', 'Nice! How into it are you? lol']], o: [['{毎日|まいにち}やってる笑', 'Every day lol', 'hobby2'], ['たまにかな', 'Now and then', 'hobby2']], a: 'hobby2' },
    hobby2: { b: [['いいな〜{好|す}きなことあるのって{大事|だいじ}だよね', 'Nice, having something you love matters']], go: 'end' },
    music: { b: [['どんな{音楽|おんがく}{聞|き}くの？', 'What kind of music do you listen to?']], cap: 'x', o: [['J-POP', 'J-pop', 'music2'], ['ロック', 'Rock', 'music2'], ['いろいろ', 'All sorts', 'music2']], a: 'music2' },
    music2: { b: [['{x}いいね〜！おすすめあったら{教|おし}えて🎧', '{x}, nice! Send me recommendations 🎧', 'いいね〜！おすすめあったら{教|おし}えて🎧', 'Nice! Send me recommendations 🎧']], go: 'end' },
    end: { b: [['{話|はな}せて{楽|たの}しかった〜！またね👋', 'That was fun! See you 👋']], end: true } } }
];
const OFF = Object.assign({ topic: null, node: null, slots: {}, tips: 0 }, store.get('chatoff', {}));
const offSave = () => store.set('chatoff', OFF);

/* ---------- reading what they typed ---------- */
const OFF_NO = /(ううん|いいえ|いや(?!す)|ない(?!と)|ません|まだ|全然|ぜんぜん|だめ|ちがう|違う|むり|無理|\bno\b|\bnope\b)/i;
const OFF_YES = /(うん|はい|ええ|そう|ある|いる|した|行った|いった|もちろん|まあ|おう|いいよ|大丈夫|だいじょうぶ|好き|すき|\byes\b|\byeah\b|\byep\b)/i;
function offYesNo(t) { if (OFF_NO.test(t)) return 'n'; if (OFF_YES.test(t)) return 'y'; return ''; }
/** the thing they mention: the longest dictionary noun in their message, else a katakana word, else a kanji word */
function offThing(t) {
  const s = String(t).replace(/[。、！？!?…〜ー笑w\s]+$/g, '');
  let best = '';
  for (const x of V) { if (x.w.length < 2 || x.w.length <= best.length || !s.includes(x.w)) continue; if (!['noun', 'other', 'expression'].includes(x.pos) && x.lvl !== 'ANKI') continue; if (/^(ある|いる|する|なる|これ|それ|あれ|ここ|そこ|今日|昨日|明日|週末|最近|毎日|一緒|友達)$/.test(x.w)) continue; best = x.w; }
  if (best) return best;
  const k = s.match(/[ァ-ヶー]{2,}/g);
  if (!k && s.length <= 6 && /^[ぁ-んァ-ヶー一-龯々]+$/.test(s) && !offYesNo(s)) return s;   // a short answer like すし is the thing itself
  if (k) return k.sort((a, b) => b.length - a.length)[0];
  const h = s.match(/[一-龯々]{2,}/g); if (h) return h[0];
  return '';
}
function offName(t) {
  let s = String(t).replace(/(はじめまして|よろしく(お願いします|ね|〜|!|！)*|です|だよ|だ$|っていいます|と申します|といいます|って呼んで|って言います|。|、|！|!)/g, ' ').replace(/^(私|わたし|僕|ぼく|俺|おれ|名前|なまえ)(は|の名前は)?/, '').trim();
  s = s.split(/\s+/)[0] || '';
  return s && s.length <= 12 ? s : '';
}
/** pick the suggested reply they meant, if their message matches one */
function offMatchOpt(t, opts) {
  const p = plain(t).replace(/[。、！？!?…〜笑w\s]/g, '');
  let best = null, bs = 0;
  for (const o of opts || []) {
    const q = plain(o[0]).replace(/[。、！？!?…〜笑w\s]/g, ''); if (!q) continue;
    if (p.includes(q) || q.includes(p) && p.length >= 2) return o;
    const a = new Set(p), shared = [...q].filter(c => a.has(c)).length / q.length;
    if (shared > bs) { bs = shared; best = o; }
  }
  return bs >= 0.7 ? best : null;
}

/* ---------- friendly corrections (the textbook → chat version) ---------- */
const GODAN_RU = new Set(['帰る', '入る', '走る', '知る', '切る', '要る', '減る', '喋る', '蹴る', '滑る', '握る', '参る', '限る', '焦る', '混じる', 'かえる', 'はいる', 'はしる', 'しる', 'きる', 'いる']);
function chatVerbClass(x) {
  const tags = (x.senses || []).flatMap(s => s.p || []);
  const t = tags.find(g => /^v(1|5|k|s|z)/.test(g));
  if (t) return t.startsWith('v1') ? 'v1' : t === 'vk' ? 'vk' : /^vs/.test(t) ? 'vs' : t;
  if (x.w === 'する') return 'vs'; if (x.w === '来る' || x.w === 'くる') return 'vk';
  if (/[えけげせぜてでねへべぺめれいきぎしじちぢにひびぴみり]る$/.test(x.r) && !GODAN_RU.has(x.w)) return 'v1';
  return 'v5' + ({ う: 'u', く: 'k', ぐ: 'g', す: 's', つ: 't', ぬ: 'n', ぶ: 'b', む: 'm', る: 'r' }[x.w.slice(-1)] || 'r');
}
const ROWI = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' }, ROWA = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
const TA = { う: 'った', つ: 'った', る: 'った', む: 'んだ', ぶ: 'んだ', ぬ: 'んだ', く: 'いた', ぐ: 'いだ', す: 'した' };
let MASU = null;
function masuIndex() {
  if (MASU) return MASU; MASU = new Map();
  for (const x of V) {
    if (x.pos !== 'verb' || !/[うくぐすつぬぶむる]$/.test(x.w)) continue;
    const c = chatVerbClass(x), base = x.w.slice(0, -1), last = x.w.slice(-1);
    let forms;
    if (c === 'vs' || /する$/.test(x.w)) { const b = x.w.replace(/する$/, ''); forms = { stem: b + 'し', ta: b + 'した', nai: b + 'しない', nakatta: b + 'しなかった' }; }
    else if (c === 'vk' || /^(来る|くる)$/.test(x.w)) { const k = x.w === 'くる' ? '' : '来'; forms = { stem: k ? '来' : 'き', ta: k ? '来た' : 'きた', nai: k ? '来ない' : 'こない', nakatta: k ? '来なかった' : 'こなかった' }; }
    else if (c === 'v1') forms = { stem: base, ta: base + 'た', nai: base + 'ない', nakatta: base + 'なかった' };
    else { const ta = c === 'v5k-s' || /^(行く|いく)$/.test(x.w) ? base + 'った' : base + TA[last]; forms = { stem: base + ROWI[last], ta, nai: x.w === 'ある' ? 'ない' : base + ROWA[last] + 'ない', nakatta: x.w === 'ある' ? 'なかった' : base + ROWA[last] + 'なかった' }; }
    forms.dict = x.w;
    if (!MASU.has(forms.stem)) MASU.set(forms.stem, forms);
  }
  return MASU;
}
/** their message in casual chat style, or null if it already is */
function offCasual(t) {
  const m = /^(.*?)(ませんでした|ました|ません|ましょう|ます|でした|です)(か)?([。！？!?…〜w笑]*)$/.exec(String(t).trim());
  if (!m) return null;
  let [, before, end, ka, punct] = m, out = null;
  if (/^(です|でした)$/.test(end)) {
    const b = before.replace(/(じゃない|ではない|じゃありません)$/, 'じゃない');
    if (end === 'でした') out = /(かった|くなかった)$/.test(b) ? b : b + 'だった';
    else {   // 好きです → 好き, おいしいです → おいしい, 学生です → 学生だよ
      let w = null; for (const x of V) if (b.endsWith(x.w) && (!w || x.w.length > w.w.length)) w = x;
      out = /(い|ない|たい)$/.test(b) || (w && w.pos === 'na-adj') || /(好き|嫌い|上手|下手|大丈夫|元気|暇|ひま|きれい|好き)$/.test(b) ? b : b + 'だよ';
    }
  } else {
    const idx = masuIndex(); let hit = null;
    for (let L = Math.min(8, before.length); L >= 1 && !hit; L--) { const f = idx.get(before.slice(-L)); if (f) hit = [L, f]; }
    if (!hit) return { better: '', note: 'Friends usually drop です/ます in chats: use the plain form (行きます → 行く, 行きました → 行った).' };
    const [L, f] = hit, head = before.slice(0, -L);
    out = head + (end === 'ます' ? f.dict : end === 'ました' ? f.ta : end === 'ません' ? f.nai : end === 'ませんでした' ? f.nakatta : f.stem + 'よう');
    if (end === 'ましょう') out = head + (f.dict.endsWith('る') && chatVerbClass({ w: f.dict, r: f.dict, senses: [] }) === 'v1' ? f.dict.slice(0, -1) + 'よう' : f.dict.slice(0, -1) + ({ う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ' }[f.dict.slice(-1)] || 'ろ') + 'う');
  }
  const q = ka || /[？?]/.test(punct);
  return { better: out + (q ? '？' : punct.replace(/。$/, '') || ''), note: ka ? 'With friends, drop です/ます and the question か: just raise the tone with ？.' : 'With friends, drop です/ます: plain forms sound natural in chats.' };
}

/* ---------- running a conversation ---------- */
const offTopic = id => OFF_TOPICS.find(t => t.id === id);
function offLine(l) {
  const x = OFF.slots.x, name = OFF.slots.name;
  let jp = l[0], en = l[1];
  if ((jp.includes('{x}') && !x) || (jp.includes('{name}') && !name)) { jp = l[2] || jp.replace(/\{x\}|\{name\}/g, ''); en = l[3] || en; }
  const fill = s => s.replace(/\{x\}/g, x || '').replace(/\{name\}/g, name || '');
  return { j: fill(jp), e: fill(en) };
}
function offBot(lines) {
  const ms = lines.map(offLine);
  ms.forEach((m, k) => setTimeout(() => {
    CHAT.msgs.push({ me: 0, reply: plain(m.j), furi: m.j, en: m.e, words: offWords(m.j), off: 1, at: Date.now() });
    if (k === ms.length - 1) CHAT.busy = false;
    chatSave(); if (S.view === 'chat') { render(); chatScroll(); }
  }, 650 + k * 750));
  CHAT.busy = true;
}
/** up to two words in her line you don't know yet, to save */
function offWords(j) {
  const p = plain(j), out = [];
  for (const x of V) { if (out.length >= 1) break; if (x.w.length < 2 || !hanOf(x.w).length || !p.includes(x.w) || status(x.id) === 'known' || !x.m) continue; if (out.some(o => o.w.includes(x.w) || x.w.includes(o.w))) continue; out.push({ w: x.w, r: x.r, m: String(x.m).split(/[;,]/)[0] }); }
  return out;
}
function offEnter(id) {
  const t = offTopic(id) || OFF_TOPICS[0], node = t.n[id === OFF.topic && OFF.node ? OFF.node : 'start'];
  OFF.topic = t.id; OFF.node = 'start'; OFF.slots = { name: OFF.slots.name };
  offSave(); offBot(t.n.start.b);
}
function offGo(key) {
  const t = offTopic(OFF.topic); if (!t) return;
  let node = t.n[key]; if (!node) return;
  OFF.node = key; let lines = [...node.b];
  while (node.go) { node = t.n[node.go]; OFF.node = Object.keys(t.n).find(k => t.n[k] === node); lines = lines.concat(node.b); }
  if (node.end) OFF.done = Object.assign(OFF.done || {}, { [t.id]: 1 });
  offSave(); offBot(lines);
}
function offReply(text) {
  const t = offTopic(OFF.topic); const node = t && t.n[OFF.node];
  CHAT.msgs.push({ me: 1, t: text, at: Date.now() });
  const me = CHAT.msgs[CHAT.msgs.length - 1];
  // their message: casual-style tip, romaji / English nudges
  const fix = exYuiTip(text) || offCasual(text);
  if (fix && (fix.better || OFF.tips < 3)) { me.fix = fix; OFF.tips++; }
  else if (/^[\x00-\x7F\s]+$/.test(text) && /[a-z]{3,}/i.test(text)) me.fix = { better: '', note: /^(hi|hello|hey|yes|no|ok)\b/i.test(text) ? 'Try it in Japanese! Tap A next to the box to type in romaji and get kana.' : 'Try writing it in Japanese, or tap one of the suggested replies.' };
  chatSave();
  if (!node || node.end) { render(); chatScroll(); offBot([['{話|はな}そ〜！{下|した}から{話題|わだい}{選|えら}んでね😊', 'Let’s chat! Pick a topic below 😊']]); return; }
  if (!/[\u3040-\u30ff\u3400-\u9fff]/.test(text)) {   // no Japanese at all: she nudges and waits on the same question
    render(); chatScroll(); offBot([['{日本語|にほんご}でいいよ〜笑 {下|した}のから{選|えら}んでもOK！', 'Japanese is fine lol, you can pick one below too!']]); return;
  }
  if (node.cap === 'name') { const n = offName(text); if (n) OFF.slots.name = n; }
  if (node.cap === 'x') OFF.slots.x = offThing(text) || '';
  const o = offMatchOpt(text, node.o), yn = offYesNo(text);
  let next = o ? o[2] : yn === 'y' && node.y ? node.y : yn === 'n' && node.n ? node.n : node.a || (node.o && node.o[0] && node.o[0][2]);
  if (o && node.cap === 'x' && !OFF.slots.x) OFF.slots.x = '';
  render(); chatScroll();
  if (next) offGo(next);
}


/* more everyday topics for Free chat (same format as OFF_TOPICS) */
OFF_TOPICS.push(
  { id: 'weather', t: '{天気|てんき}', en: 'The weather', n: {
    start: { b: [['{今日|きょう}めっちゃ{暑|あつ}くない？🥵', 'Isn’t it super hot today? 🥵']], y: 'hot', n: 'nothot', o: [['{暑|あつ}い！とけそう', 'So hot! I’m melting', 'hot'], ['こっちは{寒|さむ}いよ', 'It’s cold here', 'cold'], ['ちょうどいいかな', 'It’s just right', 'nice']], a: 'there' },
    hot: { b: [['だよね〜😭 エアコンないと{無理|むり}', 'Right? 😭 Can’t survive without AC'], ['{暑|あつ}い{日|ひ}なに{飲|の}む？', 'What do you drink on hot days?']], cap: 'x', o: [['アイスコーヒー', 'Iced coffee', 'drink'], ['{冷|つめ}たいお{茶|ちゃ}', 'Cold tea', 'drink'], ['{水|みず}ばっかり', 'Just water', 'drink']], a: 'drink' },
    drink: { b: [['{x}いいね！{私|わたし}は{麦茶|むぎちゃ}{派|は}', '{x}, nice! I’m team barley tea', 'いいね！{私|わたし}は{麦茶|むぎちゃ}{派|は}', 'Nice! I’m team barley tea'], ['{水分|すいぶん}とってね〜', 'Stay hydrated~']], go: 'end' },
    nothot: { b: [['え、そうなの？いいな〜', 'Oh really? Lucky'], ['そっちの{天気|てんき}どう？', 'How’s the weather there?']], cap: 'x', o: [['{雨|あめ}ふってる', 'It’s raining', 'rain'], ['{晴|は}れてるよ', 'It’s sunny', 'nice'], ['くもり', 'Cloudy', 'nice']], a: 'there' },
    there: { b: [['そっちの{天気|てんき}どう？', 'How’s the weather where you are?']], o: [['{雨|あめ}ふってる', 'It’s raining', 'rain'], ['{晴|は}れてるよ', 'It’s sunny', 'nice'], ['{寒|さむ}い〜', 'Cold~', 'cold']], a: 'nice' },
    cold: { b: [['{寒|さむ}いのも{大変|たいへん}だね🥶', 'Cold is tough too 🥶'], ['あったかくしてね！', 'Keep warm!']], go: 'end' },
    rain: { b: [['{雨|あめ}か〜☔ {傘|かさ}{持|も}ってる？', 'Rain, huh ☔ Got an umbrella?']], y: 'umb', n: 'noumb', o: [['{持|も}ってる！', 'I do!', 'umb'], ['{忘|わす}れた笑', 'Forgot it lol', 'noumb']], a: 'umb' },
    umb: { b: [['えらい！{雨|あめ}の{日|ひ}は{家|いえ}でゴロゴロしたいよね', 'Good! On rainy days you just want to stay home, right?']], go: 'end' },
    noumb: { b: [['あらら笑 コンビニで{買|か}っちゃお', 'Oops lol, just buy one at a konbini']], go: 'end' },
    nice: { b: [['いいね〜{気持|きも}ちいい{日|ひ}じゃん☀️', 'Nice, sounds like a lovely day ☀️'], ['{散歩|さんぽ}{日和|びより}だね', 'Perfect weather for a walk']], go: 'end' },
    end: { b: [['{天気|てんき}いいと{気分|きぶん}も{上|あ}がるよね〜', 'Good weather lifts your mood, doesn’t it']], end: true } } },
  { id: 'morning', t: '{朝|あさ}・{眠|ねむ}い', en: 'Mornings and sleep', n: {
    start: { b: [['おはよ〜☀️', 'Morning ☀️'], ['ちゃんと{寝|ね}れた？', 'Did you sleep okay?']], y: 'slept', n: 'tired', o: [['よく{寝|ね}れた！', 'Slept well!', 'slept'], ['{眠|ねむ}い…', 'I’m sleepy…', 'tired'], ['{全然|ぜんぜん}{寝|ね}てない', 'Barely slept', 'tired']], a: 'slept' },
    slept: { b: [['いいな〜！{何時|なんじ}に{起|お}きたの？', 'Lucky! What time did you get up?']], o: [['6{時|じ}', '6', 'early'], ['8{時|じ}くらい', 'Around 8', 'mid'], ['お{昼|ひる}{前|まえ}笑', 'Just before noon lol', 'late']], a: 'mid' },
    early: { b: [['はやっ！えらすぎ👏', 'So early! Impressive 👏']], go: 'breakfast' },
    mid: { b: [['ちょうどいいね！', 'Just right!']], go: 'breakfast' },
    late: { b: [['{休|やす}みの{日|ひ}あるある笑', 'Classic day off lol']], go: 'breakfast' },
    tired: { b: [['えー{大丈夫|だいじょうぶ}？{昨日|きのう}{何時|なんじ}に{寝|ね}たの？', 'Oh no, are you OK? What time did you go to bed?']], o: [['2{時|じ}くらい…', 'Around 2…', 'late2'], ['ずっとスマホ{見|み}てた笑', 'I was on my phone the whole time lol', 'phone']], a: 'late2' },
    late2: { b: [['それは{眠|ねむ}いわ笑 {今日|きょう}は{早|はや}く{寝|ね}よ', 'No wonder you’re sleepy lol, go to bed early tonight']], go: 'breakfast' },
    phone: { b: [['わかる〜{気|き}づいたら{朝|あさ}なんだよね笑', 'Same, before you know it it’s morning lol']], go: 'breakfast' },
    breakfast: { b: [['{朝|あさ}ごはん{食|た}べた？', 'Did you have breakfast?']], y: 'ate', n: 'skip', o: [['{食|た}べた！', 'Yep!', 'ate'], ['コーヒーだけ', 'Just coffee', 'skip'], ['{食|た}べてない', 'Didn’t eat', 'skip']], a: 'ate' },
    ate: { b: [['えらい！{朝|あさ}ごはん{大事|だいじ}だよね', 'Good! Breakfast is important']], go: 'end' },
    skip: { b: [['わかる、{朝|あさ}は{時間|じかん}ないよね〜', 'I get it, there’s no time in the morning']], go: 'end' },
    end: { b: [['{今日|きょう}も{一日|いちにち}がんばろ〜💪', 'Let’s make it a good day 💪']], end: true } } },
  { id: 'family', t: '{家族|かぞく}', en: 'Family', n: {
    start: { b: [['そういえば{兄弟|きょうだい}いる？', 'By the way, do you have any brothers or sisters?']], y: 'yes', n: 'only', o: [['{兄|あに}がいる', 'I have an older brother', 'older'], ['{妹|いもうと}がいるよ', 'I have a younger sister', 'younger'], ['ひとりっこ', 'I’m an only child', 'only']], a: 'yes' },
    yes: { b: [['いいな〜！{上|うえ}？{下|した}？', 'Nice! Older or younger?']], o: [['{上|うえ}だよ', 'Older', 'older'], ['{下|した}！', 'Younger!', 'younger']], a: 'older' },
    older: { b: [['お{兄|にい}ちゃんかお{姉|ねえ}ちゃんいるの{羨|うらや}ましい〜', 'I’m jealous you have an older sibling'], ['{仲|なか}いい？', 'Do you get on?']], y: 'close', n: 'notclose', o: [['{仲|なか}いいよ！', 'We get on well!', 'close'], ['まあまあかな笑', 'So-so lol', 'notclose']], a: 'close' },
    younger: { b: [['{下|した}の{子|こ}かわいいよね〜', 'Younger siblings are cute, right?'], ['{仲|なか}いい？', 'Do you get on?']], y: 'close', n: 'notclose', o: [['{仲|なか}いいよ！', 'We get on well!', 'close'], ['よくケンカする笑', 'We fight a lot lol', 'notclose']], a: 'close' },
    only: { b: [['そうなんだ！{私|わたし}も{一人|ひとり}っ{子|こ}だよ〜', 'Oh really! I’m an only child too'], ['{自由|じゆう}でいいよね笑', 'It’s nice and free lol']], go: 'live' },
    close: { b: [['いいね〜{素敵|すてき}', 'Aw, that’s lovely']], go: 'live' },
    notclose: { b: [['{兄弟|きょうだい}ってそんなもんだよね笑', 'That’s siblings for you lol']], go: 'live' },
    live: { b: [['{今|いま}{家族|かぞく}と{一緒|いっしょ}に{住|す}んでるの？', 'Do you live with your family now?']], y: 'together', n: 'alone', o: [['うん、{一緒|いっしょ}', 'Yeah, together', 'together'], ['{一人暮|ひとりぐ}らし', 'I live alone', 'alone']], a: 'together' },
    together: { b: [['にぎやかでいいね😊', 'Lively, that’s nice 😊']], go: 'end' },
    alone: { b: [['{一人暮|ひとりぐ}らしか〜{自由|じゆう}だけど{料理|りょうり}{大変|たいへん}じゃない？', 'Living alone, huh. Free, but isn’t cooking a pain?']], go: 'end' },
    end: { b: [['{家族|かぞく}{大事|だいじ}にしよ〜😊', 'Family’s important 😊']], end: true } } },
  { id: 'pets', t: 'ペット', en: 'Pets', n: {
    start: { b: [['ねえ、ペット{飼|か}ってる？🐶', 'Hey, do you have a pet? 🐶']], y: 'yes', n: 'no', o: [['{犬|いぬ}{飼|か}ってる！', 'I have a dog!', 'dog'], ['{猫|ねこ}がいるよ', 'I have a cat', 'cat'], ['{飼|か}ってない', 'No pets', 'no']], a: 'yes' },
    yes: { b: [['いいな〜！なに{飼|か}ってるの？', 'Lucky! What kind?']], o: [['{犬|いぬ}', 'A dog', 'dog'], ['{猫|ねこ}', 'A cat', 'cat']], a: 'dog' },
    dog: { b: [['わんちゃん！かわいい🥺', 'A doggy! So cute 🥺'], ['{名前|なまえ}なんていうの？', 'What’s its name?']], cap: 'x', a: 'name', o: [['ポチ笑', 'Pochi lol', 'name'], ['ないしょ笑', 'It’s a secret lol', 'name']] },
    cat: { b: [['ねこちゃん！かわいい🥺', 'A kitty! So cute 🥺'], ['{名前|なまえ}なんていうの？', 'What’s its name?']], cap: 'x', a: 'name', o: [['タマ笑', 'Tama lol', 'name'], ['ないしょ笑', 'It’s a secret lol', 'name']] },
    name: { b: [['{x}ちゃん！かわいい{名前|なまえ}〜', '{x}! What a cute name', 'かわいい〜！', 'So cute!'], ['{今度|こんど}{写真|しゃしん}{見|み}せて📸', 'Show me a photo next time 📸']], o: [['いいよ！', 'Sure!', 'end'], ['{写真|しゃしん}いっぱいある笑', 'I have loads of photos lol', 'end']], a: 'end' },
    no: { b: [['そっか〜{飼|か}うならなにがいい？', 'I see. If you could have one, what would it be?']], cap: 'x', o: [['{犬|いぬ}がいい！', 'A dog!', 'want'], ['{猫|ねこ}かな', 'A cat, I think', 'want'], ['ハムスター', 'A hamster', 'want']], a: 'want' },
    want: { b: [['{x}いいね〜！{私|わたし}は{猫|ねこ}{派|は}🐱', '{x}, nice! I’m a cat person 🐱', 'いいね〜！{私|わたし}は{猫|ねこ}{派|は}🐱', 'Nice! I’m a cat person 🐱']], go: 'end' },
    end: { b: [['{動物|どうぶつ}って{癒|い}やされるよね〜', 'Animals are so soothing']], end: true } } },
  { id: 'shopping', t: '{買|か}い{物|もの}', en: 'Shopping', n: {
    start: { b: [['{最近|さいきん}なんか{買|か}った？🛍️', 'Bought anything lately? 🛍️']], cap: 'x', o: [['{服|ふく}{買|か}った！', 'Bought clothes!', 'clothes'], ['{新|あたら}しいスマホ', 'A new phone', 'thing'], ['なにも{買|か}ってない', 'Nothing', 'none']], n: 'none', a: 'thing' },
    clothes: { b: [['いいね！どんなの？', 'Nice! What kind?']], o: [['{白|しろ}いシャツ', 'A white shirt', 'clothes2'], ['{黒|くろ}いジャケット', 'A black jacket', 'clothes2'], ['{靴|くつ}も{買|か}った', 'Shoes too', 'clothes2']], a: 'clothes2' },
    clothes2: { b: [['おしゃれ〜！{今度|こんど}{着|き}てるとこ{見|み}せて笑', 'Stylish! Show me you wearing it next time lol']], go: 'where' },
    thing: { b: [['{x}いいな〜！{高|たか}かった？', '{x}, nice! Was it expensive?', 'いいな〜！{高|たか}かった？', 'Nice! Was it expensive?']], y: 'pricey', n: 'cheap', o: [['ちょっと{高|たか}かった', 'A bit pricey', 'pricey'], ['セールで{安|やす}かった！', 'Cheap in a sale!', 'cheap']], a: 'pricey' },
    pricey: { b: [['でもいいもの{買|か}うと{気分|きぶん}あがるよね', 'But buying something good feels great']], go: 'where' },
    cheap: { b: [['セール{最高|さいこう}！ラッキーじゃん', 'Sales are the best! Lucky you']], go: 'where' },
    none: { b: [['{節約|せつやく}えらい笑', 'Saving money, respect lol'], ['{欲|ほ}しいものある？', 'Anything you want?']], cap: 'x', o: [['{新|あたら}しいイヤホン', 'New earphones', 'wish'], ['{旅行|りょこう}したい', 'I want to travel', 'wish'], ['{特|とく}にない', 'Not really', 'end']], a: 'wish' },
    wish: { b: [['{x}いいね〜！{買|か}えるといいね', '{x}, nice! Hope you get it', 'いいね〜！{買|か}えるといいね', 'Nice! Hope you get it']], go: 'end' },
    where: { b: [['ネットで{買|か}う{派|は}？お{店|みせ}{派|は}？', 'Team online or team shops?']], o: [['ネット{派|は}', 'Online', 'end'], ['お{店|みせ}で{見|み}たい', 'I like to see things in the shop', 'end']], a: 'end' },
    end: { b: [['{私|わたし}も{今度|こんど}{買|か}い{物|もの}{行|い}きたいな〜', 'I want to go shopping soon too']], end: true } } },
  { id: 'drama', t: 'ドラマ・{映画|えいが}', en: 'Shows and films', n: {
    start: { b: [['{最近|さいきん}なんか{面白|おもしろ}いドラマ{見|み}た？', 'Seen any good shows lately?']], y: 'yes', n: 'no', o: [['{見|み}たよ！', 'Yes!', 'yes'], ['アニメばっかり', 'Just anime', 'anime'], ['{最近|さいきん}{見|み}てない', 'Haven’t watched anything lately', 'no']], a: 'yes' },
    yes: { b: [['なに{見|み}たの？', 'What did you watch?']], cap: 'x', o: [['{韓国|かんこく}ドラマ', 'A Korean drama', 'genre'], ['{日本|にほん}のドラマ', 'A Japanese drama', 'genre'], ['{海外|かいがい}の{映画|えいが}', 'A foreign film', 'genre']], a: 'genre' },
    genre: { b: [['{x}いいね！どんな{話|はなし}？', '{x}, nice! What’s it about?', 'いいね！どんな{話|はなし}？', 'Nice! What’s it about?']], o: [['{恋愛|れんあい}もの', 'A love story', 'story'], ['ミステリー', 'A mystery', 'story'], ['こわいやつ', 'A scary one', 'scary']], a: 'story' },
    story: { b: [['{気|き}になる〜！{今度|こんど}{見|み}てみる', 'Sounds interesting! I’ll check it out']], go: 'end' },
    scary: { b: [['こわいの{無理|むり}〜😱 {夜|よる}{寝|ね}れなくなる笑', 'I can’t do scary 😱 I wouldn’t sleep lol']], go: 'end' },
    anime: { b: [['アニメいいじゃん！どんなジャンルが{好|す}き？', 'Anime’s great! What genre do you like?']], o: [['バトルもの', 'Action', 'story'], ['{日常系|にちじょうけい}', 'Slice of life', 'story'], ['ラブコメ', 'Romcom', 'story']], a: 'story' },
    no: { b: [['{忙|いそが}しいとなかなか{見|み}れないよね〜', 'When you’re busy you can never find time']], go: 'end' },
    end: { b: [['おすすめあったらまた{教|おし}えて！', 'Tell me if you find something good!']], end: true } } },
  { id: 'games', t: 'ゲーム', en: 'Games', n: {
    start: { b: [['ゲームする？🎮', 'Do you play games? 🎮']], y: 'yes', n: 'no', o: [['する！', 'I do!', 'yes'], ['スマホのゲームだけ', 'Just phone games', 'phone'], ['あんまりしない', 'Not really', 'no']], a: 'yes' },
    yes: { b: [['なにやってるの？', 'What are you playing?']], cap: 'x', o: [['RPG', 'An RPG', 'play'], ['オンラインゲーム', 'An online game', 'play'], ['いろいろ', 'All sorts', 'play']], a: 'play' },
    play: { b: [['{x}いいね！{一日|いちにち}どのくらいやるの？笑', '{x}, nice! How long do you play a day? lol', 'いいね！{一日|いちにち}どのくらいやるの？笑', 'Nice! How long do you play a day? lol']], o: [['1{時間|じかん}くらい', 'About an hour', 'end'], ['{気|き}づいたら{朝|あさ}笑', 'Suddenly it’s morning lol', 'allnight'], ['{週末|しゅうまつ}だけ', 'Only at weekends', 'end']], a: 'end' },
    allnight: { b: [['わかる笑 あと{一回|いっかい}だけ…ってなるやつ', 'I know lol, the “just one more round” thing']], go: 'end' },
    phone: { b: [['スマホのゲームってついやっちゃうよね笑', 'Phone games are so easy to get hooked on lol']], go: 'end' },
    no: { b: [['そっか〜{私|わたし}もそんなにしないかも', 'I see, I don’t play much either']], go: 'end' },
    end: { b: [['{今度|こんど}{一緒|いっしょ}にやろ〜！', 'Let’s play together sometime!']], end: true } } },
  { id: 'birthday', t: '{誕生日|たんじょうび}', en: 'Birthdays', n: {
    start: { b: [['そういえば{誕生日|たんじょうび}いつ？🎂', 'By the way, when’s your birthday? 🎂']], cap: 'x', o: [['3{月|がつ}だよ', 'March', 'when'], ['もうすぐ！', 'Soon!', 'soon'], ['ないしょ笑', 'It’s a secret lol', 'secret']], a: 'when' },
    when: { b: [['おっけー{覚|おぼ}えとく！', 'OK, I’ll remember!'], ['{誕生日|たんじょうび}はいつもなにするの？', 'What do you usually do on your birthday?']], o: [['{家族|かぞく}とごはん', 'Dinner with family', 'party'], ['{友達|ともだち}とパーティー', 'A party with friends', 'party'], ['とくになにも笑', 'Nothing special lol', 'nothing']], a: 'party' },
    soon: { b: [['えっ、もうすぐ！？なにか{欲|ほ}しいものある？', 'What, soon?! Anything you want?']], cap: 'x', o: [['ケーキ！', 'Cake!', 'gift'], ['{新|あたら}しい{服|ふく}', 'New clothes', 'gift'], ['なんでもうれしい', 'I’d be happy with anything', 'gift']], a: 'gift' },
    gift: { b: [['{x}ね、{覚|おぼ}えとく笑', '{x}, got it lol', 'おっけー、{考|かんが}えとく笑', 'OK, I’ll think about it lol']], go: 'end' },
    secret: { b: [['えー{気|き}になる笑 {教|おし}えてよ〜', 'Aw, now I’m curious lol, tell me'], ['{誕生日|たんじょうび}はいつもなにするの？', 'What do you usually do on your birthday?']], o: [['{家族|かぞく}とごはん', 'Dinner with family', 'party'], ['{友達|ともだち}とパーティー', 'A party with friends', 'party'], ['とくになにも笑', 'Nothing special lol', 'nothing']], a: 'party' },
    party: { b: [['いいね〜{楽|たの}しそう🎉', 'Nice, sounds fun 🎉']], go: 'end' },
    nothing: { b: [['じゃあ{今年|ことし}は{私|わたし}がお{祝|いわ}いする！', 'Then this year I’ll celebrate you!']], go: 'end' },
    end: { b: [['{誕生日|たんじょうび}きたらおめでとう{言|い}うね😊', 'I’ll say happy birthday when it comes 😊']], end: true } } },
  { id: 'sick', t: '{体調|たいちょう}', en: 'Feeling unwell', n: {
    start: { b: [['{元気|げんき}？なんか{声|こえ}{疲|つか}れてない？笑', 'You OK? You sound tired lol'], ['{体調|たいちょう}どう？', 'How are you feeling?']], y: 'fine', n: 'bad', o: [['{元気|げんき}だよ！', 'I’m good!', 'fine'], ['ちょっと{風邪|かぜ}ひいた', 'I’ve caught a bit of a cold', 'cold'], ['{頭|あたま}{痛|いた}い…', 'My head hurts…', 'head']], a: 'fine' },
    fine: { b: [['よかった〜！{安心|あんしん}した', 'Phew, good to hear!']], go: 'end' },
    bad: { b: [['えー{大丈夫|だいじょうぶ}？どこか{悪|わる}いの？', 'Oh no, are you OK? What’s wrong?']], o: [['{風邪|かぜ}っぽい', 'Feels like a cold', 'cold'], ['{頭|あたま}が{痛|いた}い', 'Headache', 'head'], ['お{腹|なか}{痛|いた}い', 'Stomach ache', 'stomach']], a: 'cold' },
    cold: { b: [['{風邪|かぜ}か〜😷 {熱|ねつ}ある？', 'A cold 😷 Do you have a fever?']], y: 'fever', n: 'nofever', o: [['ちょっとある', 'A little', 'fever'], ['{熱|ねつ}はない', 'No fever', 'nofever']], a: 'nofever' },
    fever: { b: [['{無理|むり}しないで{今日|きょう}は{休|やす}んで！', 'Don’t push it, rest today!'], ['{病院|びょういん}{行|い}ったほうがいいかも', 'Maybe you should see a doctor']], go: 'end' },
    nofever: { b: [['ならよかった。あったかくして{寝|ね}てね', 'Good. Keep warm and get some sleep']], go: 'end' },
    head: { b: [['{頭痛|ずつう}つらいよね…{薬|くすり}{飲|の}んだ？', 'Headaches are the worst… did you take something?']], y: 'med', n: 'nomed', o: [['{飲|の}んだ', 'I did', 'med'], ['まだ', 'Not yet', 'nomed']], a: 'med' },
    stomach: { b: [['えー{心配|しんぱい}…{何|なに}か{変|へん}なもの{食|た}べた？', 'Oh no… did you eat something bad?']], o: [['{食|た}べすぎたかも笑', 'Maybe I ate too much lol', 'med'], ['わかんない', 'No idea', 'nomed']], a: 'med' },
    med: { b: [['ゆっくり{休|やす}んでね', 'Take it easy']], go: 'end' },
    nomed: { b: [['{無理|むり}しないでね、{水|みず}もちゃんと{飲|の}んで！', 'Don’t push yourself, and drink some water!']], go: 'end' },
    end: { b: [['お{大事|だいじ}にね🍀', 'Get well soon 🍀']], end: true } } },
  { id: 'exam', t: 'テスト・{勉強|べんきょう}', en: 'Tests and studying', n: {
    start: { b: [['ねえ、{最近|さいきん}テストとかある？📚', 'Hey, any tests coming up? 📚']], y: 'yes', n: 'no', o: [['{来週|らいしゅう}ある…', 'Next week…', 'soon'], ['JLPT{受|う}けるよ！', 'I’m taking the JLPT!', 'jlpt'], ['{特|とく}にない', 'Not really', 'no']], a: 'soon' },
    yes: { b: [['いつ？', 'When?']], o: [['{来週|らいしゅう}', 'Next week', 'soon'], ['{来月|らいげつ}', 'Next month', 'soon']], a: 'soon' },
    soon: { b: [['うわ〜がんばって！{勉強|べんきょう}してる？', 'Ah, good luck! Are you studying?']], y: 'study', n: 'nostudy', o: [['{毎日|まいにち}してる', 'Every day', 'study'], ['まだ{全然|ぜんぜん}…', 'Not at all yet…', 'nostudy']], a: 'study' },
    jlpt: { b: [['すごい！{何級|なんきゅう}{受|う}けるの？', 'Amazing! Which level?']], cap: 'x', o: [['N5', 'N5', 'level'], ['N4', 'N4', 'level'], ['N3', 'N3', 'level']], a: 'level' },
    level: { b: [['{x}かぁ！{絶対|ぜったい}{受|う}かるよ〜💪', '{x}! You’ll definitely pass 💪', '{絶対|ぜったい}{受|う}かるよ〜💪', 'You’ll definitely pass 💪'], ['{勉強|べんきょう}はどう？', 'How’s the studying going?']], o: [['{漢字|かんじ}が{難|むずか}しい', 'Kanji is hard', 'kanji'], ['{文法|ぶんぽう}がやばい笑', 'Grammar’s a nightmare lol', 'grammar'], ['{順調|じゅんちょう}だよ', 'It’s going well', 'study']], a: 'study' },
    kanji: { b: [['{漢字|かんじ}は{日本人|にほんじん}も{忘|わす}れるから{大丈夫|だいじょうぶ}笑', 'Even Japanese people forget kanji, you’re fine lol']], go: 'end' },
    grammar: { b: [['{文法|ぶんぽう}むずいよね〜でも{毎日|まいにち}ちょっとずつだよ！', 'Grammar’s tough, but a little every day!']], go: 'end' },
    study: { b: [['えらい！その{調子|ちょうし}👏', 'Great, keep it up 👏']], go: 'end' },
    nostudy: { b: [['まだ{間|ま}に{合|あ}う！{今日|きょう}から{一緒|いっしょ}にがんばろ', 'There’s still time! Let’s start today together']], go: 'end' },
    no: { b: [['いいな〜{自由|じゆう}だね笑', 'Lucky, you’re free lol']], go: 'end' },
    end: { b: [['{応援|おうえん}してる📣', 'I’m rooting for you 📣']], end: true } } },
  { id: 'baito', t: 'バイト', en: 'Part-time jobs', n: {
    start: { b: [['{今日|きょう}バイトだった〜疲れた😮‍💨', 'Had my part-time job today, so tired 😮‍💨'], ['バイトとかしてる？', 'Do you have a part-time job or anything?']], y: 'yes', n: 'no', o: [['してるよ！', 'I do!', 'yes'], ['{普通|ふつう}に{働|はたら}いてる', 'I work full-time', 'job'], ['してない', 'No', 'no']], a: 'yes' },
    yes: { b: [['なんのバイト？', 'What kind?']], cap: 'x', o: [['カフェ', 'At a café', 'what'], ['コンビニ', 'At a konbini', 'what'], ['{塾|じゅく}の{先生|せんせい}', 'Teaching at a cram school', 'what']], a: 'what' },
    what: { b: [['{x}いいね！{楽|たの}しい？', '{x}, nice! Is it fun?', 'いいね！{楽|たの}しい？', 'Nice! Is it fun?']], y: 'fun', n: 'hard', o: [['{楽|たの}しいよ', 'It’s fun', 'fun'], ['{大変|たいへん}…', 'It’s tough…', 'hard']], a: 'fun' },
    fun: { b: [['いいな〜{職場|しょくば}の{人|ひと}がいいと{楽|たの}しいよね', 'Nice, it’s fun when the people are good']], go: 'end' },
    hard: { b: [['わかる…{私|わたし}もお{客|きゃく}さん{多|おお}い{日|ひ}は{死|し}ぬ笑', 'I know… on busy days I’m dead lol']], go: 'end' },
    job: { b: [['{社会人|しゃかいじん}だ！おつかれさまです笑', 'A working adult! Respect lol'], ['{仕事|しごと}{忙|いそが}しい？', 'Is work busy?']], y: 'hard', n: 'fun', o: [['{忙|いそが}しい…', 'Busy…', 'hard'], ['そうでもない', 'Not really', 'fun']], a: 'hard' },
    no: { b: [['そうなんだ！{勉強|べんきょう}に{集中|しゅうちゅう}できていいね', 'I see! Good, you can focus on studying']], go: 'end' },
    end: { b: [['お{互|たが}いがんばろ〜💪', 'Let’s both hang in there 💪']], end: true } } },
  { id: 'cooking', t: '{料理|りょうり}', en: 'Cooking', n: {
    start: { b: [['{料理|りょうり}する？🍳', 'Do you cook? 🍳']], y: 'yes', n: 'no', o: [['よくする！', 'Often!', 'yes'], ['たまに', 'Sometimes', 'yes'], ['{全然|ぜんぜん}しない笑', 'Never lol', 'no']], a: 'yes' },
    yes: { b: [['すごい！{得意|とくい}な{料理|りょうり}なに？', 'Nice! What’s your best dish?']], cap: 'x', o: [['カレー', 'Curry', 'dish'], ['パスタ', 'Pasta', 'dish'], ['{卵焼|たまごや}き', 'Rolled omelette', 'dish']], a: 'dish' },
    dish: { b: [['{x}おいしそう〜！{今度|こんど}{作|つく}ってよ笑', '{x} sounds delicious! Make me some next time lol', 'おいしそう〜！{今度|こんど}{作|つく}ってよ笑', 'Sounds delicious! Make me some next time lol']], o: [['いいよ！', 'Sure!', 'end'], ['{自信|じしん}ない笑', 'Not confident lol', 'end']], a: 'end' },
    no: { b: [['わかる笑 {外食|がいしょく}かコンビニ{派|は}？', 'Same lol. Team eating out or team konbini?']], o: [['コンビニ{派|は}', 'Konbini', 'konbini'], ['{外食|がいしょく}が{多|おお}い', 'I eat out a lot', 'out']], a: 'konbini' },
    konbini: { b: [['コンビニ{最強|さいきょう}だよね笑 おにぎりなに{派|は}？', 'Konbini are the best lol. Which onigiri?']], o: [['ツナマヨ', 'Tuna mayo', 'end'], ['{鮭|さけ}', 'Salmon', 'end'], ['{梅|うめ}', 'Pickled plum', 'end']], a: 'end' },
    out: { b: [['いいな〜お{金|かね}かかるけど{楽|らく}だよね', 'Nice, costs money but it’s easy']], go: 'end' },
    end: { b: [['お{腹|なか}すいてきた笑', 'Now I’m hungry lol']], end: true } } },
  { id: 'holiday', t: '{休|やす}み・{連休|れんきゅう}', en: 'Days off and holidays', n: {
    start: { b: [['{次|つぎ}の{連休|れんきゅう}なにするの？', 'What are you doing over the next long weekend?']], cap: 'x', o: [['{旅行|りょこう}に{行|い}く！', 'Going on a trip!', 'trip'], ['{実家|じっか}に{帰|かえ}る', 'Going back to my parents’ place', 'home'], ['{家|いえ}でゆっくりする', 'Relaxing at home', 'relax']], a: 'relax' },
    trip: { b: [['いいな〜！どこ{行|い}くの？', 'Lucky! Where to?']], cap: 'x', o: [['{海|うみ}', 'The beach', 'trip2'], ['{山|やま}', 'The mountains', 'trip2'], ['{海外|かいがい}！', 'Abroad!', 'trip2']], a: 'trip2' },
    trip2: { b: [['{x}いいね〜！お{土産|みやげ}よろしく笑', '{x}, nice! Bring me a souvenir lol', 'いいね〜！お{土産|みやげ}よろしく笑', 'Nice! Bring me a souvenir lol']], o: [['まかせて！', 'Leave it to me!', 'end'], ['{考|かんが}えとく笑', 'I’ll think about it lol', 'end']], a: 'end' },
    home: { b: [['{家族|かぞく}に{会|あ}えるのいいね😊', 'Nice that you get to see your family 😊']], go: 'end' },
    relax: { b: [['それが{一番|いちばん}{最高|さいこう}だよ笑', 'That’s honestly the best lol']], go: 'end' },
    end: { b: [['{休|やす}み{楽|たの}しんでね〜✨', 'Enjoy your time off ✨']], end: true } } },
  { id: 'season', t: '{季節|きせつ}', en: 'Seasons', n: {
    start: { b: [['{季節|きせつ}でいつが{一番|いちばん}{好|す}き？', 'Which season do you like best?']], o: [['{春|はる}！', 'Spring!', 'spring'], ['{夏|なつ}', 'Summer', 'summer'], ['{秋|あき}', 'Autumn', 'autumn'], ['{冬|ふゆ}', 'Winter', 'winter']], a: 'spring' },
    spring: { b: [['{春|はる}いいよね🌸 {日本|にほん}だとお{花見|はなみ}するよ', 'Spring’s lovely 🌸 In Japan we do hanami'], ['お{花見|はなみ}したことある？', 'Ever done hanami?']], y: 'did', n: 'didnt', o: [['ある！', 'Yes!', 'did'], ['ない、してみたい', 'No, I’d love to', 'didnt']], a: 'didnt' },
    summer: { b: [['{夏|なつ}といえば{花火|はなび}とお{祭|まつ}り🎆', 'Summer means fireworks and festivals 🎆'], ['{浴衣|ゆかた}{着|き}てみたくない？', 'Wouldn’t you love to wear a yukata?']], y: 'did', n: 'didnt', o: [['{着|き}てみたい！', 'I’d love to!', 'didnt'], ['{着|き}たことある', 'I have before', 'did']], a: 'didnt' },
    autumn: { b: [['わかる〜{秋|あき}はごはんがおいしい笑🍠', 'Same, food is so good in autumn lol 🍠'], ['{紅葉|こうよう}{見|み}たことある？', 'Ever seen the autumn leaves?']], y: 'did', n: 'didnt', o: [['ある！きれいだった', 'Yes! It was beautiful', 'did'], ['ない', 'No', 'didnt']], a: 'didnt' },
    winter: { b: [['{冬|ふゆ}{派|は}めずらしい！{雪|ゆき}{好|す}き？⛄', 'Team winter, that’s rare! Do you like snow? ⛄']], y: 'did', n: 'didnt', o: [['{好|す}き！', 'I love it!', 'did'], ['{寒|さむ}いのは{苦手|にがて}笑', 'I’m not great with cold lol', 'didnt']], a: 'did' },
    did: { b: [['いいね〜！{楽|たの}しいよね', 'Nice! It’s fun, right?']], go: 'end' },
    didnt: { b: [['{日本|にほん}{来|き}たら{一緒|いっしょ}にしよ！', 'Let’s do it together when you come to Japan!']], go: 'end' },
    end: { b: [['{季節|きせつ}ごとに{楽|たの}しみがあるのいいよね', 'It’s nice that every season has something to look forward to']], end: true } } },
  { id: 'commute', t: '{電車|でんしゃ}・{通勤|つうきん}', en: 'Getting around', n: {
    start: { b: [['{学校|がっこう}とか{仕事|しごと}まで{何|なに}で{行|い}ってるの？', 'How do you get to school or work?']], o: [['{電車|でんしゃ}', 'By train', 'train'], ['{車|くるま}', 'By car', 'car'], ['{歩|ある}いて', 'On foot', 'walk']], a: 'train' },
    train: { b: [['{電車|でんしゃ}か〜！{混|こ}んでる？', 'The train! Is it crowded?']], y: 'packed', n: 'empty', o: [['めっちゃ{混|こ}んでる😭', 'Super crowded 😭', 'packed'], ['{座|すわ}れるよ', 'I can get a seat', 'empty']], a: 'packed' },
    packed: { b: [['わかる、{東京|とうきょう}の{朝|あさ}の{電車|でんしゃ}{地獄|じごく}だよ笑', 'I know, Tokyo trains in the morning are hell lol']], go: 'time' },
    empty: { b: [['いいな〜{座|すわ}れるの{最高|さいこう}', 'Lucky, getting a seat is the best']], go: 'time' },
    car: { b: [['{車|くるま}いいね！{運転|うんてん}{好|す}き？', 'A car, nice! Do you like driving?']], y: 'time', n: 'time', o: [['{好|す}き！', 'I do!', 'time'], ['{渋滞|じゅうたい}がいや笑', 'I hate the traffic lol', 'time']], a: 'time' },
    walk: { b: [['{近|ちか}いのいいな〜！{健康的|けんこうてき}じゃん', 'Lucky it’s close! Healthy too']], go: 'time' },
    time: { b: [['どのくらいかかるの？', 'How long does it take?']], o: [['10{分|ぷん}くらい', 'About 10 minutes', 'end'], ['1{時間|じかん}…', 'An hour…', 'long'], ['30{分|ぷん}くらい', 'About 30 minutes', 'end']], a: 'end' },
    long: { b: [['{遠|とお}っ！{毎日|まいにち}おつかれ…', 'That’s far! Respect for doing it every day…']], go: 'end' },
    end: { b: [['{移動中|いどうちゅう}に{日本語|にほんご}の{勉強|べんきょう}できるね笑', 'You can study Japanese on the way lol']], end: true } } },
  { id: 'stress', t: '{疲|つか}れた・ストレス', en: 'Feeling tired or stressed', n: {
    start: { b: [['{今日|きょう}どうだった？', 'How was today?']], o: [['{疲|つか}れた〜', 'Exhausting', 'tired'], ['ストレスやばい', 'So stressed', 'stress'], ['いい{日|ひ}だった！', 'A good day!', 'good']], a: 'tired' },
    tired: { b: [['おつかれさま〜😢 {何|なに}かあった？', 'You poor thing 😢 Did something happen?']], o: [['{仕事|しごと}が{多|おお}すぎて', 'Too much work', 'work'], ['{寝不足|ねぶそく}', 'Not enough sleep', 'sleep'], ['なんとなく', 'Not sure why', 'relax']], a: 'relax' },
    stress: { b: [['えー{大丈夫|だいじょうぶ}？{話|はなし}{聞|き}くよ', 'Oh no, are you OK? I’m listening']], o: [['{仕事|しごと}が{大変|たいへん}', 'Work is rough', 'work'], ['{人間関係|にんげんかんけい}', 'People stuff', 'people'], ['ありがとう', 'Thank you', 'relax']], a: 'relax' },
    work: { b: [['それはしんどいね…{無理|むり}しすぎないでね', 'That sounds rough… don’t push yourself too hard']], go: 'relax' },
    sleep: { b: [['{寝不足|ねぶそく}はつらいよね、{今日|きょう}は{早|はや}く{寝|ね}よ', 'Lack of sleep is the worst, go to bed early today']], go: 'relax' },
    people: { b: [['{人間関係|にんげんかんけい}が{一番|いちばん}{疲|つか}れるよね…', 'People stuff is the most tiring…']], go: 'relax' },
    relax: { b: [['ストレス{解消法|かいしょうほう}とかある？', 'Got any ways to de-stress?']], cap: 'x', o: [['{音楽|おんがく}{聞|き}く', 'Listen to music', 'way'], ['{寝|ね}る笑', 'Sleep lol', 'way'], ['{甘|あま}いもの{食|た}べる', 'Eat something sweet', 'way']], a: 'way' },
    way: { b: [['いいね！{今日|きょう}はそれしよ', 'Nice! Do that today']], go: 'end' },
    good: { b: [['えーいいじゃん！なにがあったの？', 'Aw, nice! What happened?']], o: [['{仕事|しごと}がうまくいった', 'Work went well', 'yay'], ['おいしいもの{食|た}べた', 'Ate something good', 'yay'], ['なんとなく', 'Just because', 'yay']], a: 'yay' },
    yay: { b: [['よかったね〜！{私|わたし}までうれしい😊', 'That’s great! Now I’m happy too 😊']], go: 'end' },
    end: { b: [['いつでも{話|はな}してね🍀', 'Talk to me any time 🍀']], end: true } } },
  { id: 'sns', t: 'スマホ・SNS', en: 'Phones and social media', n: {
    start: { b: [['インスタとかやってる？📱', 'Are you on Instagram or anything? 📱']], y: 'yes', n: 'no', o: [['やってるよ！', 'I am!', 'yes'], ['{見|み}るだけ', 'I just look', 'look'], ['やってない', 'No', 'no']], a: 'yes' },
    yes: { b: [['なに{載|の}せてるの？', 'What do you post?']], o: [['ごはんの{写真|しゃしん}', 'Food photos', 'post'], ['{旅行|りょこう}の{写真|しゃしん}', 'Travel photos', 'post'], ['あんまり{載|の}せない', 'I don’t post much', 'look']], a: 'post' },
    post: { b: [['いいね〜{今度|こんど}フォローさせて笑', 'Nice, let me follow you sometime lol']], go: 'time' },
    look: { b: [['わかる、{見|み}る{専|せん}{多|おお}いよね笑', 'Same, lots of people just scroll lol']], go: 'time' },
    no: { b: [['えらい！スマホ{見|み}すぎない？', 'Good for you! Do you not overuse your phone?']], go: 'time' },
    time: { b: [['{一日|いちにち}どのくらいスマホ{見|み}てる？笑', 'How long are you on your phone a day? lol']], o: [['2{時間|じかん}くらい', 'About 2 hours', 'end'], ['{言|い}いたくない笑', 'Don’t want to say lol', 'lots'], ['ずっと笑', 'All the time lol', 'lots']], a: 'end' },
    lots: { b: [['{私|わたし}も笑 {気|き}をつけよ〜', 'Me too lol, let’s be careful']], go: 'end' },
    end: { b: [['{日本語|にほんご}のアカウントフォローすると{勉強|べんきょう}になるよ！', 'Following Japanese accounts helps you study!']], end: true } } },
  { id: 'dinner', t: '{晩|ばん}ごはん', en: 'What’s for dinner', n: {
    start: { b: [['{今日|きょう}の{晩|ばん}ごはんなに？', 'What’s for dinner tonight?']], cap: 'x', o: [['まだ{決|き}めてない', 'Haven’t decided', 'undecided'], ['カレー！', 'Curry!', 'menu'], ['{外|そと}で{食|た}べる', 'Eating out', 'out']], a: 'menu' },
    menu: { b: [['{x}いいな〜！{自分|じぶん}で{作|つく}るの？', '{x}, nice! Are you making it yourself?', 'いいな〜！{自分|じぶん}で{作|つく}るの？', 'Nice! Are you making it yourself?']], y: 'make', n: 'buy', o: [['{作|つく}る！', 'Yep!', 'make'], ['{買|か}ってきた笑', 'I bought it lol', 'buy']], a: 'make' },
    make: { b: [['えらすぎ！{料理|りょうり}できる{人|ひと}{尊敬|そんけい}する', 'So impressive! I respect people who can cook']], go: 'end' },
    buy: { b: [['それが{一番|いちばん}{楽|らく}だよね笑', 'That’s the easiest lol']], go: 'end' },
    undecided: { b: [['じゃあ{一緒|いっしょ}に{考|かんが}えよ！{何系|なにけい}の{気分|きぶん}？', 'Let’s decide together! What are you in the mood for?']], o: [['{和食|わしょく}', 'Japanese', 'idea'], ['がっつり{肉|にく}', 'Something meaty', 'idea'], ['{軽|かる}いもの', 'Something light', 'idea']], a: 'idea' },
    idea: { b: [['いいね！{決|き}まったら{教|おし}えて笑', 'Nice! Tell me when you decide lol']], go: 'end' },
    out: { b: [['いいな〜！どこ{行|い}くの？', 'Lucky! Where are you going?']], o: [['ラーメン{屋|や}', 'A ramen shop', 'end'], ['{焼肉|やきにく}', 'Yakiniku', 'end'], ['ファミレス', 'A family restaurant', 'end']], a: 'end' },
    end: { b: [['おいしく{食|た}べてね〜😋', 'Enjoy your dinner 😋']], end: true } } },
  { id: 'late', t: '{遅刻|ちこく}・ごめん', en: 'Running late, apologising', n: {
    start: { b: [['ごめん！ちょっと{遅|おく}れる🙏', 'Sorry! I’m running a bit late 🙏']], o: [['{大丈夫|だいじょうぶ}だよ', 'No worries', 'ok'], ['どのくらい？', 'How late?', 'how'], ['{待|ま}ってるね', 'I’ll wait', 'ok']], a: 'ok' },
    how: { b: [['10{分|ぷん}くらい…ほんとごめん😭', 'About 10 minutes… really sorry 😭']], o: [['{大丈夫|だいじょうぶ}、ゆっくりでいいよ', 'It’s fine, take your time', 'ok'], ['カフェで{待|ま}ってる', 'I’ll wait in a café', 'cafe']], a: 'ok' },
    ok: { b: [['ありがとう〜{優|やさ}しい🥺', 'Thank you, you’re so kind 🥺'], ['{電車|でんしゃ}{遅|おく}れちゃって…', 'The train was delayed…']], o: [['よくあるよね', 'It happens a lot', 'end'], ['{気|き}をつけて{来|き}てね', 'Get here safely', 'end']], a: 'end' },
    cafe: { b: [['ありがとう！{着|つ}いたら{連絡|れんらく}する', 'Thanks! I’ll message you when I get there']], go: 'end' },
    end: { b: [['{着|つ}いた！どこにいる？', 'I’m here! Where are you?']], end: true } } },
  { id: 'home', t: '{住|す}んでるところ', en: 'Where you live', n: {
    start: { b: [['{住|す}んでるとこってどんな{感|かん}じ？', 'What’s the place you live like?']], o: [['{都会|とかい}だよ', 'It’s a city', 'city'], ['{田舎|いなか}', 'The countryside', 'country'], ['{海|うみ}の{近|ちか}く', 'Near the sea', 'sea']], a: 'city' },
    city: { b: [['{便利|べんり}でいいね！{家|いえ}の{近|ちか}くになにがある？', 'Convenient! What’s near your place?']], cap: 'x', o: [['スーパー', 'A supermarket', 'near'], ['{大|おお}きい{公園|こうえん}', 'A big park', 'near'], ['カフェがいっぱい', 'Lots of cafés', 'near']], a: 'near' },
    near: { b: [['{x}いいな〜！{住|す}みやすそう', '{x}, nice! Sounds easy to live in', 'いいな〜！{住|す}みやすそう', 'Nice! Sounds easy to live in']], go: 'room' },
    country: { b: [['{田舎|いなか}いいな〜{空気|くうき}おいしそう', 'The countryside, nice! The air must be fresh'], ['{静|しず}かでいいよね', 'It must be peaceful']], go: 'room' },
    sea: { b: [['{海|うみ}{近|ちか}いの{最高|さいこう}じゃん！🌊', 'Living near the sea is the best! 🌊']], go: 'room' },
    room: { b: [['{部屋|へや}は{広|ひろ}い？', 'Is your room big?']], y: 'big', n: 'small', o: [['{結構|けっこう}{広|ひろ}い', 'Pretty big', 'big'], ['せまい笑', 'Tiny lol', 'small']], a: 'small' },
    big: { b: [['いいな〜！{東京|とうきょう}の{部屋|へや}はせまいよ笑', 'Lucky! Tokyo rooms are tiny lol']], go: 'end' },
    small: { b: [['わかる笑 {私|わたし}の{部屋|へや}もめっちゃせまい', 'Same lol, my room’s really tiny too']], go: 'end' },
    end: { b: [['いつか{遊|あそ}びに{行|い}きたいな〜', 'I’d love to visit someday']], end: true } } },
  { id: 'sports', t: 'スポーツ', en: 'Watching sports', n: {
    start: { b: [['スポーツ{見|み}る？⚽', 'Do you watch sports? ⚽']], y: 'yes', n: 'no', o: [['サッカー{見|み}る！', 'I watch football!', 'which'], ['{野球|やきゅう}', 'Baseball', 'which'], ['{見|み}ない', 'I don’t', 'no']], a: 'yes' },
    yes: { b: [['なに{見|み}るの？', 'Which sport?']], cap: 'x', o: [['サッカー', 'Football', 'which'], ['バスケ', 'Basketball', 'which'], ['テニス', 'Tennis', 'which']], a: 'which' },
    which: { b: [['いいね！{好|す}きなチームとかある？', 'Nice! Got a favourite team?']], y: 'team', n: 'noteam', o: [['あるよ！', 'Yes!', 'team'], ['{特|とく}にない', 'Not really', 'noteam']], a: 'team' },
    team: { b: [['{試合|しあい}の{日|ひ}はテンション{上|あ}がるよね笑', 'Match days must get you hyped lol']], go: 'end' },
    noteam: { b: [['{見|み}るだけでも{楽|たの}しいよね', 'It’s fun just to watch']], go: 'end' },
    no: { b: [['そっか〜{私|わたし}もオリンピックくらいしか{見|み}ないかも笑', 'I see, I only really watch the Olympics lol']], go: 'end' },
    end: { b: [['{今度|こんど}{一緒|いっしょ}に{見|み}よ〜！', 'Let’s watch together sometime!']], end: true } } },
  { id: 'manga', t: '{漫画|まんが}・{本|ほん}', en: 'Manga and books', n: {
    start: { b: [['{漫画|まんが}{読|よ}む？📖', 'Do you read manga? 📖']], y: 'yes', n: 'books', o: [['{読|よ}む！', 'I do!', 'yes'], ['{本|ほん}のほうが{好|す}き', 'I prefer books', 'books'], ['あんまり', 'Not much', 'no']], a: 'yes' },
    yes: { b: [['{日本語|にほんご}で{読|よ}んでるの？', 'Do you read them in Japanese?']], y: 'jp', n: 'en', o: [['{頑張|がんば}って{読|よ}んでる', 'I’m trying!', 'jp'], ['{英語|えいご}で{読|よ}んでる', 'In English', 'en']], a: 'en' },
    jp: { b: [['すごっ！ふりがなあると{読|よ}みやすいよね', 'Wow! Furigana makes it easier, right?']], go: 'end' },
    en: { b: [['{今度|こんど}{日本語|にほんご}で{読|よ}んでみなよ！{勉強|べんきょう}になるよ', 'Try one in Japanese sometime! Great practice']], go: 'end' },
    books: { b: [['{本|ほん}{好|す}きなんだ！どんなの{読|よ}むの？', 'You like books! What kind?']], o: [['{小説|しょうせつ}', 'Novels', 'end'], ['ビジネス{書|しょ}', 'Business books', 'end'], ['いろいろ', 'All sorts', 'end']], a: 'end' },
    no: { b: [['そっか〜{読|よ}みたくなったらおすすめ{教|おし}えるね', 'I see, I’ll recommend some if you ever want to']], go: 'end' },
    end: { b: [['{本屋|ほんや}さん{行|い}きたくなってきた笑', 'Now I want to go to a bookshop lol']], end: true } } },
  { id: 'future', t: '{将来|しょうらい}・{夢|ゆめ}', en: 'Dreams and the future', n: {
    start: { b: [['ねえ、{将来|しょうらい}の{夢|ゆめ}とかある？✨', 'Hey, do you have any dreams for the future? ✨']], cap: 'x', o: [['{日本|にほん}で{働|はたら}きたい', 'I want to work in Japan', 'japan'], ['{世界中|せかいじゅう}を{旅行|りょこう}したい', 'I want to travel the world', 'travel'], ['まだわかんない', 'Don’t know yet', 'unsure']], a: 'dream' },
    japan: { b: [['えー{素敵|すてき}！{日本|にほん}{来|き}たら{絶対|ぜったい}{会|あ}おうね', 'That’s lovely! We have to meet when you come'], ['どんな{仕事|しごと}したい？', 'What kind of work?']], cap: 'x', o: [['IT', 'IT', 'dream'], ['{通訳|つうやく}', 'Interpreting', 'dream'], ['なんでもいい笑', 'Anything lol', 'dream']], a: 'dream' },
    travel: { b: [['いいね！{最初|さいしょ}はどこ{行|い}きたい？', 'Nice! Where first?']], cap: 'x', o: [['{日本|にほん}！', 'Japan!', 'dream'], ['ヨーロッパ', 'Europe', 'dream']], a: 'dream' },
    dream: { b: [['{x}いいじゃん！{応援|おうえん}してる📣', '{x}, love it! I’m rooting for you 📣', 'いいじゃん！{応援|おうえん}してる📣', 'Love it! I’m rooting for you 📣']], go: 'end' },
    unsure: { b: [['{大丈夫|だいじょうぶ}、{私|わたし}もまだわかんない笑', 'It’s fine, I don’t know yet either lol']], go: 'end' },
    end: { b: [['お{互|たが}い{夢|ゆめ}かなえようね✨', 'Let’s both make our dreams come true ✨']], end: true } } },
  { id: 'gift', t: 'お{土産|みやげ}・ありがとう', en: 'Gifts and thanks', n: {
    start: { b: [['この{前|まえ}はありがとう！めっちゃうれしかった😊', 'Thanks for the other day! It made me so happy 😊']], o: [['どういたしまして！', 'You’re welcome!', 'welcome'], ['こちらこそ！', 'Thank you too!', 'welcome'], ['え、なんのこと？笑', 'Huh, for what? lol', 'what']], a: 'welcome' },
    what: { b: [['お{土産|みやげ}くれたじゃん！笑', 'You gave me a souvenir! lol']], go: 'welcome' },
    welcome: { b: [['お{礼|れい}になにかしたいな〜', 'I want to do something to thank you'], ['なにか{欲|ほ}しいものある？', 'Anything you’d like?']], cap: 'x', o: [['{気|き}にしないで！', 'Don’t worry about it!', 'end'], ['じゃあごはんおごって笑', 'Then buy me dinner lol', 'treat'], ['{日本|にほん}のお{菓子|かし}！', 'Japanese snacks!', 'snack']], a: 'end' },
    treat: { b: [['おっけー！どこがいい？笑', 'Deal! Where do you want to go? lol']], go: 'end' },
    snack: { b: [['まかせて！おいしいの{送|おく}るね🍫', 'Leave it to me! I’ll send you some good ones 🍫']], go: 'end' },
    end: { b: [['ほんとにありがとね〜😊', 'Thanks so much 😊']], end: true } } },
  { id: 'learn', t: '{日本語|にほんご}の{勉強|べんきょう}', en: 'Learning Japanese', n: {
    start: { b: [['{日本語|にほんご}の{勉強|べんきょう}どう？', 'How’s your Japanese study going?']], o: [['{楽|たの}しい！', 'It’s fun!', 'fun'], ['{難|むずか}しい…', 'It’s hard…', 'hard'], ['まあまあかな', 'So-so', 'hard']], a: 'hard' },
    fun: { b: [['いいね〜！{楽|たの}しいのが{一番|いちばん}', 'Nice! Having fun is the main thing'], ['{何|なに}が{一番|いちばん}{難|むずか}しい？', 'What’s the hardest part?']], o: [['{漢字|かんじ}', 'Kanji', 'kanji'], ['{敬語|けいご}', 'Polite language', 'keigo'], ['{聞|き}き{取|と}り', 'Listening', 'listen']], a: 'kanji' },
    hard: { b: [['わかる、{日本語|にほんご}むずいよね😂', 'I know, Japanese is tough 😂'], ['{何|なに}が{一番|いちばん}{難|むずか}しい？', 'What’s the hardest part?']], o: [['{漢字|かんじ}', 'Kanji', 'kanji'], ['{敬語|けいご}', 'Polite language', 'keigo'], ['{聞|き}き{取|と}り', 'Listening', 'listen']], a: 'kanji' },
    kanji: { b: [['{漢字|かんじ}は{毎日|まいにち}ちょっとずつがいいよ！', 'Kanji is best a little every day!']], go: 'end' },
    keigo: { b: [['{敬語|けいご}は{日本人|にほんじん}も{間違|まちが}えるから{大丈夫|だいじょうぶ}笑', 'Even Japanese people get keigo wrong, you’re fine lol']], go: 'end' },
    listen: { b: [['アニメとかドラマ{見|み}ると{耳|みみ}が{慣|な}れるよ', 'Watching anime or dramas gets your ears used to it']], go: 'end' },
    end: { b: [['{今|いま}こうやってチャットできてるのすごいよ👏', 'You’re chatting like this right now, that’s amazing 👏']], end: true } } },
  { id: 'night', t: 'おやすみ', en: 'Saying good night', n: {
    start: { b: [['そろそろ{寝|ね}る？', 'Going to bed soon?']], y: 'yes', n: 'no', o: [['うん、{眠|ねむ}い', 'Yeah, I’m sleepy', 'yes'], ['まだ{起|お}きてる', 'I’m still up', 'no']], a: 'yes' },
    yes: { b: [['{明日|あした}{早|はや}いの？', 'Early start tomorrow?']], y: 'early', n: 'free', o: [['うん、{早|はや}い', 'Yeah, early', 'early'], ['{休|やす}み！', 'Day off!', 'free']], a: 'early' },
    early: { b: [['じゃあ{早|はや}く{寝|ね}なきゃ！', 'Then you’d better sleep!']], go: 'end' },
    free: { b: [['いいな〜ゆっくり{寝|ね}れるね', 'Lucky, you can sleep in']], go: 'end' },
    no: { b: [['{夜|よる}ふかしはほどほどにね笑', 'Don’t stay up too late lol'], ['なにしてるの？', 'What are you doing?']], o: [['{日本語|にほんご}の{勉強|べんきょう}', 'Studying Japanese', 'study'], ['{動画|どうが}{見|み}てる', 'Watching videos', 'end']], a: 'end' },
    study: { b: [['こんな{時間|じかん}まで{勉強|べんきょう}えらすぎ！', 'Studying this late, so impressive!']], go: 'end' },
    end: { b: [['おやすみ〜🌙 また{明日|あした}ね', 'Good night 🌙 See you tomorrow']], end: true } } }
);
/* groups for the topic picker */
const OFF_GROUPS = [['Everyday', ['intro', 'weather', 'morning', 'dinner', 'food', 'day', 'commute', 'night']], ['People', ['family', 'pets', 'home', 'birthday', 'gift', 'late']], ['Free time', ['weekend', 'hobby', 'drama', 'games', 'manga', 'sports', 'sns', 'shopping', 'cooking', 'gym']], ['Plans and travel', ['plans', 'holiday', 'japan', 'season']], ['Study and work', ['learn', 'exam', 'baito', 'future']], ['Feelings', ['stress', 'sick']]];


/* =====================================================================
   PLAY: はじまりの町, a pixel-art N5 town to walk around.
   Pixel-art world, with the app's clean flat cards for talking, choices and quizzes.
   Buildings open the real app: the dojo teaches the next N5 Path lesson, the school runs
   your reviews, the station has the Travel lessons; the konbini and café are role-plays
   with staff; Yui chats like a friend; Sensei challenges you to a quiz battle; the old man
   on the bench has a word of the day; kanji are hidden where they came from (山 on the
   mountain, 川 by the river...). Everything you do counts in the app: XP, reviews, lessons.
   All art is drawn here in code (no outside images).
   ===================================================================== */
const TS = 16, MW = 48, MH = 32;   // tile size, map size in tiles
const TOWN = Object.assign({ x: 23.5 * TS, y: 12 * TS, dir: 'down', found: {}, beat: 0, met: {} }, store.get('town', {}));
const townSave = () => store.set('town', { x: TOWN.x, y: TOWN.y, dir: TOWN.dir, found: TOWN.found, beat: TOWN.beat, met: TOWN.met });
const TG = { world: null, solid: null, labels: [], spots: [], npcs: [], cv: null, ctx: null, raf: 0, keys: {}, scale: 3, talk: null, battle: null, walkT: 0, target: null, last: 0, near: null, toastT: 0 };

/* ---------- little pixel helpers ---------- */
const pxR = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const pxSprite = (c, rows, pal, x, y, flip) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) pxR(c, x + (flip ? r.length - 1 - i : i), y + j, 1, 1, pal[ch]); }));
let tSeed = 11; const tRnd = () => (tSeed = (tSeed * 16807) % 2147483647) / 2147483647;

/* ---------- sprites (16×16) ---------- */
const SPR = {
  pDown: ['................', '.....KKKKKK.....', '....KKKKKKKK....', '....KKKKKKKK....', '....KSSSSSSK....', '....SSKSSKSS....', '....SPSSSSPS....', '.....SSSSSS.....', '....RRRRRRRR....', '...SRRRRRRRRS...', '...SRRRRRRRRS...', '....RRRRRRRR....', '....BBBBBBBB....', '....BBB..BBB....', '....BBB..BBB....', '....KKK..KKK....'],
  pUp: ['................', '.....KKKKKK.....', '....KKKKKKKK....', '....KKKKKKKK....', '....KKKKKKKK....', '....KKKKKKKK....', '....SKKKKKKS....', '.....SSSSSS.....', '....RRRRRRRR....', '...SRRRRRRRRS...', '...SRRRRRRRRS...', '....RRRRRRRR....', '....BBBBBBBB....', '....BBB..BBB....', '....BBB..BBB....', '....KKK..KKK....'],
  pSide: ['................', '.....KKKKKK.....', '....KKKKKKKK....', '....KKKKKKKK....', '....KKSSSSSS....', '....KSSKSSSS....', '....KSSSSPSS....', '.....SSSSSS.....', '.....RRRRRR.....', '....RRRRRRSS....', '....RRRRRRSS....', '.....RRRRRR.....', '.....BBBBBB.....', '.....BBBBBB.....', '.....BB..BB.....', '.....KK..KK.....'],
  yui: ['................', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHSSSSSSHH...', '...HSSKSSKSSH...', '...HSPSSSSPSH...', '...HHSSSSSSHH...', '...HWNNRRNNWH...', '...SWWWRRWWWS...', '....WWWWWWWW....', '....NNNNNNNN....', '...NNNNNNNNNN...', '.....SS..SS.....', '.....SS..SS.....', '.....KK..KK.....'],
  sensei: ['................', '.....GGGGGG.....', '....GGGGGGGG....', '....GSSSSSSG....', '....SSKSSKSS....', '....SSSSSSSS....', '....SWWWWWWS....', '.....WWWWWW.....', '....WWWNNWWW....', '...SWWWNNWWWS...', '...SWWNNNNWWS...', '....NNNNNNNN....', '....NNNNNNNN....', '....NNN..NNN....', '....NNN..NNN....', '....KKK..KKK....'],
  jii: ['................', '.....GGGGGG.....', '....GGGGGGGG....', '....SSSSSSSS....', '....SKKSSKKS....', '....SSSSSSSS....', '....SSWWWWSS....', '.....SSSSSS.....', '....OOOOOOOO....', '...SOOOOOOOOS...', '...SOOOOOOOOS...', '....OOOOOOOO....', '....BBBBBBBB....', '....BBB..BBB....', '....BBB..BBB....', '....KKK..KKK....'],
  dog: ['................', '................', '................', '................', '................', '..OO......OO....', '..OOO....OOO....', '..OOOOOOOOOO....', '..OWKOOOOKWO....', '..OOWWKKWWOO..O.', '...OWWWWWWO..OO.', '....OOOOOOOOOO..', '....OWWWWWWOO...', '....OOOOOOOOO...', '....OO.OO.OO....', '....KK.KK.KK....'],
  cat: ['................', '................', '................', '................', '................', '...G.....G......', '...GG...GG......', '...GGGGGGG......', '...GKGGGKG......', '...GGGPGGG...G..', '....GGGGG....G..', '....GGGGGGGGGG..', '....GGGGGGGGG...', '....GGGGGGGGG...', '....GG.G.G.GG...', '................']
};
const SPAL = { K: '#2B2B3A', S: '#F7CDA5', P: '#F29A9A', R: '#D94848', B: '#3B5BA5', H: '#9A5634', W: '#FFFFFF', N: '#2E3A6E', G: '#E8E8E8', O: '#D9893A' };
const CATPAL = { G: '#55555F', K: '#F2C744', P: '#F29A9A' };
const TREE = ['.....GGGGGG.....', '...GGGGLLGGGG...', '..GGGLLGGGGGGG..', '.GGGGGGGGGLGGGG.', '.GGLGGGGGGGGGGG.', 'GGGGGGGLGGGGGGGG', 'GGGGGGGGGGGGGLGG', '.GGGGLGGGGGGGGG.', '.GGGGGGGGGGLGGG.', '..GGGGGGGGGGGG..', '...DGGGGGGGGD...', '.....DDTTDD.....', '.......TT.......', '.......TT.......', '......TTTT......', '....SSSSSSSS....'];
const TGREEN = { G: '#3E8E41', L: '#63B35A', D: '#2D6B30', T: '#7A4E2B', S: '#4E9A2A' }, TPINK = { G: '#F2A7C3', L: '#FFD0E1', D: '#D47FA0', T: '#7A4E2B', S: '#4E9A2A' };

/* ---------- the town: drawn once into an offscreen canvas ---------- */
function townBuild() {
  const W = MW * TS, H = MH * TS, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); tSeed = 11;
  const solid = Array.from({ length: MH }, () => new Array(MW).fill(0));
  const block = (tx, ty, tw, th) => { for (let y = ty; y < ty + th; y++) for (let x = tx; x < tx + tw; x++) if (y >= 0 && y < MH && x >= 0 && x < MW) solid[y][x] = 1; };
  const labels = [], spots = [];
  // grass with speckles and flowers
  pxR(c, 0, 0, W, H, '#73C24A');
  for (let i = 0; i < 3200; i++) pxR(c, (tRnd() * W) | 0, (tRnd() * H) | 0, 1, 1, tRnd() < .5 ? '#62AE3D' : '#86D05A');
  for (let i = 0; i < 180; i++) { const x = (tRnd() * W) | 0, y = (tRnd() * H) | 0; pxR(c, x, y, 2, 2, ['#F7F1E1', '#F2C744', '#E86A8A'][i % 3]); pxR(c, x, y + 2, 1, 1, '#4E9A2A'); }
  // paths
  const path = (x, y, w, h) => { pxR(c, x, y, w, h, '#E2CB93'); for (let i = 0; i < w * h / 40; i++) pxR(c, x + ((tRnd() * w) | 0), y + ((tRnd() * h) | 0), 1, 1, '#CDB37A'); };
  path(0, 18 * TS, W, 2 * TS); pxR(c, 0, 18 * TS, W, 1, '#C4A86C'); pxR(c, 0, 20 * TS - 1, W, 1, '#C4A86C');
  path(22 * TS, 10 * TS, 3 * TS, 8 * TS);               // to the dojo
  path(17 * TS, 13 * TS, 13 * TS, 5 * TS);              // the plaza
  path(6 * TS, 16 * TS, 2 * TS, 2 * TS); path(6 * TS, 8 * TS, 2 * TS, 3 * TS); path(1 * TS, 10 * TS, 12 * TS, 1 * TS);
  path(42 * TS, 17 * TS, 2 * TS, 1 * TS); path(13 * TS, 20 * TS, 2 * TS, 2 * TS); path(5 * TS, 20 * TS, 2 * TS, 2 * TS);
  // river (east) with a bridge on the road
  pxR(c, 35 * TS, 0, 3 * TS, H, '#3F8FD6'); pxR(c, 35 * TS + 3, 0, 3 * TS - 6, H, '#5FB0EE');
  for (let y = 0; y < H; y += 9) pxR(c, 35 * TS + 8 + ((y * 7) % 24), y, 6, 1, '#BFE6FF');
  block(35, 0, 3, 18); block(35, 20, 3, 12);
  pxR(c, 35 * TS - 2, 18 * TS - 2, 3 * TS + 4, 2 * TS + 4, '#9A6234'); for (let x = 35 * TS; x < 38 * TS; x += 4) pxR(c, x, 18 * TS, 1, 2 * TS, '#7A4A25');
  pxR(c, 35 * TS - 2, 18 * TS - 3, 3 * TS + 4, 2, '#6B3E1F'); pxR(c, 35 * TS - 2, 20 * TS + 1, 3 * TS + 4, 2, '#6B3E1F');
  // mountain (north-east)
  c.fillStyle = '#7E8C6A'; c.beginPath(); c.moveTo(38 * TS, 7 * TS); c.lineTo(42 * TS, 0); c.lineTo(45 * TS, 3 * TS); c.lineTo(47 * TS, 0); c.lineTo(48 * TS, 0); c.lineTo(48 * TS, 7 * TS); c.fill();
  c.fillStyle = '#93A27C'; c.beginPath(); c.moveTo(39 * TS, 7 * TS); c.lineTo(42 * TS, 1 * TS); c.lineTo(44 * TS, 4 * TS); c.lineTo(45 * TS, 7 * TS); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(42 * TS, 0); c.lineTo(41 * TS, 2 * TS - 4); c.lineTo(42 * TS + 4, TS); c.lineTo(43 * TS, 2 * TS - 6); c.fill();
  block(38, 0, 10, 6);
  // pond (south)
  c.fillStyle = '#3F8FD6'; c.beginPath(); c.ellipse(28 * TS, 27 * TS, 3.2 * TS, 1.8 * TS, 0, 0, 7); c.fill();
  c.fillStyle = '#5FB0EE'; c.beginPath(); c.ellipse(28 * TS, 26.8 * TS, 2.6 * TS, 1.3 * TS, 0, 0, 7); c.fill();
  pxR(c, 27 * TS, 26 * TS, 10, 1, '#BFE6FF'); block(25, 26, 7, 3);
  // rice field 田 (south-east)
  pxR(c, 40 * TS, 22 * TS, 6 * TS, 6 * TS, '#8DBF5A'); pxR(c, 42 * TS + 8, 22 * TS, 3, 6 * TS, '#B98A5A'); pxR(c, 40 * TS, 24 * TS + 8, 6 * TS, 3, '#B98A5A');
  for (let i = 0; i < 90; i++) { const x = 40 * TS + 2 + ((tRnd() * 92) | 0), y = 22 * TS + 2 + ((tRnd() * 92) | 0); pxR(c, x, y, 1, 3, '#5FA052'); }
  pxR(c, 40 * TS - 2, 22 * TS - 2, 6 * TS + 4, 2, '#9C7B55'); pxR(c, 40 * TS - 2, 28 * TS, 6 * TS + 4, 2, '#9C7B55');
  block(40, 22, 6, 6);
  // buildings
  const building = (tx, ty, tw, th, f) => { f(tx * TS, ty * TS, tw * TS, th * TS); block(tx, ty, tw, th); };
  // dojo
  building(18, 3, 11, 7, (x, y, w, h) => {
    pxR(c, x, y + 20, w, h - 20, '#F1E2BC'); for (let i = x + 4; i < x + w; i += 8) pxR(c, i, y + 30, 1, h - 34, '#D9C59A'); for (let j = y + 36; j < y + h; j += 8) pxR(c, x, j, w, 1, '#D9C59A');
    pxR(c, x, y + 20, 4, h - 20, '#7A4A25'); pxR(c, x + w - 4, y + 20, 4, h - 20, '#7A4A25');
    c.fillStyle = '#3B4766'; c.beginPath(); c.moveTo(x - 10, y + 26); c.lineTo(x + 10, y); c.lineTo(x + w - 10, y); c.lineTo(x + w + 10, y + 26); c.fill();
    c.fillStyle = '#4F5E85'; c.beginPath(); c.moveTo(x - 4, y + 24); c.lineTo(x + 12, y + 3); c.lineTo(x + w - 12, y + 3); c.lineTo(x + w + 4, y + 24); c.fill();
    for (let i = x - 6; i < x + w + 6; i += 5) pxR(c, i, y + 23, 2, 3, '#2C3550');
    pxR(c, x + w / 2 - 14, y + h - 30, 28, 30, '#5A3A1C'); pxR(c, x + w / 2 - 1, y + h - 30, 2, 30, '#3D2712');
    pxR(c, x + w / 2 - 22, y + 28, 44, 12, '#6B3E1F');
  });
  labels.push({ x: 23.5 * TS, y: 3 * TS + 34, t: '道場', size: 9, col: '#FFF1D0' });
  // school
  building(2, 2, 10, 6, (x, y, w, h) => {
    pxR(c, x, y + 10, w, h - 10, '#F3EDE0'); pxR(c, x - 4, y + 4, w + 8, 8, '#C46A4A'); pxR(c, x - 4, y + 10, w + 8, 2, '#9C4E34');
    for (let i = 0; i < 4; i++) { pxR(c, x + 8 + i * 38, y + 20, 22, 14, '#9ED6EE'); pxR(c, x + 8 + i * 38, y + 46, 22, 14, '#9ED6EE'); }
    pxR(c, x + w / 2 - 12, y + h - 26, 24, 26, '#7FA6C9'); pxR(c, x + w / 2 - 1, y + h - 26, 2, 26, '#5E82A6');
    pxR(c, x + w / 2 - 6, y - 4, 12, 12, '#F7F1E1'); pxR(c, x + w / 2, y - 2, 1, 5, '#333'); pxR(c, x + w / 2, y + 2, 4, 1, '#333');
  });
  labels.push({ x: 7 * TS, y: 2 * TS + 8, t: '学校', size: 8, col: '#fff' });
  // konbini
  building(2, 11, 9, 5, (x, y, w, h) => {
    pxR(c, x, y + 8, w, h - 8, '#F6F6F2'); pxR(c, x, y, w, 9, '#DADAD4'); pxR(c, x, y + 9, w, 3, '#3FA34D'); pxR(c, x, y + 12, w, 2, '#F2C744');
    pxR(c, x + 6, y + 20, 40, 52, '#9ED6EE'); pxR(c, x + w - 46, y + 20, 40, 52, '#9ED6EE'); pxR(c, x + 7, y + 21, 10, 50, '#C8EBFA');
    pxR(c, x + w / 2 - 10, y + 22, 20, h - 22, '#7FC3E2'); pxR(c, x + w / 2 - 1, y + 22, 2, h - 22, '#5A9FC2');
  });
  labels.push({ x: 6.5 * TS, y: 11 * TS + 5, t: 'コンビニ', size: 7, col: '#2E8A45' });
  // vending machine
  pxR(c, 11 * TS + 2, 13 * TS, 12, 3 * TS - 4, '#D94040'); pxR(c, 11 * TS + 3, 13 * TS + 3, 10, 10, '#F7F1E1'); for (let i = 0; i < 4; i++) pxR(c, 11 * TS + 4 + i * 2, 13 * TS + 5, 1, 4, ['#4A90D9', '#F2C744', '#3FA34D', '#E86A8A'][i]); pxR(c, 11 * TS + 4, 13 * TS + 30, 8, 4, '#2B2B2B'); block(11, 13, 1, 3);
  // café
  building(12, 22, 6, 5, (x, y, w, h) => {
    pxR(c, x, y + 10, w, h - 10, '#F7E3C9'); for (let i = 0; i < w; i += 8) pxR(c, x + i, y + 4, 4, 8, '#C0392B'), pxR(c, x + i + 4, y + 4, 4, 8, '#FFF6E6');
    pxR(c, x + 8, y + 26, 26, 22, '#9ED6EE'); pxR(c, x + w - 30, y + 18, 22, h - 18, '#8B5A2B'); pxR(c, x + w - 20, y + 30, 2, 4, '#F2C744');
  });
  labels.push({ x: 15 * TS, y: 22 * TS - 2, t: 'カフェ', size: 7, col: '#8B3A2B' });
  // home
  building(3, 22, 6, 5, (x, y, w, h) => {
    pxR(c, x, y + 12, w, h - 12, '#FFF4E0'); c.fillStyle = '#B5523B'; c.beginPath(); c.moveTo(x - 6, y + 14); c.lineTo(x + w / 2, y - 6); c.lineTo(x + w + 6, y + 14); c.fill();
    pxR(c, x + 10, y + 30, 18, 16, '#9ED6EE'); pxR(c, x + w - 32, y + 26, 20, h - 26, '#8B5A2B');
  });
  labels.push({ x: 6 * TS, y: 22 * TS + 4, t: '家', size: 8, col: '#fff' });
  if (ANKI.decks.length) {   // the bookshop opens once you've added an Anki deck: your decks live here
    building(18, 21, 6, 4, (x, y, w, h) => {
      pxR(c, x, y + 10, w, h - 10, '#EADBC4'); pxR(c, x - 4, y + 2, w + 8, 10, '#2F6B5A'); for (let i = x - 4; i < x + w + 4; i += 6) pxR(c, i, y + 10, 3, 3, '#24564A');
      pxR(c, x + 6, y + 22, 34, 34, '#9ED6EE'); for (let i = 0; i < 5; i++) pxR(c, x + 8 + i * 6, y + 40, 4, 14, ['#D94848', '#F2C744', '#3B5BA5', '#3FA34D', '#E86A8A'][i]);
      pxR(c, x + w - 34, y + 20, 24, h - 20, '#7A4A25'); pxR(c, x + w - 24, y + 34, 2, 4, '#F2C744');
    });
    labels.push({ x: 21 * TS, y: 21 * TS + 7, t: '本屋', size: 8, col: '#fff' });
  }
  // station
  building(39, 11, 8, 6, (x, y, w, h) => {
    pxR(c, x, y + 14, w, h - 14, '#E9E2D6'); c.fillStyle = '#7E8794'; c.beginPath(); c.moveTo(x - 8, y + 16); c.lineTo(x + 6, y + 2); c.lineTo(x + w - 6, y + 2); c.lineTo(x + w + 8, y + 16); c.fill();
    pxR(c, x + 6, y + 40, 22, 30, '#9ED6EE'); pxR(c, x + w - 28, y + 40, 22, 30, '#9ED6EE'); pxR(c, x + w / 2 - 14, y + 40, 28, h - 40, '#4A5568'); pxR(c, x + w / 2 - 1, y + 40, 2, h - 40, '#2D3440');
    pxR(c, x + w / 2 - 26, y + 22, 52, 12, '#2E5AAC');
  });
  labels.push({ x: 43 * TS, y: 11 * TS + 28, t: '駅', size: 8, col: '#fff' });
  // bulletin board, bench, well, campfire, dojo gate
  pxR(c, 19 * TS, 13 * TS + 2, 20, 14, '#8B5A2B'); pxR(c, 19 * TS + 2, 13 * TS + 4, 16, 10, '#F7EBD0'); pxR(c, 19 * TS + 4, 13 * TS + 6, 5, 3, '#E86A8A'); pxR(c, 19 * TS + 10, 13 * TS + 9, 6, 3, '#4A90D9'); pxR(c, 19 * TS + 2, 14 * TS + 2, 2, 12, '#6B3E1F'); pxR(c, 20 * TS + 2, 14 * TS + 2, 2, 12, '#6B3E1F'); block(19, 13, 2, 1);
  labels.push({ x: 19.6 * TS, y: 13 * TS - 3, t: '掲示板', size: 6, col: '#4A2E14' });
  pxR(c, 26 * TS, 15 * TS + 6, 28, 5, '#9A6234'); pxR(c, 26 * TS + 2, 15 * TS + 11, 2, 5, '#6B3E1F'); pxR(c, 26 * TS + 24, 15 * TS + 11, 2, 5, '#6B3E1F'); block(26, 15, 2, 1);
  pxR(c, 29 * TS + 1, 14 * TS + 2, 14, 12, '#9AA0A6'); pxR(c, 29 * TS + 3, 14 * TS + 4, 10, 6, '#3F8FD6'); pxR(c, 29 * TS, 13 * TS + 2, 16, 2, '#6B3E1F'); block(29, 14, 1, 1);
  pxR(c, 33 * TS + 2, 23 * TS + 10, 12, 3, '#7A4E2B'); pxR(c, 33 * TS + 4, 23 * TS + 3, 8, 7, '#F28C28'); pxR(c, 33 * TS + 6, 23 * TS + 5, 4, 4, '#FFD34D'); block(33, 23, 1, 1);
  // trees: border + forest corner (森) + one big tree (木) + sakura
  const tree = (tx, ty, pal = TGREEN) => { pxSprite(c, TREE, pal, tx * TS, ty * TS); block(tx, ty + 0, 1, 1); };
  for (let x = 0; x < MW; x += 2) { if (x < 34 || x > 38) { if (![22, 23, 24].includes(x)) tree(x, 0); } }
  for (let y = 2; y < MH; y += 2) { if (y !== 18) tree(0, y); }
  for (let x = 0; x < 34; x += 2) if (![6, 13].includes(x)) tree(x, 30);
  for (let x = 38; x < MW; x += 2) tree(x, 30); for (let y = 8; y < MH; y += 2) if (y !== 18 && y !== 20) tree(47, y);
  [[1, 27], [2, 28], [3, 29], [1, 25], [2, 26]].forEach(([x, y]) => tree(x, y));
  [[16, 3], [30, 3], [16, 8], [31, 8]].forEach(([x, y]) => tree(x, y, TPINK));
  [[32, 11], [12, 18 - 3], [33, 26], [21, 26], [9, 18 + 3]].forEach(([x, y]) => tree(x, y));
  // where each kanji hides (a sparkle you can inspect)
  spots.push({ k: '山', tx: 41, ty: 7, hint: 'At the foot of the mountain' }, { k: '川', tx: 34, ty: 9, hint: 'By the river' }, { k: '木', tx: 32, ty: 12, hint: 'Under a big tree' },
    { k: '森', tx: 4, ty: 27, hint: 'In the little forest' }, { k: '田', tx: 39, ty: 25, hint: 'Next to the rice field' }, { k: '日', tx: 24, ty: 12, hint: 'A sunny spot' },
    { k: '火', tx: 33, ty: 22, hint: 'By the campfire' }, { k: '水', tx: 30, ty: 14, hint: 'At the well' }, { k: '門', tx: 22, ty: 11, hint: 'At the dojo gate' });
  TG.world = cv; TG.solid = solid; TG.labels = labels; TG.spots = spots;
}

/* ---------- people and places ---------- */
const DOORS = [
  { tx: 23, ty: 10, id: 'dojo', name: '道場', en: 'Dojo' }, { tx: 7, ty: 8, id: 'school', name: '学校', en: 'School' }, { tx: 6, ty: 16, id: 'konbini', name: 'コンビニ', en: 'Konbini' },
  { tx: 16, ty: 21, id: 'cafe', name: 'カフェ', en: 'Café' }, { tx: 6, ty: 21, id: 'home', name: '家', en: 'Home' }, { tx: 43, ty: 17, id: 'station', name: '駅', en: 'Station' },
  { tx: 19, ty: 14, id: 'board', name: '掲示板', en: 'Notice board' }, { tx: 22, ty: 20, id: 'books', name: '本屋', en: 'Bookshop · your Anki decks' }
];
function townNpcs() {
  TG.npcs = [
    { id: 'yui', name: 'ゆい', spr: 'yui', x: 26 * TS, y: 20.5 * TS, home: [24 * TS, 20.5 * TS, 30 * TS], vx: .25 },
    { id: 'sensei', name: '先生', spr: 'sensei', x: 25.2 * TS, y: 10 * TS },
    { id: 'jii', name: 'おじいさん', spr: 'jii', x: 26.5 * TS, y: 14.6 * TS },
    { id: 'dog', name: 'ポチ', spr: 'dog', x: 9 * TS, y: 20.5 * TS, home: [8 * TS, 20.5 * TS, 12 * TS], vx: .35 },
    { id: 'cat', name: 'タマ', spr: 'cat', x: 10.5 * TS, y: 16.2 * TS }
  ];
}

/* ---------- conversations (role-plays with staff use the same engine as Free chat) ---------- */
const TOWN_TALKS = {
  konbini: { who: '店員', av: '🏪', n: {
    start: { b: [['いらっしゃいませ〜', 'Welcome!'], ['お{弁当|べんとう}、{温|あたた}めますか？', 'Shall I heat up your bento?']], y: 'bag', n: 'bag', o: [['はい、お{願|ねが}いします', 'Yes, please', 'bag'], ['{大丈夫|だいじょうぶ}です', 'No, it’s fine', 'bag']], a: 'bag' },
    bag: { b: [['{袋|ふくろ}はご{利用|りよう}ですか？', 'Would you like a bag?']], y: 'chop', n: 'chop', o: [['はい', 'Yes', 'chop'], ['いいえ、{大丈夫|だいじょうぶ}です', 'No, I’m fine', 'chop']], a: 'chop' },
    chop: { b: [['お{箸|はし}はおつけしますか？', 'Would you like chopsticks?']], o: [['お{願|ねが}いします', 'Please', 'pay'], ['いりません', 'I don’t need them', 'pay']], a: 'pay' },
    pay: { b: [['{全部|ぜんぶ}で{580円|ごひゃくはちじゅうえん}です', 'That’s 580 yen in total'], ['お{支払|しはら}いは？', 'How would you like to pay?']], o: [['カードで', 'By card', 'card'], ['{現金|げんきん}で', 'In cash', 'cash']], a: 'card' },
    card: { b: [['こちらにタッチお{願|ねが}いします', 'Please tap here']], go: 'end' },
    cash: { b: [['{1000円|せんえん}お{預|あず}かりします', 'Out of 1,000 yen'], ['{420円|よんひゃくにじゅうえん}のお{返|かえ}しです', 'Here’s 420 yen change']], go: 'end' },
    end: { b: [['ありがとうございました〜', 'Thank you very much!']], end: true } } },
  cafe: { who: '店員', av: '☕', n: {
    start: { b: [['いらっしゃいませ！{店内|てんない}でお{召|め}し{上|あ}がりですか？', 'Welcome! Eating in?']], o: [['はい、{店内|てんない}で', 'Yes, eating in', 'order'], ['{持|も}ち{帰|かえ}りで', 'To take away', 'order']], a: 'order' },
    order: { b: [['ご{注文|ちゅうもん}はお{決|き}まりですか？', 'Are you ready to order?']], cap: 'x', o: [['コーヒーをください', 'A coffee, please', 'size'], ['{抹茶|まっちゃ}ラテをお{願|ねが}いします', 'A matcha latte, please', 'size'], ['おすすめは{何|なん}ですか？', 'What do you recommend?', 'rec']], a: 'size' },
    rec: { b: [['{季節限定|きせつげんてい}のさくらラテがおすすめです🌸', 'The seasonal sakura latte is our recommendation 🌸']], o: [['じゃあ、それで', 'I’ll have that then', 'size'], ['コーヒーにします', 'I’ll have a coffee', 'size']], a: 'size' },
    size: { b: [['サイズはどうなさいますか？', 'What size would you like?']], o: [['Sで', 'Small', 'hot'], ['Mで', 'Medium', 'hot'], ['Lで', 'Large', 'hot']], a: 'hot' },
    hot: { b: [['ホットとアイス、どちらにしますか？', 'Hot or iced?']], o: [['ホットで', 'Hot', 'pay'], ['アイスで', 'Iced', 'pay']], a: 'pay' },
    pay: { b: [['{450円|よんひゃくごじゅうえん}です', 'That’s 450 yen'], ['{少々|しょうしょう}お{待|ま}ちください', 'Just a moment please']], go: 'end' },
    end: { b: [['お{待|ま}たせしました！ごゆっくりどうぞ', 'Thank you for waiting! Enjoy']], end: true } } }
};

/* a talk runs one node at a time: her lines appear one by one, then your choices (or type your own) */
function talkStart(kind, id) {
  let topic, who, av;
  if (kind === 'yui') { topic = offTopic(id) || OFF_TOPICS[(Math.random() * OFF_TOPICS.length) | 0]; who = 'ゆい'; av = '🌸'; }
  else { const t = TOWN_TALKS[id]; topic = { id, n: t.n }; who = t.who; av = t.av; }
  TG.talk = { topic, who, av, node: 'start', lines: [], shown: 0, slots: { name: OFF.slots.name }, mine: null, end: false };
  talkGo('start');
}
function talkGo(key) {
  const T = TG.talk, n = T.topic.n; let node = n[key]; let lines = [...node.b]; T.node = key;
  while (node.go) { node = n[node.go]; T.node = Object.keys(n).find(k => n[k] === node); lines = lines.concat(node.b); }
  const save = OFF.slots; OFF.slots = T.slots; T.lines = lines.map(offLine); OFF.slots = save;
  T.shown = 1; T.end = !!node.end; townUI();
}
function talkReply(text) {
  const T = TG.talk; if (!T) return; const node = T.topic.n[T.node];
  T.mine = { t: text, fix: offCasual(text) && T.who === 'ゆい' ? offCasual(text) : null };
  if (node.cap === 'name') { const nm = offName(text); if (nm) T.slots.name = nm; }
  if (node.cap === 'x') T.slots.x = offThing(text) || '';
  const o = offMatchOpt(text, node.o), yn = offYesNo(text);
  const next = o ? o[2] : yn === 'y' && node.y ? node.y : yn === 'n' && node.n ? node.n : node.a || (node.o && node.o[0][2]);
  logAct(false, 'vocab'); addXP(5);
  talkGo(next);
}

/* ---------- quiz battle with Sensei: 3 hits to win, 3 misses and you lose ---------- */
function battleStart() {
  const qs = [];
  if (ANKI.items.length >= 8) {
    // your Anki deck words: due and shaky ones first, then any; every Deck quiz question type, with your deck's voice and sentences
    const now = Date.now(), its = ANKI.items, due = shuffle(its.filter(x => progress[x.id] && (isDue(x.id, now) || status(x.id) === 'learning')));
    const weak = its.filter(x => progress[x.id] && progress[x.id].w > 0 && !due.includes(x)).sort((a, b) => progress[b.id].w - progress[a.id].w);
    const rest = shuffle(its.filter(x => !due.includes(x) && !weak.includes(x)));
    for (const x of [...due, ...weak, ...rest]) { if (qs.length >= 12) break; const q = ankiQuizQ(x, its); if (q) qs.push(q); }
  }
  if (qs.length < 5) {
    const pool = (DATA.vocab.N5 || []).filter(x => x.w && x.m);
    for (const x of shuffle(pool).slice(0, 12)) { const q = makeQ('vocab', x, pick(['jp2en', 'en2jp'])); if (q) qs.push(q); }
  }
  TG.battle = { qs, i: 0, me: 3, foe: 3, answered: -1, ok: null, done: false, deck: ANKI.items.length >= 8 && qs.some(q => q.item && q.item.dk) };
  townUI(); battleSay();
}
const battleSay = () => { const B = TG.battle, q = B && !B.done && B.qs[B.i]; if (q && q.autoplay) setTimeout(() => playAudio(q.autoplay), 300); };
function battleAns(k) {
  const B = TG.battle; if (!B || B.answered >= 0) return; const q = B.qs[B.i], ok = !!q.opts[k].ok;
  B.answered = k; B.ok = ok; if (ok) B.foe--; else B.me--;
  rec(q.item, ok);
  if (B.foe <= 0 || B.me <= 0) { B.done = true; if (B.foe <= 0) { TOWN.beat++; townSave(); addXP(60); } }
  townUI();
  const el = $(ok ? '.tb-foe' : '.tb-me'); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
}
function battleNext() { const B = TG.battle; if (!B) return; if (B.done || B.i + 1 >= B.qs.length) { TG.battle = null; townUI(); return; } B.i++; B.answered = -1; B.ok = null; townUI(); battleSay(); }

/* ---------- interacting ---------- */
function townInteract() {
  if (TG.talk || TG.battle || TG.card) return;
  const n = TG.near; if (!n) return;
  TG.keys = {};
  if (n.type === 'npc') {
    const id = n.o.id; TOWN.met[id] = 1; townSave();
    if (id === 'yui') { TG.card = { k: 'yuiTopics' }; townUI(); }
    else if (id === 'sensei') { TG.card = { k: 'sensei' }; townUI(); }
    else if (id === 'jii') { const w = wordOfDay(); TG.card = { k: 'jii', w: w && w.x }; townUI(); if (w && w.x && w.x.au) playAudio(w.x.au); }
    else if (id === 'dog') { TG.card = { k: 'pet', who: 'ポチ', say: 'わん！わんわん！🐕', en: 'Woof! Woof woof!', word: ['犬', 'いぬ', 'dog'] }; townUI(); }
    else if (id === 'cat') { TG.card = { k: 'pet', who: 'タマ', say: 'にゃ〜ん🐈', en: 'Meow~', word: ['猫', 'ねこ', 'cat'] }; townUI(); }
  } else if (n.type === 'spot') {
    const s = n.o, first = !TOWN.found[s.k]; TOWN.found[s.k] = today(); townSave(); if (first) addXP(20);
    TG.card = { k: 'kanji', s, first }; townUI();
  } else if (n.type === 'door') {
    const d = n.o;
    if (d.id === 'konbini' || d.id === 'cafe') { talkStart('staff', d.id); return; }
    TG.card = { k: 'door', d }; townUI();
  }
}
function townDoorGo(id) {
  TG.card = null; townUI();
  S.fromPlay = true; townSave();
  if (id === 'dojo') { const us = planUnits('N5'), u = us.find(x => !unitDone(x) && !unitKnown(x)) || us[0]; if (u) App.lesson(u.id); else App.go('path'); }
  else if (id === 'station') { App.lesson(nextUnit('travel').id); }
  else if (id === 'school') { S.fromPlay = false; S.view = 'play'; S.back = { view: 'play' }; startCards('vocab'); render(); }   // the review session comes back to the town
  else if (id === 'home') { S.fromPlay = false; App.go('home'); }
  else if (id === 'quick') { S.dq = { sel: ANKI.decks.map(d => d.id), n: 10, focus: 'mix' }; ankiStartQuiz(); }
  else if (id === 'dquiz') { App.dquiz(); }
  else if (id === 'extras') { const u = nextUnit('anki'); if (u) App.lesson(u.id); }
  else if (id === 'board') { App.go('home'); }
}

/* ---------- the overlay: flat-style cards on top of the pixel town ---------- */
function townUI() {
  const box = $('#townui'); if (!box) return;
  const hud = `<div class="th-l"><b>はじまりの町</b><span class="tag lv" style="--lc:var(--n5)">N5</span></div>
    <div class="th-r"><span title="Kanji found">字 ${Object.keys(TOWN.found).length}/${TG.spots.length}</span><span>⭐ ${fmtN(game.xp)}</span><button class="ghost" onclick="App.go('home')" title="Leave the town" aria-label="Leave the town">✕</button></div>`;
  let card = '';
  const T = TG.talk, B = TG.battle, C = TG.card;
  if (T) {
    const line = T.lines[T.shown - 1] || { j: '', e: '' }, last = T.shown >= T.lines.length, node = T.topic.n[T.node];
    card = `<div class="tcard"><div class="tc-av">${T.av}<b>${esc(T.who)}</b></div><div class="tc-body">
      <div class="tc-say jp">${ruby(fillFuri(line.j), true)}</div><button class="ghost len" onclick="this.textContent=this.dataset.e;this.classList.add('on')" data-e="${esc(line.e)}">English</button>
      ${T.mine && T.shown === 1 && T.mine.fix && T.mine.fix.better ? `<div class="cfix"><span class="cf-k">More natural</span><span class="jp">${esc(T.mine.fix.better)}</span></div>` : ''}
      <div class="tc-acts">${!last ? `<button class="btn sm" onclick="App.townTalkNext()">Next ▶</button>`
        : T.end ? `<button class="btn sm" onclick="App.townClose()">Bye! またね</button>`
        : `${(node.o || []).map((o, k) => `<button class="copt" onclick="App.townOpt(${k})"><span class="jp">${ruby(o[0], true)}</span><small>${esc(o[1])}</small></button>`).join('')}
           <form class="tc-type" onsubmit="event.preventDefault();App.townType(this.q.value)"><input name="q" lang="ja" placeholder="…or type your reply" autocomplete="off"><button class="btn sm">Send</button></form>`}</div></div></div>`;
  } else if (B) {
    const q = B.qs[B.i], hearts = n => '❤️'.repeat(Math.max(0, n)) + '🤍'.repeat(3 - Math.max(0, n));
    card = `<div class="tcard tbattle"><div class="tb-top"><div class="tb-me"><b>You</b>${hearts(B.me)}</div><b class="tb-vs">VS</b><div class="tb-foe"><b>先生</b>${hearts(B.foe)}</div></div>
      ${B.done ? `<div class="tb-end">${B.foe <= 0 ? '<b>勝ち！ You win!</b><span>+60 XP. 先生: 「よくできました！」</span>' : '<b>負け… You lost</b><span>先生: 「また<ruby>挑戦<rt>ちょうせん</rt></ruby>しなさい」 Try again any time.</span>'}</div><div class="tc-acts"><button class="btn sm" onclick="App.townBattleNext()">Back to town</button><button class="btn sm line" onclick="App.townBattle()">Rematch</button></div>`
        : `<div class="tb-q">${q.prompt}</div><div class="hint">${esc(q.hint || '')}</div><div class="choices grid2">${q.opts.map((o, k) => `<button class="choice${B.answered >= 0 ? (o.ok ? ' ok' : k === B.answered ? ' bad' : ' dim') : ''}" onclick="App.townAns(${k})"${B.answered >= 0 ? ' disabled' : ''}><span>${o.html}</span></button>`).join('')}</div>
        ${B.answered >= 0 ? `<div class="tc-acts"><span class="tb-res">${B.ok ? '💥 Hit!' : '😵 Ouch!'}</span><button class="btn sm" onclick="App.townBattleNext()">Next ▶</button></div>` : ''}`}</div>`;
  } else if (C) {
    if (C.k === 'kanji') card = `<div class="tcard"><div class="tc-body" style="width:100%"><div class="ls-k">${C.first ? 'Kanji found! +20 XP' : 'You found this one already'} · ${esc(C.s.hint)}</div>${kpStrip(C.s.k)}
      <div class="tc-acts"><button class="btn sm line" onclick="App.townKanji('${C.s.k}')">Open ${C.s.k}</button><button class="btn sm" onclick="App.townClose()">OK</button></div></div></div>`;
    else if (C.k === 'door') card = `<div class="tcard"><div class="tc-av">${C.d.id === 'dojo' ? '🥋' : C.d.id === 'school' ? '🏫' : C.d.id === 'station' ? '🚉' : C.d.id === 'home' ? '🏠' : C.d.id === 'books' ? '📚' : '📋'}<b>${esc(C.d.name)}</b></div><div class="tc-body">
      <div class="tc-say">${C.d.id === 'dojo' ? (() => { const us = planUnits('N5'), u = us.find(x => !unitDone(x) && !unitKnown(x)); return u ? `Next N5 lesson: <b>${esc(u.t)}</b><br><span class="muted">${esc(u.s)}</span>` : 'You’ve finished every N5 lesson!'; })()
        : C.d.id === 'school' ? `${dueCount() ? `<b>${fmtN(dueCount())}</b> reviews are due.` : 'Nothing due right now.'} Review your words with flashcards.`
        : C.d.id === 'station' ? `Travel Japanese: <b>${esc(nextUnit('travel').t)}</b>`
        : C.d.id === 'home' ? 'Back home: leave the town and go to the main app.'
        : C.d.id === 'books' ? (() => { const its = ANKI.items, kn = its.filter(x => status(x.id) === 'known').length, du = its.filter(x => isDue(x.id)).length, ex = ANKI.extra.length;
            return `<b>いらっしゃいませ！</b> Your Anki decks: ${ANKI.decks.map(d => esc(d.name)).join(', ')}<br><span class="muted">${fmtN(its.length)} words · ${fmtN(kn)} known · ${fmtN(du)} due${ex ? ` · ${fmtN(ex)} extra words not on the JLPT lists` : ''}</span>`; })()
        : `<b>今日のしごと · Today’s jobs</b><br>${dueCount() ? `📚 ${fmtN(dueCount())} reviews at the school<br>` : ''}🥋 A lesson at the dojo<br>💬 Chat with Yui in the plaza<br>${ANKI.decks.length ? '📚 Quiz your Anki decks at the bookshop<br>' : ''}字 Find the hidden kanji (${Object.keys(TOWN.found).length}/${TG.spots.length})`}</div>
      <div class="tc-acts">${C.d.id === 'board' ? '' : C.d.id === 'books' ? `<button class="btn sm" onclick="App.townDoor('quick')">Quick deck quiz · 10</button><button class="btn sm line" onclick="App.townDoor('dquiz')">Choose a quiz</button>${ankiUnits().length ? `<button class="btn sm line" onclick="App.townDoor('extras')">Deck extras lesson</button>` : ''}` : `<button class="btn sm" onclick="App.townDoor('${C.d.id}')">${C.d.id === 'home' ? 'Go home' : 'Go in'}</button>`}<button class="btn sm line" onclick="App.townClose()">${C.d.id === 'board' ? 'OK' : 'Not now'}</button></div></div></div>`;
    else if (C.k === 'yuiTopics') card = `<div class="tcard"><div class="tc-av">🌸<b>ゆい</b></div><div class="tc-body"><div class="tc-say jp">あ、おはよ〜！なに{話|はな}す？`.replace('{話|はな}', '<ruby>話<rt>はな</rt></ruby>') + `</div>
      <div class="tc-topics">${shuffle(OFF_TOPICS).slice(0, 6).map(t => `<button class="chip" onclick="App.townYui('${t.id}')"><span class="jp">${ruby(t.t, true)}</span><small>${esc(t.en)}</small></button>`).join('')}</div>
      <div class="tc-acts"><button class="btn sm line" onclick="App.townClose()">またね</button></div></div></div>`;
    else if (C.k === 'sensei') card = `<div class="tcard"><div class="tc-av">🥋<b>先生</b></div><div class="tc-body"><div class="tc-say">「{勝負|しょうぶ}だ！」 ${ANKI.items.length >= 8 ? 'A quiz battle on <b>your Anki deck words</b>, the ones due or you get wrong first: meaning, reading, listening and your deck’s sentences.' : 'A quiz battle on N5 words.'} 3 right answers wins, 3 wrong and you lose.${TOWN.beat ? ` <span class="muted">You’ve won ${TOWN.beat} time${TOWN.beat === 1 ? '' : 's'}.</span>` : ''}`.replace('{勝負|しょうぶ}', '<ruby>勝負<rt>しょうぶ</rt></ruby>') + `</div>
      <div class="tc-acts"><button class="btn sm" onclick="App.townBattle()">はい！ Fight</button><button class="btn sm line" onclick="App.townClose()">Not now</button></div></div></div>`;
    else if (C.k === 'jii') card = `<div class="tcard"><div class="tc-av">👴<b>おじいさん</b></div><div class="tc-body"><div class="tc-say">今日の言葉じゃ… <span class="muted">Today’s word:</span></div>
      ${C.w ? `<div class="tc-word jp">${ruby(C.w.f || C.w.w, true)} ${sayBtn(C.w.au)}</div><div class="muted">${esc(C.w.m)}</div>` : ''}<div class="tc-acts">${C.w ? `<button class="btn sm line" onclick="App.townWord('${esc(C.w.id)}')">Open the word</button>` : ''}<button class="btn sm" onclick="App.townClose()">ありがとう！</button></div></div></div>`;
    else if (C.k === 'intro') card = `<div class="tcard"><div class="tc-av">🏯<b>はじまりの町</b></div><div class="tc-body"><div class="tc-say">ようこそ！ Welcome to your N5 town.</div>
      <div class="muted" style="line-height:1.6">🥋 The <b>dojo</b> teaches your next lesson · 🏫 the <b>school</b> runs your reviews · 🚉 the <b>station</b> has Travel lessons<br>🏪 Shop at the <b>konbini</b> and order at the <b>café</b> in real Japanese · 🌸 chat with <b>Yui</b> · 🥋 beat <b>Sensei</b> in a quiz battle<br>✨ Sparkles hide kanji where they came from: find all ${TG.spots.length}!</div>
      <div class="tc-acts"><button class="btn sm" onclick="App.townClose()">Let’s go!</button></div></div></div>`;
    else if (C.k === 'pet') card = `<div class="tcard"><div class="tc-av">${C.who === 'ポチ' ? '🐕' : '🐈'}<b>${C.who}</b></div><div class="tc-body"><div class="tc-say jp">${esc(C.say)}</div><div class="muted">${esc(C.en)} · <span class="jp">${ruby(`{${C.word[0]}|${C.word[1]}}`, true)}</span> = ${C.word[2]}</div><div class="tc-acts"><button class="btn sm" onclick="App.townClose()">かわいい！</button></div></div></div>`;
  }
  const n = TG.near, prompt = !card && n ? `<button class="tprompt" onclick="App.townA()"><b>A</b> ${n.type === 'npc' ? `Talk to ${esc(n.o.name)}` : n.type === 'spot' ? 'Look closer ✨' : `${esc(n.o.name)} · ${esc(n.o.en)}`}</button>` : '';
  box.innerHTML = `<div class="thud">${hud}</div>${prompt}${card ? `<div class="twrap">${card}</div>` : ''}
    <div class="tpad${card ? ' hide' : ''}" aria-hidden="true"><div class="dpad">${['up', 'left', 'right', 'down'].map(d => `<button data-d="${d}" class="d-${d}">${{ up: '▲', left: '◀', right: '▶', down: '▼' }[d]}</button>`).join('')}</div><button class="abtn" onclick="App.townA()">A</button></div>`;
  hydrate(box);
  box.querySelectorAll('.dpad button').forEach(b => {
    const d = b.dataset.d, on = e => { e.preventDefault(); TG.keys[d] = 1; TG.target = null; }, off = e => { e.preventDefault(); TG.keys[d] = 0; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });
  const inp = box.querySelector('.tc-type input'); if (inp && CHAT.roma) inp.addEventListener('input', () => { inp.value = romaToKana(inp.value); });
}

/* ---------- movement, camera, drawing ---------- */
const walkable = (px, py) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); return tx >= 0 && ty >= 0 && tx < MW && ty < MH && !TG.solid[ty][tx]; };
function townStep(dt) {
  if (TG.talk || TG.battle || TG.card) return;
  let dx = 0, dy = 0; const k = TG.keys;
  if (k.left) dx -= 1; if (k.right) dx += 1; if (k.up) dy -= 1; if (k.down) dy += 1;
  if (!dx && !dy && TG.target) { const tx = TG.target[0] - TOWN.x, ty = TG.target[1] - TOWN.y; if (Math.abs(tx) + Math.abs(ty) < 3) TG.target = null; else { dx = Math.abs(tx) > 2 ? Math.sign(tx) : 0; dy = Math.abs(ty) > 2 ? Math.sign(ty) : 0; } }
  const sp = 1.4 * dt / 16.7;
  if (dx || dy) {
    if (dx && dy) { dx *= .72; dy *= .72; }
    TOWN.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    const nx = TOWN.x + dx * sp, ny = TOWN.y + dy * sp, feet = (x, y) => walkable(x - 5, y - 2) && walkable(x + 5, y - 2) && walkable(x - 5, y + 3) && walkable(x + 5, y + 3) && !TG.npcs.some(n => Math.abs(n.x - x) < 9 && Math.abs(n.y - y) < 6);
    let moved = false;
    if (feet(nx, TOWN.y)) { TOWN.x = nx; moved = true; } if (feet(TOWN.x, ny)) { TOWN.y = ny; moved = true; }
    if (!moved) TG.target = null;
    TG.walkT += dt;
  } else TG.walkT = 0;
  // wandering people and the dog
  for (const n of TG.npcs) if (n.home) { n.x += n.vx * dt / 16.7; if (n.x < n.home[0] || n.x > n.home[2]) n.vx = -n.vx; n.flip = n.vx > 0; if (Math.abs(n.x - TOWN.x) < 14 && Math.abs(n.y - TOWN.y) < 10) n.x -= n.vx * dt / 16.7; }
  // what's next to you
  const near = (x, y, r) => Math.abs(x - TOWN.x) < r && Math.abs(y - TOWN.y) < r;
  let found = null;
  for (const n of TG.npcs) if (near(n.x, n.y, 20)) { found = { type: 'npc', o: n }; break; }
  if (!found) for (const d of DOORS) if ((d.id !== 'books' || ANKI.decks.length) && near(d.tx * TS + 8, d.ty * TS + 8, 21)) { found = { type: 'door', o: d }; break; }
  if (!found) for (const s of TG.spots) if (near(s.tx * TS + 8, s.ty * TS + 8, 16)) { found = { type: 'spot', o: s }; break; }
  if ((found && found.o) !== (TG.near && TG.near.o)) { TG.near = found; townUI(); }
}
function townDraw(now) {
  const c = TG.ctx, cv = TG.cv; if (!c) return;
  const S2 = TG.scale, vw = cv.width / S2, vh = cv.height / S2;
  const camX = Math.max(0, Math.min(MW * TS - vw, TOWN.x - vw / 2)), camY = Math.max(0, Math.min(MH * TS - vh, TOWN.y - vh / 2));
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#62AE3D'; c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(TG.world, camX, camY, vw, vh, 0, 0, vw * S2, vh * S2);
  // sparkles on kanji you haven't found
  for (const s of TG.spots) { if (TOWN.found[s.k]) continue; const tw = (Math.sin(now / 220 + s.tx) + 1) / 2, x = (s.tx * TS + 8 - camX) * S2, y = (s.ty * TS + 8 - camY) * S2;
    c.fillStyle = `rgba(255,248,180,${.5 + tw * .5})`; const r = (2 + tw * 2) * S2; c.fillRect(x - r, y - S2 / 2, r * 2, S2); c.fillRect(x - S2 / 2, y - r, S2, r * 2); }
  // people, sorted so lower ones are in front
  const step = TG.walkT ? Math.floor(TG.walkT / 140) % 2 : 0;
  const pl = { me: 1, y: TOWN.y, x: TOWN.x };
  const all = [...TG.npcs, pl].sort((a, b) => a.y - b.y);
  for (const o of all) {
    const bob = o.me ? 0 : Math.round(Math.sin(now / 400 + o.x) * .6);
    const sx = Math.round(o.x - 8 - camX), sy = Math.round(o.y - 14 - camY) + bob;
    let rows, pal = o.spr === 'cat' ? CATPAL : SPAL, flip = false;
    if (o.me) { rows = TOWN.dir === 'up' ? SPR.pUp : TOWN.dir === 'down' ? SPR.pDown : SPR.pSide; flip = TOWN.dir === 'right';
      if (step) rows = rows.map((r, j) => j >= 13 ? (j === 15 ? r.replace('KKK..KKK', '.KKK.KK.').replace('KK..KK', 'KK...K') : r) : r); }
    else { rows = SPR[o.spr]; flip = !!o.flip; }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect((sx + 3) * S2, (sy + 15) * S2, 10 * S2, 2 * S2);
    drawRows(c, rows, pal, sx, sy, S2, flip);
  }
  // signs (crisp text at screen size)
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const l of TG.labels) { const x = (l.x - camX) * S2, y = (l.y - camY) * S2; if (x < -60 || y < -20 || x > cv.width + 60 || y > cv.height + 20) continue;
    c.font = `700 ${l.size * S2}px "Zen Kaku Gothic New","Noto Sans JP",sans-serif`; c.fillStyle = l.col; c.fillText(l.t, x, y); }
  // names over people you're next to
  if (TG.near && TG.near.type === 'npc') { const n = TG.near.o, x = (n.x - camX) * S2, y = (n.y - 22 - camY) * S2; c.font = `700 ${6 * S2}px "Zen Kaku Gothic New","Noto Sans JP",sans-serif`;
    const w = c.measureText(n.name).width + 6 * S2; c.fillStyle = 'rgba(30,34,54,.85)'; c.fillRect(x - w / 2, y - 5 * S2, w, 10 * S2); c.fillStyle = '#fff'; c.fillText(n.name, x, y); }
}
const drawRows = (c, rows, pal, x, y, s, flip) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const col = pal[r[i]]; if (!col) continue; c.fillStyle = col; c.fillRect((x + (flip ? r.length - 1 - i : i)) * s, (y + j) * s, s, s); } });
function townLoop(now) {
  if (S.view !== 'play' || S.session || !TG.cv || !document.body.contains(TG.cv)) { TG.raf = 0; townSave(); return; }
  const dt = Math.min(50, now - (TG.last || now)); TG.last = now;
  townStep(dt); townDraw(now);
  if (now - (TG.saveT || 0) > 3000) { TG.saveT = now; townSave(); }
  TG.raf = requestAnimationFrame(townLoop);
}
function townMount() {
  const cv = $('#towncv'); if (!cv) return;
  if (!TG.world || TG.decks !== ANKI.decks.length) { TG.decks = ANKI.decks.length; townBuild(); if (!TG.npcs.length) townNpcs(); }   // redraw when decks are added or removed
  const wrap = cv.parentElement, W = wrap.clientWidth, H = wrap.clientHeight;
  TG.scale = W < 520 ? 2 : 3;
  cv.width = W; cv.height = H; TG.cv = cv; TG.ctx = cv.getContext('2d');
  cv.onpointerdown = e => { if (TG.talk || TG.battle || TG.card) return; const r = cv.getBoundingClientRect(), S2 = TG.scale, vw = cv.width / S2, vh = cv.height / S2;
    const camX = Math.max(0, Math.min(MW * TS - vw, TOWN.x - vw / 2)), camY = Math.max(0, Math.min(MH * TS - vh, TOWN.y - vh / 2));
    const wx = (e.clientX - r.left) / S2 + camX, wy = (e.clientY - r.top) / S2 + camY;
    if (TG.near && Math.abs(wx - TOWN.x) < 18 && Math.abs(wy - TOWN.y) < 18) { townInteract(); return; }
    TG.target = [wx, wy]; };
  if (!TOWN.met.intro) { TOWN.met.intro = 1; townSave(); TG.card = { k: 'intro' }; }
  townUI();
  if (!TG.raf) { TG.last = 0; TG.raf = requestAnimationFrame(townLoop); }
}
document.addEventListener('keydown', e => {
  if (S.view !== 'play' || S.session || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
  const d = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code];
  if (d) { TG.keys[d] = 1; TG.target = null; e.preventDefault(); }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); if (TG.talk) { const T = TG.talk; if (T.shown < T.lines.length) App.townTalkNext(); } else if (TG.card || TG.battle) {} else townInteract(); }
  if (e.code === 'Escape') App.townClose();
});
document.addEventListener('keyup', e => { const d = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code]; if (d) TG.keys[d] = 0; });
window.addEventListener('resize', () => { if (S.view === 'play' && !S.session) townMount(); });

function vPlay() {
  return `<div class="town"><canvas id="towncv" aria-label="The town: walk with the arrow keys or the pad, press A or Space to talk"></canvas><div id="townui"></div></div>
    <p class="note town-help">Walk with the arrow keys / WASD, the pad, or tap where to go. Talk and go in with <b>Space</b>, <b>Enter</b> or <b>A</b>.</p>`;
}
const townApp = {
  townA() { if (TG.talk) { const T = TG.talk; if (T.shown < T.lines.length) { App.townTalkNext(); return; } } townInteract(); },
  townClose() { TG.talk = null; TG.card = null; TG.battle = null; townUI(); },
  townTalkNext() { const T = TG.talk; if (!T) return; T.shown = Math.min(T.lines.length, T.shown + 1); townUI(); },
  townOpt(k) { const T = TG.talk; const node = T && T.topic.n[T.node]; if (!node || !node.o || !node.o[k]) return; talkReply(plain(node.o[k][0])); },
  townType(v) { const t = String(v || '').trim(); if (t) talkReply(CHAT.roma ? romaToKana(t, true) : t); },
  townYui(id) { TG.card = null; talkStart('yui', id); },
  townBattle() { TG.card = null; battleStart(); },
  townAns: battleAns, townBattleNext: battleNext,
  townDoor: townDoorGo,
  townKanji(k) { App.townClose(); openSheet('k:' + k); },
  townWord(id) { App.townClose(); openSheet(id); }
};
Object.assign(App, townApp);   // this file loads after the main script
/* =====================================================================
   USAGE DATA, written by hand for this app and checked word by word:
   topic lists, collocations, notes on common mistakes with words, and common
   grammar mistakes (N5/N4). Words are matched by their JMdict sequence number
   (from the JLPT lists), falling back to spelling|reading.
   Generated from the source lists in tools/usage/ (python3 tools/usage/build_js.py).
   ===================================================================== */
const TOPICS = [{"id":"greetings","name":"Greetings and set phrases","w":[[1612820,"おはよう"],[1289400,"こんにちは"],[1289480,"こんばんは"],[1291050,"さようなら"],[1586820,"ありがとう"],[1009000,"どうも"],[1295060,"すみません"],[1270680,"ごめんなさい"],[1625780,"はじめまして"],[1189130,"どうぞ"],[1224890,"よろしく"],[1001720,"お願いします"],[1410800,"いただきます"],[1270520,"ごちそうさま"],[2020140,"いってきます"],[2088750,"いってらっしゃい"],[1612780,"お帰り|おかえり"],[1320230,"失礼|しつれい"],[0,"お元気で|おげんきで"],[1414150,"大丈夫|だいじょうぶ"],[1151120,"挨拶|あいさつ"],[1270810,"お礼|おれい"],[1002570,"お疲れ様|おつかれさま"],[1001780,"おやすみなさい"],[1538960,"ただいま"],[2020140,"行ってきます|いってきます"],[1001740,"お帰りなさい|おかえりなさい"],[1270670,"ごめん"],[1012550,"もしもし"]]},{"id":"family","name":"Family","w":[[1192150,"家族|かぞく"],[1497610,"父|ちち"],[1514990,"母|はは"],[1249900,"兄|あに"],[1307630,"姉|あね"],[1581930,"弟|おとうと"],[1524590,"妹|いもうと"],[1602710,"両親|りょうしん"],[1249960,"兄弟|きょうだい"],[1396840,"祖父|そふ"],[1396860,"祖母|そぼ"],[1496480,"夫|おっと"],[1294330,"妻|つま"],[1270390,"御主人|ごしゅじん"],[1179330,"奥さん|おくさん"],[1404390,"息子|むすこ"],[1531190,"娘|むすめ"],[1307850,"子供|こども"],[1383260,"赤ちゃん|あかちゃん"],[1365040,"親|おや"],[1002590,"お父さん|おとうさん"],[1002650,"お母さん|おかあさん"],[1001830,"お兄さん|おにいさん"],[1001990,"お姉さん|おねえさん"],[1002320,"おじいさん"],[1002330,"おばあさん"],[1607070,"伯父|おじ"],[1607100,"伯母|おば"],[2261490,"おじさん"],[2261500,"おばさん"],[1406230,"孫|まご"],[1365230,"親戚|しんせき"],[1430080,"長男|ちょうなん"],[1430040,"長女|ちょうじょ"],[1583640,"夫婦|ふうふ"],[1579490,"姉妹|しまい"],[1579780,"主人|しゅじん"],[1102140,"パパ"],[1002000,"お子さん|おこさん"],[1320900,"実家|じっか"]]},{"id":"food","name":"Food and drink","w":[[1358340,"食べ物|たべもの"],[1600430,"飲み物|のみもの"],[1270590,"御飯|ごはん"],[1586330,"朝御飯|あさごはん"],[1602340,"昼御飯|ひるごはん"],[1601340,"晩御飯|ばんごはん"],[1554310,"料理|りょうり"],[1463520,"肉|にく"],[1231580,"牛肉|ぎゅうにく"],[1457440,"豚肉|ぶたにく"],[1253020,"とり肉|とりにく"],[1578010,"魚|さかな"],[1537370,"野菜|やさい"],[1193060,"果物|くだもの"],[1549140,"卵|たまご"],[1231590,"牛乳|ぎゅうにゅう"],[1371260,"水|みず"],[1002430,"お茶|おちゃ"],[1280770,"紅茶|こうちゃ"],[1049180,"コーヒー"],[1329010,"酒|さけ"],[2796520,"ビール"],[1065950,"ジュース"],[1103090,"パン"],[1508750,"米|こめ"],[1576630,"塩|しお"],[1291600,"砂糖|さとう"],[1595020,"醤油|しょうゆ"],[1513060,"弁当|べんとう"],[1001710,"お菓子|おかし"],[1195670,"菓子|かし"],[1098620,"バター"],[1213400,"甘い|あまい"],[1365850,"辛い|からい"],[1486650,"美味しい|おいしい"],[1495000,"まずい"],[1244310,"苦い|にがい"],[1358280,"食べる|たべる"],[1169870,"飲む|のむ"],[1350600,"焼く|やく"],[1322540,"煮る|にる"],[1358490,"食事|しょくじ"],[1358550,"食堂|しょくどう"],[1526960,"味|あじ"],[1542730,"夕食|ゆうしょく"],[1428390,"朝食|ちょうしょく"],[1602330,"昼食|ちゅうしょく"],[1555480,"りんご"],[1528410,"みかん"],[1099420,"バナナ"],[1571460,"いちご"],[1380890,"すいか"],[1595650,"寿司|すし"],[1137720,"ラーメン"],[1440590,"天ぷら|てんぷら"],[1527050,"味噌汁|みそしる"],[1001890,"お好み焼き|おこのみやき"],[1096870,"ハンバーグ"]]},{"id":"shopping","name":"Shopping and money","w":[[1582120,"店|みせ"],[1589730,"買い物|かいもの"],[1473740,"買う|かう"],[1473950,"売る|うる"],[1473960,"売れる|うれる"],[1600160,"値段|ねだん"],[1283190,"高い|たかい"],[1153670,"安い|やすい"],[1001820,"お金|おかね"],[1175570,"円|えん"],[1296970,"財布|さいふ"],[1501620,"払う|はらう"],[1270550,"おつり"],[1490670,"品物|しなもの"],[1588550,"売り場|うりば"],[1083590,"デパート"],[1066710,"スーパー"],[1440670,"店員|てんいん"],[1226630,"客|きゃく"],[1411070,"袋|ふくろ"],[1263550,"現金|げんきん"],[1531040,"無料|むりょう"],[1554280,"料金|りょうきん"],[1382100,"税金|ぜいきん"],[1606950,"割引|わりびき"],[0,"安売り|やすうり"],[1347310,"商品|しょうひん"],[1426650,"注文|ちゅうもん"],[1583470,"品|しな"],[1553820,"両替|りょうがえ"],[1427170,"貯金|ちょきん"],[0,"値上がり|ねあがり"],[1053280,"コンビニ"],[1318480,"自動販売機|じどうはんばいき"],[1522240,"本屋|ほんや"],[1103480,"パン屋|パンや"],[1194560,"花屋|はなや"]]},{"id":"transport","name":"Getting around","w":[[1443530,"電車|でんしゃ"],[1420900,"地下鉄|ちかてつ"],[1098390,"バス"],[1076190,"タクシー"],[1323080,"車|くるま"],[1318290,"自転車|じてんしゃ"],[1318400,"自動車|じどうしゃ"],[1485470,"飛行機|ひこうき"],[1602800,"船|ふね"],[1175140,"駅|えき"],[1245570,"空港|くうこう"],[1385170,"切符|きっぷ"],[1355120,"乗る|のる"],[1589500,"降りる|おりる"],[1600470,"乗り換える|のりかえる"],[1172830,"運転|うんてん"],[1454080,"道|みち"],[1592970,"交差点|こうさてん"],[1359240,"信号|しんごう"],[1361590,"新幹線|しんかんせん"],[1228690,"急行|きゅうこう"],[1454750,"特急|とっきゅう"],[1279990,"港|みなと"],[1589040,"遅れる|おくれる"],[1444680,"渡る|わたる"],[1239730,"曲がる|まがる"],[1206110,"角|かど"],[1237410,"橋|はし"],[1435080,"停留所|ていりゅうじょ"],[1272280,"交通|こうつう"],[1600530,"乗り物|のりもの"],[1200840,"改札|かいさつ"],[1172870,"運転手|うんてんしゅ"],[1511760,"片道|かたみち"],[1179760,"往復|おうふく"],[1426920,"駐車場|ちゅうしゃじょう"],[1514320,"歩く|あるく"],[1332960,"終電|しゅうでん"],[1532710,"迷う|まよう"]]},{"id":"travel","name":"Travel","w":[[1553170,"旅行|りょこう"],[1553130,"旅館|りょかん"],[1122650,"ホテル"],[1543750,"予約|よやく"],[1214840,"観光|かんこう"],[1421290,"地図|ちず"],[1195430,"荷物|にもつ"],[1101510,"パスポート"],[1002500,"お土産|おみやげ"],[1250870,"景色|けしき"],[1183450,"温泉|おんせん"],[1203620,"外国|がいこく"],[1203650,"外国人|がいこくじん"],[1154860,"案内|あんない"],[1340000,"出発|しゅっぱつ"],[1449870,"到着|とうちゃく"],[1474850,"泊まる|とまる"],[1321900,"写真|しゃしん"],[1038350,"カメラ"],[1252090,"計画|けいかく"],[1201260,"海外|かいがい"],[1553120,"旅|たび"],[1260000,"見物|けんぶつ"],[1531600,"名所|めいしょ"],[1592250,"国|くに"],[1286400,"国際|こくさい"],[1553820,"両替|りょうがえ"],[1543240,"予定|よてい"],[1227610,"休暇|きゅうか"]]},{"id":"work","name":"Work","w":[[1304970,"仕事|しごと"],[1198550,"会社|かいしゃ"],[1198560,"会社員|かいしゃいん"],[1322920,"社長|しゃちょう"],[1499460,"部長|ぶちょう"],[1195840,"課長|かちょう"],[1453580,"同僚|どうりょう"],[1230360,"給料|きゅうりょう"],[1198360,"会議|かいぎ"],[1339660,"出張|しゅっちょう"],[1304560,"残業|ざんぎょう"],[1451150,"働く|はたらく"],[1240825,"勤める|つとめる"],[1314400,"事務所|じむしょ"],[1531550,"名刺|めいし"],[1344200,"書類|しょるい"],[1533510,"面接|めんせつ"],[1331670,"就職|しゅうしょく"],[1411420,"退職|たいしょく"],[1357510,"職業|しょくぎょう"],[1578700,"工場|こうじょう"],[1173430,"営業|えいぎょう"],[1322670,"社員|しゃいん"],[1353260,"上司|じょうし"],[1499350,"部下|ぶか"],[1251270,"経験|けいけん"],[1252090,"計画|けいかく"],[1198380,"会議室|かいぎしつ"],[1588060,"受付|うけつけ"],[1418160,"担当|たんとう"],[1594590,"締め切り|しめきり"],[1227500,"休み|やすみ"],[1251320,"経済|けいざい"],[1357540,"職場|しょくば"],[1440730,"店長|てんちょう"],[1389880,"専門|せんもん"]]},{"id":"school","name":"School and study","w":[[1206730,"学校|がっこう"],[1413240,"大学|だいがく"],[1283500,"高校|こうこう"],[1237150,"教室|きょうしつ"],[1387990,"先生|せんせい"],[1206900,"学生|がくせい"],[1379380,"生徒|せいと"],[1330290,"授業|じゅぎょう"],[1337270,"宿題|しゅくだい"],[1312350,"試験|しけん"],[1079760,"テスト"],[1237020,"教科書|きょうかしょ"],[1318970,"辞書|じしょ"],[1512670,"勉強|べんきょう"],[1333070,"習う|ならう"],[1236900,"教える|おしえる"],[1320760,"質問|しつもん"],[1449530,"答え|こたえ"],[1449540,"答える|こたえる"],[1375760,"成績|せいせき"],[1405890,"卒業|そつぎょう"],[1465850,"入学|にゅうがく"],[1552740,"留学|りゅうがく"],[1552750,"留学生|りゅうがくせい"],[1370420,"図書館|としょかん"],[1178590,"鉛筆|えんぴつ"],[1093450,"ノート"],[1350080,"消しゴム|けしゴム"],[1288080,"黒板|こくばん"],[1191420,"夏休み|なつやすみ"],[1282260,"講義|こうぎ"],[1500800,"復習|ふくしゅう"],[1543070,"予習|よしゅう"],[1559160,"練習|れんしゅう"],[1536010,"問題|もんだい"],[1297960,"作文|さくぶん"],[1417330,"単語|たんご"],[1505600,"文法|ぶんぽう"],[1452120,"同級生|どうきゅうせい"],[1446090,"冬休み|ふゆやすみ"]]},{"id":"routine","name":"Daily routine","w":[[1223640,"起きる|おきる"],[1360010,"寝る|ねる"],[1428280,"朝|あさ"],[1426250,"昼|ひる"],[1536350,"夜|よる"],[1482110,"晩|ばん"],[1313000,"歯|は"],[1523940,"磨く|みがく"],[1217730,"顔|かお"],[1390930,"洗う|あらう"],[1061820,"シャワー"],[1547450,"浴びる|あびる"],[1500100,"風呂|ふろ"],[1465590,"入る|はいる"],[1423000,"着る|きる"],[1423170,"着替える|きがえる"],[1598550,"出かける|でかける"],[1221270,"帰る|かえる"],[1399790,"掃除|そうじ"],[1390980,"洗濯|せんたく"],[1303620,"散歩|さんぽ"],[1524720,"毎日|まいにち"],[1524700,"毎朝|まいあさ"],[1524730,"毎晩|まいばん"],[1333090,"習慣|しゅうかん"],[1511790,"片付ける|かたづける"],[1310260,"支度|したく"],[1341670,"準備|じゅんび"],[1360320,"寝坊|ねぼう"],[1426370,"昼寝|ひるね"],[1432850,"通う|かよう"],[1338240,"出る|でる"],[1313070,"歯ブラシ|はブラシ"],[1061930,"シャンプー"],[1613340,"一人暮らし|ひとりぐらし"]]},{"id":"feelings","name":"Feelings","w":[[1219510,"嬉しい|うれしい"],[1207240,"楽しい|たのしい"],[1483190,"悲しい|かなしい"],[1579720,"寂しい|さびしい"],[1445690,"怒る|おこる"],[1421630,"恥ずかしい|はずかしい"],[1593480,"怖い|こわい"],[1360930,"心配|しんぱい"],[1153890,"安心|あんしん"],[1238680,"驚く|おどろく"],[1289590,"困る|こまる"],[1277450,"好き|すき"],[1257240,"嫌い|きらい"],[1413660,"大好き|だいすき"],[1591430,"気持ち|きもち"],[1483740,"疲れる|つかれる"],[1596750,"退屈|たいくつ"],[1594060,"幸せ|しあわせ"],[1304680,"残念|ざんねん"],[1241880,"緊張|きんちょう"],[1212570,"感動|かんどう"],[1229840,"泣く|なく"],[1351360,"笑う|わらう"],[1533580,"面白い|おもしろい"],[1008190,"つまらない"],[1391940,"羨ましい|うらやましい"],[1200490,"懐かしい|なつかしい"],[1218760,"喜ぶ|よろこぶ"],[1222590,"気分|きぶん"],[1360480,"心|こころ"],[1212260,"感じる|かんじる"],[1196970,"我慢|がまん"],[1491150,"不安|ふあん"],[1244320,"苦しい|くるしい"]]},{"id":"nature","name":"Nature and weather","w":[[1438690,"天気|てんき"],[1171900,"雨|あめ"],[1386500,"雪|ゆき"],[1499720,"風|かぜ"],[1173100,"雲|くも"],[1376460,"晴れ|はれ"],[1376470,"晴れる|はれる"],[1592340,"曇り|くもり"],[1457560,"曇る|くもる"],[1596780,"台風|たいふう"],[1245290,"空|そら"],[1255430,"月|つき"],[1376310,"星|ほし"],[1302680,"山|やま"],[1390020,"川|かわ"],[1201190,"海|うみ"],[1362490,"森|もり"],[1555440,"林|はやし"],[1534520,"木|き"],[1194500,"花|はな"],[1401910,"草|くさ"],[1382440,"石|いし"],[1446760,"島|しま"],[1267280,"湖|みずうみ"],[1421700,"池|いけ"],[1318090,"自然|しぜん"],[1343460,"暑い|あつい"],[1210360,"寒い|さむい"],[1586420,"暖かい|あたたかい"],[1554370,"涼しい|すずしい"],[1222840,"季節|きせつ"],[1341000,"春|はる"],[1191320,"夏|なつ"],[1332650,"秋|あき"],[1446070,"冬|ふゆ"],[1421210,"地震|じしん"],[1438770,"天気予報|てんきよほう"],[1451470,"動物|どうぶつ"],[1258330,"犬|いぬ"],[1467640,"猫|ねこ"],[1430250,"鳥|とり"],[1426680,"虫|むし"],[1585060,"雷|かみなり"],[1408370,"太陽|たいよう"],[1420970,"地球|ちきゅう"]]},{"id":"time","name":"Time and dates","w":[[1579110,"今日|きょう"],[1584660,"明日|あした"],[1579260,"昨日|きのう"],[1288850,"今|いま"],[1315920,"時間|じかん"],[1316140,"時計|とけい"],[1333450,"週|しゅう"],[1387870,"先週|せんしゅう"],[1548010,"来週|らいしゅう"],[1289220,"今週|こんしゅう"],[1524690,"毎週|まいしゅう"],[1468060,"年|とし"],[1231690,"去年|きょねん"],[1548220,"来年|らいねん"],[1579130,"今年|ことし"],[1584360,"毎年|まいとし"],[1269060,"午前|ごぜん"],[1268990,"午後|ごご"],[1542790,"夕方|ゆうがた"],[1419110,"誕生日|たんじょうび"],[1039220,"カレンダー"],[1478750,"半|はん"],[1545770,"曜日|ようび"],[1333520,"週末|しゅうまつ"],[1255890,"月曜日|げつようび"],[1194290,"火曜日|かようび"],[1372190,"水曜日|すいようび"],[1534890,"木曜日|もくようび"],[1243320,"金曜日|きんようび"],[1445590,"土曜日|どようび"],[1464900,"日曜日|にちようび"],[1387500,"先月|せんげつ"],[1547900,"来月|らいげつ"],[1289100,"今月|こんげつ"],[1584350,"毎月|まいつき"],[1579100,"今朝|けさ"],[1289470,"今晩|こんばん"],[1289520,"今夜|こんや"],[1576050,"一昨日|おととい"],[1584640,"明後日|あさって"],[1428280,"朝|あさ"],[1536350,"夜|よる"],[1316300,"時代|じだい"],[1293780,"最近|さいきん"],[1228040,"休日|きゅうじつ"],[1377030,"正月|しょうがつ"]]},{"id":"social","name":"People and socialising","w":[[1540170,"友達|ともだち"],[1558920,"恋人|こいびと"],[1483070,"彼|かれ"],[1483150,"彼女|かのじょ"],[1538130,"約束|やくそく"],[1349610,"招待|しょうたい"],[1541900,"誘う|さそう"],[1351430,"紹介|しょうかい"],[1198180,"会う|あう"],[1562350,"話す|はなす"],[1443840,"電話|でんわ"],[1327720,"手紙|てがみ"],[1100760,"パーティー"],[1254790,"結婚|けっこん"],[1612770,"お祝い|おいわい"],[1589030,"贈り物|おくりもの"],[1116840,"プレゼント"],[1151120,"挨拶|あいさつ"],[1542160,"遊ぶ|あそぶ"],[1595070,"知り合い|しりあい"],[1597790,"付き合う|つきあう"],[1270810,"お礼|おれい"],[1580640,"人|ひと"],[1414170,"大人|おとな"],[1419990,"男|おとこ"],[1344930,"女|おんな"],[1420010,"男の子|おとこのこ"],[1344970,"女の子|おんなのこ"],[1531710,"名前|なまえ"],[1555830,"隣|となり"],[1242350,"近所|きんじょ"],[1401210,"相談|そうだん"],[1198880,"会話|かいわ"],[1257040,"喧嘩|けんか"],[1425710,"仲|なか"],[1365250,"親切|しんせつ"],[1483140,"彼氏|かれし"],[2016170,"飲み会|のみかい"],[1231800,"居酒屋|いざかや"],[1606840,"割り勘|わりかん"],[1038660,"カラオケ"]]},{"id":"body","name":"Body and health","w":[[1002610,"お腹|おなか"],[1409140,"体|からだ"],[1582310,"頭|あたま"],[1217730,"顔|かお"],[1604890,"目|め"],[1317170,"耳|みみ"],[1486720,"鼻|はな"],[1275640,"口|くち"],[1313000,"歯|は"],[1327190,"手|て"],[1404630,"足|あし"],[1592270,"首|くび"],[2147990,"背|せ"],[1562850,"腕|うで"],[1309650,"指|ゆび"],[1258950,"肩|かた"],[1237820,"胸|むね"],[1472800,"背中|せなか"],[1477950,"髪|かみ"],[1380440,"声|こえ"],[1360480,"心|こころ"],[1490230,"病気|びょうき"],[1490220,"病院|びょういん"],[1159980,"医者|いしゃ"],[1538160,"薬|くすり"],[1583720,"風邪|かぜ"],[1467710,"熱|ねつ"],[1432680,"痛い|いたい"],[1200220,"怪我|けが"],[1928100,"看護師|かんごし"],[1260720,"元気|げんき"],[1256170,"健康|けんこう"],[1204300,"咳|せき"],[1313080,"歯医者|はいしゃ"],[1465720,"入院|にゅういん"],[1411300,"退院|たいいん"],[1599400,"治る|なおる"],[1255060,"血|ち"],[1194900,"花粉症|かふんしょう"],[1409540,"体重|たいじゅう"],[1159730,"医院|いいん"],[1076730,"ダイエット"],[1064880,"ジム"]]},{"id":"home","name":"At home","w":[[1191730,"家|いえ"],[1499320,"部屋|へや"],[1412640,"台所|だいどころ"],[1084810,"トイレ"],[1263400,"玄関|げんかん"],[1401400,"窓|まど"],[1266970,"戸|と"],[1087820,"ドア"],[1220210,"机|つくえ"],[1157070,"椅子|いす"],[1119650,"ベッド"],[1557110,"冷蔵庫|れいぞうこ"],[1080510,"テレビ"],[1443000,"電気|でんき"],[1436130,"庭|にわ"],[1203090,"階段|かいだん"],[1509290,"壁|かべ"],[1182700,"屋根|やね"],[1260490,"鍵|かぎ"],[1416700,"棚|たな"],[1496890,"布団|ふとん"],[1017760,"アパート"],[1334080,"住所|じゅうしょ"],[1169340,"引っ越す|ひっこす"],[1334040,"住む|すむ"],[1191870,"家具|かぐ"],[1522980,"本棚|ほんだな"],[1589110,"押し入れ|おしいれ"],[0,"二階|にかい"],[1182710,"屋上|おくじょう"],[1448580,"湯|ゆ"],[1299680,"皿|さら"],[1597530,"茶碗|ちゃわん"],[1476410,"箸|はし"],[1027180,"エアコン"],[1390990,"洗濯機|せんたくき"],[1596390,"掃除機|そうじき"],[1318260,"自宅|じたく"]]},{"id":"clothes","name":"Clothes and colours","w":[[1500940,"服|ふく"],[1546020,"洋服|ようふく"],[1423240,"着物|きもの"],[1061520,"シャツ"],[1074260,"ズボン"],[1067470,"スカート"],[1074270,"セーター"],[1246700,"靴|くつ"],[1246740,"靴下|くつした"],[1519170,"帽子|ぼうし"],[1577670,"眼鏡|めがね"],[1301940,"傘|かさ"],[1208910,"鞄|かばん"],[1124970,"ポケット"],[1092820,"ネクタイ"],[1580340,"上着|うわぎ"],[1423000,"着る|きる"],[1607260,"履く|はく"],[1484330,"かぶる"],[1416400,"脱ぐ|ぬぐ"],[1357600,"色|いろ"],[2013900,"赤|あか"],[1381380,"青|あお"],[1474900,"白|しろ"],[1287410,"黒|くろ"],[1576760,"黄色|きいろ"],[1555300,"緑|みどり"],[1422720,"茶色|ちゃいろ"],[1383240,"赤い|あかい"],[1381390,"青い|あおい"],[1474910,"白い|しろい"],[1287420,"黒い|くろい"],[1310050,"指輪|ゆびわ"],[1185930,"下着|したぎ"],[1328090,"手袋|てぶくろ"],[1371830,"水着|みずぎ"],[1486680,"美容院|びよういん"],[1954390,"髪型|かみがた"]]},{"id":"town","name":"Around town","w":[[1603990,"町|まち"],[1243490,"銀行|ぎんこう"],[1542430,"郵便局|ゆうびんきょく"],[1490220,"病院|びょういん"],[1370420,"図書館|としょかん"],[1273270,"公園|こうえん"],[1226440,"喫茶店|きっさてん"],[1173750,"映画館|えいがかん"],[1486460,"美術館|びじゅつかん"],[1474720,"博物館|はくぶつかん"],[1272500,"交番|こうばん"],[1252390,"警察|けいさつ"],[1175140,"駅|えき"],[1522240,"本屋|ほんや"],[1476960,"八百屋|やおや"],[0,"肉屋|にくや"],[1194560,"花屋|はなや"],[1145310,"レストラン"],[1358550,"食堂|しょくどう"],[1315240,"寺|てら"],[1364670,"神社|じんじゃ"],[1257540,"建物|たてもの"],[1538020,"役所|やくしょ"],[1413890,"大使館|たいしかん"],[1451490,"動物園|どうぶつえん"],[1198660,"会場|かいじょう"],[1347180,"商店|しょうてん"],[1278590,"広場|ひろば"],[1582820,"入口|いりぐち"],[1338850,"出口|でぐち"],[1454290,"道路|どうろ"],[1206110,"角|かど"],[1555830,"隣|となり"],[1242160,"近く|ちかく"],[1053280,"コンビニ"],[1066710,"スーパー"]]},{"id":"hobbies","name":"Hobbies and sport","w":[[1329000,"趣味|しゅみ"],[1183720,"音楽|おんがく"],[1173720,"映画|えいが"],[1193180,"歌|うた"],[1588120,"歌う|うたう"],[1538440,"踊る|おどる"],[1202270,"絵|え"],[1583460,"描く|かく"],[1456420,"読書|どくしょ"],[1522150,"本|ほん"],[1299400,"雑誌|ざっし"],[1073210,"スポーツ"],[1174340,"泳ぐ|およぐ"],[1371320,"水泳|すいえい"],[1402540,"走る|はしる"],[1537300,"野球|やきゅう"],[1080000,"テニス"],[1056700,"サッカー"],[1434040,"釣り|つり"],[1553170,"旅行|りょこう"],[1048400,"ゲーム"],[1321900,"写真|しゃしん"],[1106400,"ピアノ"],[1042820,"ギター"],[1526920,"漫画|まんが"],[1172910,"運動|うんどう"],[1312420,"試合|しあい"],[1444780,"登山|とざん"],[1554310,"料理|りょうり"],[1207340,"楽器|がっき"],[1173750,"映画館|えいがかん"],[1348430,"小説|しょうせつ"],[1419370,"弾く|ひく"],[1542160,"遊ぶ|あそぶ"],[1017590,"アニメ"],[1038660,"カラオケ"]]},{"id":"media","name":"Phones, computers and media","w":[[1101570,"パソコン"],[1053350,"コンピューター"],[1250680,"携帯|けいたい"],[1132620,"メール"],[1022880,"インターネット"],[0,"ホームページ"],[1080510,"テレビ"],[1138860,"ラジオ"],[1362360,"新聞|しんぶん"],[1091500,"ニュース"],[1482340,"番組|ばんぐみ"],[1197610,"画面|がめん"],[1443840,"電話|でんわ"],[1482290,"番号|ばんごう"],[1321900,"写真|しゃしん"],[1038350,"カメラ"],[1105360,"ビデオ"],[1223240,"記事|きじ"],[1299400,"雑誌|ざっし"],[1516750,"放送|ほうそう"],[1356370,"情報|じょうほう"],[1220810,"機械|きかい"],[1443620,"電池|でんち"],[1402730,"送る|おくる"],[1429060,"調べる|しらべる"],[1180470,"押す|おす"],[1561590,"録音|ろくおん"],[1278510,"広告|こうこく"],[1451290,"動画|どうが"],[2641300,"スマホ"],[1250690,"携帯電話|けいたいでんわ"],[1018190,"アプリ"],[1101520,"パスワード"],[1443940,"電話番号|でんわばんごう"]]}];
const COLLOC = [["{薬|くすり}を{飲|の}む","take medicine (飲む, never 食べる)",[[1538160,"薬|くすり"],[1169870,"飲む|のむ"]]],["{風邪|かぜ}を{引|ひ}く","catch a cold",[[1583720,"風邪|かぜ"],[1169250,"引く|ひく"]]],["{熱|ねつ}がある","have a fever",[[1467710,"熱|ねつ"]]],["{熱|ねつ}が{出|で}る","come down with a fever",[[1467710,"熱|ねつ"],[1338240,"出る|でる"]]],["{写真|しゃしん}を{撮|と}る","take a photo",[[1321900,"写真|しゃしん"],[1298790,"撮る|とる"]]],["{電話|でんわ}をかける","make a phone call",[[1443840,"電話|でんわ"],[1207610,"掛ける|かける"]]],["{電話|でんわ}に{出|で}る","answer the phone",[[1443840,"電話|でんわ"],[1338240,"出る|でる"]]],["{傘|かさ}をさす","put up an umbrella",[[1301940,"傘|かさ"]]],["シャワーを{浴|あ}びる","take a shower",[[1061820,"シャワー"],[1547450,"浴びる|あびる"]]],["{風呂|ふろ}に{入|はい}る","take a bath",[[1500100,"風呂|ふろ"],[1465590,"入る|はいる"]]],["{歯|は}を{磨|みが}く","brush your teeth",[[1313000,"歯|は"],[1523940,"磨く|みがく"]]],["{眼鏡|めがね}をかける","wear glasses",[[1577670,"眼鏡|めがね"],[1207610,"掛ける|かける"]]],["{帽子|ぼうし}をかぶる","wear a hat",[[1519170,"帽子|ぼうし"]]],["{靴|くつ}を{履|は}く","put on / wear shoes",[[1246700,"靴|くつ"],[1607260,"履く|はく"]]],["ズボンを{履|は}く","put on / wear trousers",[[1074260,"ズボン"],[1607260,"履く|はく"]]],["{服|ふく}を{着|き}る","put on / wear clothes",[[1500940,"服|ふく"],[1423000,"着る|きる"]]],["ネクタイを{締|し}める","put on a tie",[[1092820,"ネクタイ"],[1436570,"締める|しめる"]]],["{服|ふく}を{脱|ぬ}ぐ","take off clothes",[[1500940,"服|ふく"],[1416400,"脱ぐ|ぬぐ"]]],["{電気|でんき}をつける","turn on the light",[[1443000,"電気|でんき"],[1610400,"点ける|つける"]]],["{電気|でんき}を{消|け}す","turn off the light",[[1443000,"電気|でんき"],[1350110,"消す|けす"]]],["{窓|まど}を{開|あ}ける","open the window",[[1401400,"窓|まど"],[1202450,"開ける|あける"]]],["{窓|まど}を{閉|し}める","close the window",[[1401400,"窓|まど"],[1508590,"閉める|しめる"]]],["{鍵|かぎ}をかける","lock (the door)",[[1260490,"鍵|かぎ"],[1207610,"掛ける|かける"]]],["{約束|やくそく}を{守|まも}る","keep a promise",[[1538130,"約束|やくそく"],[1327120,"守る|まもる"]]],["{約束|やくそく}を{破|やぶ}る","break a promise",[[1538130,"約束|やくそく"],[1471200,"破る|やぶる"]]],["{試験|しけん}を{受|う}ける","take an exam",[[1312350,"試験|しけん"],[1329590,"受ける|うける"]]],["{宿題|しゅくだい}を{出|だ}す","hand in homework",[[1337270,"宿題|しゅくだい"],[1338180,"出す|だす"]]],["{授業|じゅぎょう}を{受|う}ける","attend a class",[[1330290,"授業|じゅぎょう"],[1329590,"受ける|うける"]]],["{質問|しつもん}に{答|こた}える","answer a question",[[1320760,"質問|しつもん"],[1449540,"答える|こたえる"]]],["{大学|だいがく}に{入|はい}る","enter university",[[1413240,"大学|だいがく"],[1465590,"入る|はいる"]]],["{学校|がっこう}を{卒業|そつぎょう}する","graduate from school",[[1206730,"学校|がっこう"],[1405890,"卒業|そつぎょう"]]],["{会社|かいしゃ}に{勤|つと}める","work for a company",[[1198550,"会社|かいしゃ"],[1240825,"勤める|つとめる"]]],["{会社|かいしゃ}を{休|やす}む","take a day off work",[[1198550,"会社|かいしゃ"],[1227560,"休む|やすむ"]]],["{仕事|しごと}を{辞|や}める","quit a job",[[1304970,"仕事|しごと"],[1318950,"辞める|やめる"]]],["{会議|かいぎ}に{出|で}る","attend a meeting",[[1198360,"会議|かいぎ"],[1338240,"出る|でる"]]],["{電車|でんしゃ}に{乗|の}る","get on / take the train",[[1443530,"電車|でんしゃ"],[1355120,"乗る|のる"]]],["{電車|でんしゃ}を{降|お}りる","get off the train",[[1443530,"電車|でんしゃ"],[1589500,"降りる|おりる"]]],["{電車|でんしゃ}に{遅|おく}れる","miss / be late for the train",[[1443530,"電車|でんしゃ"],[1589040,"遅れる|おくれる"]]],["{車|くるま}を{運転|うんてん}する","drive a car",[[1323080,"車|くるま"],[1172830,"運転|うんてん"]]],["{道|みち}を{渡|わた}る","cross the road",[[1454080,"道|みち"],[1444680,"渡る|わたる"]]],["{道|みち}に{迷|まよ}う","get lost",[[1454080,"道|みち"],[1532710,"迷う|まよう"]]],["{角|かど}を{曲|ま}がる","turn at the corner",[[1206110,"角|かど"],[1239730,"曲がる|まがる"]]],["{橋|はし}を{渡|わた}る","cross a bridge",[[1237410,"橋|はし"],[1444680,"渡る|わたる"]]],["お{金|かね}を{払|はら}う","pay",[[1001820,"お金|おかね"],[1501620,"払う|はらう"]]],["お{金|かね}を{下|お}ろす","withdraw money",[[1001820,"お金|おかね"],[0,"下ろす|おろす"]]],["お{金|かね}を{貯|た}める","save money",[[1001820,"お金|おかね"],[0,"貯める|ためる"]]],["{買|か}い{物|もの}をする","go shopping",[[1589730,"買い物|かいもの"]]],["{料理|りょうり}を{作|つく}る","cook a dish",[[1554310,"料理|りょうり"],[1597890,"作る|つくる"]]],["お{湯|ゆ}を{沸|わ}かす","boil water",[[1448580,"湯|ゆ"],[1501660,"沸かす|わかす"]]],["{皿|さら}を{洗|あら}う","wash the dishes",[[1299680,"皿|さら"],[1390930,"洗う|あらう"]]],["{布団|ふとん}を{敷|し}く","lay out the futon",[[1496890,"布団|ふとん"],[1497020,"敷く|しく"]]],["{気|き}をつける","be careful",[[1221520,"気|き"],[1495770,"付ける|つける"]]],["{気|き}がつく","notice",[[1221520,"気|き"],[1495740,"付く|つく"]]],["{気|き}にする","worry about, mind",[[1221520,"気|き"]]],["{気|き}に{入|い}る","take a liking to",[[1221520,"気|き"],[1221740,"気に入る|きにいる"]]],["{背|せ}が{高|たか}い","tall (of a person)",[[2147990,"背|せ"],[1283190,"高い|たかい"]]],["{頭|あたま}がいい","clever",[[1582310,"頭|あたま"]]],["{目|め}がいい","have good eyesight",[[1604890,"目|め"]]],["{口|くち}に{合|あ}う","suit your taste",[[1275640,"口|くち"],[1284430,"合う|あう"]]],["お{腹|なか}が{空|す}く","get hungry",[[1002610,"お腹|おなか"],[1586265,"空く|すく"]]],["{喉|のど}が{渇|かわ}く","get thirsty",[[1600280,"喉|のど"],[1208520,"渇く|かわく"]]],["{怪我|けが}をする","get hurt",[[1200220,"怪我|けが"]]],["{医者|いしゃ}に{診|み}てもらう","see a doctor",[[1159980,"医者|いしゃ"]]],["{雨|あめ}が{降|ふ}る","it rains",[[1171900,"雨|あめ"],[1282790,"降る|ふる"]]],["{雪|ゆき}が{降|ふ}る","it snows",[[1386500,"雪|ゆき"],[1282790,"降る|ふる"]]],["{風|かぜ}が{吹|ふ}く","the wind blows",[[1499720,"風|かぜ"],[1370760,"吹く|ふく"]]],["{雨|あめ}が{止|や}む","the rain stops",[[1171900,"雨|あめ"],[1310640,"止む|やむ"]]],["{花|はな}が{咲|さ}く","flowers bloom",[[1194500,"花|はな"],[1297210,"咲く|さく"]]],["{音楽|おんがく}を{聞|き}く","listen to music",[[1183720,"音楽|おんがく"],[1591110,"聞く|きく"]]],["{歌|うた}を{歌|うた}う","sing a song",[[1193180,"歌|うた"],[1588120,"歌う|うたう"]]],["{絵|え}を{描|か}く","draw / paint a picture",[[1202270,"絵|え"],[1583460,"描く|かく"]]],["ピアノを{弾|ひ}く","play the piano",[[1106400,"ピアノ"],[1419370,"弾く|ひく"]]],["{手紙|てがみ}を{出|だ}す","send (post) a letter",[[1327720,"手紙|てがみ"],[1338180,"出す|だす"]]],["{時間|じかん}がかかる","take time",[[1315920,"時間|じかん"],[1207590,"掛かる|かかる"]]],["{時間|じかん}に{間|ま}に{合|あ}う","be in time",[[1315920,"時間|じかん"],[1215260,"間に合う|まにあう"]]],["{年|とし}を{取|と}る","grow old",[[1468060,"年|とし"],[1326980,"取る|とる"]]],["{夢|ゆめ}を{見|み}る","have a dream",[[1529410,"夢|ゆめ"],[1259290,"見る|みる"]]],["{嘘|うそ}をつく","tell a lie",[[1172400,"嘘|うそ"]]],["{冗談|じょうだん}を{言|い}う","make a joke",[[1355540,"冗談|じょうだん"],[1587040,"言う|いう"]]],["{相談|そうだん}に{乗|の}る","give someone advice",[[1401210,"相談|そうだん"],[1355120,"乗る|のる"]]],["{世話|せわ}をする","look after",[[1374300,"世話|せわ"]]],["{迷惑|めいわく}をかける","cause someone trouble",[[1532800,"迷惑|めいわく"],[1207610,"掛ける|かける"]]],["{心配|しんぱい}をかける","make someone worry",[[1360930,"心配|しんぱい"],[1207610,"掛ける|かける"]]],["{連絡|れんらく}を{取|と}る","get in touch",[[1559900,"連絡|れんらく"],[1326980,"取る|とる"]]],["{列|れつ}に{並|なら}ぶ","stand in line",[[1558330,"列|れつ"],[1508380,"並ぶ|ならぶ"]]],["{部屋|へや}を{片付|かたづ}ける","tidy the room",[[1499320,"部屋|へや"],[1511790,"片付ける|かたづける"]]],["{声|こえ}をかける","speak to, call out to someone",[[1380440,"声|こえ"],[1207610,"掛ける|かける"]]],["{手|て}を{挙|あ}げる","raise your hand",[[1327190,"手|て"],[2864818,"挙げる|あげる"]]],["{手|て}を{貸|か}す","lend a hand",[[1327190,"手|て"],[1411160,"貸す|かす"]]],["{予約|よやく}をする","make a reservation",[[1543750,"予約|よやく"]]],["{席|せき}を{予約|よやく}する","book a seat / table",[[1382250,"席|せき"],[1543750,"予約|よやく"]]],["{荷物|にもつ}を{預|あず}ける","leave / check in luggage",[[1195430,"荷物|にもつ"],[1544990,"預ける|あずける"]]],["{店|みせ}が{開|あ}く","the shop opens",[[1582120,"店|みせ"],[1586270,"開く|あく"]]],["{店|みせ}が{閉|し}まる","the shop closes",[[1582120,"店|みせ"],[1436560,"閉まる|しまる"]]],["{会議|かいぎ}が{始|はじ}まる","the meeting starts",[[1198360,"会議|かいぎ"],[1307500,"始まる|はじまる"]]],["{仕事|しごと}を{始|はじ}める","start work",[[1304970,"仕事|しごと"],[1307550,"始める|はじめる"]]],["{車|くるま}が{止|と}まる","the car stops",[[1323080,"車|くるま"],[1310620,"止まる|とまる"]]],["{車|くるま}を{止|と}める","stop / park the car",[[1323080,"車|くるま"],[1310670,"止める|とめる"]]],["{日記|にっき}をつける","keep a diary",[[1463930,"日記|にっき"]]],["{辞書|じしょ}を{引|ひ}く","look a word up in a dictionary",[[1318970,"辞書|じしょ"],[1169250,"引く|ひく"]]],["{線|せん}を{引|ひ}く","draw a line",[[1391780,"線|せん"],[1169250,"引く|ひく"]]],["{試合|しあい}に{勝|か}つ","win a match",[[1312420,"試合|しあい"],[1346150,"勝つ|かつ"]]],["{試合|しあい}に{負|ま}ける","lose a match",[[1312420,"試合|しあい"],[1497980,"負ける|まける"]]],["{結婚|けっこん}する","get married (to someone: 〜と結婚する)",[[1254790,"結婚|けっこん"]]],["{会|あ}いに{行|い}く","go to see someone",[[1198180,"会う|あう"],[1578850,"行く|いく"]]],["{泥棒|どろぼう}に{入|はい}られる","get burgled",[[1599340,"泥棒|どろぼう"]]],["{留守|るす}にする","be away from home",[[1552760,"留守|るす"]]],["{電池|でんち}が{切|き}れる","the battery runs out",[[1443620,"電池|でんち"],[1384860,"切れる|きれる"]]],["{髪|かみ}を{切|き}る","cut your hair / get a haircut",[[1477950,"髪|かみ"],[1384830,"切る|きる"]]],["{名前|なまえ}を{書|か}く","write your name",[[1531710,"名前|なまえ"],[1343950,"書く|かく"]]],["{答|こた}えが{合|あ}う","the answer is right",[[1449530,"答え|こたえ"],[1284430,"合う|あう"]]],["{病気|びょうき}が{治|なお}る","recover from an illness",[[1490230,"病気|びょうき"],[1599400,"治る|なおる"]]],["{教科書|きょうかしょ}を{開|ひら}く","open the textbook",[[1237020,"教科書|きょうかしょ"],[1202440,"開く|ひらく"]]],["{本|ほん}を{借|か}りる","borrow a book",[[1522150,"本|ほん"],[1323560,"借りる|かりる"]]],["{本|ほん}を{返|かえ}す","return a book",[[1522150,"本|ほん"],[1512130,"返す|かえす"]]],["{道|みち}を{聞|き}く","ask the way",[[1454080,"道|みち"],[1591110,"聞く|きく"]]],["{道|みち}を{教|おし}える","tell someone the way",[[1454080,"道|みち"],[1236900,"教える|おしえる"]]],["{返事|へんじ}をする","reply",[[1512220,"返事|へんじ"]]],["{例|れい}を{挙|あ}げる","give an example",[[1585230,"例|れい"],[2864818,"挙げる|あげる"]]],["{趣味|しゅみ}がある","have a hobby",[[1329000,"趣味|しゅみ"]]],["{興味|きょうみ}がある","be interested (in: 〜に興味がある)",[[1238410,"興味|きょうみ"]]],["{自信|じしん}がある","be confident",[[1317970,"自信|じしん"]]],["{経験|けいけん}がある","have experience",[[1251270,"経験|けいけん"]]]];
const WNOTES = [[[1198180,"会う|あう"],"You meet someone with に (or と), not を.","{友達|ともだち}を{会|あ}います。","{友達|ともだち}に{会|あ}います。"],[[1355120,"乗る|のる"],"The thing you ride takes に, not を.","バスを{乗|の}ります。","バスに{乗|の}ります。"],[[1589500,"降りる|おりる"],"Getting off takes を (the place you leave), the opposite of 乗る.","バスに{降|お}ります。","バスを{降|お}ります。"],[[1277450,"好き|すき"],"The thing you like takes が, because 好き is an adjective, not a verb.","{猫|ねこ}を{好|す}きです。","{猫|ねこ}が{好|す}きです。"],[[1257240,"嫌い|きらい"],"Like 好き, the thing takes が.","{雨|あめ}を{嫌|きら}いです。","{雨|あめ}が{嫌|きら}いです。"],[[1606560,"分かる|わかる"],"What you understand takes が.","{日本語|にほんご}を{分|わ}かります。","{日本語|にほんご}が{分|わ}かります。"],[[1420470,"知る|しる"],"\"I know\" is 知っています, but \"I don't know\" is 知りません (not 知っていません).","{知|し}っていません。","{知|し}りません。"],[[1353320,"上手|じょうず"],"Skills take が. Said about yourself, 上手 sounds like boasting; 得意 is more natural.","{私|わたし}は{料理|りょうり}が{上手|じょうず}です。","{私|わたし}は{料理|りょうり}が{得意|とくい}です。"],[[1547330,"欲しい|ほしい"],"The thing you want takes が. 欲しい is for things; for actions use 〜たい.","{車|くるま}を{欲|ほ}しいです。","{車|くるま}が{欲|ほ}しいです。"],[[1423000,"着る|きる"],"着る is for clothes on the upper body or the whole body. Use 履く for shoes, socks and trousers, かぶる for hats, かける for glasses.","{靴|くつ}を{着|き}ます。","{靴|くつ}を{履|は}きます。"],[[1607260,"履く|はく"],"For what goes on your legs and feet: shoes, socks, trousers, skirts.","シャツを{履|は}きます。","シャツを{着|き}ます。"],[[1591110,"聞く|きく"],"The person you ask takes に. 聞く means both \"listen\" and \"ask\".","{先生|せんせい}を{聞|き}きました。","{先生|せんせい}に{聞|き}きました。"],[[1269130,"呉れる|くれる"],"くれる is only for giving toward you or your side. When you give, use あげる.","{私|わたし}は{友達|ともだち}に{本|ほん}をくれました。","{私|わたし}は{友達|ともだち}に{本|ほん}をあげました。"],[[1352320,"上げる|あげる"],"Giving to yourself is くれる, not あげる.","{友達|ともだち}が{私|わたし}にあげました。","{友達|ともだち}が{私|わたし}にくれました。"],[[1577980,"居る|いる"],"いる is for people and animals; ある is for things and plants.","{机|つくえ}の{上|うえ}に{本|ほん}がいます。","{机|つくえ}の{上|うえ}に{本|ほん}があります。"],[[1296400,"有る|ある"],"Use いる, not ある, for people and animals.","{公園|こうえん}に{犬|いぬ}があります。","{公園|こうえん}に{犬|いぬ}がいます。"],[[1412890,"大きな|おおきな"],"大きな only goes straight before a noun; it can't end a sentence. 大きい can do both.","この{家|いえ}は{大|おお}きなです。","この{家|いえ}は{大|おお}きいです。"],[[1343460,"暑い|あつい"],"暑い is hot weather or air. Hot things you touch are 熱い.","このお{茶|ちゃ}は{暑|あつ}い。","このお{茶|ちゃ}は{熱|あつ}い。"],[[1467720,"熱い|あつい"],"熱い is for things you touch or drink. For the weather use 暑い.","{今日|きょう}は{熱|あつ}いです。","{今日|きょう}は{暑|あつ}いです。"],[[1334040,"住む|すむ"],"Where you live takes に, and \"live\" is usually 住んでいます.","{東京|とうきょう}で{住|す}みます。","{東京|とうきょう}に{住|す}んでいます。"],[[1254790,"結婚|けっこん"],"\"Married to\" is 〜と結婚する. \"I am married\" is 結婚しています.","{私|わたし}は{結婚|けっこん}します。（= I'm married）","{私|わたし}は{結婚|けっこん}しています。"],[[1586270,"開く|あく"],"開く (あく) is something opening by itself; 開ける is opening it yourself.","ドアを{開|あ}きます。","ドアを{開|あ}けます。"],[[1202450,"開ける|あける"],"開ける takes を; for something that opens by itself, use 開く with が.","{店|みせ}が{開|あ}けます。","{店|みせ}が{開|あ}きます。"],[[1307500,"始まる|はじまる"],"始まる: something starts (が). 始める: you start it (を).","{授業|じゅぎょう}を{始|はじ}まります。","{授業|じゅぎょう}が{始|はじ}まります。"],[[1411160,"貸す|かす"],"貸す is lend (give for a while); 借りる is borrow (receive).","{友達|ともだち}にペンを{貸|か}しました。（= I borrowed）","{友達|ともだち}にペンを{借|か}りました。"],[[1323560,"借りる|かりる"],"The person you borrow from takes に (or から).","{友達|ともだち}をお{金|かね}を{借|か}りました。","{友達|ともだち}にお{金|かね}を{借|か}りました。"],[[1259140,"見える|みえる"],"見える means something is visible; 見られる means you are able to watch it.","{窓|まど}から{山|やま}を{見|み}えます。","{窓|まど}から{山|やま}が{見|み}えます。"],[[1591150,"聞こえる|きこえる"],"The sound you hear takes が.","{音|おと}を{聞|き}こえます。","{音|おと}が{聞|き}こえます。"],[[1340450,"出来る|できる"],"What you can do takes が.","{日本語|にほんご}をできます。","{日本語|にほんご}ができます。"],[[1578850,"行く|いく"],"Going toward the listener is 行く in Japanese, where English says \"come\": すぐ行きます = I'll be right there.","（{呼|よ}ばれて）すぐ{来|き}ます。","（{呼|よ}ばれて）すぐ{行|い}きます。"],[[1414150,"大丈夫|だいじょうぶ"],"Often a polite no: 大丈夫です answering an offer usually means \"no thanks\".","",""],[[1163940,"一寸|ちょっと"],"ちょっと… trailing off is the usual polite way to say no.","",""],[[1236900,"教える|おしえる"],"教える also means \"tell\", as in giving directions or a phone number.","{道|みち}を{言|い}ってください。","{道|みち}を{教|おし}えてください。"],[[1221270,"帰る|かえる"],"帰る is going back to where you belong (home, your country). Returning a thing is 返す.","{本|ほん}を{帰|かえ}します。","{本|ほん}を{返|かえ}します。"],[[1259210,"見せる|みせる"],"見せる is show; 見る is look. To ask to see something, say 見せてください.","パスポートを{見|み}てください。（= please look at it）","パスポートを{見|み}せてください。"],[[1227560,"休む|やすむ"],"Being absent from school or work is 学校を休む (を).","{学校|がっこう}に{休|やす}みました。","{学校|がっこう}を{休|やす}みました。"],[[1465590,"入る|はいる"],"The place you enter takes に.","{部屋|へや}を{入|はい}ります。","{部屋|へや}に{入|はい}ります。"],[[1338240,"出る|でる"],"The place you leave takes を.","{家|いえ}に{出|で}ます。","{家|いえ}を{出|で}ます。"],[[1314600,"似る|にる"],"\"Looks like\" is almost always 似ている, with に.","{母|はは}を{似|に}ます。","{母|はは}に{似|に}ています。"]];
const GMISTAKES = {"Noun は～ (Noun wa〜)":[["{私|わたし}が{学生|がくせい}です。（{自己紹介|じこしょうかい}で）","{私|わたし}は{学生|がくせい}です。","は marks the topic you're talking about. が picks one person out of several (\"I'm the one who's a student\"), which sounds odd when you just introduce yourself."]],"Noun を〜 (Noun wo〜)":[["{水|みず}が{飲|の}みます。","{水|みず}を{飲|の}みます。","The thing an action is done to takes を. が marks the subject."]],"Noun に～ (Noun ni～)":[["{今日|きょう}に{行|い}きます。","{今日|きょう}{行|い}きます。","今日, 明日, 来週 and similar words never take に."]],"Nounで～ (Noun de ~)":[["{図書館|としょかん}に{勉強|べんきょう}します。","{図書館|としょかん}で{勉強|べんきょう}します。","The place where an action happens takes で. に is for where something exists or where you go."]],"Noun も〜 (Noun mo~)":[["{私|わたし}はも{学生|がくせい}です。","{私|わたし}も{学生|がくせい}です。","も replaces は, が and を. Don't stack them: not はも or がも."]],"Noun と～ (Noun to～)":[["{静|しず}かときれいな{町|まち}","{静|しず}かできれいな{町|まち}","と (\"and\") joins nouns only. Adjectives join with くて / で, verbs with the て-form."]],"Noun や Noun など～ (Noun ya Noun nado)":[["{本|ほん}や{雑誌|ざっし}を{全部|ぜんぶ}{買|か}いました。（2つだけ）","{本|ほん}と{雑誌|ざっし}を{買|か}いました。","や means \"things like A and B\": the list isn't complete. If those are the only things, use と."]],"Noun から Noun まで (Noun kara Noun made)":[["9{時|じ}から5{時|じ}までに{働|はたら}きます。","9{時|じ}から5{時|じ}まで{働|はたら}きます。","まで is \"until\" (the whole time up to then). までに is \"by\" a deadline."]],"Noun の 前に (Noun no mae ni)":[["{仕事|しごと}の{前|まえ}で、コーヒーを{飲|の}みます。","{仕事|しごと}の{前|まえ}に、コーヒーを{飲|の}みます。","\"Before\" in time is 前に. 前で means \"in front of\" a place."]],"Verb る 前に (ru mae ni)":[["{寝|ね}た{前|まえ}に{歯|は}を{磨|みが}きます。","{寝|ね}る{前|まえ}に{歯|は}を{磨|みが}きます。","Before 前に the verb is always in dictionary form, even when talking about the past."]],"Verb た あとで (ta ato de)":[["{食|た}べるあとで{散歩|さんぽ}します。","{食|た}べたあとで{散歩|さんぽ}します。","Before あとで the verb is always in た-form, even for the future."]],"Verb たいです (taidesu)":[["{先生|せんせい}は{帰|かえ}りたいです。","{先生|せんせい}は{帰|かえ}りたがっています。（or {帰|かえ}りたいそうです）","〜たいです states your own wish. You can't state someone else's feelings directly; use 〜たがっている or 〜たいそうです."],["{日本|にほん}を{行|い}きたいです。","{日本|にほん}に{行|い}きたいです。","〜たい keeps the particles of the verb: 行く takes に."]],"Noun がほしいです (〜ga hoshii desu)":[["{水|みず}を{欲|ほ}しいです。","{水|みず}が{欲|ほ}しいです。","欲しい is an adjective, so the thing you want takes が."],["{旅行|りょこう}に{行|い}くが{欲|ほ}しいです。","{旅行|りょこう}に{行|い}きたいです。","欲しい is for things. Wanting to do something is 〜たい."]],"Verb ないで ください (〜naide kudasai)":[["{写真|しゃしん}を{撮|と}らなくてください。","{写真|しゃしん}を{撮|と}らないでください。","\"Please don't\" is ない-form + でください, not なくて."]],"Verb て います (Verb te imasu)":[["{私|わたし}は{結婚|けっこん}します。（= I'm married）","{私|わたし}は{結婚|けっこん}しています。","With change verbs (結婚する, 住む, 知る, 来る) 〜ている is the state that results: \"is married\", \"lives\", \"knows\"."],["{今|いま}、{雨|あめ}が{降|ふ}ります。","{今|いま}、{雨|あめ}が{降|ふ}っています。","Something happening right now needs 〜ている; the plain form is habit or future."]],"Verb ましょう (mashou)":[["（{初|はじ}めて{誘|さそ}う）{明日|あした}、{映画|えいが}を{見|み}ましょう。","{明日|あした}、{映画|えいが}を{見|み}ませんか。","To invite someone, 〜ませんか is the polite choice: it lets them say no. 〜ましょう assumes they already agree."]],"Verb ませんか。 (Verb-masenka)":[["{一緒|いっしょ}に{行|い}きませんか。→ いいえ、{行|い}きません。","{一緒|いっしょ}に{行|い}きませんか。→ すみません、ちょっと…","It's an invitation, so a flat いいえ sounds rude. Decline softly with すみません、ちょっと… or 〜はちょっと."]],"Verb に 行きます (Verb ni ikimasu)":[["{映画|えいが}を{見|み}るに{行|い}きます。","{映画|えいが}を{見|み}に{行|い}きます。","The purpose before に行く is the verb's ます-stem (見に, 買いに), not the dictionary form."]],"Verb る こと が できます (ru koto ga dekimasu)":[["{漢字|かんじ}を{書|か}くことをできます。","{漢字|かんじ}を{書|か}くことができます。","できる takes が: ことができる."]],"Noun が できます (Noun ga dekimasu)":[["{私|わたし}はピアノをできます。","{私|わたし}はピアノができます。","What you can do takes が with できる."]],"A は B より～ (A wa B yori～)":[["{東京|とうきょう}は{大阪|おおさか}よりもっと{大|おお}きいです。","{東京|とうきょう}は{大阪|おおさか}より{大|おお}きいです。","より already says \"than\". もっと isn't wrong, but you don't need it, and learners overuse it."],["{東京|とうきょう}は{大阪|おおさか}より{大|おお}きいですか。（= Which is bigger?）","{東京|とうきょう}と{大阪|おおさか}とどちらが{大|おお}きいですか。","To ask which of two, use AとBとどちらが〜."]],"A より B のほうが～ (A yori B no hou ga ～)":[["{犬|いぬ}より{猫|ねこ}のほうは{好|す}きです。","{犬|いぬ}より{猫|ねこ}のほうが{好|す}きです。","The one that wins the comparison takes が: のほうが."]],"A が いちばん～ (A ga ichiban～)":[["{果物|くだもの}でりんごはいちばん{好|す}きです。","{果物|くだもの}でりんごがいちばん{好|す}きです。","The one picked out as \"the most\" takes が."]],"い-Adjective: Negative Polite Form":[["{高|たか}いではありません。","{高|たか}くないです。（or {高|たか}くありません）","い-adjectives drop い and add くない. じゃない / ではありません is only for な-adjectives and nouns."],["いくないです。","よくないです。","いい is irregular: its forms come from よい (よくない, よかった)."]],"い-Adjective て (i-Adjective + te~)":[["この{部屋|へや}は{広|ひろ}いで{明|あか}るいです。","この{部屋|へや}は{広|ひろ}くて{明|あか}るいです。","い-adjectives join with くて. で is for な-adjectives and nouns."]],"な-Adjective で～ (na-Adjective de~)":[["{静|しず}かくてきれいです。","{静|しず}かできれいです。","な-adjectives join with で, not くて."],["きれくない。","きれいじゃない。","きれい is a な-adjective even though it ends in い. So are 嫌い and 有名."]],"い-Adjective く + Verb (i-Adjective + ku + Verb)":[["{早|はや}い{起|お}きました。","{早|はや}く{起|お}きました。","To describe how you do something, い-adjectives change い to く."]],"な-Adjective に + Verb":[["{静|しず}かで{話|はな}してください。","{静|しず}かに{話|はな}してください。","Before a verb, な-adjectives take に."]],"Noun に なります (Noun ni narimasu)":[["{医者|いしゃ}がなりたいです。","{医者|いしゃ}になりたいです。","What something becomes takes に."]],"い-Adjective く します (i-Adjective ku shimasu)":[["{部屋|へや}を{明|あか}るいにします。","{部屋|へや}を{明|あか}るくします。","い-adjectives use く before する/なる; に is for な-adjectives and nouns."]],"～から、～ (〜kara、～)":[["{雨|あめ}だから、{行|い}きませんでした。（{目上|めうえ}に）","{雨|あめ}でしたので、{行|い}きませんでした。","から is fine, but it can sound like an excuse in polite situations. ので sounds softer."],["{暑|あつ}いだから、{窓|まど}を{開|あ}けます。","{暑|あつ}いから、{窓|まど}を{開|あ}けます。","い-adjectives don't take だ before から."]],"～が、～ (〜ga, 〜)":[["{行|い}きたいですが。でも、{時間|じかん}がありません。","{行|い}きたいですが、{時間|じかん}がありません。","が already means \"but\". Adding でも repeats it."]],"～とき (〜toki)":[["{日本|にほん}へ{行|い}ったとき、{飛行機|ひこうき}で{雑誌|ざっし}を{買|か}いました。（before arriving）","{日本|にほん}へ{行|い}くとき、{飛行機|ひこうき}で{雑誌|ざっし}を{買|か}いました。","Dictionary form before とき: the action hasn't finished yet (on the way). た-form: it has (after arriving)."]],"～たり、～たり します (〜tari, 〜tari shimasu)":[["{週末|しゅうまつ}は{掃除|そうじ}したり、{洗濯|せんたく}します。","{週末|しゅうまつ}は{掃除|そうじ}したり、{洗濯|せんたく}したりします。","Each action takes たり, and the list ends with する."]],"あまり～ありません (amari ~ arimasen)":[["あまり{好|す}きです。","あまり{好|す}きじゃありません。","あまり (\"not very\") always needs a negative."]],"ぜんぜん～ (zenzen～)":[["ぜんぜん{分|わ}かります。","ぜんぜん{分|わ}かりません。","In standard Japanese ぜんぜん takes a negative: \"not at all\". (Casual ぜんぜん大丈夫 exists, but learn the negative use first.)"]],"まだ～ません (mada ~masen)":[["まだ{食|た}べませんでした。","まだ{食|た}べていません。","\"Haven't done yet\" is まだ〜ていません, because the situation is still open."]],"もう～ (mou～)":[["もう{食|た}べています。","もう{食|た}べました。","\"Already did\" is もう + past tense."]],"だれも～ません (daremo ~masen)":[["だれも{来|き}ました。","だれも{来|き}ませんでした。","だれも means \"nobody\" only with a negative. \"Everybody\" is みんな."]],"なにも～ません (nanimo~masen)":[["なにも{食|た}べました。","なにも{食|た}べませんでした。","なにも needs a negative: \"nothing\"."]],"どこにも + Verb + ません (doko ni mo + Verb + masen)":[["どこも{行|い}きませんでした。","どこにも{行|い}きませんでした。","Keep the verb's particle: 行く takes に, so どこにも."]],"～に あげます (〜 ni agemasu)":[["{先生|せんせい}が{私|わたし}にあげました。","{先生|せんせい}が{私|わたし}にくださいました。","あげる never goes toward you. For giving to you, use くれる (polite: くださる)."]],"～が 私に くれます (〜ga watashi ni kuremasu)":[["{私|わたし}は{妹|いもうと}にくれました。","{私|わたし}は{妹|いもうと}にあげました。","くれる is only for giving toward you or your family. You giving uses あげる."]],"～に もらいます (〜ni moraimasu)":[["{友達|ともだち}は{私|わたし}にプレゼントをもらいました。（= gave me）","{私|わたし}は{友達|ともだち}にプレゼントをもらいました。","With もらう the receiver is the subject, and the giver takes に (or から)."]],"～（場所）に～があります (〜basho ni 〜 ga arimasu)":[["{公園|こうえん}で{木|き}があります。","{公園|こうえん}に{木|き}があります。","Where something exists takes に, not で."],["{部屋|へや}に{猫|ねこ}があります。","{部屋|へや}に{猫|ねこ}がいます。","Use いる for people and animals."]],"Verb た ことがある (Verb ta koto ga aru)":[["{寿司|すし}を{食|た}べることがあります。（= I've tried it）","{寿司|すし}を{食|た}べたことがあります。","Experience needs た-form. Dictionary form + ことがある means \"sometimes\"."],["{昨日|きのう}、{寿司|すし}を{食|た}べたことがあります。","{昨日|きのう}、{寿司|すし}を{食|た}べました。","〜たことがある is about experience at some time in your life, so it doesn't go with a specific recent time."]],"Verb たほうがいい (〜ta hou ga ii)":[["{早|はや}く{寝|ね}るほうがいいです。（{助言|じょげん}）","{早|はや}く{寝|ね}たほうがいいです。","For advice the verb is usually in た-form. The negative uses ない-form: 〜ないほうがいい (not 〜なかったほうがいい)."]],"Verb ないほうがいい (Verb nai hou ga ii)":[["{行|い}かなかったほうがいいです。","{行|い}かないほうがいいです。","The negative advice form is ない-form + ほうがいい."]],"Verb ておく (〜te oku)":[["パーティーの{前|まえ}に、ビールを{冷|ひ}やします。（{準備|じゅんび}）","パーティーの{前|まえ}に、ビールを{冷|ひ}やしておきます。","Doing something now to be ready for later needs 〜ておく."]],"Verb て ある (Verb-te aru)":[["{窓|まど}が{開|あ}けています。","{窓|まど}が{開|あ}けてあります。","With a transitive verb (開ける), a state someone left on purpose is 〜てある. 〜ている goes with the intransitive verb: 窓が開いている."]],"Verb ながら (〜nagara)":[["{音楽|おんがく}を{聞|き}きながら、{友達|ともだち}が{勉強|べんきょう}します。","{友達|ともだち}は{音楽|おんがく}を{聞|き}きながら{勉強|べんきょう}します。","Both actions must be done by the same person, and the main action comes last."]],"～てはいけない (〜te wa ikenai)":[["ここで{写真|しゃしん}を{撮|と}ってはいけません。（{友達|ともだち}にお{願|ねが}い）","ここで{写真|しゃしん}を{撮|と}らないでください。","〜てはいけない states a rule. To ask someone not to do something, 〜ないでください is softer."]],"～てもいい (〜temo ii)":[["{写真|しゃしん}を{撮|と}ってもいいですか。→ はい、{撮|と}ってもいいです。","はい、どうぞ。","Answering permission with the same long form sounds stiff. どうぞ or いいですよ is natural."]],"～なくてもいい (〜nakutemo ii)":[["{明日|あした}は{来|こ}なくてはいいです。","{明日|あした}は{来|こ}なくてもいいです。","\"Don't have to\" is なくても いい (with も)."]],"～なければ ならない (〜nakereba naranai)":[["{行|い}かなければなりませんか。→ いいえ、{行|い}かなければなりません。","いいえ、{行|い}かなくてもいいです。","\"No, you don't have to\" is 〜なくてもいい, not a negative of the obligation form."]],"～すぎる (〜sugiru)":[["{高|たか}いすぎます。","{高|たか}すぎます。","Drop the final い of い-adjectives: 高すぎる. (いい becomes よすぎる.)"]],"～そうだ (〜sou da)":[["この{人|ひと}は{学生|がくせい}そうです。（= looks like）","この{人|ひと}は{学生|がくせい}みたいです。（or {学生|がくせい}のようです）","The \"looks like\" そう attaches to adjective and verb stems, not to nouns."],["{高|たか}いそうです。（= looks expensive）","{高|たか}そうです。","\"Looks ___\" drops the い (高そう). 高いそうです means \"I hear it's expensive\"."]],"～ようだ (〜you da)":[["{雨|あめ}ようです。","{雨|あめ}のようです。","After a noun, ようだ needs の."]],"～みたいだ (〜mitai da)":[["{子供|こども}のみたいです。","{子供|こども}みたいです。","みたい attaches straight to a noun, without の. (ようだ is the one that needs の.)"]],"～かもしれない (〜kamoshirenai)":[["{明日|あした}は{雨|あめ}だかもしれません。","{明日|あした}は{雨|あめ}かもしれません。","Nouns and な-adjectives drop だ before かもしれない."]],"～でしょう (〜deshou)":[["{明日|あした}は{晴|は}れるだでしょう。","{明日|あした}は{晴|は}れるでしょう。","でしょう attaches to the plain form; drop だ (it's already the polite version of だろう)."]],"～ので (〜node)":[["{静|しず}かので、よく{寝|ね}られます。","{静|しず}かなので、よく{寝|ね}られます。","After nouns and な-adjectives, ので needs な."]],"～のに (〜no ni)":[["{雨|あめ}のに、{出|で}かけました。","{雨|あめ}なのに、{出|で}かけました。","After nouns and な-adjectives, のに needs な."],["{安|やす}いのに、{買|か}いました。","{安|やす}いので、{買|か}いました。","のに means \"even though\" (a surprise or complaint). For a plain reason use ので or から."]],"～んです (〜n desu)":[["{私|わたし}は{学生|がくせい}んです。","{私|わたし}は{学生|がくせい}なんです。","After nouns and な-adjectives it's なんです."],["（{何|なに}もないのに）{日本語|にほんご}を{勉強|べんきょう}しているんです。","{日本語|にほんご}を{勉強|べんきょう}しています。","〜んです explains or asks for an explanation. Overusing it in plain statements sounds pushy."]],"～と思う (〜to omou)":[["{明日|あした}は{雨|あめ}と{思|おも}います。","{明日|あした}は{雨|あめ}だと{思|おも}います。","Nouns and な-adjectives keep だ before と思う."]],"Verb ようと思う (Verb-you to omou)":[["{日本|にほん}に{行|い}くと{思|おも}います。（= I'm planning to go）","{日本|にほん}に{行|い}こうと{思|おも}います。","Your intention uses the volitional form (行こう). 行くと思う means \"I think (someone) will go\"."]],"Verb つもり (〜tsumori)":[["{来年|らいねん}、{日本|にほん}に{行|い}きたいつもりです。","{来年|らいねん}、{日本|にほん}に{行|い}くつもりです。","つもり goes after the dictionary form (or ない-form): it's a plan, not a wish."]],"Verb ように (〜you ni)":[["{日本語|にほんご}が{話|はな}すように{練習|れんしゅう}します。","{日本語|にほんご}が{話|はな}せるように{練習|れんしゅう}します。","With ように for a goal, use a potential or non-controllable verb (話せる, 分かる). For a controllable action use ために."]],"Verb ようになる (〜you ni naru)":[["{泳|およ}ぐようになりました。（= I learned to swim）","{泳|およ}げるようになりました。","\"Became able to\" uses the potential form + ようになる."]],"Verb られる (〜rareru)":[["{日本語|にほんご}を{話|はな}されます。（= can speak）","{日本語|にほんご}が{話|はな}せます。","The potential of う-verbs is え-row + る (話せる). られる is the potential of る-verbs (食べられる) and also the passive."],["{見|み}れます。","{見|み}られます。","見れる is common casually (ら抜き), but the standard potential of る-verbs keeps ら."]],"Verb させる (Verb-saseru)":[["{子供|こども}が{野菜|やさい}を{食|た}べさせました。","{母|はは}は{子供|こども}に{野菜|やさい}を{食|た}べさせました。","The one making someone do it is the subject; the one made to do it takes に (or を with intransitive verbs)."]],"Verb て もらう (Verb-te morau)":[["{友達|ともだち}が{手伝|てつだ}ってもらいました。","{友達|ともだち}に{手伝|てつだ}ってもらいました。","With 〜てもらう the helper takes に; you are the subject."]],"Verb て くれる (Verb-te kureru)":[["{私|わたし}は{友達|ともだち}に{教|おし}えてくれました。","{友達|ともだち}が{私|わたし}に{教|おし}えてくれました。","With 〜てくれる the person doing the favour is the subject (が), and you receive it."]],"Verb てあげる (Verb te ageru)":[["{先生|せんせい}、{荷物|にもつ}を{持|も}ってあげます。","{先生|せんせい}、{荷物|にもつ}をお{持|も}ちします。","〜てあげる to a superior's face sounds condescending (\"I'll do you the favour\"). Use the humble お〜します."]],"Verb て ほしい (Verb-te hoshii)":[["{先生|せんせい}に{来|き}てほしいです。（{本人|ほんにん}に）","{先生|せんせい}、{来|き}ていただけませんか。","〜てほしい states your wish; said to a superior it sounds demanding. Ask with 〜ていただけませんか."]],"～たら どうですか (〜tara doudesuka)":[["（{上司|じょうし}に）{休|やす}んだらどうですか。","（{上司|じょうし}に）お{休|やす}みになったらいかがですか。","〜たらどうですか can sound pushy, especially to a superior. いかがですか is politer."]],"～ても/でも (〜te mo/demo)":[["{雨|あめ}がふっても、{行|い}きません。（= if it rains）","{雨|あめ}がふったら、{行|い}きません。","〜ても is \"even if\": the result goes against what you'd expect. For a normal condition use 〜たら or 〜ば."]],"～まで (〜made)":[["{金曜日|きんようび}までレポートを{出|だ}してください。","{金曜日|きんようび}までにレポートを{出|だ}してください。","まで is \"until\" (continuing up to then). A deadline is までに."]],"～までに (〜made ni)":[["5{時|じ}までに{待|ま}ちます。","5{時|じ}まで{待|ま}ちます。","Waiting goes on until 5, so it's まで. までに is for a one-off action done by a deadline."]],"Noun しか～ない (Noun shika~nai)":[["100{円|えん}しかあります。","100{円|えん}しかありません。","しか always needs a negative verb: \"nothing but\"."]],"Verb やすい (〜yasui)":[["この{本|ほん}は{読|よ}むやすいです。","この{本|ほん}は{読|よ}みやすいです。","やすい attaches to the ます-stem: 読み + やすい."]],"Verb にくい (〜nikui)":[["この{字|じ}は{読|よ}むにくいです。","この{字|じ}は{読|よ}みにくいです。","にくい attaches to the ます-stem: 読み + にくい."]]};
/* =====================================================================
   CONVERSATIONAL EXPRESSIONS (data). Written for Kotoba Dojo as teaching material:
   every example sentence and dialogue here is independently authored, not taken from
   a corpus or transcript. Status: not yet reviewed by a native speaker (shown in the app).
   Register: 0 honorific/very formal · 1 polite (です/ます) · 2 neutral (fine almost anywhere)
             3 casual (friends, family) · 4 very casual / slang
   Fields: id, f (Japanese with {kanji|reading}), r (whole reading in kana), reg, lv (rough difficulty),
   fn (what it does in conversation), ty (expression types), and in o: lit (word for word),
   nat (natural English), mean (what the speaker means), nu (nuance), sit (when), bd (breakdown),
   dlg (example dialogue [speaker, Japanese, English]), alt (other expressions by id), tb (textbook
   equivalent), mk (common mistake), pr (pronunciation note).
   ===================================================================== */
const EXPR = [];
const xpr = (id, f, r, reg, lv, fn, ty, o) => EXPR.push(Object.assign({ id, f, r, reg, lv, fn, ty }, o));

/* ---------- surprise ---------- */
xpr('hontou-desuka', '{本当|ほんとう}ですか？', 'ほんとうですか', 1, 'N5', ['surprise', 'reaction'], ['reaction', 'polite-alt'], {
  lit: 'Is it the truth?', nat: 'Really?', mean: 'You are surprised and want to hear more, politely.',
  nu: 'Calm and polite. Says you find the news interesting rather than doubting it.', sit: 'Talking to a teacher, a colleague, or someone you just met.',
  bd: [['{本当|ほんとう}', 'truth, real'], ['ですか', 'polite question: "is it?"']],
  dlg: [['A', '{来月|らいげつ}、{日本|にほん}に{引|ひ}っ{越|こ}すんです。', 'I’m moving to Japan next month.'], ['B', '{本当|ほんとう}ですか？すごいですね！', 'Really? That’s amazing!']],
  alt: ['honto', 'e-sounan-desuka'], tb: '{本当|ほんとう}ですか' });
xpr('honto', 'ほんと？', 'ほんと', 3, 'N5', ['surprise', 'reaction'], ['reaction', 'casual-alt', 'contraction'], {
  lit: 'Truth?', nat: 'Really?', mean: 'The casual 本当ですか, with a rising tone.',
  nu: 'Friendly and light. ほんと is the everyday spoken shortening of ほんとう.', sit: 'With friends and family.',
  bd: [['ほんと', 'spoken short form of 本当 (ほんとう)'], ['？', 'rising intonation does the asking; no か']],
  dlg: [['A', '{明日|あした}、{休|やす}みになったよ。', 'Tomorrow’s been made a day off.'], ['B', 'ほんと？やった！', 'Really? Yay!']],
  alt: ['hontou-desuka', 'e-sounano', 'maji'], tb: '{本当|ほんとう}ですか', pr: 'Said with a rise at the end: ほんと↗. Said flat (ほんと。) it means "Yeah, really" (agreeing).' });
xpr('e-sounano', 'え、そうなの？', 'え、そうなの', 3, 'N5', ['surprise', 'reaction'], ['reaction', 'casual-alt'], {
  lit: 'Eh, is it so?', nat: 'Oh, really? / Oh, is that right?', mean: 'Mild surprise at something you didn’t know.',
  nu: 'Softer than ほんと？ and shows interest. The え carries the surprise.', sit: 'With friends; very common when someone shares news.',
  bd: [['え', 'surprised "eh?"'], ['そう', 'so, like that'], ['なの', 'casual question ending for nouns and statements (の asks for an explanation)']],
  dlg: [['A', '{実|じつ}は{私|わたし}、{猫|ねこ}アレルギーなんだ。', 'Actually, I’m allergic to cats.'], ['B', 'え、そうなの？{知|し}らなかった。', 'Oh, really? I didn’t know.']],
  alt: ['e-sounan-desuka', 'honto', 'sounanda'], tb: 'そうですか' });
xpr('e-sounan-desuka', 'えっ、そうなんですか？', 'えっ、そうなんですか', 1, 'N5', ['surprise', 'reaction'], ['reaction', 'polite-alt'], {
  lit: 'Eh, is it the case that it’s so?', nat: 'Oh, really?', mean: 'Polite surprise plus interest: tell me more.',
  nu: 'Warmer than a flat そうですか, which can sound like you’re just noting it.', sit: 'Polite conversation: at work, with neighbours, with people older than you.',
  bd: [['えっ', 'short, surprised "eh!"'], ['そうなん', 'spoken そうなの: "it’s the case that so"'], ['ですか', 'polite question']],
  dlg: [['A', 'この{店|みせ}、{来週|らいしゅう}{閉|し}まるんですよ。', 'This shop closes next week, you know.'], ['B', 'えっ、そうなんですか？{残念|ざんねん}ですね。', 'Oh, really? That’s a shame.']],
  alt: ['hontou-desuka', 'e-sounano'], tb: 'そうですか' });
xpr('maji', 'マジで？', 'まじで', 4, 'N4', ['surprise', 'reaction'], ['reaction', 'slang'], {
  lit: 'Seriously-ly?', nat: 'Seriously? / For real?', mean: 'Strong surprise.',
  nu: 'Very casual, mostly younger speakers. Strong emotion, good or bad. Avoid with teachers, bosses and customers.', sit: 'Close friends, when the news is big.',
  bd: [['マジ', 'slang for 真面目 (まじめ, serious)'], ['で', '"in a … way": "seriously?"']],
  dlg: [['A', '{宝|たから}くじ、{当|あ}たった！', 'I won the lottery!'], ['B', 'マジで？いくら？', 'For real? How much?']],
  alt: ['honto', 'uso-desho'], tb: '{本当|ほんとう}ですか', mk: 'Using マジで to a teacher or at a shop counter sounds rude, even if you mean it warmly.' });
xpr('uso-desho', 'うそでしょ？', 'うそでしょ', 3, 'N4', ['surprise', 'reaction', 'frustration'], ['reaction', 'casual-alt'], {
  lit: 'It’s a lie, right?', nat: 'No way! / You’re kidding!', mean: 'Disbelief, not an accusation of lying.',
  nu: 'Strong and emotional. Often for bad news (うそでしょ…), but also for amazing news.', sit: 'With friends; also said to yourself when something goes wrong.',
  bd: [['うそ', 'lie'], ['でしょ', 'short でしょう: "right?"']],
  dlg: [['A', '{電車|でんしゃ}、{止|と}まってるって。', 'They say the trains have stopped.'], ['B', 'うそでしょ…{今日|きょう}{面接|めんせつ}なのに。', 'You’re kidding… I have an interview today.']],
  alt: ['maji', 'honto'], tb: '{本当|ほんとう}ですか', mk: 'It isn’t calling the person a liar, so don’t apologise for it; just don’t use it with superiors.' });
xpr('sugoi', 'すごい！', 'すごい', 2, 'N5', ['surprise', 'reaction', 'empathy'], ['reaction'], {
  lit: 'Tremendous!', nat: 'Wow! / Amazing!', mean: 'You’re impressed.',
  nu: 'Works for nearly anything impressive. With superiors add です: すごいですね。', sit: 'Reacting to good news, a skill, a view.',
  bd: [['すごい', 'amazing, tremendous (i-adjective)']],
  dlg: [['A', 'JLPTのN3、{受|う}かったよ。', 'I passed JLPT N3.'], ['B', 'すごい！おめでとう！', 'Amazing! Congratulations!']],
  alt: ['honto'], tb: 'すばらしいですね', pr: 'Often said すっごい or すごっ for extra feeling.' });

/* ---------- agreeing ---------- */
xpr('sou-desune', 'そうですね', 'そうですね', 1, 'N5', ['agreement', 'filler'], ['reaction', 'polite-alt'], {
  lit: 'It is so, isn’t it.', nat: 'That’s right. / I agree. / Hmm, let me see…', mean: 'Agreeing politely; also buying time before answering.',
  nu: 'Very common and safe. Said slowly (そうですね…) it means you’re thinking.', sit: 'Polite conversation, interviews, meetings.',
  bd: [['そう', 'so'], ['です', 'polite "is"'], ['ね', 'seeks or shows shared feeling']],
  dlg: [['A', '{今日|きょう}は{暑|あつ}いですね。', 'It’s hot today, isn’t it.'], ['B', 'そうですね。', 'It sure is.']],
  alt: ['souda-ne', 'tashikani', 'ossharu-toori'], tb: 'はい、そう{思|おも}います' });
xpr('souda-ne', 'そうだね', 'そうだね', 3, 'N5', ['agreement'], ['reaction', 'casual-alt'], {
  lit: 'It’s so, huh.', nat: 'Yeah, true.', mean: 'Casual agreement.',
  nu: 'Relaxed. そうだよね adds "I was thinking that too".', sit: 'Friends and family.',
  bd: [['そう', 'so'], ['だ', 'plain "is"'], ['ね', 'shared feeling']],
  dlg: [['A', 'そろそろ{帰|かえ}ろうか。', 'Shall we head home soon?'], ['B', 'そうだね。', 'Yeah, let’s.']],
  alt: ['sou-desune', 'dayone', 'wakaru'], tb: 'そうですね' });
xpr('tashikani', 'たしかに', 'たしかに', 2, 'N4', ['agreement'], ['reaction', 'discourse'], {
  lit: 'Certainly.', nat: 'True. / Good point.', mean: 'You accept the other person’s point.',
  nu: 'Thoughtful agreement: you hadn’t looked at it that way. Often followed by でも to add your own view.', sit: 'Discussions, with anyone; add ですね to be polite.',
  bd: [['たしか', 'certain, sure (確か)'], ['に', 'makes it an adverb']],
  dlg: [['A', 'タクシーより{電車|でんしゃ}のほうが{早|はや}いよ。', 'The train’s faster than a taxi.'], ['B', 'たしかに。じゃあ{電車|でんしゃ}にしよう。', 'True. Let’s take the train, then.']],
  alt: ['sou-desune', 'dayone'], tb: 'そうですね' });
xpr('dayone', 'だよね', 'だよね', 3, 'N4', ['agreement', 'empathy'], ['reaction', 'casual-alt'], {
  lit: '(It) is, right?', nat: 'Right?! / I know!', mean: 'Strong agreement: you feel the same.',
  nu: 'Warm and enthusiastic. Not for superiors.', sit: 'Friends sharing an opinion or complaint.',
  bd: [['だ', 'plain "is"'], ['よ', 'asserts'], ['ね', 'shared feeling']],
  dlg: [['A', 'この{映画|えいが}、{長|なが}すぎない？', 'Isn’t this film too long?'], ['B', 'だよね。ちょっと{眠|ねむ}くなった。', 'I know! I got a bit sleepy.']],
  alt: ['wakaru', 'souda-ne', 'sorena'], tb: 'そうですね' });
xpr('wakaru', 'わかる', 'わかる', 3, 'N5', ['agreement', 'empathy'], ['reaction'], {
  lit: 'I understand.', nat: 'I know, right? / I feel you.', mean: 'You relate to what they feel.',
  nu: 'Empathy more than logic. Often doubled: わかるわかる。', sit: 'Friends talking about feelings or everyday annoyances.',
  bd: [['わかる', 'to understand (分かる)']],
  dlg: [['A', '{月曜日|げつようび}の{朝|あさ}って{本当|ほんとう}につらい。', 'Monday mornings are so hard.'], ['B', 'わかる〜。', 'I feel you.']],
  alt: ['dayone', 'wakarimasu'], tb: 'わかります', mk: 'わかる here isn’t "I understand the facts". For a fact, わかった (Got it) fits better.' });
xpr('ossharu-toori', 'おっしゃる{通|とお}りです', 'おっしゃるとおりです', 0, 'N3', ['agreement'], ['fixed', 'polite-alt'], {
  lit: 'It is as you say (honorific).', nat: 'You’re absolutely right.', mean: 'Very polite agreement with a superior or customer.',
  nu: 'Respectful; can sound stiff among peers.', sit: 'Business, customer service, talking to a boss.',
  bd: [['おっしゃる', 'honorific 言う (say)'], ['{通|とお}り', 'exactly as'], ['です', 'polite "is"']],
  dlg: [['A', 'まずは{原因|げんいん}を{調|しら}べるべきですね。', 'We should look into the cause first.'], ['B', 'おっしゃる{通|とお}りです。', 'You’re absolutely right.']],
  alt: ['sou-desune', 'tashikani'], tb: 'そうですね' });
xpr('sorena', 'それな', 'それな', 4, 'N3', ['agreement'], ['slang'], {
  lit: 'That, huh.', nat: 'So true. / Exactly.', mean: 'Instant, enthusiastic agreement.',
  nu: 'Internet and young people’s slang. Sounds odd from an older speaker or in any polite setting.', sit: 'Texting or chatting with close friends your age.',
  bd: [['それ', 'that'], ['な', 'casual sentence ending']],
  dlg: [['A', 'テスト{前|まえ}って{急|きゅう}に{部屋|へや}{掃除|そうじ}したくなるよね。', 'Before a test you suddenly want to clean your room, right?'], ['B', 'それな。', 'So true.']],
  alt: ['dayone', 'wakaru'], tb: 'そうですね' });

/* ---------- disagreeing gently ---------- */
xpr('soudesukane', 'そうですかね…', 'そうですかね', 1, 'N4', ['disagreement', 'uncertainty'], ['reaction', 'polite-alt'], {
  lit: 'Is it so, I wonder…', nat: 'Hmm, I’m not so sure…', mean: 'Polite doubt; signals you see it differently.',
  nu: 'Soft. The trailing off lets the other person ask what you think.', sit: 'Polite disagreement at work or with acquaintances.',
  bd: [['そうですか', 'is that so?'], ['ね', 'here: wondering aloud']],
  dlg: [['A', 'この{計画|けいかく}なら{大丈夫|だいじょうぶ}ですよね。', 'This plan should be fine, right?'], ['B', 'そうですかね…{少|すこ}し{時間|じかん}が{足|た}りない{気|き}がします。', 'Hmm, I’m not so sure… I feel we’re a bit short on time.']],
  alt: ['dou-darou', 'sore-wa-chotto'], tb: 'そう{思|おも}いません' , mk: 'A flat そう思いません (I don’t think so) sounds blunt in Japanese. Start soft and give a reason.' });
xpr('dou-darou', 'うーん、どうだろう', 'うーん、どうだろう', 3, 'N4', ['disagreement', 'uncertainty'], ['reaction', 'casual-alt'], {
  lit: 'Hmm, how would it be?', nat: 'Hmm, I don’t know about that.', mean: 'Casual doubt without saying no.',
  nu: 'Gentle; keeps the conversation friendly.', sit: 'Friends discussing plans or opinions.',
  bd: [['うーん', 'thinking "hmm"'], ['どう', 'how'], ['だろう', 'I wonder / probably']],
  dlg: [['A', 'あの{店|みせ}、{絶対|ぜったい}おいしいよ。', 'That place is definitely good.'], ['B', 'うーん、どうだろう。{前|まえ}{行|い}った{時|とき}はふつうだったよ。', 'Hmm, I don’t know. It was just OK when I went.']],
  alt: ['soudesukane', 'iya-sou-demo'], tb: 'そう{思|おも}いません' });
xpr('sore-wa-chotto', 'それはちょっと…', 'それはちょっと', 2, 'N4', ['disagreement', 'declining'], ['fixed', 'discourse'], {
  lit: 'That is a little…', nat: 'That’s a bit… (I’d rather not)', mean: 'A polite no, left unfinished on purpose.',
  nu: 'The unsaid part (difficult, a problem) is understood. Add ですね to be politer.', sit: 'Refusing a request or idea without a hard no.',
  bd: [['それは', 'as for that'], ['ちょっと', 'a little (and the rest is left unsaid)']],
  dlg: [['A', '{明日|あした}{朝|あさ}{六時|ろくじ}に{来|こ}られる？', 'Can you come at six tomorrow morning?'], ['B', '{六時|ろくじ}はちょっと…{七時|しちじ}ならいけます。', 'Six is a bit… I can make seven.']],
  alt: ['chotto', 'enryo'], tb: 'できません', mk: 'Don’t finish the sentence with むずかしいです each time; the pause itself says it.' });
xpr('tashikani-kedo', 'たしかにそうだけど…', 'たしかにそうだけど', 3, 'N4', ['disagreement'], ['chunk', 'discourse'], {
  lit: 'Certainly so, but…', nat: 'That’s true, but…', mean: 'Accept their point first, then give yours.',
  nu: 'The polite way to disagree: agree with part of it first. Polite: たしかにそうですけど…', sit: 'Any discussion.',
  bd: [['たしかに', 'certainly'], ['そう', 'so'], ['だけど', 'but']],
  dlg: [['A', '{新幹線|しんかんせん}は{高|たか}いよ。', 'The shinkansen is expensive.'], ['B', 'たしかにそうだけど、{時間|じかん}が{節約|せつやく}できるよ。', 'True, but it saves time.']],
  alt: ['tashikani', 'soudesukane'], tb: 'でも' });
xpr('iya-sou-demo', 'いや、そうでもないよ', 'いや、そうでもないよ', 3, 'N4', ['disagreement'], ['chunk', 'casual-alt'], {
  lit: 'No, it isn’t even so.', nat: 'Nah, not really.', mean: 'Disagreeing lightly; also a modest reply to praise.',
  nu: 'Friendly. Very common after a compliment: 日本語上手だね → いや、そうでもないよ。', sit: 'Friends; polite: いえ、そうでもないです。',
  bd: [['いや', 'no (casual)'], ['そう', 'so'], ['でもない', 'not even']],
  dlg: [['A', '{料理|りょうり}{上手|じょうず}だね！', 'You’re a good cook!'], ['B', 'いや、そうでもないよ。', 'Nah, not really.']],
  alt: ['dou-darou'], tb: 'いいえ、そうではありません' });

/* ---------- clarification ---------- */
xpr('mou-ichido', 'もう{一度|いちど}お{願|ねが}いします', 'もういちどおねがいします', 1, 'N5', ['clarification'], ['fixed', 'polite-alt'], {
  lit: 'One more time, please.', nat: 'Could you say that again, please?', mean: 'Asking someone to repeat.',
  nu: 'Safe anywhere. Start with すみません to sound softer.', sit: 'Shops, stations, class, phone calls.',
  bd: [['もう{一度|いちど}', 'one more time'], ['お{願|ねが}いします', 'please']],
  dlg: [['A', 'お{名前|なまえ}は？', 'Your name?'], ['B', 'すみません、もう{一度|いちど}お{願|ねが}いします。', 'Sorry, could you say that again?']],
  alt: ['mou-ikkai', 'e-nante'], tb: 'もう{一度|いちど}{言|い}ってください' });
xpr('mou-ikkai', 'もう{一回|いっかい}{言|い}ってもらえますか？', 'もういっかいいってもらえますか', 1, 'N4', ['clarification'], ['chunk', 'polite-alt'], {
  lit: 'Can I receive you saying it one more time?', nat: 'Could you say that one more time?', mean: 'A softer, more natural request to repeat.',
  nu: '〜てもらえますか is softer than 〜てください, which is closer to an instruction.', sit: 'Polite everyday situations.',
  bd: [['もう{一回|いっかい}', 'once more (spoken)'], ['{言|い}って', 'say (て-form)'], ['もらえますか', 'could I receive (the favour)?']],
  dlg: [['A', '{乗|の}り{換|か}えは{渋谷|しぶや}です。', 'You change at Shibuya.'], ['B', 'すみません、もう{一回|いっかい}{言|い}ってもらえますか？', 'Sorry, could you say that one more time?']],
  alt: ['mou-ichido', 'e-nante'], tb: 'もう{一度|いちど}{言|い}ってください' });
xpr('e-nante', 'え、なんて？', 'え、なんて', 4, 'N4', ['clarification'], ['reaction', 'casual-alt', 'contraction'], {
  lit: 'Eh, what (did you say)?', nat: 'Huh? What?', mean: 'You didn’t catch it.',
  nu: 'Blunt; only with close friends and family.', sit: 'Noisy place, talking with a friend.',
  bd: [['え', 'huh'], ['なんて', 'short for なんて言った (what did you say)']],
  dlg: [['A', '{駅|えき}の{前|まえ}で{待|ま}ってるね。', 'I’ll wait in front of the station.'], ['B', 'え、なんて？うるさくて{聞|き}こえない。', 'Huh? What? It’s too noisy to hear.']],
  alt: ['mou-ikkai'], tb: 'もう{一度|いちど}お{願|ねが}いします' });
xpr('tte-douiu-imi', '〜ってどういう{意味|いみ}ですか？', 'ってどういういみですか', 1, 'N4', ['clarification'], ['frame', 'chunk'], {
  lit: '"~", what kind of meaning is it?', nat: 'What does ~ mean?', mean: 'Asking about a word you heard.',
  nu: 'って quotes the word you didn’t understand. Casual: 〜ってどういう意味？', sit: 'Class, conversation, anywhere.',
  bd: [['って', 'quotes the word (spoken と)'], ['どういう', 'what kind of'], ['{意味|いみ}', 'meaning']],
  dlg: [['A', 'それ、{微妙|びみょう}だね。', 'That’s kind of meh.'], ['B', '「{微妙|びみょう}」ってどういう{意味|いみ}ですか？', 'What does "bimyou" mean?']],
  alt: ['tte-koto'], tb: '〜の{意味|いみ}は{何|なん}ですか' });
xpr('yoku-wakaranai-kedo', 'ちょっとよくわからないんですけど…', 'ちょっとよくわからないんですけど', 1, 'N4', ['clarification', 'uncertainty'], ['chunk', 'polite-alt'], {
  lit: 'I don’t understand well a little, but…', nat: 'I don’t quite follow…', mean: 'Politely asking for an explanation.',
  nu: 'The けど at the end invites them to explain; much softer than わかりません。', sit: 'At work, at an office counter, in class.',
  bd: [['ちょっと', 'a little (softens)'], ['よく', 'well'], ['わからない', 'don’t understand'], ['んですけど', 'explanation + "but…" (asks for help)']],
  dlg: [['A', 'この{書類|しょるい}は{来週|らいしゅう}までに{出|だ}してください。', 'Please hand in this form by next week.'], ['B', 'すみません、ここがちょっとよくわからないんですけど…', 'Sorry, I don’t quite follow this part…']],
  alt: ['tte-douiu-imi', 'mou-ikkai'], tb: 'わかりません' });

/* ---------- uncertainty ---------- */
xpr('tabun', 'たぶん', 'たぶん', 2, 'N5', ['uncertainty'], ['discourse'], {
  lit: 'Probably.', nat: 'Probably. / I think so.', mean: 'You’re fairly but not completely sure.',
  nu: 'Often paired with と思う or だろう at the end: たぶん来ると思う。', sit: 'Anywhere.',
  bd: [['たぶん', 'probably (多分)']],
  dlg: [['A', '{田中|たなか}さん、{来|く}る？', 'Is Tanaka coming?'], ['B', 'たぶん。', 'Probably.']],
  alt: ['kamo', 'dou-kana'], tb: 'たぶん' });
xpr('kamo', '〜かも', 'かも', 3, 'N4', ['uncertainty'], ['ending', 'contraction', 'casual-alt'], {
  lit: '~ maybe.', nat: 'Might be ~. / Maybe ~.', mean: 'Something is possible.',
  nu: 'Spoken short form of かもしれない. Polite: かもしれません。', sit: 'Friends; かもしれません in polite talk.',
  bd: [['かも', 'short for かもしれない (it may be that)']],
  dlg: [['A', '{明日|あした}{雨|あめ}かも。', 'It might rain tomorrow.'], ['B', 'じゃあ{傘|かさ}{持|も}っていこう。', 'Then I’ll take an umbrella.']],
  alt: ['tabun'], tb: 'かもしれません' });
xpr('nantonaku', 'なんとなく', 'なんとなく', 2, 'N3', ['uncertainty', 'explaining'], ['discourse'], {
  lit: 'Without anything in particular.', nat: 'Somehow / for no particular reason / kind of', mean: 'You feel or do something without a clear reason.',
  nu: 'なんとなくそう思った = I just somehow felt that way. なんとなくわかる = I kind of get it. It admits the reason is vague, which is normal and not evasive in Japanese.', sit: 'Explaining feelings, choices, impressions.',
  bd: [['なん', 'what'], ['と', 'as, like'], ['なく', 'without']],
  dlg: [['A', 'なんでこの{色|いろ}にしたの？', 'Why did you choose this colour?'], ['B', 'なんとなく。', 'No real reason, I just liked it.'], ['A', 'なんとなくわかる。', 'I kind of get it.']],
  alt: ['nanka', 'ki-ga-suru'], tb: '{理由|りゆう}はありません', mk: 'なんとなく is "for some vague reason", not "somehow I managed" (that is なんとか).' });
xpr('nanka', 'なんか', 'なんか', 3, 'N4', ['uncertainty', 'filler'], ['filler', 'discourse'], {
  lit: 'Something (like).', nat: 'Like… / kind of / something', mean: 'Softens what follows or fills a pause.',
  nu: 'なんか違う気がする = Something just feels off. More casual than なんとなく and also used as a filler, like "like" in English.', sit: 'Casual talk; overuse sounds childish.',
  bd: [['なんか', 'short for なにか (something)']],
  dlg: [['A', 'この{絵|え}、どう？', 'What do you think of this picture?'], ['B', 'うーん、なんか{違|ちが}う{気|き}がする。', 'Hmm, something just feels off.']],
  alt: ['nantonaku', 'eto'], tb: '{何|なに}か' });
xpr('dou-kana', 'どうかな', 'どうかな', 3, 'N4', ['uncertainty'], ['reaction', 'ending'], {
  lit: 'How would it be, I wonder.', nat: 'I’m not sure. / I wonder.', mean: 'You honestly don’t know.',
  nu: 'Thinking aloud. Polite: どうでしょうか。', sit: 'Friends, when asked something you can’t answer for sure.',
  bd: [['どう', 'how'], ['かな', 'I wonder']],
  dlg: [['A', '{週末|しゅうまつ}、{晴|は}れるかな？', 'Will it be sunny at the weekend?'], ['B', 'どうかな。{天気予報|てんきよほう}{見|み}てみる。', 'Not sure. I’ll check the forecast.']],
  alt: ['dou-darou', 'tabun'], tb: 'わかりません' });
xpr('yoku-wakannai', 'よくわかんない', 'よくわかんない', 4, 'N4', ['uncertainty', 'clarification'], ['contraction', 'casual-alt'], {
  lit: 'Don’t understand well.', nat: 'Not really sure. / No idea.', mean: 'Casual "I don’t really know".',
  nu: 'わかんない is the spoken contraction of わからない (ら → ん). Correct, natural speech; not a mistake.', sit: 'Friends.',
  bd: [['よく', 'well'], ['わかんない', 'spoken わからない']],
  dlg: [['A', '{次|つぎ}の{電車|でんしゃ}、{何時|なんじ}？', 'When’s the next train?'], ['B', 'よくわかんない。{調|しら}べるね。', 'Not sure. I’ll look it up.']],
  alt: ['dou-kana', 'yoku-wakaranai-kedo'], tb: 'よくわかりません', pr: 'ら-row sounds before ない often become ん in speech: わからない → わかんない, つまらない → つまんない.' });

/* ---------- changing the subject ---------- */
xpr('tokorode', 'ところで', 'ところで', 2, 'N4', ['topic-shift'], ['discourse'], {
  lit: 'At this point.', nat: 'By the way', mean: 'Moving to a new topic.',
  nu: 'Neutral; slightly more formal than そういえば. Often used to bring up the main point.', sit: 'Anywhere; common in emails too.',
  bd: [['ところ', 'place, point'], ['で', 'at']],
  dlg: [['A', '{試験|しけん}、{終|お}わってよかったね。', 'Good that the exams are over.'], ['B', 'うん。ところで、{夏休|なつやす}みどうする？', 'Yeah. By the way, what are you doing for summer?']],
  alt: ['souieba', 'hanashi-kawaru'], tb: 'ところで' });
xpr('souieba', 'そういえば', 'そういえば', 2, 'N4', ['topic-shift'], ['discourse'], {
  lit: 'If (one) says so.', nat: 'Come to think of it / That reminds me', mean: 'Something just reminded you of something.',
  nu: 'Natural and soft: the new topic feels connected. Very common in conversation.', sit: 'Any casual or polite conversation.',
  bd: [['そう', 'so'], ['いえば', 'if (one) says']],
  dlg: [['A', '{昨日|きのう}、{駅前|えきまえ}のカフェ{行|い}ったよ。', 'I went to the café by the station yesterday.'], ['B', 'そういえば、あそこ{新|あたら}しいケーキ{出|で}たんだって。', 'That reminds me, I heard they have a new cake.']],
  alt: ['tokorode'], tb: 'ところで' });
xpr('hanashi-kawaru', '{話|はなし}は{変|か}わるけど', 'はなしはかわるけど', 3, 'N3', ['topic-shift'], ['chunk', 'discourse'], {
  lit: 'The talk changes, but', nat: 'To change the subject…', mean: 'Openly announcing a topic change.',
  nu: 'Polite: 話は変わりますが. Use when the new topic is unrelated.', sit: 'Conversation, meetings.',
  bd: [['{話|はなし}', 'talk, topic'], ['は{変|か}わる', 'changes'], ['けど', 'but (connects)']],
  dlg: [['A', '…ってことで、{会議|かいぎ}は{来週|らいしゅう}ね。', '…so the meeting’s next week.'], ['B', 'わかった。{話|はなし}は{変|か}わるけど、{今夜|こんや}{空|あ}いてる？', 'Got it. To change the subject, are you free tonight?']],
  alt: ['tokorode', 'sore-yori'], tb: 'ところで' });
xpr('sore-yori', 'それより', 'それより', 3, 'N4', ['topic-shift'], ['discourse'], {
  lit: 'More than that.', nat: 'More importantly / Never mind that', mean: 'The new topic matters more.',
  nu: 'Can sound dismissive of what was just said; use with friends.', sit: 'Friends, when something urgent comes up.',
  bd: [['それ', 'that'], ['より', 'than']],
  dlg: [['A', '{昨日|きのう}のドラマ{見|み}た？', 'Did you watch the drama yesterday?'], ['B', 'それより、{宿題|しゅくだい}{終|お}わった？{明日|あした}までだよ。', 'Never mind that, have you finished the homework? It’s due tomorrow.']],
  alt: ['hanashi-kawaru', 'tokorode'], tb: 'ところで' });
xpr('maa-iiya', 'まあ、いいや', 'まあ、いいや', 3, 'N4', ['topic-shift', 'frustration'], ['chunk', 'casual-alt'], {
  lit: 'Well, (it’s) fine.', nat: 'Oh well, never mind.', mean: 'Dropping something that doesn’t matter.',
  nu: 'Talking partly to yourself. Can sound a little disappointed.', sit: 'Casual; not to someone who asked you something important.',
  bd: [['まあ', 'well'], ['いいや', 'it’s fine (いい + casual や)']],
  dlg: [['A', 'あれ、{何|なに}を{言|い}おうとしたんだっけ。', 'Huh, what was I going to say?'], ['B', '…まあ、いいや。{思|おも}い{出|だ}したら{言|い}うね。', '…Oh well, never mind. I’ll tell you when I remember.']],
  alt: ['shouganai'], tb: 'もういいです' });

/* ---------- explaining casually ---------- */
xpr('jitsuwa', '{実|じつ}は', 'じつは', 2, 'N4', ['explaining'], ['discourse'], {
  lit: 'As for the truth', nat: 'Actually / To tell the truth', mean: 'Introducing news or a confession.',
  nu: 'Prepares the listener: something personal or unexpected is coming. Often with 〜んだ / 〜んです.', sit: 'Anywhere.',
  bd: [['{実|じつ}', 'truth, reality'], ['は', 'as for']],
  dlg: [['A', '{元気|げんき}ないね。どうしたの？', 'You seem down. What’s up?'], ['B', '{実|じつ}は、{財布|さいふ}をなくしちゃったんだ。', 'Actually, I lost my wallet.']],
  alt: ['n-dakedo'], tb: '{本当|ほんとう}は' });
xpr('n-dakedo', '〜んだけど', 'んだけど', 3, 'N4', ['explaining', 'suggestion'], ['ending', 'frame'], {
  lit: 'It’s that ~, but', nat: '~, (so…) / The thing is ~', mean: 'Sets up the background before a request or question.',
  nu: 'Leaves the sentence open so the listener can react. Polite: 〜んですけど / 〜んですが.', sit: 'Starting a request: ちょっと聞きたいんだけど… (I wanted to ask something…)',
  bd: [['ん', 'explaining (from の)'], ['だ', 'is'], ['けど', 'but / and (leaves it open)']],
  dlg: [['A', 'ちょっと{聞|き}きたいことがあるんだけど…', 'There’s something I wanted to ask…'], ['B', 'うん、なに？', 'Sure, what?']],
  alt: ['jitsuwa'], tb: '〜です。〜てください' });
xpr('tteiuka', 'っていうか', 'っていうか', 4, 'N3', ['explaining', 'disagreement'], ['discourse', 'contraction'], {
  lit: 'Or should I say', nat: 'I mean… / Or rather… / Actually…', mean: 'Correcting yourself or shifting the point.',
  nu: 'Very casual. Starting a reply with っていうか can sound like brushing off what was said.', sit: 'Friends.',
  bd: [['って', 'spoken と (quote)'], ['いう', 'say'], ['か', 'or']],
  dlg: [['A', '{疲|つか}れてる？', 'Are you tired?'], ['B', 'うーん、{疲|つか}れてるっていうか、ちょっと{眠|ねむ}いだけ。', 'Hmm, not tired exactly, just a bit sleepy.']],
  alt: ['to-iuka'], tb: 'というか' });
xpr('youusuruni', '{要|よう}するに', 'ようするに', 2, 'N3', ['explaining'], ['discourse'], {
  lit: 'To sum up the essentials', nat: 'In short / Basically', mean: 'Summarising.',
  nu: 'Neutral. Asking 要するに…？ can mean "So what you’re saying is…?"', sit: 'Explanations, discussions, meetings.',
  bd: [['{要|よう}', 'the essential point'], ['するに', 'to make it']],
  dlg: [['A', '{予算|よさん}も{時間|じかん}も{足|た}りないし、{人|ひと}もいないんだよ。', 'We don’t have the budget or the time, or the people.'], ['B', '{要|よう}するに、{今年|ことし}は{無理|むり}ってこと？', 'So basically, it’s impossible this year?']],
  alt: ['tte-koto'], tb: 'つまり' });
xpr('dakara', 'だから', 'だから', 2, 'N5', ['explaining', 'frustration'], ['discourse'], {
  lit: 'Because it is (so)', nat: 'So / That’s why / Like I said!', mean: 'Giving a result, or repeating yourself.',
  nu: 'At the start of a reply, だから〜って言ったじゃん sounds annoyed ("I told you so").', sit: 'Neutral as "so"; careful when it means "like I said".',
  bd: [['だ', 'is'], ['から', 'because']],
  dlg: [['A', '{雨|あめ}、{降|ふ}ってきた…', 'It’s started raining…'], ['B', 'だから{傘|かさ}{持|も}っていこうって{言|い}ったのに。', 'That’s why I said we should take an umbrella.']],
  alt: [], tb: 'ですから' });

/* ---------- empathy ---------- */
xpr('taihen-datta-ne', '{大変|たいへん}だったね', 'たいへんだったね', 3, 'N5', ['empathy'], ['chunk', 'casual-alt'], {
  lit: 'It was tough, huh.', nat: 'That must have been rough.', mean: 'Acknowledging someone’s hard time.',
  nu: 'Warm and simple. Polite: 大変でしたね。', sit: 'When someone tells you about a bad day or a problem.',
  bd: [['{大変|たいへん}', 'tough, a lot'], ['だった', 'was'], ['ね', 'shared feeling']],
  dlg: [['A', '{電車|でんしゃ}が{止|と}まって、{二時間|にじかん}{歩|ある}いたよ。', 'The trains stopped and I walked for two hours.'], ['B', '{大変|たいへん}だったね。', 'That must have been rough.']],
  alt: ['taihen-deshita-ne', 'zannen-datta-ne'], tb: '{大変|たいへん}でしたね' });
xpr('taihen-deshita-ne', 'それは{大変|たいへん}でしたね', 'それはたいへんでしたね', 1, 'N5', ['empathy'], ['chunk', 'polite-alt'], {
  lit: 'That was tough, wasn’t it.', nat: 'That must have been hard for you.', mean: 'Polite sympathy.',
  nu: 'Kind and safe with anyone.', sit: 'Colleagues, customers, acquaintances.',
  bd: [['それは', 'that'], ['{大変|たいへん}でした', 'was tough (polite)'], ['ね', 'shared feeling']],
  dlg: [['A', '{先週|せんしゅう}、{風邪|かぜ}で{寝込|ねこ}んでいたんです。', 'I was laid up with a cold last week.'], ['B', 'それは{大変|たいへん}でしたね。もう{大丈夫|だいじょうぶ}ですか？', 'That must have been hard. Are you all right now?']],
  alt: ['taihen-datta-ne', 'odaijini'], tb: '{大変|たいへん}でしたね' });
xpr('muri-shinaide', '{無理|むり}しないでね', 'むりしないでね', 3, 'N4', ['empathy'], ['fixed', 'casual-alt'], {
  lit: 'Don’t do the impossible, OK?', nat: 'Don’t push yourself. / Take it easy.', mean: 'Caring advice.',
  nu: 'Very common and warm. Polite: 無理しないでくださいね。', sit: 'Someone is busy, tired or sick.',
  bd: [['{無理|むり}', 'overdoing it, the impossible'], ['しないで', 'don’t do'], ['ね', 'gentle']],
  dlg: [['A', '{今週|こんしゅう}{毎日|まいにち}{残業|ざんぎょう}なんだ。', 'I’m doing overtime every day this week.'], ['B', '{無理|むり}しないでね。', 'Don’t push yourself.']],
  alt: ['odaijini'], tb: '{気|き}をつけてください' });
xpr('odaijini', 'お{大事|だいじ}に', 'おだいじに', 2, 'N4', ['empathy'], ['fixed'], {
  lit: 'Take it (your health) as precious.', nat: 'Get well soon. / Take care.', mean: 'Said to someone who is ill or injured.',
  nu: 'Polite: お大事にしてください. Only for illness or injury, not as a general goodbye.', sit: 'Someone mentions being sick; also what staff say at a clinic.',
  bd: [['お', 'polite prefix'], ['{大事|だいじ}', 'precious, important'], ['に', 'in a … way']],
  dlg: [['A', 'ちょっと{熱|ねつ}があるので、{今日|きょう}は{帰|かえ}ります。', 'I have a bit of a fever, so I’ll go home today.'], ['B', 'お{大事|だいじ}に。', 'Get well soon.']],
  alt: ['muri-shinaide'], tb: 'お{大事|だいじ}にしてください', mk: 'Not a general "take care" when parting; for that use 気をつけてね or じゃあね.' });
xpr('zannen-datta-ne', '{残念|ざんねん}だったね', 'ざんねんだったね', 3, 'N4', ['empathy'], ['chunk'], {
  lit: 'It was regrettable, huh.', nat: 'That’s too bad.', mean: 'Sympathy when something didn’t work out.',
  nu: 'For disappointments, not tragedies. Polite: 残念でしたね。', sit: 'Lost a game, missed a chance, plans cancelled.',
  bd: [['{残念|ざんねん}', 'regrettable, a shame'], ['だった', 'was'], ['ね', 'shared feeling']],
  dlg: [['A', 'コンサート、{中止|ちゅうし}になっちゃった。', 'The concert got cancelled.'], ['B', 'えー、{残念|ざんねん}だったね。', 'Oh no, that’s too bad.']],
  alt: ['taihen-datta-ne'], tb: '{残念|ざんねん}でしたね' });
xpr('ki-ni-shinaide', '{気|き}にしないで', 'きにしないで', 3, 'N4', ['empathy'], ['fixed', 'casual-alt'], {
  lit: 'Don’t put it on your mind.', nat: 'Don’t worry about it.', mean: 'Reassuring someone who apologised or feels bad.',
  nu: 'Kind. Polite: 気にしないでください。', sit: 'Someone apologises for a small thing.',
  bd: [['{気|き}', 'mind, feeling'], ['にしないで', 'don’t make it (a concern)']],
  dlg: [['A', 'ごめん、{遅|おく}れちゃった。', 'Sorry, I’m late.'], ['B', '{気|き}にしないで。{私|わたし}も{今|いま}{来|き}たとこ。', 'Don’t worry about it. I just got here too.']],
  alt: ['daijoubu-yo'], tb: '{大丈夫|だいじょうぶ}です' });

/* ---------- suggestions ---------- */
xpr('te-mitara', '〜てみたら？', 'てみたら', 3, 'N4', ['suggestion'], ['frame', 'ending'], {
  lit: 'If you tried ~ (and saw)?', nat: 'Why don’t you try ~?', mean: 'A light, friendly suggestion.',
  nu: 'Softer than 〜たほうがいい. Polite: 〜てみたらどうですか。', sit: 'Giving a friend an idea.',
  bd: [['〜て', 'て-form of the verb'], ['みたら', 'if (you) try and see']],
  dlg: [['A', '{最近|さいきん}よく{眠|ねむ}れないんだ。', 'I can’t sleep well lately.'], ['B', '{寝|ね}る{前|まえ}にスマホやめてみたら？', 'Why not try putting your phone away before bed?']],
  alt: ['hou-ga-ii', 'nai'], tb: '〜たらどうですか' });
xpr('masenka', '〜ませんか？', 'ませんか', 1, 'N5', ['suggestion'], ['frame', 'polite-alt'], {
  lit: 'Won’t (you) ~?', nat: 'Would you like to ~? / Shall we ~?', mean: 'A polite invitation that leaves room to say no.',
  nu: 'The standard polite invitation. 〜ましょう assumes agreement; 〜ませんか asks.', sit: 'Inviting colleagues, acquaintances, someone older.',
  bd: [['〜ません', 'polite negative'], ['か', 'question']],
  dlg: [['A', '{今度|こんど}、{一緒|いっしょ}に{食事|しょくじ}しませんか？', 'Would you like to have a meal together sometime?'], ['B', 'いいですね。ぜひ。', 'Sounds good. I’d love to.']],
  alt: ['nai', 'youka'], tb: '〜ませんか' });
xpr('nai', '〜ない？', 'ない', 3, 'N4', ['suggestion'], ['frame', 'casual-alt', 'ending'], {
  lit: 'Not ~?', nat: 'Wanna ~? / How about ~?', mean: 'The casual invitation (casual 〜ませんか).',
  nu: 'Rising intonation: 行かない？↗. Said falling, 行かない means "I won’t go".', sit: 'Friends.',
  bd: [['〜ない', 'plain negative'], ['？', 'rising tone makes it an invitation']],
  dlg: [['A', '{今日|きょう}、カラオケ{行|い}かない？', 'Wanna go to karaoke today?'], ['B', 'いいね、{行|い}こう！', 'Sure, let’s go!']],
  alt: ['masenka', 'youka'], tb: '〜ませんか', pr: 'The rise at the end is what makes it an invitation.' });
xpr('youka', '〜（よ）うか', 'ようか', 3, 'N4', ['suggestion', 'plans'], ['frame', 'ending'], {
  lit: 'Shall (we) ~?', nat: 'Shall we ~? / Should I ~?', mean: 'Suggesting doing something together, or offering.',
  nu: 'Volitional + か. Often shortened in speech: 行こっか、食べよっか. Polite: 〜ましょうか。', sit: 'Friends and family.',
  bd: [['〜よう / 〜おう', 'volitional (let’s)'], ['か', 'question']],
  dlg: [['A', 'お{腹|なか}すいたね。', 'I’m hungry.'], ['B', 'じゃあ、{何|なに}か{食|た}べようか。', 'Then shall we eat something?']],
  alt: ['nai', 'masenka'], tb: '〜ましょうか' });
xpr('hou-ga-ii', '〜たほうがいいよ', 'たほうがいいよ', 3, 'N4', ['suggestion'], ['frame'], {
  lit: 'The ~-ed side is good.', nat: 'You should ~ / You’d better ~', mean: 'Fairly strong advice.',
  nu: 'Stronger than 〜てみたら. To superiors it can sound pushy; use 〜たほうがいいかもしれません.', sit: 'Advising friends, especially about health or safety.',
  bd: [['〜た', 'past form'], ['ほう', 'side, alternative'], ['がいい', 'is good'], ['よ', 'tells them']],
  dlg: [['A', 'なんか{頭|あたま}{痛|いた}い。', 'I’ve got a bit of a headache.'], ['B', '{今日|きょう}は{早|はや}く{寝|ね}たほうがいいよ。', 'You should go to bed early tonight.']],
  alt: ['te-mitara'], tb: '〜たほうがいいです' });
xpr('yokattara', 'よかったら', 'よかったら', 2, 'N4', ['suggestion'], ['discourse', 'fixed'], {
  lit: 'If it’s good (for you)', nat: 'If you like / If you’d like', mean: 'Makes an offer or invitation easy to refuse.',
  nu: 'Very considerate and common. Politer: よろしければ.', sit: 'Offering food, inviting, giving something.',
  bd: [['よかった', 'was good'], ['ら', 'if']],
  dlg: [['A', 'よかったら、これどうぞ。{旅行|りょこう}のお{土産|みやげ}です。', 'If you like, please have this. It’s a souvenir from my trip.'], ['B', 'わあ、ありがとうございます！', 'Oh, thank you!']],
  alt: ['masenka'], tb: 'どうぞ' });

/* ---------- declining ---------- */
xpr('chotto', 'ちょっと…', 'ちょっと', 2, 'N5', ['declining', 'disagreement'], ['fixed', 'discourse'], {
  lit: 'A little…', nat: 'Um, that’s a bit… (no)', mean: 'A soft refusal; the rest is left unsaid.',
  nu: 'The most common way to say no in Japan. Said hesitantly with a slight wince. Usually needs no further explanation.', sit: 'Refusing invitations, requests, offers.',
  bd: [['ちょっと', 'a little (difficult), left unsaid']],
  dlg: [['A', '{今夜|こんや}、{飲|の}みに{行|い}きませんか？', 'Want to go for a drink tonight?'], ['B', 'すみません、{今夜|こんや}はちょっと…', 'Sorry, tonight’s a bit…']],
  alt: ['sore-wa-chotto', 'mata-kondo', 'enryo'], tb: '{行|い}きません', mk: 'Saying いいえ、行きません to an invitation sounds cold. ちょっと… is the natural polite no.' });
xpr('mata-kondo', 'また{今度|こんど}ね', 'またこんどね', 3, 'N4', ['declining'], ['fixed', 'casual-alt'], {
  lit: 'Again, next time.', nat: 'Maybe next time!', mean: 'Declining now while staying friendly.',
  nu: 'Can be a sincere rain check or just a soft no; context decides. Polite: また今度お願いします。', sit: 'Friends inviting you.',
  bd: [['また', 'again'], ['{今度|こんど}', 'next time'], ['ね', 'friendly']],
  dlg: [['A', '{明日|あした}{映画|えいが}{行|い}かない？', 'Wanna see a film tomorrow?'], ['B', 'ごめん、{明日|あした}はバイトなんだ。また{今度|こんど}ね。', 'Sorry, I have work tomorrow. Next time!']],
  alt: ['chotto', 'zannen-dakedo'], tb: 'また{今度|こんど}お{願|ねが}いします' });
xpr('zannen-dakedo', '{残念|ざんねん}だけど', 'ざんねんだけど', 3, 'N4', ['declining'], ['chunk'], {
  lit: 'It’s a shame, but', nat: 'Unfortunately… / I’d love to, but…', mean: 'Showing you’re sorry to refuse.',
  nu: 'Shows you value the invitation. Polite: 残念ですが.', sit: 'Turning down an invitation you’d have liked.',
  bd: [['{残念|ざんねん}', 'a shame'], ['だけど', 'but']],
  dlg: [['A', '{土曜日|どようび}、うちでパーティーするんだ。{来|こ}ない？', 'I’m having a party on Saturday. Want to come?'], ['B', '{残念|ざんねん}だけど、その{日|ひ}は{用事|ようじ}があるんだ。', 'I’d love to, but I’ve got something that day.']],
  alt: ['mata-kondo', 'sekkaku'], tb: '{行|い}けません' });
xpr('sekkaku', 'せっかくですが', 'せっかくですが', 1, 'N3', ['declining'], ['fixed', 'polite-alt'], {
  lit: 'It is (your) special effort, but', nat: 'It’s very kind of you, but…', mean: 'Polite refusal that thanks them for the offer.',
  nu: 'Respectful; acknowledges the trouble they took. Common at work.', sit: 'Refusing a superior’s or client’s offer.',
  bd: [['せっかく', 'with special effort, kindly'], ['ですが', 'but (polite)']],
  dlg: [['A', '{来週|らいしゅう}のゴルフ、{一緒|いっしょ}にどうですか？', 'How about joining us for golf next week?'], ['B', 'せっかくですが、その{日|ひ}は{予定|よてい}がありまして…', 'It’s very kind of you, but I have plans that day…']],
  alt: ['enryo', 'zannen-dakedo'], tb: '{行|い}けません' });
xpr('enryo', '{遠慮|えんりょ}しておきます', 'えんりょしておきます', 1, 'N3', ['declining'], ['fixed', 'polite-alt'], {
  lit: 'I will hold back (in advance).', nat: 'I think I’ll pass, thank you.', mean: 'A polite, firm no.',
  nu: 'Polite but clear: it closes the topic. Good for offers you really don’t want.', sit: 'Turning down food, drinks, offers, sales pitches.',
  bd: [['{遠慮|えんりょ}', 'holding back, restraint'], ['しておきます', 'will do (for now)']],
  dlg: [['A', 'もう{一杯|いっぱい}いかがですか？', 'How about another glass?'], ['B', 'いえ、{今日|きょう}は{遠慮|えんりょ}しておきます。', 'No, I think I’ll pass today, thank you.']],
  alt: ['sekkaku', 'chotto'], tb: 'いりません', mk: 'いりません (I don’t need it) is correct but sounds curt when someone offers you something.' });

/* ---------- frustration ---------- */
xpr('mou', 'もう！', 'もう', 3, 'N4', ['frustration'], ['reaction'], {
  lit: 'Already!', nat: 'Ugh! / Come on!', mean: 'Annoyance, often half-playful.',
  nu: 'Light. もう〜 before a complaint: もう、遅いよ！ (Come on, you’re late!).', sit: 'Friends and family.',
  bd: [['もう', 'already; here an exclamation of annoyance']],
  dlg: [['A', 'ごめん、また{鍵|かぎ}{忘|わす}れた。', 'Sorry, I forgot the key again.'], ['B', 'もう！{何回目|なんかいめ}？', 'Ugh! How many times is that?']],
  alt: ['saiaku', 'ii-kagen'], tb: '{困|こま}ります' });
xpr('saiaku', '{最悪|さいあく}', 'さいあく', 3, 'N4', ['frustration'], ['reaction'], {
  lit: 'The worst.', nat: 'That’s the worst. / Awful.', mean: 'Something went really wrong.',
  nu: 'Strong but common among friends. Don’t say it about something someone else made or chose.', sit: 'Talking about your own bad luck.',
  bd: [['{最|さい}', 'most'], ['{悪|あく}', 'bad']],
  dlg: [['A', '{雨|あめ}で{靴|くつ}がびしょびしょ…{最悪|さいあく}。', 'My shoes are soaked from the rain… The worst.'], ['B', 'うわ、かわいそう。', 'Oh no, poor you.']],
  alt: ['yabai', 'mou'], tb: 'とても{悪|わる}いです' });
xpr('yabai', 'やばい', 'やばい', 4, 'N3', ['frustration', 'surprise', 'reaction'], ['slang', 'reaction'], {
  lit: 'Dangerous / risky.', nat: 'Oh no! / Crazy! / Awesome!', mean: 'Strong reaction: bad or very good, depending on context.',
  nu: 'Originally "dangerous". Young people use it for anything intense: このケーキ、やばい！ = This cake is amazing. Very casual.', sit: 'Close friends. Avoid in polite settings.',
  bd: [['やばい', 'slang adjective: risky, intense']],
  dlg: [['A', 'やばい、{電車|でんしゃ}{行|い}っちゃった！', 'Oh no, the train’s gone!'], ['B', '{次|つぎ}のは{五分後|ごふんご}だよ。', 'The next one’s in five minutes.']],
  alt: ['saiaku', 'maji'], tb: '{大変|たいへん}です', mk: 'Context and tone decide whether やばい is good or bad. Don’t use it in interviews, at work or with strangers.' });
xpr('ii-kagen', 'いい{加減|かげん}にして', 'いいかげんにして', 3, 'N3', ['frustration'], ['fixed'], {
  lit: 'Make it an appropriate degree.', nat: 'That’s enough! / Give me a break!', mean: 'You’ve run out of patience.',
  nu: 'Strong and angry. A real complaint, not a joke.', sit: 'Arguments, scolding. Use carefully.',
  bd: [['いい{加減|かげん}', 'the right amount'], ['にして', 'make it']],
  dlg: [['A', 'あと{五分|ごふん}だけゲームさせて。', 'Just five more minutes of games.'], ['B', 'いい{加減|かげん}にして！もう{十時|じゅうじ}だよ。', 'That’s enough! It’s already ten.']],
  alt: ['mou'], tb: 'やめてください' });
xpr('shouganai', 'しょうがない', 'しょうがない', 3, 'N4', ['frustration', 'empathy'], ['fixed', 'contraction'], {
  lit: 'There’s no way of doing.', nat: 'It can’t be helped. / Oh well.', mean: 'Accepting something you can’t change.',
  nu: 'Spoken form of 仕方がない (しかたがない). Calm acceptance, not giving up.', sit: 'Rain on a picnic day, a cancelled train.',
  bd: [['しょう', 'spoken 仕様 (しよう): way of doing'], ['がない', 'there isn’t']],
  dlg: [['A', '{雨|あめ}だから、{花火|はなび}{中止|ちゅうし}だって。', 'They cancelled the fireworks because of the rain.'], ['B', 'しょうがないね。また{来年|らいねん}。', 'Oh well, it can’t be helped. Next year.']],
  alt: ['maa-iiya'], tb: '{仕方|しかた}がありません' });
xpr('mendokusai', 'めんどくさい', 'めんどくさい', 4, 'N3', ['frustration'], ['contraction', 'casual-alt'], {
  lit: 'Troublesome-smelling.', nat: 'What a pain. / Can’t be bothered.', mean: 'Something is a hassle.',
  nu: 'Spoken form of 面倒くさい. Saying it about someone’s request is rude.', sit: 'Friends, talking about chores.',
  bd: [['めんど', 'spoken 面倒 (めんどう), bother'], ['くさい', 'smelling of, -ish']],
  dlg: [['A', '{部屋|へや}{片付|かたづ}けた？', 'Did you tidy your room?'], ['B', 'まだ。めんどくさい。', 'Not yet. Can’t be bothered.']],
  alt: [], tb: '{面倒|めんどう}です' });

/* ---------- plans ---------- */
xpr('tsumori', '〜つもり', 'つもり', 2, 'N4', ['plans'], ['frame'], {
  lit: 'Intention to ~', nat: 'I plan to ~ / I’m going to ~', mean: 'A decided plan.',
  nu: 'Firmer than 〜と思ってる. Polite: 〜つもりです.', sit: 'Talking about the future.',
  bd: [['〜る', 'dictionary form'], ['つもり', 'intention']],
  dlg: [['A', '{夏休|なつやす}み、どうするの？', 'What are you doing for summer?'], ['B', '{北海道|ほっかいどう}に{行|い}くつもり。', 'I’m planning to go to Hokkaido.']],
  alt: ['to-omotteru', 'yotei'], tb: '〜つもりです' });
xpr('yotei', '〜{予定|よてい}です', 'よていです', 1, 'N4', ['plans'], ['frame', 'polite-alt'], {
  lit: 'It is the schedule to ~', nat: 'I’m scheduled to ~ / The plan is to ~', mean: 'An arranged plan, often involving others.',
  nu: 'More official than つもり: a set schedule.', sit: 'Work, travel, appointments.',
  bd: [['〜る', 'dictionary form'], ['{予定|よてい}', 'schedule, plan'], ['です', 'is']],
  dlg: [['A', '{何時|なんじ}に{着|つ}きますか？', 'What time do you arrive?'], ['B', '{三時|さんじ}に{着|つ}く{予定|よてい}です。', 'I’m due to arrive at three.']],
  alt: ['tsumori'], tb: '〜ます' });
xpr('to-omotteru', '〜（よ）うと{思|おも}ってる', 'ようとおもってる', 3, 'N4', ['plans'], ['frame'], {
  lit: 'I’m thinking that (I) will ~', nat: 'I’m thinking of ~ing', mean: 'A plan you’re considering.',
  nu: 'Softer than つもり; you’ve not fully decided. Polite: 〜と思っています.', sit: 'Talking about plans.',
  bd: [['〜よう / 〜おう', 'volitional (let’s / I will)'], ['と{思|おも}ってる', 'am thinking']],
  dlg: [['A', '{来年|らいねん}は{何|なに}するの？', 'What are you doing next year?'], ['B', '{日本|にほん}に{留学|りゅうがく}しようと{思|おも}ってる。', 'I’m thinking of studying in Japan.']],
  alt: ['tsumori', 'kana-to-omotte'], tb: '〜たいです' });
xpr('kana-to-omotte', '〜（よ）うかなと{思|おも}って', 'ようかなとおもって', 3, 'N3', ['plans'], ['frame', 'chunk'], {
  lit: 'Thinking "shall I ~?"', nat: 'I was thinking I might ~', mean: 'A loose, undecided plan.',
  nu: 'Very soft and common in conversation; leaves room to change your mind.', sit: 'Casual plans.',
  bd: [['〜よう', 'volitional'], ['かな', 'I wonder'], ['と{思|おも}って', 'thinking, and…']],
  dlg: [['A', '{週末|しゅうまつ}、{何|なに}かする？', 'Doing anything at the weekend?'], ['B', '{海|うみ}に{行|い}こうかなと{思|おも}って。', 'I was thinking I might go to the beach.']],
  alt: ['to-omotteru'], tb: '〜たいです' });
xpr('mada-kimetenai', 'まだ{決|き}めてない', 'まだきめてない', 3, 'N4', ['plans', 'uncertainty'], ['chunk', 'contraction'], {
  lit: 'Not deciding yet.', nat: 'I haven’t decided yet.', mean: 'No plan yet.',
  nu: '決めてない is the spoken 決めていない (the い drops). Polite: まだ決めていません。', sit: 'Asked about plans.',
  bd: [['まだ', 'still, not yet'], ['{決|き}めてない', 'haven’t decided (spoken ていない)']],
  dlg: [['A', 'お{昼|ひる}どこで{食|た}べる？', 'Where shall we eat lunch?'], ['B', 'まだ{決|き}めてない。どこがいい？', 'I haven’t decided yet. Where do you fancy?']],
  alt: [], tb: 'まだ{決|き}めていません', pr: 'In speech 〜ている often loses its い: 決めている → 決めてる, 決めていない → 決めてない.' });
xpr('aiteru', '〜{空|あ}いてる？', 'あいてる', 3, 'N4', ['plans', 'suggestion'], ['chunk', 'contraction'], {
  lit: 'Is ~ open?', nat: 'Are you free on ~?', mean: 'Checking someone’s schedule before inviting.',
  nu: 'Natural opener before an invitation. Polite: 〜は空いていますか / ご都合いかがですか.', sit: 'Friends.',
  bd: [['{空|あ}いて', 'open, free (空く)'], ['る', 'spoken いる']],
  dlg: [['A', '{金曜|きんよう}の{夜|よる}、{空|あ}いてる？', 'Are you free Friday night?'], ['B', 'うん、{空|あ}いてるよ。どうして？', 'Yeah, I am. Why?']],
  alt: ['nai'], tb: '{時間|じかん}がありますか' });

/* ---------- daily life ---------- */
xpr('chau', '〜ちゃった', 'ちゃった', 3, 'N4', ['routine', 'explaining', 'frustration'], ['contraction', 'ending'], {
  lit: '(I) ended up ~ing', nat: 'I (accidentally / already) ~', mean: 'Something happened that you regret, or completely.',
  nu: 'Spoken 〜てしまった. 寝坊しちゃった = I overslept (oops). Polite: 〜てしまいました。', sit: 'Everyday casual talk.',
  bd: [['〜ちゃう', 'spoken 〜てしまう'], ['た', 'past']],
  dlg: [['A', 'どうしたの？', 'What happened?'], ['B', '{寝坊|ねぼう}しちゃった！{急|いそ}がなきゃ。', 'I overslept! I need to hurry.']],
  alt: [], tb: '〜てしまいました', pr: 'て + しまう → ちゃう, で + しまう → じゃう: 飲んじゃった (I drank it all / I ended up drinking).' });
xpr('tokoro', '{今|いま}〜とこ', 'いまとこ', 3, 'N4', ['routine', 'explaining'], ['contraction', 'frame'], {
  lit: 'Now the point of ~', nat: 'I’m just about to ~ / I’m in the middle of ~', mean: 'Exactly where you are in an action.',
  nu: 'とこ is spoken ところ. 今出るとこ = just leaving; 今向かってるとこ = on my way.', sit: 'Texting about where you are.',
  bd: [['{今|いま}', 'now'], ['とこ', 'spoken ところ (point, moment)']],
  dlg: [['A', 'もう{着|つ}いた？', 'Are you there yet?'], ['B', 'ごめん、{今|いま}{家|いえ}{出|で}るとこ！', 'Sorry, just leaving home now!']],
  alt: [], tb: '〜ところです' });
xpr('koto-ni-shiteru', '〜ことにしてる', 'ことにしてる', 3, 'N3', ['routine'], ['frame'], {
  lit: 'Have made it the thing to ~', nat: 'I make a point of ~ / I always ~', mean: 'A habit you chose.',
  nu: 'Shows a personal rule. Polite: 〜ことにしています.', sit: 'Talking about habits.',
  bd: [['〜る', 'dictionary form'], ['ことにして', 'having decided on'], ['る', 'spoken いる']],
  dlg: [['A', '{毎朝|まいあさ}{走|はし}ってるの？', 'You run every morning?'], ['B', 'うん、{健康|けんこう}のために{毎朝|まいあさ}{走|はし}ることにしてる。', 'Yeah, I make a point of running every morning for my health.']],
  alt: [], tb: 'いつも〜ます' });
xpr('itte-kimasu', '{行|い}ってきます', 'いってきます', 2, 'N5', ['routine'], ['fixed'], {
  lit: 'I’ll go and come (back).', nat: 'I’m off! / See you later.', mean: 'What you say leaving home (or the office).',
  nu: 'The reply is いってらっしゃい. A daily ritual in Japanese homes.', sit: 'Leaving home, leaving the office for an errand.',
  bd: [['{行|い}って', 'go, and'], ['きます', 'come (back)']],
  dlg: [['A', '{行|い}ってきます！', 'I’m off!'], ['B', 'いってらっしゃい。{気|き}をつけてね。', 'See you. Take care.']],
  alt: ['tadaima'], tb: 'さようなら', mk: 'さようなら sounds like a long goodbye; to family when you go out it’s 行ってきます.' });
xpr('tadaima', 'ただいま', 'ただいま', 2, 'N5', ['routine'], ['fixed'], {
  lit: 'Just now (I’m back).', nat: 'I’m home!', mean: 'What you say coming home.',
  nu: 'The reply is おかえり / おかえりなさい. Also used coming back to the office.', sit: 'Arriving home.',
  bd: [['ただいま', 'short for ただいま帰りました (I’ve just come back)']],
  dlg: [['A', 'ただいま〜。', 'I’m home!'], ['B', 'おかえり！ご{飯|はん}できてるよ。', 'Welcome back! Dinner’s ready.']],
  alt: ['itte-kimasu'], tb: '{帰|かえ}りました' });

/* ---------- food ---------- */
xpr('oishisou', 'おいしそう！', 'おいしそう', 2, 'N4', ['food', 'reaction'], ['reaction'], {
  lit: 'Looks delicious!', nat: 'That looks delicious!', mean: 'Reacting to food before eating.',
  nu: 'Said the moment food arrives. Polite: おいしそうですね。', sit: 'Restaurants, when someone cooks for you.',
  bd: [['おいし', 'stem of おいしい (delicious)'], ['そう', 'looks like']],
  dlg: [['A', 'はい、カレーできたよ。', 'Here, the curry’s ready.'], ['B', 'わあ、おいしそう！いただきます。', 'Wow, that looks delicious! Let’s eat.']],
  alt: ['umai'], tb: 'おいしいです', mk: 'Before tasting, おいしい sounds odd; say おいしそう (looks good).' });
xpr('umai', 'うまい！', 'うまい', 4, 'N4', ['food', 'reaction'], ['reaction', 'casual-alt'], {
  lit: 'Tasty! / Skilful!', nat: 'So good!', mean: 'Very casual "delicious" (also "skilful").',
  nu: 'Rougher than おいしい; more often said by men. Fine with friends, not at a formal dinner.', sit: 'Eating with friends.',
  bd: [['うまい', 'tasty; skilful (旨い / 上手い)']],
  dlg: [['A', 'このラーメン、どう？', 'How’s the ramen?'], ['B', 'うまい！スープ{最高|さいこう}。', 'So good! The broth is the best.']],
  alt: ['oishisou'], tb: 'おいしいです' });
xpr('onaka-suita', 'お{腹|なか}すいた', 'おなかすいた', 3, 'N5', ['food'], ['chunk', 'casual-alt'], {
  lit: 'Stomach got empty.', nat: 'I’m hungry.', mean: 'You’re hungry.',
  nu: 'Past tense because the stomach has become empty. The が is usually dropped in speech. Polite: お腹がすきました。', sit: 'Anytime with friends and family.',
  bd: [['お{腹|なか}', 'stomach'], ['すいた', 'became empty (空く)']],
  dlg: [['A', 'お{腹|なか}すいた〜。', 'I’m so hungry.'], ['B', '{何|なに}か{作|つく}ろうか？', 'Shall I make something?']],
  alt: ['onaka-ippai'], tb: 'お{腹|なか}がすきました', mk: 'お腹がすいています is correct but rare in speech; すいた is the natural "I’m hungry".' });
xpr('onaka-ippai', 'お{腹|なか}いっぱい', 'おなかいっぱい', 3, 'N5', ['food'], ['chunk'], {
  lit: 'Stomach full.', nat: 'I’m full.', mean: 'You’ve eaten enough.',
  nu: 'Also a polite way to refuse more food: もうお腹いっぱいです。', sit: 'End of a meal.',
  bd: [['お{腹|なか}', 'stomach'], ['いっぱい', 'full']],
  dlg: [['A', 'もっと{食|た}べる？', 'Want some more?'], ['B', 'ううん、もうお{腹|なか}いっぱい。', 'No, I’m full now.']],
  alt: ['onaka-suita'], tb: 'もう{食|た}べられません' });
xpr('kibun', '〜の{気分|きぶん}', 'のきぶん', 3, 'N3', ['food', 'plans'], ['frame'], {
  lit: 'A feeling of ~', nat: 'I’m in the mood for ~', mean: 'What you feel like having or doing.',
  nu: 'Common for food: 今日はラーメンの気分。 Also 〜たい気分 (in the mood to ~).', sit: 'Deciding what to eat or do.',
  bd: [['〜の', 'of'], ['{気分|きぶん}', 'mood, feeling']],
  dlg: [['A', '{何|なに}{食|た}べたい？', 'What do you want to eat?'], ['B', '{今日|きょう}はお{寿司|すし}の{気分|きぶん}かな。', 'I think I’m in the mood for sushi today.']],
  alt: [], tb: '〜が{食|た}べたいです' });

/* ---------- work ---------- */
xpr('otsukaresama', 'お{疲|つか}れさまです', 'おつかれさまです', 1, 'N4', ['work', 'smalltalk'], ['fixed'], {
  lit: 'You are (honourably) tired.', nat: 'Hi / Thanks for your hard work / Good work today', mean: 'The all-purpose greeting and thanks among colleagues.',
  nu: 'Used passing a colleague, starting a work email, or at the end of the day. Casual: お疲れ！', sit: 'Workplace, club activities, after any shared effort.',
  bd: [['お', 'polite prefix'], ['{疲|つか}れ', 'tiredness'], ['さま', 'polite suffix'], ['です', 'is']],
  dlg: [['A', 'お{疲|つか}れさまです。', 'Hi there. (passing in the hall)'], ['B', 'お{疲|つか}れさまです。', 'Hi.']],
  alt: ['osakini'], tb: 'こんにちは', mk: 'At work, こんにちは to a colleague sounds distant; お疲れさまです is the norm.' });
xpr('osakini', 'お{先|さき}に{失礼|しつれい}します', 'おさきにしつれいします', 1, 'N4', ['work'], ['fixed', 'polite-alt'], {
  lit: 'I will be rude ahead (of you).', nat: 'I’m heading off now. (Sorry to leave before you.)', mean: 'Said when leaving while others are still working.',
  nu: 'The reply is お疲れさまでした. Casual among close colleagues: お先です / お先に〜.', sit: 'Leaving the office.',
  bd: [['お{先|さき}に', 'ahead, before (you)'], ['{失礼|しつれい}します', 'I am being rude (polite)']],
  dlg: [['A', 'お{先|さき}に{失礼|しつれい}します。', 'I’m heading off now.'], ['B', 'お{疲|つか}れさまでした。', 'Thanks for today.']],
  alt: ['otsukaresama'], tb: 'さようなら' });
xpr('yoroshiku', 'よろしくお{願|ねが}いします', 'よろしくおねがいします', 1, 'N5', ['work', 'smalltalk'], ['fixed'], {
  lit: 'Please (treat it) well.', nat: 'Nice to meet you / I’m counting on you / Thanks in advance', mean: 'Asking for goodwill in an ongoing relationship or task.',
  nu: 'Has no single English match. Ends introductions, requests and work emails. Casual: よろしく！', sit: 'Introductions, asking for something, ending emails.',
  bd: [['よろしく', 'well, favourably'], ['お{願|ねが}いします', 'I request']],
  dlg: [['A', '{今日|きょう}から{入|はい}りました{田中|たなか}です。よろしくお{願|ねが}いします。', 'I’m Tanaka, I started today. Nice to meet you.'], ['B', 'こちらこそ、よろしくお{願|ねが}いします。', 'Likewise, nice to meet you.']],
  alt: [], tb: 'よろしくお{願|ねが}いします' });
xpr('ima-ii', '{今|いま}ちょっといいですか？', 'いまちょっといいですか', 1, 'N4', ['work', 'clarification'], ['chunk', 'polite-alt'], {
  lit: 'Is now a little good?', nat: 'Do you have a minute?', mean: 'Checking before interrupting someone.',
  nu: 'Start with すみません、. Casual: 今ちょっといい？', sit: 'Approaching a colleague or boss.',
  bd: [['{今|いま}', 'now'], ['ちょっと', 'a little'], ['いいですか', 'is it OK?']],
  dlg: [['A', 'すみません、{今|いま}ちょっといいですか？', 'Excuse me, do you have a minute?'], ['B', 'うん、どうしたの？', 'Sure, what’s up?']],
  alt: [], tb: '{質問|しつもん}があります' });
xpr('shouchi', '{承知|しょうち}しました', 'しょうちしました', 0, 'N3', ['work', 'agreement'], ['fixed', 'polite-alt'], {
  lit: 'I have acknowledged.', nat: 'Certainly. / Understood.', mean: 'Formal "understood" to a superior or client.',
  nu: 'More respectful than わかりました. Many people avoid 了解です with superiors, as it can sound like peer talk.', sit: 'Business, customer service.',
  bd: [['{承知|しょうち}', 'acknowledgement'], ['しました', 'did (polite)']],
  dlg: [['A', 'この{資料|しりょう}、{明日|あした}までにお{願|ねが}いします。', 'Please have these documents ready by tomorrow.'], ['B', '{承知|しょうち}しました。', 'Certainly.']],
  alt: ['ryoukai'], tb: 'わかりました' });
xpr('ryoukai', '{了解|りょうかい}', 'りょうかい', 3, 'N3', ['work', 'agreement'], ['fixed', 'casual-alt'], {
  lit: 'Understanding.', nat: 'Got it. / Roger.', mean: 'Casual "understood".',
  nu: 'Fine among friends and close peers (often 了解！ or りょ in texts). With superiors use 承知しました or かしこまりました.', sit: 'Friends, close colleagues.',
  bd: [['{了解|りょうかい}', 'understanding, OK']],
  dlg: [['A', '{六時|ろくじ}に{駅|えき}ね。', 'Six o’clock at the station.'], ['B', '{了解|りょうかい}！', 'Got it!']],
  alt: ['shouchi'], tb: 'わかりました' });

/* ---------- small talk ---------- */
xpr('ii-tenki', 'いい{天気|てんき}ですね', 'いいてんきですね', 1, 'N5', ['smalltalk'], ['fixed', 'polite-alt'], {
  lit: 'Good weather, isn’t it.', nat: 'Nice day, isn’t it?', mean: 'A friendly opener with neighbours or acquaintances.',
  nu: 'Expected answer: そうですね。 It’s about being friendly, not about the weather.', sit: 'Neighbours, people you see often.',
  bd: [['いい', 'good'], ['{天気|てんき}', 'weather'], ['ですね', 'isn’t it']],
  dlg: [['A', 'おはようございます。いい{天気|てんき}ですね。', 'Good morning. Nice day, isn’t it?'], ['B', 'そうですね。{洗濯日和|せんたくびより}ですね。', 'It is. Perfect for laundry.']],
  alt: ['sou-desune'], tb: '{天気|てんき}がいいです' });
xpr('saikin-dou', '{最近|さいきん}どう？', 'さいきんどう', 3, 'N4', ['smalltalk'], ['chunk', 'casual-alt'], {
  lit: 'Recently, how?', nat: 'How’ve you been? / What’s new?', mean: 'Catching up.',
  nu: 'Casual. Polite: 最近いかがですか / お変わりありませんか。', sit: 'Seeing a friend after a while.',
  bd: [['{最近|さいきん}', 'lately'], ['どう', 'how']],
  dlg: [['A', '{最近|さいきん}どう？', 'How’ve you been?'], ['B', 'まあまあかな。{仕事|しごと}が{忙|いそが}しくて。', 'So-so. Work’s been busy.']],
  alt: ['hisashiburi'], tb: 'お{元気|げんき}ですか' });
xpr('hisashiburi', '{久|ひさ}しぶり！', 'ひさしぶり', 3, 'N5', ['smalltalk'], ['fixed', 'casual-alt'], {
  lit: 'After a long time!', nat: 'Long time no see!', mean: 'Greeting someone you haven’t seen for a while.',
  nu: 'Polite: お久しぶりです。 Often followed by 元気だった？ (Have you been well?)', sit: 'Meeting again after weeks or more.',
  bd: [['{久|ひさ}しい', 'long (time)'], ['ぶり', 'after (a gap of)']],
  dlg: [['A', 'あ、{久|ひさ}しぶり！', 'Oh, long time no see!'], ['B', '{久|ひさ}しぶり！{元気|げんき}だった？', 'Long time! Have you been well?']],
  alt: ['saikin-dou'], tb: 'お{久|ひさ}しぶりです' });
xpr('mada-mada', 'いえいえ、まだまだです', 'いえいえ、まだまだです', 1, 'N4', ['smalltalk'], ['fixed', 'polite-alt'], {
  lit: 'No, no, still, still (I am).', nat: 'Oh no, I’ve got a long way to go.', mean: 'A modest reply to a compliment.',
  nu: 'Japanese manners favour modesty: rather than "Thank you", people often deflect praise. Saying ありがとうございます is also fine.', sit: 'Someone praises your Japanese, cooking, work.',
  bd: [['いえいえ', 'no, no'], ['まだまだ', 'still far from it'], ['です', 'is']],
  dlg: [['A', '{日本語|にほんご}、お{上手|じょうず}ですね。', 'Your Japanese is very good.'], ['B', 'いえいえ、まだまだです。', 'Oh no, I’ve got a long way to go.']],
  alt: ['iya-sou-demo'], tb: 'ありがとうございます' });

/* ---------- backchannels ---------- */
xpr('un', 'うん', 'うん', 3, 'N5', ['backchannel', 'agreement'], ['backchannel'], {
  lit: 'Yeah.', nat: 'Yeah / Mm-hm', mean: 'Casual yes, and "I’m listening".',
  nu: 'Japanese listeners nod and say うん often while someone talks; silence can seem cold. Polite: はい / ええ.', sit: 'Friends and family.',
  bd: [['うん', 'casual yes']],
  dlg: [['A', '{昨日|きのう}ね、{駅|えき}で…', 'So yesterday at the station…'], ['B', 'うん、うん。', 'Mm-hm, mm-hm.']],
  alt: ['hai-ee', 'naruhodo'], tb: 'はい' });
xpr('hai-ee', 'ええ', 'ええ', 1, 'N4', ['backchannel', 'agreement'], ['backchannel', 'polite-alt'], {
  lit: 'Yes.', nat: 'Yes / I see', mean: 'Polite but softer yes than はい.',
  nu: 'Common in polite conversation, slightly more relaxed than はい. Not for answering a roll call.', sit: 'Polite conversation.',
  bd: [['ええ', 'yes (soft polite)']],
  dlg: [['A', 'このお{店|みせ}、よく{来|く}るんですか？', 'Do you come to this shop often?'], ['B', 'ええ、{週|しゅう}に{一回|いっかい}ぐらい。', 'Yes, about once a week.']],
  alt: ['un'], tb: 'はい' });
xpr('hee', 'へえ', 'へえ', 2, 'N5', ['backchannel', 'surprise'], ['backchannel', 'reaction'], {
  lit: 'Heh.', nat: 'Oh really? / Huh, interesting.', mean: 'Mild surprise or interest while listening.',
  nu: 'Shows you find it interesting. A long へえ〜 is warmer. With superiors, そうなんですか is safer.', sit: 'Listening to someone’s story.',
  bd: [['へえ', 'interjection of mild surprise']],
  dlg: [['A', 'この{町|まち}、{昔|むかし}は{海|うみ}だったんだって。', 'They say this town used to be sea.'], ['B', 'へえ〜、{知|し}らなかった。', 'Oh really? I didn’t know that.']],
  alt: ['sounanda', 'naruhodo'], tb: 'そうですか' });
xpr('naruhodo', 'なるほど', 'なるほど', 2, 'N4', ['backchannel', 'agreement'], ['backchannel', 'reaction'], {
  lit: 'Indeed.', nat: 'I see. / That makes sense.', mean: 'You understand and accept the explanation.',
  nu: 'Common, but some feel なるほど alone sounds like judging a superior’s point. To superiors: なるほど、そうなんですね。', sit: 'Hearing an explanation.',
  bd: [['なるほど', 'indeed, I see (成程)']],
  dlg: [['A', 'ここを{押|お}すと、{全部|ぜんぶ}{保存|ほぞん}されます。', 'If you press here, it saves everything.'], ['B', 'なるほど。', 'I see.']],
  alt: ['hee', 'sounanda'], tb: 'わかりました' });
xpr('sounanda', 'そうなんだ', 'そうなんだ', 3, 'N4', ['backchannel', 'surprise'], ['backchannel', 'casual-alt'], {
  lit: 'It’s that it is so.', nat: 'Oh, I see. / Oh, is that right?', mean: 'Taking in new information.',
  nu: 'The friendly casual answer to news; polite そうなんですね / そうなんですか.', sit: 'Friends sharing information.',
  bd: [['そう', 'so'], ['なんだ', 'it’s the case (explanatory)']],
  dlg: [['A', '{来週|らいしゅう}から{新|あたら}しいバイト{始|はじ}めるんだ。', 'I start a new part-time job next week.'], ['B', 'そうなんだ！どこで？', 'Oh, nice! Where?']],
  alt: ['e-sounano', 'hee'], tb: 'そうですか' });
xpr('sorede', 'それで？', 'それで', 3, 'N4', ['backchannel'], ['backchannel', 'discourse'], {
  lit: 'And with that?', nat: 'And then? / So what happened?', mean: 'Encouraging them to go on.',
  nu: 'Shows interest. With a flat or impatient tone it can mean "So what?", so keep it bright.', sit: 'Listening to a story.',
  bd: [['それ', 'that'], ['で', 'and, with']],
  dlg: [['A', '{駅|えき}で{昔|むかし}の{先生|せんせい}に{会|あ}ったの。', 'I ran into my old teacher at the station.'], ['B', 'えー！それで？', 'No way! And then?']],
  alt: ['un'], tb: 'それから' });

/* ---------- fillers ---------- */
xpr('eto', 'えーと', 'えーと', 2, 'N5', ['filler'], ['filler'], {
  lit: 'Um.', nat: 'Um… / Let me see…', mean: 'You’re thinking of what to say.',
  nu: 'Neutral and safe. Using it is better than silence.', sit: 'Anywhere, while thinking.',
  bd: [['えーと', 'thinking sound']],
  dlg: [['A', '{何名|なんめい}{様|さま}ですか？', 'How many people?'], ['B', 'えーと、{三人|さんにん}です。', 'Um, three.']],
  alt: ['ano', 'sou-desune'], tb: '' });
xpr('ano', 'あの', 'あの', 2, 'N5', ['filler', 'clarification'], ['filler'], {
  lit: 'That (over there).', nat: 'Um, excuse me… / Er…', mean: 'Getting attention or hesitating.',
  nu: 'あの、すみません is the natural way to start talking to a stranger. Softer than calling out.', sit: 'Approaching someone, hesitating.',
  bd: [['あの', 'that (as a filler: er…)']],
  dlg: [['A', 'あの、すみません。{駅|えき}はどこですか？', 'Um, excuse me. Where’s the station?'], ['B', 'この{道|みち}をまっすぐですよ。', 'Straight down this road.']],
  alt: ['eto'], tb: 'すみません' });
xpr('maa', 'まあ', 'まあ', 2, 'N4', ['filler', 'uncertainty'], ['filler', 'discourse'], {
  lit: 'Well.', nat: 'Well… / I guess…', mean: 'Softens an answer; "more or less".',
  nu: 'まあまあ = so-so. まあ、いいか = oh well. Can sound unenthusiastic.', sit: 'Casual answers.',
  bd: [['まあ', 'well (softening)']],
  dlg: [['A', 'テスト、どうだった？', 'How was the test?'], ['B', 'まあ、なんとか。', 'Well, I got through it.']],
  alt: ['eto', 'nanka'], tb: '' });
xpr('chotto-matte', 'ちょっと{待|ま}って', 'ちょっとまって', 3, 'N5', ['filler', 'clarification'], ['chunk', 'casual-alt'], {
  lit: 'Wait a little.', nat: 'Hang on. / Wait a sec.', mean: 'Asking for a moment.',
  nu: 'Polite: 少々お待ちください (staff) or ちょっと待ってください.', sit: 'Friends; also to buy time to think.',
  bd: [['ちょっと', 'a little'], ['{待|ま}って', 'wait (て-form request)']],
  dlg: [['A', 'もう{行|い}くよ！', 'We’re going!'], ['B', 'ちょっと{待|ま}って！{靴|くつ}{履|は}いてる。', 'Hang on! I’m putting my shoes on.']],
  alt: [], tb: '{待|ま}ってください' });

/* ---------- more for the lessons ---------- */
xpr('wakarimasu', 'わかります', 'わかります', 1, 'N5', ['agreement', 'empathy'], ['reaction', 'polite-alt'], {
  lit: 'I understand.', nat: 'I know what you mean.', mean: 'Polite empathy.',
  nu: 'Polite form of わかる in the empathy sense. わかります、その気持ち (I know that feeling).', sit: 'Polite conversation about feelings.',
  bd: [['わかり', 'understand'], ['ます', 'polite']],
  dlg: [['A', '{朝|あさ}の{満員電車|まんいんでんしゃ}って{本当|ほんとう}に{疲|つか}れますよね。', 'Packed morning trains are really tiring, aren’t they.'], ['B', 'わかります。', 'I know what you mean.']],
  alt: ['wakaru'], tb: 'わかります' });
xpr('daijoubu-yo', '{大丈夫|だいじょうぶ}だよ', 'だいじょうぶだよ', 3, 'N5', ['empathy', 'declining'], ['chunk', 'casual-alt'], {
  lit: 'It’s all right.', nat: 'It’s OK. / I’m fine. / No, thanks.', mean: 'Reassurance, or, as an answer to an offer, a soft "no thanks".',
  nu: '大丈夫です after "Do you want a bag?" means "No thanks". Context decides.', sit: 'Reassuring someone; turning down an offer.',
  bd: [['{大丈夫|だいじょうぶ}', 'all right, safe'], ['だよ', 'is (telling you)']],
  dlg: [['A', '{袋|ふくろ}いる？', 'Need a bag?'], ['B', 'ううん、{大丈夫|だいじょうぶ}だよ。', 'No, I’m fine, thanks.']],
  alt: ['ki-ni-shinaide'], tb: 'いりません', mk: 'If you mean yes, don’t answer an offer with 大丈夫です; say お願いします.' });
xpr('tte-koto', '〜ってこと？', 'ってこと', 3, 'N4', ['clarification', 'explaining'], ['frame', 'ending'], {
  lit: '(Is it) the thing called ~?', nat: 'You mean ~? / So ~?', mean: 'Checking you understood.',
  nu: 'Restate what you think they meant, add ってこと？ Polite: 〜ということですか。', sit: 'Making sure you understood.',
  bd: [['〜って', 'spoken という (called / that)'], ['こと', 'thing, matter']],
  dlg: [['A', '{明日|あした}は{会議|かいぎ}ないよ。', 'There’s no meeting tomorrow.'], ['B', '{休|やす}みってこと？', 'You mean it’s a day off?'], ['A', 'ううん、{会議|かいぎ}だけない。', 'No, just no meeting.']],
  alt: ['tte-douiu-imi', 'youusuruni'], tb: '〜ということですか' });
xpr('to-iuka', '〜というか', 'というか', 2, 'N3', ['explaining', 'disagreement'], ['frame', 'discourse'], {
  lit: 'Or should one say', nat: '~, or rather… / not so much ~ as…', mean: 'Finding a better word for what you mean.',
  nu: 'Neutral version of っていうか; fine in polite speech: 〜というか、〜という感じです.', sit: 'Explaining feelings or impressions.',
  bd: [['と', 'quote'], ['いう', 'say'], ['か', 'or']],
  dlg: [['A', 'その{映画|えいが}、{怖|こわ}かった？', 'Was the film scary?'], ['B', '{怖|こわ}いというか、{悲|かな}しい{話|はなし}だった。', 'Not scary so much as sad.']],
  alt: ['tteiuka'], tb: 'というより' });
xpr('ki-ga-suru', '〜ような{気|き}がする', 'ようなきがする', 2, 'N3', ['uncertainty'], ['frame'], {
  lit: 'Feeling like ~ occurs', nat: 'I have a feeling ~ / It seems to me ~', mean: 'A hunch, not a firm claim.',
  nu: 'Softens opinions; very common. Polite: 〜ような気がします.', sit: 'Giving an impression or memory you’re not sure of.',
  bd: [['〜ような', 'like, as if'], ['{気|き}', 'feeling'], ['がする', 'occurs, is felt']],
  dlg: [['A', '{鍵|かぎ}、どこ{置|お}いた？', 'Where did you put the key?'], ['B', '{机|つくえ}の{上|うえ}に{置|お}いたような{気|き}がする。', 'I have a feeling I left it on the desk.']],
  alt: ['nantonaku', 'tabun'], tb: '〜と{思|おも}います' });
xpr('te-mo-ii', '〜てもいい？', 'てもいい', 3, 'N5', ['suggestion', 'clarification'], ['frame', 'ending'], {
  lit: 'Even if (I) ~, is it good?', nat: 'Can I ~? / Is it OK if I ~?', mean: 'Asking permission casually.',
  nu: 'Polite: 〜てもいいですか. Even politer: 〜てもよろしいでしょうか.', sit: 'Friends and family.',
  bd: [['〜て', 'て-form'], ['も', 'even'], ['いい', 'good, OK']],
  dlg: [['A', 'この{窓|まど}、{開|あ}けてもいい？', 'Can I open this window?'], ['B', 'いいよ。', 'Sure.']],
  alt: [], tb: '〜てもいいですか' });
xpr('ja-nai', '〜じゃない？', 'じゃない', 3, 'N4', ['uncertainty', 'suggestion'], ['frame', 'ending'], {
  lit: 'Isn’t it ~?', nat: '~, don’t you think? / Isn’t it ~?', mean: 'Offering an opinion and inviting agreement.',
  nu: 'With rising tone it’s "don’t you think?", not a real negative: これ、いいんじゃない？ = I think this is good, don’t you? Polite: 〜じゃないですか / 〜のではないでしょうか.', sit: 'Suggesting opinions softly.',
  bd: [['〜じゃ', 'spoken では'], ['ない', 'not'], ['？', 'rising tone']],
  dlg: [['A', 'どっちのシャツがいいと{思|おも}う？', 'Which shirt do you think is better?'], ['B', '{青|あお}いほうがいいんじゃない？', 'The blue one’s better, don’t you think?']],
  alt: ['ki-ga-suru'], tb: '〜と{思|おも}います' });
xpr('ta-koto-aru', '〜たことある？', 'たことある', 3, 'N4', ['smalltalk'], ['frame', 'ending'], {
  lit: 'Is there the experience of having ~?', nat: 'Have you ever ~?', mean: 'Asking about experience.',
  nu: 'Casual drops the が: 行ったことある？ Polite: 〜たことがありますか.', sit: 'Small talk about travel, food, hobbies.',
  bd: [['〜た', 'past form'], ['こと', 'experience, thing'], ['ある', 'there is']],
  dlg: [['A', '{富士山|ふじさん}、{登|のぼ}ったことある？', 'Have you ever climbed Mt Fuji?'], ['B', 'ううん、ない。{登|のぼ}ってみたい！', 'No, never. I’d like to!']],
  alt: [], tb: '〜たことがありますか' });
xpr('nakute-mo-ii', '〜なくてもいい', 'なくてもいい', 3, 'N4', ['empathy', 'suggestion'], ['frame'], {
  lit: 'Even without ~ing, it’s good.', nat: 'You don’t have to ~', mean: 'Telling someone something isn’t necessary.',
  nu: 'Kind and reassuring. Polite: 〜なくてもいいですよ.', sit: 'Reassuring someone.',
  bd: [['〜なくて', 'not doing'], ['も', 'even'], ['いい', 'it’s OK']],
  dlg: [['A', 'お{土産|みやげ}、{買|か}ってこようか？', 'Shall I bring back a souvenir?'], ['B', '{気|き}を{使|つか}わなくてもいいよ。', 'You don’t have to go to any trouble.']],
  alt: [], tb: '〜なくてもいいです' });
xpr('kamoshirenai-kedo', '〜かもしれないけど', 'かもしれないけど', 2, 'N3', ['uncertainty', 'disagreement'], ['frame', 'chunk'], {
  lit: 'It may be ~, but', nat: 'It might be ~, but… / Maybe ~, but…', mean: 'Granting a possibility before your point.',
  nu: 'Softens a counterpoint. Polite: 〜かもしれませんが.', sit: 'Discussions, giving advice.',
  bd: [['〜かもしれない', 'might'], ['けど', 'but']],
  dlg: [['A', 'このバッグ、ちょっと{高|たか}いかな。', 'Is this bag a bit expensive?'], ['B', '{高|たか}いかもしれないけど、{長|なが}く{使|つか}えるよ。', 'It might be pricey, but it’ll last a long time.']],
  alt: ['tashikani-kedo'], tb: '〜かもしれませんが' });
xpr('to-omotteta', '〜と{思|おも}ってた', 'とおもってた', 3, 'N4', ['explaining', 'surprise'], ['frame', 'contraction'], {
  lit: '(I) was thinking ~', nat: 'I thought ~ (but I was wrong / and I was right)', mean: 'What you believed before.',
  nu: 'Often reveals a mistaken belief: 休みだと思ってた (I thought it was a day off). Polite: 〜と思っていました.', sit: 'Realising something.',
  bd: [['〜と', 'that (quote)'], ['{思|おも}ってた', 'was thinking (spoken 思っていた)']],
  dlg: [['A', '{今日|きょう}、{授業|じゅぎょう}あるよ。', 'There’s class today.'], ['B', 'え、{休|やす}みだと{思|おも}ってた！', 'What? I thought it was cancelled!']],
  alt: [], tb: '〜と{思|おも}っていました' });
xpr('dou-iu-koto', 'どういうこと？', 'どういうこと', 3, 'N4', ['clarification', 'surprise'], ['chunk', 'casual-alt'], {
  lit: 'What kind of thing?', nat: 'What do you mean? / How come?', mean: 'Asking for an explanation, often surprised.',
  nu: 'Can sound like a demand if said sharply. Polite: どういうことですか。', sit: 'Something doesn’t add up.',
  bd: [['どういう', 'what kind of'], ['こと', 'matter']],
  dlg: [['A', '{明日|あした}の{旅行|りょこう}、なくなったよ。', 'Tomorrow’s trip is off.'], ['B', 'え、どういうこと？', 'Huh? What do you mean?']],
  alt: ['tte-koto', 'tte-douiu-imi'], tb: 'どういう{意味|いみ}ですか' });

/* ---------- lessons (situations), each 5–10 related expressions ---------- */
const EXPR_LESSONS = [
  { id: 'surprise', t: 'Reacting to surprising news', lv: 'N5', ex: ['hontou-desuka', 'e-sounan-desuka', 'honto', 'e-sounano', 'sugoi', 'maji', 'uso-desho'],
    intro: 'Japanese reactions change a lot with who you’re talking to. Start with the polite ones, then learn what friends say.' },
  { id: 'agree', t: 'Agreeing with someone', lv: 'N5', ex: ['sou-desune', 'souda-ne', 'tashikani', 'wakaru', 'dayone', 'ossharu-toori', 'sorena'],
    intro: 'Agreeing often isn’t "yes": it’s showing you share the feeling. ね does a lot of the work.' },
  { id: 'disagree', t: 'Disagreeing without sounding rude', lv: 'N4', ex: ['tashikani-kedo', 'soudesukane', 'dou-darou', 'sore-wa-chotto', 'iya-sou-demo', 'kamoshirenai-kedo'],
    intro: 'A flat "No, I don’t think so" sounds harsh in Japanese. Agree with part of it, hesitate, or leave the sentence open.' },
  { id: 'clarify', t: 'Asking for clarification', lv: 'N5', ex: ['mou-ichido', 'mou-ikkai', 'tte-douiu-imi', 'yoku-wakaranai-kedo', 'tte-koto', 'dou-iu-koto', 'e-nante'],
    intro: 'You will miss things. These let you ask again politely, check you understood, or ask what a word means.' },
  { id: 'uncertain', t: 'Expressing uncertainty', lv: 'N4', ex: ['tabun', 'kamo', 'dou-kana', 'nantonaku', 'nanka', 'ki-ga-suru', 'yoku-wakannai'],
    intro: 'Japanese speakers soften a lot. Learn to say "maybe", "I have a feeling" and "kind of" the way people actually do.' },
  { id: 'topic', t: 'Changing the subject', lv: 'N4', ex: ['tokorode', 'souieba', 'hanashi-kawaru', 'sore-yori', 'maa-iiya'],
    intro: 'Moving to a new topic smoothly, from "that reminds me" to "never mind".' },
  { id: 'explain', t: 'Explaining something casually', lv: 'N4', ex: ['jitsuwa', 'n-dakedo', 'tteiuka', 'to-iuka', 'youusuruni', 'dakara', 'to-omotteta'],
    intro: 'Setting up a story or a request, correcting yourself, and summing up.' },
  { id: 'empathy', t: 'Showing empathy', lv: 'N5', ex: ['taihen-datta-ne', 'taihen-deshita-ne', 'zannen-datta-ne', 'muri-shinaide', 'odaijini', 'ki-ni-shinaide', 'nakute-mo-ii', 'wakarimasu'],
    intro: 'Short, warm phrases for when someone tells you about a bad day.' },
  { id: 'suggest', t: 'Making suggestions and invitations', lv: 'N4', ex: ['masenka', 'nai', 'youka', 'te-mitara', 'hou-ga-ii', 'yokattara', 'ja-nai', 'aiteru'],
    intro: 'Inviting and advising, from polite 〜ませんか to a friend’s 〜ない？' },
  { id: 'decline', t: 'Declining invitations', lv: 'N4', ex: ['chotto', 'mata-kondo', 'zannen-dakedo', 'sekkaku', 'enryo', 'daijoubu-yo'],
    intro: 'In Japanese a direct "no" is rare. Learn the soft ways people actually decline.' },
  { id: 'frustration', t: 'Expressing frustration', lv: 'N4', ex: ['mou', 'saiaku', 'yabai', 'uso-desho', 'shouganai', 'mendokusai', 'ii-kagen'],
    intro: 'From a playful もう！ to a real いい加減にして. Know which is which before you use them.' },
  { id: 'plans', t: 'Talking about plans', lv: 'N4', ex: ['tsumori', 'yotei', 'to-omotteru', 'kana-to-omotte', 'mada-kimetenai', 'aiteru'],
    intro: 'How sure is the plan? These range from fixed schedules to "I might".' },
  { id: 'routine', t: 'Daily routines', lv: 'N5', ex: ['itte-kimasu', 'tadaima', 'chau', 'tokoro', 'koto-ni-shiteru', 'chotto-matte'],
    intro: 'The phrases that fill an ordinary day at home.' },
  { id: 'food', t: 'Talking about food', lv: 'N5', ex: ['oishisou', 'umai', 'onaka-suita', 'onaka-ippai', 'kibun', 'yokattara'],
    intro: 'Hungry, full, "that looks good" and "I’m in the mood for…".' },
  { id: 'work', t: 'Casual workplace conversations', lv: 'N4', ex: ['otsukaresama', 'osakini', 'yoroshiku', 'ima-ii', 'shouchi', 'ryoukai'],
    intro: 'The fixed phrases every Japanese workplace runs on, and which ones to use with your boss.' },
  { id: 'smalltalk', t: 'Making small talk', lv: 'N5', ex: ['ii-tenki', 'hisashiburi', 'saikin-dou', 'ta-koto-aru', 'mada-mada', 'te-mo-ii'],
    intro: 'Openers and safe topics, plus how to take a compliment the Japanese way.' },
  { id: 'listen', t: 'Listening and reacting (aizuchi)', lv: 'N5', ex: ['un', 'hai-ee', 'hee', 'naruhodo', 'sounanda', 'sorede'],
    intro: 'Japanese listeners react constantly while someone talks. Staying silent can sound like you aren’t listening.' },
  { id: 'fillers', t: 'Fillers and buying time', lv: 'N5', ex: ['eto', 'ano', 'maa', 'nanka', 'sou-desune', 'chotto-matte'],
    intro: 'Natural ways to pause and think instead of going silent.' }
];

/* ---------- comparisons: similar meaning, different use ---------- */
/* each row: [expression id, formality 0–4 (0 most formal), strength 1–3, who with, when it fits] */
const EXPR_COMPARE = [
  { id: 'cmp-surprise', t: 'Saying "Really?"', rows: [
    ['hontou-desuka', 1, 2, 'Anyone you speak politely to', 'Interested, polite surprise'],
    ['e-sounan-desuka', 1, 1, 'Anyone you speak politely to', 'Mild surprise; invites them to say more'],
    ['e-sounano', 3, 1, 'Friends, family', 'Mild surprise at something you didn’t know'],
    ['honto', 3, 2, 'Friends, family', 'Real surprise, light and friendly'],
    ['uso-desho', 3, 3, 'Friends', 'Disbelief, often at bad news'],
    ['maji', 4, 3, 'Close friends, mostly younger people', 'Big surprise; slangy'] ] },
  { id: 'cmp-agree', t: 'Agreeing', rows: [
    ['ossharu-toori', 0, 2, 'Boss, client', 'Respectful full agreement'],
    ['sou-desune', 1, 1, 'Anyone polite', 'Polite agreement (or thinking)'],
    ['tashikani', 2, 2, 'Anyone', 'Accepting a good point'],
    ['souda-ne', 3, 1, 'Friends', 'Easy agreement'],
    ['wakaru', 3, 2, 'Friends', 'Empathy: I feel the same'],
    ['dayone', 3, 3, 'Friends', 'Enthusiastic "I know!"'],
    ['sorena', 4, 3, 'Close friends your age', 'Internet-style "so true"'] ] },
  { id: 'cmp-decline', t: 'Saying no to an invitation', rows: [
    ['sekkaku', 1, 1, 'Boss, client, someone older', 'Thanks them, then declines'],
    ['enryo', 1, 2, 'Anyone polite', 'Polite but closes the topic'],
    ['chotto', 2, 1, 'Anyone', 'The standard soft no'],
    ['zannen-dakedo', 3, 1, 'Friends', 'You’d have liked to go'],
    ['mata-kondo', 3, 1, 'Friends', 'Not now; maybe later'] ] },
  { id: 'cmp-unsure', t: 'Not sure', rows: [
    ['ki-ga-suru', 2, 1, 'Anyone', 'A hunch'],
    ['tabun', 2, 2, 'Anyone', 'Fairly likely'],
    ['kamo', 3, 1, 'Friends', 'Possible'],
    ['dou-kana', 3, 1, 'Friends', 'Honestly don’t know'],
    ['yoku-wakannai', 4, 1, 'Friends', 'No idea'] ] },
  { id: 'cmp-suggest', t: 'Suggesting', rows: [
    ['masenka', 1, 1, 'Anyone polite', 'Invitation that’s easy to refuse'],
    ['yokattara', 2, 1, 'Anyone', 'Offer with no pressure'],
    ['nai', 3, 1, 'Friends', 'Casual invitation'],
    ['youka', 3, 2, 'Friends', 'Let’s do it together'],
    ['te-mitara', 3, 1, 'Friends', 'Light advice'],
    ['hou-ga-ii', 3, 3, 'Friends', 'Firm advice'] ] },
  { id: 'cmp-understood', t: 'Saying "Got it"', rows: [
    ['shouchi', 0, 2, 'Boss, client', 'Formal acknowledgement'],
    ['ryoukai', 3, 2, 'Friends, close peers', 'Casual; avoid with superiors'] ] }
];

/* ---------- sentence frames: patterns you fill in ---------- */
const EXPR_FRAMES = [
  { id: 'tte-koto', pat: '〜ってこと？', how: 'Repeat what you think they meant in plain form, then add ってこと？', ex: [['{休|やす}み', '{休|やす}みってこと？', 'You mean it’s a day off?'], ['{来|こ}ない', '{来|こ}ないってこと？', 'You mean (they’re) not coming?'], ['{高|たか}い', '{高|たか}いってこと？', 'You mean it’s expensive?']] },
  { id: 'ki-ga-suru', pat: '〜ような気がする', how: 'Plain form (nouns take の: 雨のような) + ような気がする.', ex: [['{会|あ}ったことがある', '{会|あ}ったことがあるような{気|き}がする', 'I feel like I’ve met them before'], ['{雨|あめ}', '{雨|あめ}が{降|ふ}るような{気|き}がする', 'I have a feeling it’ll rain'], ['{違|ちが}う', 'なんか{違|ちが}うような{気|き}がする', 'Something feels off']] },
  { id: 'te-mo-ii', pat: '〜てもいい？', how: 'Verb in て-form + もいい？', ex: [['{座|すわ}る', '{座|すわ}ってもいい？', 'Can I sit down?'], ['{使|つか}う', 'これ{使|つか}ってもいい？', 'Can I use this?'], ['{写真|しゃしん}を{撮|と}る', '{写真|しゃしん}{撮|と}ってもいい？', 'Can I take a photo?']] },
  { id: 'ja-nai', pat: '〜じゃない？', how: 'Plain form + んじゃない？ for an opinion (いいんじゃない？); noun + じゃない？', ex: [['いい', 'いいんじゃない？', 'Sounds good, doesn’t it?'], ['{遅|おそ}い', 'もう{遅|おそ}いんじゃない？', 'Isn’t it too late now?'], ['{田中|たなか}さん', 'あれ、{田中|たなか}さんじゃない？', 'Hey, isn’t that Tanaka?']] },
  { id: 'ta-koto-aru', pat: '〜たことある？', how: 'Verb in た-form + ことある？', ex: [['{行|い}く', '{沖縄|おきなわ}{行|い}ったことある？', 'Have you been to Okinawa?'], ['{食|た}べる', '{納豆|なっとう}{食|た}べたことある？', 'Have you ever eaten natto?'], ['{見|み}る', 'この{映画|えいが}{見|み}たことある？', 'Have you seen this film?']] },
  { id: 'nakute-mo-ii', pat: '〜なくてもいい', how: 'Verb in ない-form, drop い, add くてもいい.', ex: [['{急|いそ}ぐ', '{急|いそ}がなくてもいいよ', 'No need to hurry'], ['{来|く}る', '{明日|あした}は{来|こ}なくてもいい', 'You don’t have to come tomorrow'], ['{返|かえ}す', '{返|かえ}さなくてもいいよ', 'You don’t have to give it back']] },
  { id: 'te-mitara', pat: '〜てみたら？', how: 'Verb in て-form + みたら？', ex: [['{聞|き}く', '{先生|せんせい}に{聞|き}いてみたら？', 'Why not ask the teacher?'], ['{寝|ね}る', '{少|すこ}し{寝|ね}てみたら？', 'Why not try sleeping a bit?'], ['{行|い}く', '{病院|びょういん}に{行|い}ってみたら？', 'Why not go to the doctor?']] },
  { id: 'to-iuka', pat: '〜というか', how: 'Word or phrase + というか, then a better word: AというかB.', ex: [['{嫌|きら}い', '{嫌|きら}いというか、{苦手|にがて}', 'Not that I hate it, I’m just not good with it'], ['{忙|いそが}しい', '{忙|いそが}しいというか、{時間|じかん}がない', 'Not busy exactly, I just don’t have time'], ['{友達|ともだち}', '{友達|ともだち}というか、{家族|かぞく}みたい', 'Not just a friend, more like family']] },
  { id: 'kamoshirenai-kedo', pat: '〜かもしれないけど', how: 'Plain form (nouns and な-adjectives drop だ) + かもしれないけど, then your point.', ex: [['{難|むずか}しい', '{難|むずか}しいかもしれないけど、やってみよう', 'It might be hard, but let’s try'], ['{無理|むり}', '{無理|むり}かもしれないけど、{聞|き}いてみる', 'It might be impossible, but I’ll ask'], ['{遅|おく}れる', '{少|すこ}し{遅|おく}れるかもしれないけど、{行|い}くね', 'I might be a bit late, but I’ll come']] },
  { id: 'to-omotteta', pat: '〜と思ってた', how: 'Plain form (nouns take だ) + と思ってた.', ex: [['{休|やす}み', '{休|やす}みだと{思|おも}ってた', 'I thought it was a day off'], ['{来|こ}ない', 'もう{来|こ}ないと{思|おも}ってた', 'I thought you weren’t coming'], ['{簡単|かんたん}', 'もっと{簡単|かんたん}だと{思|おも}ってた', 'I thought it would be easier']] }
];

/* ---------- practice questions written for each lesson ----------
   opts: [answer, verdict, why]. verdict 2 = natural here, 1 = correct Japanese but wrong for this situation,
   0 = doesn't work. A 1 is never just "wrong": the feedback says when it would fit. */
const EXPR_PRACTICE = {
  surprise: [
    { ctx: 'Your manager says the office is moving to Osaka.', line: ['{部長|ぶちょう}', '{来年|らいねん}、{事務所|じむしょ}が{大阪|おおさか}に{移|うつ}るんだよ。'], opts: [
      ['えっ、そうなんですか？', 2, 'Polite surprise and interest: right for a manager.'],
      ['マジで？', 1, 'Natural surprise, but slang. Fine with friends, rude to a manager.'],
      ['うそでしょ？', 1, 'Correct, but too emotional and casual for your manager.']] },
    { ctx: 'A close friend tells you she got into her dream university.', line: ['{友達|ともだち}', '{第一志望|だいいちしぼう}、{受|う}かった！'], opts: [
      ['すごい！ほんと？おめでとう！', 2, 'Excited, warm and casual: exactly right for a close friend.'],
      ['本当ですか。おめでとうございます。', 1, 'Correct, but polite and calm sounds distant with a close friend.'],
      ['うそでしょ…', 1, 'うそでしょ… with a falling tone sounds like bad news. With a bright tone it can work.']] }],
  agree: [
    { ctx: 'A client explains why a delay happened.', line: ['お{客様|きゃくさま}', 'まず{原因|げんいん}を{確認|かくにん}すべきだと{思|おも}います。'], opts: [
      ['おっしゃる通りです。', 2, 'Respectful agreement suits a client.'],
      ['それな。', 1, 'Real Japanese, but internet slang between young friends. With a client it sounds rude.'],
      ['だよね。', 1, 'Natural with friends, but far too casual for a client.']] },
    { ctx: 'A friend complains that Monday mornings are the worst.', line: ['{友達|ともだち}', '{月曜|げつよう}の{朝|あさ}ってほんとつらいよね。'], opts: [
      ['わかる〜。', 2, 'Empathy in a friend’s register.'],
      ['おっしゃる通りです。', 1, 'Correct, but honorific: comic or cold with a friend.'],
      ['そうですね。', 1, 'Polite and fine, but distant with a close friend.']] }],
  disagree: [
    { ctx: 'A colleague says the plan will definitely work. You have doubts.', line: ['{同僚|どうりょう}', 'この{計画|けいかく}なら{絶対|ぜったい}うまくいきますよ。'], opts: [
      ['そうですかね…少し時間が足りない気がします。', 2, 'Soft doubt plus a reason: polite disagreement.'],
      ['いいえ、そう思いません。', 1, 'Grammatically fine, but blunt; it can sound confrontational in Japanese.'],
      ['いや、どうだろう。', 1, 'Natural with friends, a bit casual for a colleague you speak politely to.']] }],
  clarify: [
    { ctx: 'At a station counter you didn’t catch the platform number.', line: ['{駅員|えきいん}', '{三番線|さんばんせん}からどうぞ。'], opts: [
      ['すみません、もう一回言ってもらえますか？', 2, 'Polite and soft: right for staff.'],
      ['え、なんて？', 1, 'What friends say; blunt to a stranger.'],
      ['もう一度言え。', 1, 'Grammatically a command (“Say it again!”). Correct, but rude to anyone, and especially to staff helping you.']] }],
  uncertain: [
    { ctx: 'A friend asks why you chose this café. There’s no special reason.', line: ['{友達|ともだち}', 'なんでこのカフェにしたの？'], opts: [
      ['なんとなく。', 2, 'Exactly "no particular reason" — natural and not evasive in Japanese.'],
      ['理由はありません。', 1, 'Correct, but stiff and a bit cold in a chat with a friend.'],
      ['なんとか。', 0, 'なんとか means "somehow (managing)", not "for no reason".']] }],
  topic: [
    { ctx: 'While chatting about a café, you remember a new cake there.', line: ['{友達|ともだち}', '{昨日|きのう}、{駅前|えきまえ}のカフェ{行|い}ったよ。'], opts: [
      ['そういえば、あそこ新しいケーキ出たんだって。', 2, 'そういえば links your new topic to what was just said.'],
      ['ところで、新しいケーキ出たんだって。', 1, 'Works, but ところで suggests a jump to an unrelated topic.'],
      ['それより、ケーキ出たんだって。', 1, 'Possible, but それより brushes aside what your friend said.']] }],
  explain: [
    { ctx: 'You want to ask a friend a favour.', line: ['あなた', '…'], opts: [
      ['ちょっとお願いがあるんだけど…', 2, 'Sets up the request and leaves room to respond.'],
      ['お願いがあります。聞いてください。', 1, 'Correct, but sounds formal and demanding with a friend.'],
      ['だから、お願い。', 1, 'だから at the start sounds like you’re repeating yourself, impatient.']] }],
  empathy: [
    { ctx: 'A colleague says they were sick all last week.', line: ['{同僚|どうりょう}', '{先週|せんしゅう}ずっと{熱|ねつ}で{寝|ね}てたんです。'], opts: [
      ['それは大変でしたね。もう大丈夫ですか？', 2, 'Polite sympathy and concern.'],
      ['最悪。', 1, 'Natural for your own bad luck; about someone else’s illness it sounds careless.'],
      ['お大事に。', 1, 'Fine if they’re still sick; they’ve recovered, so ask if they’re OK instead.']] }],
  suggest: [
    { ctx: 'You want to invite a new coworker to lunch.', line: ['あなた', '…'], opts: [
      ['よかったら、一緒にお昼行きませんか？', 2, 'Polite invitation that’s easy to refuse.'],
      ['お昼行かない？', 1, 'Natural with friends, a bit casual for a new coworker.'],
      ['一緒にお昼を食べましょう。', 1, 'Correct, but assumes they’ll say yes; 〜ませんか asks.']] }],
  decline: [
    { ctx: 'Your boss invites you to golf. You don’t want to go.', line: ['{上司|じょうし}', '{来週|らいしゅう}のゴルフ、{一緒|いっしょ}にどう？'], opts: [
      ['せっかくですが、その日は予定がありまして…', 2, 'Thanks them for the offer and declines politely.'],
      ['行きません。', 1, 'Grammatically fine but cold and blunt.'],
      ['また今度ね。', 1, 'Friendly with friends, too casual for your boss.']] }],
  frustration: [
    { ctx: 'Your friend forgot the keys again, but you’re not really angry.', line: ['{友達|ともだち}', 'ごめん、また{鍵|かぎ}{忘|わす}れた…'], opts: [
      ['もう！何回目？', 2, 'Playful annoyance between friends.'],
      ['いい加減にして！', 1, 'Correct, but it sounds really angry.'],
      ['困ります。', 1, 'Correct, but cold and formal for a friend.']] }],
  plans: [
    { ctx: 'A friend asks about next year. You’re considering studying in Japan but haven’t decided.', line: ['{友達|ともだち}', '{来年|らいねん}どうするの？'], opts: [
      ['日本に留学しようかなと思って。', 2, 'Soft: you’re considering it.'],
      ['日本に留学する予定です。', 1, 'Polite and sounds already arranged, which isn’t true yet.'],
      ['日本に留学するつもり。', 1, 'Natural, but つもり means you’ve decided.']] }],
  routine: [
    { ctx: 'You’re leaving home in the morning.', line: ['あなた', '…'], opts: [
      ['行ってきます！', 2, 'What everyone says leaving home.'],
      ['さようなら！', 1, 'Correct word, but sounds like a long goodbye, not "see you tonight".'],
      ['ただいま！', 0, 'That’s for coming home.']] }],
  food: [
    { ctx: 'Your host serves dinner. You haven’t tasted it yet.', line: ['ホスト', 'どうぞ、{召|め}し{上|あ}がってください。'], opts: [
      ['わあ、おいしそう！いただきます。', 2, 'Reacting to how it looks, then the set phrase before eating.'],
      ['おいしいです。', 1, 'You haven’t tasted it yet; おいしそう fits before eating.'],
      ['うまい！', 1, 'Too rough for a host’s dinner, and you haven’t tasted it yet.']] }],
  work: [
    { ctx: 'Your manager asks you to finish a report by tomorrow.', line: ['{部長|ぶちょう}', 'このレポート、{明日|あした}までにお{願|ねが}いします。'], opts: [
      ['承知しました。', 2, 'Respectful "understood" for a manager.'],
      ['了解！', 1, 'Fine with peers; many find it too casual for a manager.'],
      ['わかった。', 1, 'Casual; use 承知しました or わかりました.']] }],
  smalltalk: [
    { ctx: 'A neighbour praises your Japanese.', line: ['{近所|きんじょ}の{人|ひと}', '{日本語|にほんご}、お{上手|じょうず}ですね。'], opts: [
      ['いえいえ、まだまだです。', 2, 'The modest reply people expect.'],
      ['はい、上手です。', 1, 'Grammatically fine, but agreeing that you’re good sounds boastful in Japanese.'],
      ['ありがとうございます。', 2, 'Also fine: a simple thank-you is natural too.']] }],
  listen: [
    { ctx: 'A friend is telling you a long story. You want to show you’re listening.', line: ['{友達|ともだち}', 'でね、{駅|えき}に{着|つ}いたら…'], opts: [
      ['うんうん。', 2, 'Natural casual backchannel.'],
      ['（silence）', 1, 'Silence can make Japanese speakers think you aren’t following.'],
      ['はい、わかりました。', 1, 'Sounds like you’re receiving instructions, not listening to a story.']] }],
  fillers: [
    { ctx: 'A waiter asks how many people. You need a second to count.', line: ['{店員|てんいん}', '{何名様|なんめいさま}ですか？'], opts: [
      ['えーと、四人です。', 2, 'A natural pause, then the answer.'],
      ['（long silence）…四人。', 1, 'Silence feels awkward; a filler is better. 四人 alone is also curt.'],
      ['なんか、四人。', 1, 'なんか is a casual filler; odd when answering staff.']] }]
};
/* Expressions a native speaker has checked: id → 'YYYY-MM'. Written by tools/expr/apply-review.mjs
   from the filled-in review sheet; edit by hand only to add or remove a line. */
const EXPR_CHECKED = {};
