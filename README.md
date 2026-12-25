# PromptScope

[![GitHub Stars](https://img.shields.io/github/stars/NetherMite-Dev/PromptScope?style=for-the-badge&color=f59e0b)](https://github.com/NetherMite-Dev/PromptScope/stargazers)
[![Live App](https://img.shields.io/badge/Live_Demo-GitHub_Pages-10b981?style=for-the-badge&logo=githubpages)](https://nethermite-dev.github.io/PromptScope/)
[![Zero Backend](https://img.shields.io/badge/Zero_Backend-100%25_Client--Side-38bdf8?style=for-the-badge)](https://github.com/NetherMite-Dev/PromptScope)
[![License: MIT](https://img.shields.io/badge/License-MIT-a855f7?style=for-the-badge)](LICENSE)

> **Zero-backend AI Prompt Token Heatmap, Multi-Model Cost Estimator, Smart Prompt Compressor & `SKILL.md` Linter — built for developers, agent builders, and vibe-coders.**

![PromptScope Hero Preview](screenshots/promptscope-hero.png)

## Why PromptScope?

Shipping AI agents, system prompts, and MCP/tool schemas quickly runs into invisible token bloat, surprise API bills, and context-window creep. **PromptScope** runs 100% locally in your browser with zero API keys or telemetry so you can inspect, compress, and lint any prompt in seconds.

```mermaid
flowchart LR
    A[Raw Prompt / JSON / SKILL.md] --> B[Client-Side BPE-Style Tokenizer]
    B --> C[Color-Coded Token Heatmap]
    B --> D[Multi-Model Cost & Context Gauge]
    A --> E[Smart Prompt Compressor]
    E --> F[Token Savings & Minified Output]
    A --> G[AI Agent SKILL.md Linter]
    G --> H[0-100 Quality Score & Fix Checklist]
```

## Key Features

| Feature | What It Does |
| --- | --- |
| **Interactive Token Heatmap** | Highlights every token in color-coded chips with live token, word, character, and UTF-8 byte counts |
| **Multi-Model Cost Estimator** | Compares estimated per-1K-run and monthly spend across frontier LLM tiers with configurable daily volume and output ratio |
| **Context Window Gauge** | Visualizes exact prompt footprint against 128K, 200K, and 1M–2M token context windows |
| **1-Click Smart Compressor** | Strips filler prose, collapses whitespace/markdown bloat, and minifies embedded JSON blocks with live `% saved` metrics |
| **Agent `SKILL.md` Linter** | Audits YAML frontmatter (`name`, `description`), line budget, formatting hygiene, and structure with a live 0–100 score |
| **Privacy-First** | 100% client-side HTML + Tailwind + Vanilla JS; nothing ever leaves your browser |

## Quick Start

1. **Try Live:** Open **[https://nethermite-dev.github.io/PromptScope/](https://nethermite-dev.github.io/PromptScope/)** *(enable GitHub Pages on `main` / root)*.
2. **Run Locally:**
   ```bash
   git clone https://github.com/NetherMite-Dev/PromptScope.git
   cd PromptScope
   # Open index.html directly in any browser, or:
   python3 -m http.server 8080
   ```

## Keyboard Shortcuts

- `Ctrl / Cmd + Enter` — Run Smart Prompt Compressor
- `Ctrl / Cmd + Shift + C` — Copy compressed prompt to clipboard

## License

MIT © 2026 [NetherMite-Dev](https://github.com/NetherMite-Dev)
