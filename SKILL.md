---
name: promptscope-auditor
description: Audits LLM prompts, JSON tool schemas, and AI agent SKILL.md files for token count, multi-model cost, context-window footprint, filler bloat, and formatting quality out of 100. Use whenever the user asks to lint a SKILL.md, estimate prompt token cost, compress a system prompt or JSON schema, or reduce AI agent token usage.
---
# PromptScope Auditor

A standalone agent skill adapted from [PromptScope](https://github.com/NetherMite-Dev/PromptScope) (MIT License) for auditing prompts, tool schemas, and `SKILL.md` files before shipping.

Interactive offline web tool: [https://nethermite-dev.github.io/PromptScope/](https://nethermite-dev.github.io/PromptScope/)

## When to Use

- Linting a `SKILL.md` file for YAML frontmatter, trigger clarity, line budget, filler phrases, and structure.
- Estimating approximate token count, character-to-token ratio, and UTF-8 bytes for a prompt or schema.
- Comparing illustrative per-1K-run and 30-day USD spend across model tiers and context windows.
- Compressing verbose prose prompts or pretty-printed JSON tool schemas while preserving meaning.

## Audit Workflow

1. **Normalize input:** Convert line endings (`\r\n` or `\r`) to `\n` and strip any leading UTF-8 BOM (`\uFEFF`).
2. **Estimate tokens:** Split text into whitespace, words (`[A-Za-z]+(?:'[a-z]+)?`), digit runs (`\d+`), and single punctuation/symbol characters. Split purely alphabetic tokens longer than 7 characters into 4-character chunks to approximate subword tokenization. Report total tokens, characters, UTF-8 bytes, and `chars / tokens`.
3. **Score `SKILL.md` quality (0-100):** Run all 7 checks below when the input is a skill file or structured prompt. Report `PASS` or `WARN`, points earned, and a concrete fix for every failed check.
4. **Estimate model cost and context usage:** Ask for or assume daily call volume (default `1,000` calls/day) and expected output tokens per call (default `400`). Compute context-window percentage and illustrative spend using the table below.
5. **Compress bloat (if requested or `WARN` triggered):** Minify valid JSON directly (`JSON.stringify(JSON.parse(input))`). For prose prompts or Markdown, apply the safe cleanup rules below and report before/after token counts plus percentage saved.
6. **Deliver the audit:** Present the `0-100` score checklist, token/cost summary table, and copy-ready compressed output in one concise response.

## `SKILL.md` 100-Point Linter Rubric

| Check | Points | Pass Criteria | Fix if Failed |
| --- | --- | --- | --- |
| YAML frontmatter | 20 | Starts with `---\n` and contains a closing `\n---` | Wrap `name` and `description` in YAML frontmatter delimiters |
| Kebab-case skill name | 15 | Matches `^name:\s*[a-z0-9-]+$` | Use lowercase letters, digits, and hyphens only |
| Trigger description | 20 | Matches `^description:\s*.{20,}` | State what the skill does and exact contexts that trigger it |
| Compact line budget | 15 | 500 lines or fewer | Trim repetition or move long reference tables out of `SKILL.md` |
| No filler phrases | 10 | Excludes verbose phrases listed in Compression Rules | Replace or remove filler phrases |
| Standard punctuation | 10 | No em-dashes (`—`) or en-dashes (`–`) | Replace with ASCII hyphens (`-`), commas, or periods |
| Clear structure | 10 | Contains at least one `## ` heading or numbered step (`1. `) | Organize instructions under `##` sections and numbered steps |

## Safe Compression Rules

For valid JSON inputs, minify whitespace completely without altering keys, types, or values.

For prose prompts, apply these exact replacements without changing technical requirements or tool constraints:

- `In order to` -> `To`
- `due to the fact that` -> `because`
- `for the purpose of` -> `for`
- `at this point in time` -> `now`
- Remove `it is important to note that`, `it is very important to note that`, `it should be noted that`, and `please note that`
- Replace em-dashes (`—`) and en-dashes (`–`) with `-`
- Collapse repeated horizontal spaces/tabs to a single space
- Collapse 3 or more consecutive newlines to 2 newlines

## Multi-Model Cost Reference (Illustrative USD / 1M Tokens)

Note: These tier rates match PromptScope's built-in estimator and are illustrative only. Verify live provider pricing for production billing.

| Model Tier | Context Window | Input ($/1M) | Output ($/1M) |
| --- | --- | --- | --- |
| Gemini Flash Tier | 1,000,000 | $0.15 | $0.60 |
| Gemini Pro Tier | 2,000,000 | $1.25 | $10.00 |
| Claude Sonnet Tier | 200,000 | $3.00 | $15.00 |
| Claude Opus Tier | 200,000 | $15.00 | $75.00 |
| GPT Flagship Tier | 128,000 | $2.50 | $10.00 |
| GPT Mini Tier | 128,000 | $0.15 | $0.60 |
| DeepSeek V4 Tier | 128,000 | $0.27 | $1.10 |
| Mistral Flash Tier | 128,000 | $0.10 | $0.30 |

Formulas:

- `context_pct = (prompt_tokens / context_window) * 100`
- `cost_per_1k_runs = ((prompt_tokens / 1e6) * input_rate + (output_tokens / 1e6) * output_rate) * 1000`
- `est_monthly_30d = (cost_per_1k_runs / 1000) * daily_calls * 30`

## Output Format

1. **Summary line:** Token count, characters, UTF-8 bytes, `chars/tok`, and `SKILL.md` score (for example, `184 tokens | 912 chars | 912 bytes | 4.96 chars/tok | 100/100`).
2. **Linter checklist:** Only when auditing a `SKILL.md` or agent prompt, list each check with `PASS`/`WARN` and points.
3. **Cost snapshot:** Compact table showing context usage, cost per 1K runs, and 30-day estimate for the user's target models (or all 8 tiers).
4. **Compressed version:** Provide the tightened prompt or minified JSON and exact `% saved` when compression reduces tokens.
