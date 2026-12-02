import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const kata2hira = s => String(s).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const kj = (k, on, kun, lvl = 'N5') => ({ id: 'k:' + k, kind: 'kanji', k, on, kun, lvl, freq: 3, m: k, mean: [k], ex: [] });
const K = [kj('生', ['セイ', 'ショウ'], ['い.きる', 'う.む', 'なま']), kj('正', ['セイ', 'ショウ'], ['ただ.しい']), kj('性', ['セイ', 'ショウ'], []),
  kj('水', ['スイ'], ['みず']), kj('木', ['ボク', 'モク'], ['き']), kj('山', ['サン'], ['やま']), kj('川', ['セン'], ['かわ']), kj('火', ['カ'], ['ひ']),
  kj('日', ['ニチ', 'ジツ'], ['ひ', 'か']), kj('上', ['ジョウ'], ['うえ', 'あ.がる']), kj('下', ['カ', 'ゲ'], ['した', 'さ.がる'])];
function app() {
  const KMAP = Object.fromEntries(K.map(k => [k.k, k]));
  return load(['js/03-progress-spaced-repetition.js', 'js/39-kanji-skills.js'], {
    K, KMAP, V: [], LV: ['N5', 'N4', 'N3', 'N2', 'N1'], kata2hira, settings: { retention: 0.9, newPerDay: 10 }, actLog: {},
    shuffle: a => a.slice().sort(() => Math.random() - 0.5), pick: a => a[0], esc: s => String(s), freqBadge: () => '', plain: s => s, wordSay: s => s,
    kunHtml: l => l.map(r => r.replace('.', '')).join('、'), progress: {}, writeStats: () => ({}), App: {}
  });
}

test('reading questions never offer one of the kanji’s own readings as a wrong answer', () => {
  const { get } = app(), kSkillQ = get('kSkillQ');
  for (let i = 0; i < 200; i++) for (const k of K) for (const dir of ['k2on', 'k2kun']) {
    const q = kSkillQ(k, dir); if (!q) continue;
    const mine = new Set([...k.on, ...k.kun].map(r => kata2hira(r).replace(/[.\-]/g, '')));
    const wrong = q.opts.filter(o => !o.ok).map(o => kata2hira(o.html.replace(/<[^>]+>/g, '')).replace(/[.\-、]/g, ''));
    for (const w of wrong) assert.ok(!mine.has(w), `${k.k} ${dir}: ${w} is a real reading`);
    assert.equal(q.opts.filter(o => o.ok).length, 1);
  }
});

test('a kanji without kun’yomi gets an on’yomi question, and reading questions record to the reading card', () => {
  const { get } = app(), q = get('kSkillQ')(K.find(k => k.k === '性'), 'k2kun');
  assert.equal(q.dir, 'k2on');
  assert.equal(q.recItem.id, 'ko:性');
});

test('the review log counts a due card once, not again minutes later after a miss', () => {
  const { get, ctx } = app(), schedule = get('schedule'), item = { id: 'k:水', kind: 'kanji', lvl: 'N5' };
  const D = 86400e3, now = Date.now();
  ctx.progress['k:水'] = { c: 3, w: 0, b: 4, d: now - 1000, s: 20, f: 5, t: now - 20 * D };
  schedule(item, 0);                 // forgot it: a due review, and a lapse (it was known)
  schedule(item, 2);                 // a minute later in the same sitting: not a due review
  const day = get('revLog')[get('today')()];
  assert.equal(day.n, 1); assert.equal(day.ok, 0); assert.deepEqual(Array.from(day.k), [1, 0]);
  assert.equal(ctx.progress['k:水'].lp, 1);
});

test('mastery map: learned needs the meaning and a reading known, difficult wins over everything', () => {
  const { get, ctx } = app(), kMastery = get('kMastery'), k = K.find(k => k.k === '山');
  assert.equal(kMastery(k), 'new');
  ctx.progress['k:山'] = { c: 5, w: 0, b: 5, d: Date.now() + 30 * 86400e3 };
  assert.equal(kMastery(k), 'learning', 'meaning alone is not learned');
  ctx.progress['ko:山'] = { c: 4, w: 0, b: 4, d: Date.now() + 15 * 86400e3 };
  assert.equal(kMastery(k), 'known');
  ctx.progress['kk:山'] = { c: 1, w: 4, b: 0, d: Date.now() };
  assert.equal(kMastery(k), 'hard');
});
