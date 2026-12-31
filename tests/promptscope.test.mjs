import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { tokenize, lintPrompt, compressText, auditPrompt } from '../cli/promptscope.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('tokenize counts words, whitespace, punctuation, and splits long words', () => {
  const toks = tokenize('Hello, internationalization!');
  assert.ok(toks.length >= 6);
  assert.equal(tokenize('').length, 0);
});

test('lintPrompt scores valid SKILL.md at 100/100 including CRLF and BOM', () => {
  const valid = '\uFEFF---\r\nname: api-latency-auditor\r\ndescription: Audits REST endpoints for P95 latency spikes and missing cache headers.\r\n---\r\n# API Latency Auditor\r\n\r\n## Steps\r\n\r\n1. Measure TTFB.\r\n';
  const res = lintPrompt(valid);
  assert.equal(res.score, 100);
  assert.ok(res.checks.every(c => c.ok));
});

test('compressText minifies valid JSON and strips filler prose while preserving case', () => {
  const jsonComp = compressText('{\n  "name": "ping",\n  "timeout": 5\n}');
  assert.equal(jsonComp.mode, 'json');
  assert.equal(jsonComp.output, '{"name":"ping","timeout":5}');
  assert.ok(jsonComp.savedTokens > 0);

  const proseComp = compressText('In order to keep costs low, it is very important to note that you should cache results — always.');
  assert.equal(proseComp.mode, 'prose');
  assert.match(proseComp.output, /^To keep costs low/);
  assert.equal(/[—–]/.test(proseComp.output), false);
  assert.ok(proseComp.afterTokens < proseComp.beforeTokens);
});

test('CLI supports --help, --json, --compress, --min-score/--max-tokens exit 1, and missing file exit 2', () => {
  const help = execFileSync(process.execPath, ['cli/promptscope.mjs', '--help'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(help, /--min-score/);
  assert.match(help, /--max-tokens/);

  const reportRaw = execFileSync(process.execPath, ['cli/promptscope.mjs', 'SKILL.md', '--json'], { cwd: ROOT, encoding: 'utf8' });
  const report = JSON.parse(reportRaw);
  assert.ok(report.tokens > 0);
  assert.equal(report.models.length, 8);
  assert.ok(report.skillScore >= 70);

  const compOut = execFileSync(process.execPath, ['cli/promptscope.mjs', '--compress'], {
    cwd: ROOT,
    input: 'In order to test compression.',
    encoding: 'utf8'
  });
  assert.equal(compOut.trim(), 'To test compression.');

  assert.throws(
    () => execFileSync(process.execPath, ['cli/promptscope.mjs', '--min-score', '90'], {
      cwd: ROOT,
      input: 'plain text without frontmatter',
      stdio: 'pipe'
    }),
    (err) => err.status === 1
  );

  assert.throws(
    () => execFileSync(process.execPath, ['cli/promptscope.mjs', '--max-tokens', '2'], {
      cwd: ROOT,
      input: 'one two three four five six',
      stdio: 'pipe'
    }),
    (err) => err.status === 1
  );

  assert.throws(
    () => execFileSync(process.execPath, ['cli/promptscope.mjs', '/tmp/does-not-exist-promptscope.md'], {
      cwd: ROOT,
      stdio: 'pipe'
    }),
    (err) => err.status === 2
  );
});

test('index.html is 100% offline zero-CDN, has valid inline JS, and uses semantic CSS tokens', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(/<(?:script[^>]+src|link[^>]+href)=["']https?:\/\//i.test(html), false, 'External CDN found');
  assert.equal(/transition\s*:\s*all/i.test(html), false, 'transition: all found');

  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
  assert.ok(styleMatch, 'Missing inline <style>');
  const afterRoot = styleMatch[1].replace(/:root\s*\{[\s\S]*?\}/, '');
  const rawHex = afterRoot.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  assert.deepEqual(rawHex, [], `Hardcoded hex outside :root: ${rawHex.join(', ')}`);

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(scriptMatch, 'Missing inline <script>');
  const tmp = path.join(os.tmpdir(), `promptscope-html-check-${process.pid}.js`);
  try {
    fs.writeFileSync(tmp, scriptMatch[1], 'utf8');
    execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }

  const audit = auditPrompt('Hello world');
  assert.equal(audit.models.length, 8);
});
