<div align="center">

<img src="./public/logo.svg" alt="CodeTrace Logo" width="72" height="72" />

# CodeTrace

**A local-first, zero-external-database workbench for code change tracking, static architecture analysis, principle learning, and quantitative evaluation.**

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Storage](https://img.shields.io/badge/Storage-node%3Asqlite%20WAL-0F80CC?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![Security](https://img.shields.io/badge/Network-127.0.0.1%20%7C%20Zero%20CDN-F5B942)](#privacy--security)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[Quick Start](#quick-start) · [Core Capabilities](#core-capabilities) · [AI Agent Guide](./AGENT.md) · [Design System](./DESIGN.md) · [Privacy & Security](#privacy--security)

</div>

---

> **Clean Empty Edition**  
> This repository ships with **0 preloaded projects** and zero personal or demo data. On first launch you get a clean onboarding workspace — click **`+ Connect Project`** to attach any local repository or `.zip` snapshot. CodeTrace is strictly read-only on target repositories and never modifies your source files.

<div align="center">
  <img src="./docs/preview-home.png" alt="CodeTrace Local Workbench Empty Home View" width="100%" />
</div>

<details>
<summary>View more UI screenshots (Architecture Analysis / Evaluation)</summary>
<br />
<p align="center">
  <img src="./docs/preview-analysis.png" alt="CodeTrace Architecture Analysis View" width="49%" />
  <img src="./docs/preview-scores.png" alt="CodeTrace Quantitative Evaluation View" width="49%" />
</p>
</details>

---

## Why CodeTrace?

When iterating quickly — especially alongside AI coding agents — the hardest problem is rarely writing more code. It is keeping clarity over what actually changed:

1. **Lost track of what changed and what it broke?** — CodeTrace captures incremental **Unified Diffs** automatically on save and computes a static **Reverse Dependency Impact Graph** with unread impact alerts.
2. **Hard for new teammates (or your future self) to understand the architecture?** — Turn real codebases into beginner-friendly explanations with **everyday analogies, local SVG/PNG diagrams with lightbox zoom, zero-CDN Unicode math blocks, and source-linked principle cards with quizzes**.
3. **Guessing whether a refactor or parameter tune actually helped?** — Define **1–10 custom weighted metrics** with optimization direction (`↑`/`↓`), guardrail thresholds, and optional safety gates, then compare any two snapshots side by side.

---

## Core Capabilities

| Module | What It Does |
| --- | --- |
| **Live Edit Tracking & Syntax-Highlighted Diffs** | Debounced (`650 ms`) local directory watching, offline net-diff catch-up after pause/resume, and multi-version `.zip` snapshot comparison. Pure React lexical syntax highlighting (zero `dangerouslySetInnerHTML`). |
| **Multi-Language Static Analysis & Impact Graph** | Built-in TypeScript AST (`JS / TS / JSX / TSX / Vue / Svelte`) plus `C++17 / CMake / Python / Go / Rust / Java / YAML` dependency and symbol extraction, generating recommended reading flows and reverse impact graphs. |
| **WSL & Network Mount Friendly** | Automatically switches Windows UNC paths (such as `\\wsl.localhost\...`) to a safe **manual scan mode** with one-click on-demand scanning, preventing native file watcher stalls. |
| **Visual Diagrams, Math Blocks & Principle Learning** | Native support for one-line overviews, analogy step cards, local `.svg`/`.png` diagram galleries with click-to-zoom lightbox, zero-CDN Unicode math blocks, and interactive source-linked principle drawers with self-check quizzes. |
| **Customizable Quantitative Evaluation** | Combine automatic static metrics and measured manual dimensions (`1–10` criteria) with weights, directions (`↑`/`↓`), guardrails, stretch targets, and project-scoped safety banners across historical trends. |
| **Optional Privacy-First AI Analysis** | Works with locally signed-in **Codex CLI**, **Antigravity CLI**, or any OpenAI-compatible Chat Completions endpoint. Sensitive lines are masked automatically and shown in a full preview requiring explicit consent before sending. |
| **Precision Obsidian & Amber UI** | Built on the 3-tier CSS token architecture documented in [DESIGN.md](./DESIGN.md) with zero external CDN requests, WCAG AA+ contrast, dialog focus traps, `prefers-reduced-motion`, and `0px` horizontal overflow down to `390px` mobile viewports. |

---

## Quick Start

### Requirements

- **Node.js `>= 22.13`** (uses built-in `node:sqlite` in WAL mode — no external database or native compilation required)

### Run in 30 Seconds

```bash
# 1. Clone the repository
git clone https://github.com/VVS211/CodeTrace.git
cd CodeTrace

# 2. Install dependencies and build the frontend
npm install
npm run build

# 3. Start the local server
npm run serve
```

> Or run `npm start` to build and launch in one step, and `npm test` to run the full unit test suite (watcher, diffs, impact propagation, ZIP filtering, and AI redaction).

Open **`http://127.0.0.1:4317/`** in your browser.

> **Windows One-Click Launcher**: Double-click `启动 CodeTrace.cmd` in the repository root. It checks your Node.js version, automatically installs dependencies and builds `dist/` on first run, then starts the local server and opens your browser.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4317` | Local listening port (always bound strictly to `127.0.0.1`) |
| `CODETRACE_DATA` | `<repo>/.codetrace` | Directory for the SQLite database and gzipped snapshots |
| `CODETRACE_AI_ENDPOINT` | *(empty)* | Optional default OpenAI-compatible Chat Completions URL |
| `CODETRACE_AI_MODEL` | *(empty)* | Optional default model identifier |
| `CODETRACE_AI_KEY` | *(empty)* | Optional server-side API key (never stored in browser storage) |

---

## Using CodeTrace with AI Coding Agents

This repository includes a **strictly repo-scoped, zero-memory-pollution** integration guide: **[`AGENT.md`](./AGENT.md)**.

- **No Global Memory Pollution**: The top `Scope Notice` in `AGENT.md` explicitly restricts its rules to CodeTrace tasks only — instructing agents never to overwrite your global memory (`MEMORY.md`, `SOUL.md`, or cross-project user rules).
- **Ready-to-Use Prompt**: To have Codex, Claude Code, Antigravity, or Cursor scan a project and record edits, architecture insights, or evaluation runs into your local CodeTrace instance, simply paste:
  ```text
  Read AGENT.md in this repository first, then use the local CodeTrace API to scan the active project and record the latest code changes and architecture notes.
  ```

---

## Project Structure

```text
CodeTrace/
├── AGENT.md              # Scoped AI agent usage contract (no global memory pollution + HTTP API)
├── DESIGN.md             # Precision Obsidian & Amber design system specification
├── 启动 CodeTrace.cmd    # Windows one-click setup, build, and launch script
├── docs/                 # Clean empty-state UI preview screenshots
├── public/               # Static icons (logo.svg / avatar.svg)
├── server/               # Node 22 HTTP server, node:sqlite WAL, static analyzer & AI redaction
│   ├── index.mjs         # Static hosting, /api/* routes, CSP, same-origin & X-CodeTrace guards
│   ├── workspace.mjs     # SQLite persistence, chokidar watcher, ZIP snapshots & manual links
│   ├── analysis.mjs      # TS AST + C++17/CMake/Python/YAML analysis, impact graph & reading flow
│   ├── ai.mjs & cli.mjs  # Pre-send secret redaction and local CLI / OpenAI-compatible client
│   └── launch.mjs        # Port reuse check and browser launcher
├── src/                  # React 19 + Vite 8 workbench UI (3-tier CSS tokens, zero raw HEX)
│   ├── main.jsx          # App shell, hash router, visibility-aware polling, Ctrl+K search & settings
│   ├── Dashboard.jsx     # KPI strip, keyboard-accessible trend chart & reverse impact graph
│   ├── Records.jsx       # Change history filters, syntax-highlighted diff drawer & inbox
│   ├── Insights.jsx      # Architecture report, diagram lightbox, math blocks & principle drawer
│   ├── Scores.jsx        # Custom 1–10 metric rubrics, dual-track comparison & manual scoring
│   └── common.jsx        # Focus-trapped Dialog, safe React syntax highlighter & shared UI
├── scripts/bundle.mjs    # Portable release archive builder
└── tests/                # Native node:test suite (watcher, diff, impact graph, ZIP & redaction)
```

---

## Privacy & Security

1. **Loopback-Only & Strict Headers**: Binds exclusively to `127.0.0.1` with `Content-Security-Policy` (`default-src 'self'`, zero external CDN fonts/scripts), same-origin validation, and mandatory `X-CodeTrace: 1` API header checks.
2. **Read-Only Target Access & Safe Filtering**: Never writes to inspected repositories; automatically skips `.git`, `node_modules`, `dist`, `build*`, `.env*`, common key/certificate files, binaries, and files larger than `512 KiB` (capped at `3,000` files / `32 MiB` per project).
3. **Local-Only Storage**: All snapshots and scores stay in `.codetrace/workspace.sqlite` (already listed in `.gitignore` — never commit it to a public repo). Optional AI requests always mask secrets and require explicit user confirmation after previewing the full payload.

---

## License

Released under the [MIT License](./LICENSE).
