import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBundle, BUNDLE_PATH, INDEX_PATH, inlineIntoHtml, stripModuleSyntax } from '../src/build/bundle.js';

test('dist/game.bundle.js is up to date with src/ (run `npm run build` if this fails)', () => {
  assert.equal(readFileSync(BUNDLE_PATH, 'utf8'), buildBundle());
});

test('module syntax is removed, including multi-line imports', () => {
  const out = stripModuleSyntax("import {\n  A,\n  B,\n} from './x.js';\nexport const C = 1;\nexport { D };\n");
  assert.equal(out.includes('import'), false);
  assert.equal(out.includes('export'), false);
  assert.ok(out.includes('const C = 1;'));
});

test('index.html contains the current bundle inline (run `npm run build` if this fails)', () => {
  const html = readFileSync(INDEX_PATH, 'utf8');
  assert.equal(html, inlineIntoHtml(html, buildBundle()));
});
