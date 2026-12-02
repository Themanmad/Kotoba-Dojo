import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { get } = load(['js/46-expr-data.js'], {});
const EXPR = get('EXPR'), LESSONS = get('EXPR_LESSONS'), CMP = get('EXPR_COMPARE'), FRAMES = get('EXPR_FRAMES'), PRAC = get('EXPR_PRACTICE');
const ids = new Set(EXPR.map(x => x.id));
const kata2hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const readOf = f => kata2hira(f.replace(/\{([^|}]+)\|([^}]+)\}/g, '$2')).replace(/[^ぁ-ゖー]/g, '');
const plainOf = f => f.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
const FN = new Set(['surprise', 'reaction', 'agreement', 'disagreement', 'clarification', 'uncertainty', 'topic-shift', 'explaining', 'empathy', 'suggestion', 'declining', 'frustration', 'plans', 'routine', 'food', 'work', 'smalltalk', 'backchannel', 'filler']);
const TY = new Set(['fixed', 'chunk', 'frame', 'collocation', 'reaction', 'backchannel', 'filler', 'discourse', 'ending', 'contraction', 'idiom', 'casual-alt', 'polite-alt', 'slang']);

test('every expression is complete, and its reading matches its furigana', () => {
  assert.equal(ids.size, EXPR.length, 'ids are unique');
  for (const x of EXPR) {
    for (const k of ['lit', 'nat', 'mean', 'nu', 'sit']) assert.ok(x[k] && x[k].length > 2, `${x.id}: ${k}`);
    assert.ok(x.bd.length && x.dlg.length >= 2, `${x.id}: breakdown and dialogue`);
    assert.ok([0, 1, 2, 3, 4].includes(x.reg), `${x.id}: register`);
    assert.ok(['N5', 'N4', 'N3', 'N2', 'N1'].includes(x.lv), `${x.id}: level`);
    x.fn.forEach(f => assert.ok(FN.has(f), `${x.id}: function ${f}`)); x.ty.forEach(t => assert.ok(TY.has(t), `${x.id}: type ${t}`));
    assert.match(x.r, /^[ぁ-ゖー、]+$/, `${x.id}: reading is kana`);
    assert.equal(readOf(x.f), x.r.replace(/、/g, ''), `${x.id}: reading`);
    for (const s of [x.f, ...x.dlg.map(d => d[1]), ...x.bd.map(b => b[0])]) assert.ok(!/[{}|]/.test(plainOf(s)), `${x.id}: broken furigana in ${s}`);
    x.alt.forEach(a => assert.ok(ids.has(a) && a !== x.id, `${x.id}: alt ${a}`));
  }
});

test('lessons, comparisons, frames and practice all point at real expressions', () => {
  for (const l of LESSONS) {
    assert.ok(l.ex.length >= 5 && l.ex.length <= 10, `${l.id}: 5–10 expressions`);
    l.ex.forEach(e => assert.ok(ids.has(e), `${l.id}: ${e}`));
    const qs = PRAC[l.id]; assert.ok(qs && qs.length, `${l.id}: practice`);
    for (const q of qs) { assert.ok(q.opts.some(o => o[1] === 2), `${l.id}: a natural answer`); q.opts.forEach(o => assert.ok(o[2].length > 10, `${l.id}: feedback`)); }
  }
  assert.equal(Object.keys(PRAC).sort().join(), LESSONS.map(l => l.id).sort().join());
  for (const c of CMP) c.rows.forEach(r => { assert.ok(ids.has(r[0]), `${c.id}: ${r[0]}`); assert.ok(r[1] >= 0 && r[1] <= 4 && r[2] >= 1 && r[2] <= 3); });
  for (const f of FRAMES) { assert.ok(ids.has(f.id), `frame ${f.id}`); assert.equal(f.ex.length, 3); }
  const used = new Set(LESSONS.flatMap(l => l.ex)); EXPR.forEach(x => assert.ok(used.has(x.id), `${x.id} is in a lesson`));
});

test('checked expressions exist', () => {
  const { get: g2 } = load(['js/46-expr-checked.js'], {});
  for (const id of Object.keys(g2('EXPR_CHECKED'))) assert.ok(ids.has(id), `checked: ${id}`);
});
