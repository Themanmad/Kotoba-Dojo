// Writes data-src/expressions-review.csv: one row per expression for a native speaker to check.
// Usage: node tools/expr/review-sheet.mjs
import fs from 'node:fs';
import { loadExpressions } from '../../lib/expr-listen.mjs';
const EXPR = loadExpressions(new URL('../../src/js/46-expr-data.js', import.meta.url));
const REG = ['Very formal', 'Polite', 'Neutral', 'Casual', 'Very casual'];
const plain = f => String(f).replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
const head = ['id', 'Japanese', 'Reading', 'Formality', 'English', 'What it means', 'Nuance', 'When to use it', 'Example dialogue', 'Common mistake', 'Natural? (yes / no / unsure)', 'Correction or comment', 'Reviewer'];
const rows = EXPR.map(x => [x.id, plain(x.f), x.r, REG[x.reg], x.nat, x.mean, x.nu, x.sit, x.dlg.map(d => `${d[0]}: ${plain(d[1])}`).join('\n'), x.mk || '', '', '', '']);
const out = new URL('../../data-src/expressions-review.csv', import.meta.url);
fs.writeFileSync(out, '﻿' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n') + '\r\n');
console.log(`${rows.length} expressions → ${out.pathname}`);
