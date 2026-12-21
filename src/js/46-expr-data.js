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
