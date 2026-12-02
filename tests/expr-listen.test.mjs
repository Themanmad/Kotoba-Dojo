import test from 'node:test';
import assert from 'node:assert/strict';
import { loadExpressions, pickListening, coreOf, licOk } from '../lib/expr-listen.mjs';

const EXPR = loadExpressions(new URL('../src/js/46-expr-data.js', import.meta.url));
const au = (l, a = '1') => ({ a, u: 'someone', l });

test('cores and licences', () => {
  const by = id => EXPR.find(x => x.id === id);
  assert.equal(coreOf(by('youka')), 'うか');
  assert.equal(coreOf(by('kana-to-omotte')), 'うかなと思って');
  assert.equal(coreOf(by('e-sounano')), 'えそうなの');
  assert.ok(licOk('CC BY 4.0') && licOk('CC BY-SA 4.0'));
  assert.ok(licOk('CC BY-NC 4.0') && !licOk('CC BY-NC 4.0', true));
  assert.ok(!licOk('CC BY-NC-ND 3.0') && !licOk('CC BY-ND 4.0') && !licOk('') && !licOk('\\N'));
});

test('picks short, licensed, translated sentences and skips ambiguous words', () => {
  const s = [
    { id: 1, text: 'え、そうなの？知らなかった。', en: 'Oh, really? I didn’t know.', au: au('CC BY 4.0', 'a1') },
    { id: 2, text: 'え、そうなの？', en: 'Oh, really?', au: au('CC BY-NC 4.0', 'a2') },
    { id: 3, text: 'えー、そうなの？', en: 'No way?', au: null },
    { id: 4, text: 'ちょっと待ってください。', en: 'Please wait a moment.', au: au('CC BY 4.0', 'a4') },
    { id: 5, text: 'お腹すいた。', en: 'I’m hungry.', au: au('CC BY-SA 4.0', 'a5') },
    { id: 6, text: 'わかる、その気持ち。', en: 'I get that feeling.', au: au('CC BY 4.0', 'a6') }
  ];
  const r = pickListening(EXPR, s);
  assert.equal(r['e-sounano'][0].a, 'a2', 'shortest licensed sentence first'); assert.equal(r['e-sounano'].length, 2);
  assert.equal(pickListening(EXPR, s, { commercialOnly: true })['e-sounano'].length, 1);
  assert.equal(r['onaka-suita'][0].lic, 'CC BY-SA 4.0');
  assert.ok(!r.chotto && !r.wakaru, 'ambiguous words are skipped');
  assert.ok(r['chotto-matte'], 'but the longer expression still matches');
});
