// Reads a filled-in review sheet (CSV) and marks every expression answered "yes" as checked.
// Rows answered "no" are listed so the corrections can be made by hand in src/js/46-expr-data.js.
// Usage: node tools/expr/apply-review.mjs path/to/expressions-review.csv [YYYY-MM]
import fs from 'node:fs';
const [file, month = new Date().toISOString().slice(0, 7)] = process.argv.slice(2);
if (!file) { console.error('Usage: node tools/expr/apply-review.mjs review.csv [YYYY-MM]'); process.exit(1); }
function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const rows = parseCSV(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const h = rows.shift().map(s => s.trim().toLowerCase());
const iId = h.indexOf('id'), iOk = h.findIndex(s => s.startsWith('natural')), iFix = h.findIndex(s => s.startsWith('correction'));
if (iId < 0 || iOk < 0) { console.error('The sheet needs an "id" column and a "Natural?" column.'); process.exit(1); }
const target = new URL('../../src/js/46-expr-checked.js', import.meta.url);
const cur = (() => { const m = /const EXPR_CHECKED = (\{[\s\S]*?\});/.exec(fs.readFileSync(target, 'utf8')); return m ? JSON.parse(m[1].replace(/'/g, '"').replace(/([{,]\s*)([\w-]+)\s*:/g, '$1"$2":').replace(/,\s*}/, '}')) : {}; })();
const fixes = [];
for (const r of rows) {
  const id = (r[iId] || '').trim(), ok = (r[iOk] || '').trim().toLowerCase(); if (!id) continue;
  if (/^(yes|y|ok|はい)$/.test(ok)) cur[id] = cur[id] || month;
  else if (/^(no|n|いいえ)$/.test(ok)) { delete cur[id]; fixes.push(`${id}: ${(r[iFix] || '').trim() || '(no comment)'}`); }
}
const body = Object.keys(cur).sort().map(k => `  '${k}': '${cur[k]}'`).join(',\n');
fs.writeFileSync(target, `/* Expressions a native speaker has checked: id → 'YYYY-MM'. Written by tools/expr/apply-review.mjs\n   from the filled-in review sheet; edit by hand only to add or remove a line. */\nconst EXPR_CHECKED = {${body ? '\n' + body + '\n' : ''}};\n`);
console.log(`${Object.keys(cur).length} expressions marked as checked.`);
if (fixes.length) console.log(`\nNeeds changes (${fixes.length}):\n` + fixes.join('\n'));
