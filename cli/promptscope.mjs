#!/usr/bin/env node
/**
 * PromptScope CLI — Zero-dependency prompt token counter, multi-model cost estimator,
 * prompt compressor, and SKILL.md linter for terminal and CI workflows.
 *
 * Usage:
 *   node cli/promptscope.mjs [file] [--compress] [--json] [--min-score <n>] [--max-tokens <n>] [--calls <n>] [--out-tokens <n>]
 *   cat SKILL.md | node cli/promptscope.mjs --min-score 80
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MODELS = [
  { name: 'Gemini Flash Tier', ctx: 1000000, inRate: 0.15, outRate: 0.60 },
  { name: 'Gemini Pro Tier', ctx: 2000000, inRate: 1.25, outRate: 10.00 },
  { name: 'Claude Sonnet Tier', ctx: 200000, inRate: 3.00, outRate: 15.00 },
  { name: 'Claude Opus Tier', ctx: 200000, inRate: 15.00, outRate: 75.00 },
  { name: 'GPT Flagship Tier', ctx: 128000, inRate: 2.50, outRate: 10.00 },
  { name: 'GPT Mini Tier', ctx: 128000, inRate: 0.15, outRate: 0.60 },
  { name: 'DeepSeek V4 Tier', ctx: 128000, inRate: 0.27, outRate: 1.10 },
  { name: 'Mistral Flash Tier', ctx: 128000, inRate: 0.10, outRate: 0.30 }
];

export function tokenize(text) {
  if (!text) return [];
  const raw = String(text).match(/(\s+|[A-Za-z]+(?:'[a-z]+)?|\d+|[^\s\w])/g) || [];
  const out = [];
  for (const p of raw) {
    if (p.length > 7 && /^[A-Za-z]+$/.test(p)) {
      for (let i = 0; i < p.length; i += 4) out.push(p.slice(i, i + 4));
    } else {
      out.push(p);
    }
  }
  return out;
}

export function lintPrompt(text) {
  const norm = String(text || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = norm.split('\n');
  const checks = [
    { ok: norm.startsWith('---\n') && norm.indexOf('\n---', 4) !== -1, pts: 20, label: 'YAML frontmatter (--- ... ---)', tip: 'Add YAML frontmatter with name and description.' },
    { ok: /^name:\s*[a-z0-9-]+$/m.test(norm), pts: 15, label: 'Kebab-case skill name', tip: 'Use lowercase letters, digits, and hyphens.' },
    { ok: /^description:\s*.{20,}/m.test(norm), pts: 20, label: 'Specific trigger description (20+ chars)', tip: 'Describe what the skill does and exact trigger contexts.' },
    { ok: lines.length <= 500, pts: 15, label: `Compact line budget (${lines.length}/500 lines)`, tip: 'Keep SKILL.md under 500 lines.' },
    { ok: !/\b(in order to|it is (very )?important to note that|it should be noted that|please note that|due to the fact that|at this point in time|for the purpose of)\b/i.test(norm), pts: 10, label: 'No filler phrases', tip: 'Use --compress to strip verbose filler.' },
    { ok: !/[—–]/.test(norm), pts: 10, label: 'Standard punctuation (no em/en dashes)', tip: 'Replace em-dashes with hyphens or periods.' },
    { ok: /^##\s+/m.test(norm) || /^\d+\.\s+/m.test(norm), pts: 10, label: 'Structured headings or numbered steps', tip: 'Organize instructions into ## sections and numbered steps.' }
  ];
  return { score: checks.reduce((sum, c) => sum + (c.ok ? c.pts : 0), 0), checks };
}

function matchCase(replacement) {
  return (match) => {
    const first = match.charAt(0);
    return first === first.toUpperCase() && first !== first.toLowerCase()
      ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
      : replacement;
  };
}

export function compressText(orig) {
  const src = String(orig || '');
  const beforeTokens = tokenize(src).length;
  if (!src.trim()) {
    return { output: src, beforeTokens, afterTokens: beforeTokens, savedTokens: 0, savedPct: 0, mode: 'empty' };
  }
  let output = src;
  let mode = 'prose';
  try {
    output = JSON.stringify(JSON.parse(src));
    mode = 'json';
  } catch {
    output = output
      .replace(/\bin order to\b/gi, matchCase('to'))
      .replace(/\bdue to the fact that\b/gi, matchCase('because'))
      .replace(/\bfor the purpose of\b/gi, matchCase('for'))
      .replace(/\bat this point in time\b/gi, matchCase('now'))
      .replace(/(^|[.!?]\s+|\n)\s*(?:it is (?:very )?important to note that|it should be noted that|please note that)\s+([a-z])/gi, (_, lead, ch) => lead + ch.toUpperCase())
      .replace(/\b(?:it is (?:very )?important to note that|it should be noted that|please note that)\s*/gi, '')
      .replace(/[—–]/g, '-')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +([,.;:!?])/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  const afterTokens = tokenize(output).length;
  const savedTokens = Math.max(0, beforeTokens - afterTokens);
  const savedPct = beforeTokens ? Math.round((savedTokens / beforeTokens) * 100) : 0;
  return { output, beforeTokens, afterTokens, savedTokens, savedPct, mode };
}

export function estimateModelCosts(nTok, dailyCalls = 1000, outputTokens = 400) {
  const calls = Number.isFinite(dailyCalls) && dailyCalls >= 1 ? dailyCalls : 1000;
  const outTok = Number.isFinite(outputTokens) && outputTokens >= 0 ? outputTokens : 400;
  return MODELS.map((m) => {
    const rawPct = (nTok / m.ctx) * 100;
    const per1k = ((nTok / 1e6) * m.inRate + (outTok / 1e6) * m.outRate) * 1000;
    const monthly = (per1k / 1000) * calls * 30;
    return {
      name: m.name,
      context: m.ctx,
      contextUsagePct: Number(rawPct.toFixed(3)),
      exceedsContext: nTok > m.ctx,
      costPer1kRunsUsd: Number(per1k.toFixed(4)),
      estMonthlyUsd: Number(monthly.toFixed(2))
    };
  });
}

export function auditPrompt(text, options = {}) {
  const src = String(text || '');
  const tokens = tokenize(src).length;
  const lint = lintPrompt(src);
  const dailyCalls = Number.isFinite(options.calls) && options.calls >= 1 ? options.calls : 1000;
  const outputTokensPerCall = Number.isFinite(options.outTokens) && options.outTokens >= 0 ? options.outTokens : 400;
  return {
    generatedAt: new Date().toISOString(),
    tokens,
    characters: src.length,
    utf8Bytes: Buffer.byteLength(src, 'utf8'),
    skillScore: src.trim() ? lint.score : null,
    lintChecks: lint.checks,
    dailyCalls,
    outputTokensPerCall,
    models: estimateModelCosts(tokens, dailyCalls, outputTokensPerCall)
  };
}

function parseCliArgs(argv) {
  const opts = {
    file: null,
    compress: false,
    json: false,
    stats: false,
    help: false,
    minScore: null,
    maxTokens: null,
    calls: 1000,
    outTokens: 400
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--compress') opts.compress = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--stats') opts.stats = true;
    else if (a === '--min-score' && argv[i + 1]) opts.minScore = parseInt(argv[++i], 10);
    else if (a === '--max-tokens' && argv[i + 1]) opts.maxTokens = parseInt(argv[++i], 10);
    else if (a === '--calls' && argv[i + 1]) opts.calls = parseInt(argv[++i], 10);
    else if (a === '--out-tokens' && argv[i + 1]) opts.outTokens = parseInt(argv[++i], 10);
    else if (!a.startsWith('-') && !opts.file) opts.file = a;
  }
  return opts;
}

function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(
      'PromptScope CLI — Offline prompt token counter, cost estimator, compressor, and SKILL.md linter\n\n' +
      'Usage:\n' +
      '  node cli/promptscope.mjs [file] [options]\n' +
      '  cat SKILL.md | node cli/promptscope.mjs --min-score 80\n\n' +
      'Options:\n' +
      '  --compress           Compress filler prose or minify valid JSON to stdout\n' +
      '  --json               Output full audit report as JSON\n' +
      '  --min-score <n>      Exit with code 1 if SKILL.md score is below <n>\n' +
      '  --max-tokens <n>     Exit with code 1 if token count exceeds <n>\n' +
      '  --calls <n>          Daily calls for 30-day cost estimate (default: 1000)\n' +
      '  --out-tokens <n>     Output tokens per call (default: 400)\n' +
      '  --stats              Print compression stats to stderr (with --compress)\n' +
      '  -h, --help           Show this help message\n'
    );
    process.exit(0);
  }

  let input;
  try {
    input = opts.file ? fs.readFileSync(opts.file, 'utf8') : fs.readFileSync(0, 'utf8');
  } catch (err) {
    process.stderr.write(`PromptScope: unable to read ${opts.file || 'stdin'} (${err.code || err.message}).\n`);
    process.exit(2);
  }

  if (opts.compress) {
    const comp = compressText(input);
    process.stdout.write(comp.output + (comp.output && !comp.output.endsWith('\n') ? '\n' : ''));
    if (opts.stats) {
      process.stderr.write(
        `[PromptScope] mode=${comp.mode} | tokens ${comp.beforeTokens}->${comp.afterTokens} (saved ${comp.savedTokens}, -${comp.savedPct}%)\n`
      );
    }
    if (Number.isFinite(opts.maxTokens) && comp.afterTokens > opts.maxTokens) process.exit(1);
    return;
  }

  const report = auditPrompt(input, { calls: opts.calls, outTokens: opts.outTokens });
  if (opts.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    process.stdout.write(
      `PromptScope: ${report.tokens} tokens | ${report.characters} chars | ${report.utf8Bytes} bytes | SKILL.md score: ${report.skillScore ?? '--'}/100\n`
    );
    const failed = report.lintChecks.filter((c) => !c.ok);
    if (failed.length) {
      process.stdout.write('Warnings:\n');
      for (const c of failed) {
        process.stdout.write(`  - ${c.label}: ${c.tip}\n`);
      }
    }
  }

  const scoreFailed = Number.isFinite(opts.minScore) && (report.skillScore === null || report.skillScore < opts.minScore);
  const budgetFailed = Number.isFinite(opts.maxTokens) && report.tokens > opts.maxTokens;
  if (scoreFailed || budgetFailed) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
