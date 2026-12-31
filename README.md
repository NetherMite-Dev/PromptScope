# PromptScope

[![GitHub Stars](https://img.shields.io/github/stars/NetherMite-Dev/PromptScope?style=for-the-badge&color=f59e0b)](https://github.com/NetherMite-Dev/PromptScope/stargazers)
[![Live App](https://img.shields.io/badge/Live_Demo-GitHub_Pages-10b981?style=for-the-badge&logo=githubpages)](https://nethermite-dev.github.io/PromptScope/)
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Offline_HTML_%2B_Node_CLI-38bdf8?style=for-the-badge)](https://github.com/NetherMite-Dev/PromptScope)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748b?style=for-the-badge)](LICENSE)

> Offline prompt token heatmap, multi-model cost estimator, prompt compressor, and `SKILL.md` linter — self-contained browser app plus zero-dependency Node.js CLI.

![PromptScope Hero Preview](screenshots/promptscope-hero.png)

## Why it exists

System prompts, tool schemas, and agent skills pick up extra tokens quickly. **PromptScope** runs locally in your browser or terminal with no backend, API keys, or external CDN calls, so you can inspect token boundaries, estimate model spend, strip filler, and gate `SKILL.md` quality in CI before shipping.

```mermaid
flowchart LR
    A[Raw Prompt / JSON / SKILL.md] --> B[Client-Side BPE-Style Tokenizer]
    B --> C[Color-Coded Token Heatmap]
    B --> D[Multi-Model Cost & Context Gauge]
    A --> E[Prompt Compressor]
    E --> F[Token Savings & Minified Output]
    A --> G[AI Agent SKILL.md Linter]
    G --> H[0-100 Quality Score & Fix Checklist]
```

## Features

| Feature | What it does |
| --- | --- |
| **Token heatmap** | Color-codes each token with preserved line breaks and live token, character, and UTF-8 byte counts |
| **Multi-model cost table** | Compares per-1K-run and 30-day spend across 8 model tiers using configurable daily calls and output tokens |
| **Context window usage** | Shows exact prompt footprint against 128K, 200K, and 1M-2M token limits with explicit `OVER` warnings |
| **Prompt compressor** | Minifies valid JSON or removes common filler prose with case preservation, one-click undo, and `% saved` reporting |
| **Local file import** | Open or drag-and-drop `.md`, `.txt`, `.json`, or `.yaml` files directly into the editor offline |
| **`SKILL.md` linter** | Checks YAML frontmatter (`name`, `description`), line budget, filler phrases, punctuation, and structure out of 100 |
| **Zero-dependency Node CLI** | Run token budgets (`--max-tokens`), `SKILL.md` score gates (`--min-score`), compression (`--compress`), and JSON audits (`--json`) in CI |
| **JSON report export** | Downloads `promptscope-report.json` with token counts, `SKILL.md` checks, context overflow flags, and model cost estimates |
| **Standalone `SKILL.md`** | Drop-in agent skill ([`SKILL.md`](SKILL.md)) with the same tokenizer, rubric, and compression rules |

## Quick start

### 1. Browser app (zero build, zero CDN)

Open **[https://nethermite-dev.github.io/PromptScope/](https://nethermite-dev.github.io/PromptScope/)** or run locally:

```bash
git clone https://github.com/NetherMite-Dev/PromptScope.git
cd PromptScope
# Open index.html directly in any browser, or:
python3 -m http.server 8080
```

### 2. Zero-dependency Node.js CLI (CI / pre-commit)

```bash
# Audit a SKILL.md file and fail CI if score < 85 or tokens > 4000
node cli/promptscope.mjs SKILL.md --min-score 85 --max-tokens 4000

# Compress filler prose or minify JSON from stdin
cat system-prompt.txt | node cli/promptscope.mjs --compress --stats > system-prompt.slim.txt

# Export machine-readable JSON cost and lint report
node cli/promptscope.mjs SKILL.md --json
```

## Tests

```bash
npm run check
npm test
```

## Keyboard shortcuts

- `Ctrl / Cmd + Enter`: Compress prompt
- `Ctrl / Cmd + Shift + C`: Copy prompt to clipboard
- `ArrowLeft / ArrowRight`: Switch between Token heatmap and SKILL.md linter tabs

## License

MIT © 2026 [NetherMite-Dev](https://github.com/NetherMite-Dev)
