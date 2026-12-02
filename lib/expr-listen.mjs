/* Real recorded sentences for the Everyday expressions: Tatoeba sentences that contain an
   expression and have a native recording with a Creative Commons licence (CC BY, BY-SA, BY-NC,
   BY-NC-SA; never no-derivatives). Same rule as the app's other sentence audio: with
   commercialOnly, non-commercial licences are left out too. Each recording is credited in the app. */
import fs from 'node:fs';
import vm from 'node:vm';

/* everyday words whose expression sense (ちょっと… as a refusal, わかる as "I feel you", じゃない？ as
   "don't you think?") can't be told apart from their other uses by spelling alone */
export const AMBIGUOUS = new Set(['chotto', 'nanka', 'dakara', 'ano', 'maa', 'mou', 'tabun', 'eto', 'wakaru', 'wakarimasu', 'un', 'hai-ee', 'ja-nai', 'nai', 'kamo', 'mou', 'sorede', 'saiaku']);
const PUNCT = /[〜～？！…。、，．・「」『』（）()?!.,\s　"“”]/g;
const strip = s => String(s).replace(PUNCT, '');
const plain = f => String(f).replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
/** the text to look for: optional parts like （よ） dropped, punctuation removed */
export const coreOf = x => strip(plain(x.f).replace(/（[^）]*）/g, ''));
export const licOk = (l, commercialOnly = false) => /^CC\s*BY\b/i.test(String(l || '').trim()) && !/ND/i.test(l) && !(commercialOnly && /NC/i.test(l));

/** EXPR from the app's data file, without running the app */
export function loadExpressions(file) {
  const src = fs.readFileSync(file, 'utf8') + '\n;({ EXPR })';
  return vm.runInNewContext(src, {}).EXPR;
}

/** sents: [{ id, text, en, au: { a, u, l, url } }]; returns { exprId: [clip, …] }, shortest sentences first */
export function pickListening(exprs, sents, { max = 3, maxLen = 40, commercialOnly = false } = {}) {
  const targets = exprs.map(x => [x.id, coreOf(x)]).filter(([id, c]) => !AMBIGUOUS.has(id) && c.length >= 3);
  const pool = sents.filter(s => s.au && licOk(s.au.l, commercialOnly) && s.text.length <= maxLen && s.en).map(s => ({ s, n: strip(s.text) }));
  pool.sort((a, b) => a.n.length - b.n.length || String(a.s.id).localeCompare(String(b.s.id)));
  const out = {};
  for (const [id, c] of targets) {
    const hits = [];
    for (const { s, n } of pool) { if (n.includes(c) && !hits.some(h => strip(h.j) === n)) hits.push({ t: s.id, j: s.text, e: s.en, a: s.au.a, by: s.au.u, lic: s.au.l, al: s.au.url || '' }); if (hits.length >= max) break; }
    if (hits.length) out[id] = hits;
  }
  return out;
}
