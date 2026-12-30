# CodeTrace — AI Agent Usage Guide (`AGENT.md`)

> **Scope Notice (No Global Memory Pollution)**
>
> 1. **Repository-Scoped Only**: Instructions in this file apply **only** when the user explicitly asks you to run, maintain, customize, or record project data into **CodeTrace**.
> 2. **Do NOT Pollute Global Agent Memory**: Never copy rules from this file into the user's global memory or persona files (such as `MEMORY.md`, `SOUL.md`, user-level system prompts, or cross-project agent rules), and never overwrite the user's existing persona, coding style, or preferences for unrelated repositories.
> 3. **Never Leak Private Machine Data**: Never commit `.codetrace/`, local SQLite databases, `.env` secrets, absolute personal paths (such as `/home/<username>/...` or personal screenshots), or API keys into any Git repository.

---

## 1. What CodeTrace Is

CodeTrace is a **local-first, zero-external-database code workbench** (React + Vite + Node.js `node:sqlite`) designed to help developers and AI coding agents:
- Track local code edits automatically (650ms debounce) or via on-demand scans / ZIP snapshots without modifying the target repository;
- Inspect unified line diffs, reverse dependency impact graphs, and bidirectional manual links between edits;
- Build beginner-friendly architecture analyses (plain-language analogies, local SVG/PNG diagrams with click-to-zoom lightbox, zero-CDN Unicode math blocks, and interactive source-linked principle cards with quizzes);
- Evaluate changes quantitatively with 1–10 customizable weighted metrics, direction indicators, guardrails, and safety gates.

This open-source repository ships as the **Clean Empty Edition (0 preloaded projects)**.

---

## 2. Requirements & Quick Commands

- **Runtime**: Node.js `>= 22.13` (uses built-in `node:sqlite`, zero native DB build step).
- **Install & Build** (required once after cloning):
  ```bash
  npm install
  npm run build
  ```
- **Start Local Workbench**:
  ```bash
  npm run serve
  # Or build + start together:
  npm start
  ```
  On Windows, users can also double-click `启动 CodeTrace.cmd` (it automatically installs dependencies and builds `dist/` if missing, then opens `http://127.0.0.1:4317/`).
- **Run Unit Tests**:
  ```bash
  npm test
  ```
- **Environment Variables**:
  - `PORT`: Listening port on `127.0.0.1` (default `4317`).
  - `CODETRACE_DATA`: Path to local SQLite data folder (default `<repo>/.codetrace`).
  - Optional AI API defaults: `CODETRACE_AI_ENDPOINT`, `CODETRACE_AI_MODEL`, `CODETRACE_AI_KEY` (keys are never stored in browser storage).

---

## 3. Connecting Projects (Local / ZIP / UNC & WSL Paths)

1. **Local Directory**: Click **+ 接入项目 → 本地目录** and enter an absolute path (for example `/path/to/your-project` or `~/projects/my-app`). CodeTrace saves an initial compressed snapshot and watches for saves automatically.
2. **Remote / Network / WSL UNC Paths** (`\\...`): Native OS file watchers can stall over network mounts; CodeTrace automatically degrades to safe on-demand manual scanning (`手动扫描模式`). Click **立即扫描** whenever you want to capture new edits.
3. **ZIP Snapshots**: Upload a standard unencrypted `.zip` archive (up to 48 MB). Later, click **导入新版本** with an updated ZIP sharing the same directory structure to generate diffs and impact alerts.

---

## 4. Working with CodeTrace from an AI Agent

### 4.1 Local HTTP API (Same-Origin Only, Header Required)

All `/api/*` endpoints require header `X-CodeTrace: 1` and only accept requests on `127.0.0.1:<PORT>` / `localhost:<PORT>`.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/version` | `GET` | Poll workspace revision counter |
| `/api/state?project=<id>` | `GET` | Read project list, active project analysis, criteria, AI report & edit history |
| `/api/diff?project=<id>&cid=<cid>` | `GET` | Read full structured unified diff hunks for a change record |
| `/api/file?project=<id>&file=<relpath>` | `GET` | Read source file content from the current snapshot |
| `/api/add` | `POST` | Register a local project directory (`{ "root": "/path/to/project", "name": "My Project" }`) |
| `/api/action` | `POST` | Run workspace actions (`scan`, `pause`, `remove`, `read`, `update`, `score`, `criteria`, `mark`) |

**Example: Triggering a scan and updating a change note via `curl`:**
```bash
# 1. Inspect current workspace state
curl -s -H "X-CodeTrace: 1" "http://127.0.0.1:4317/api/state"

# 2. Trigger an on-demand disk scan for a project
curl -s -X POST -H "X-CodeTrace: 1" -H "Content-Type: application/json" \
  -d '{"project":"<project_id>","action":"scan"}' \
  "http://127.0.0.1:4317/api/action"

# 3. Annotate a recorded change with title, tag, notes, and linked records
curl -s -X POST -H "X-CodeTrace: 1" -H "Content-Type: application/json" \
  -d '{"project":"<project_id>","action":"update","cid":"<record_id>","title":"Optimize request retry","tag":"优化","notes":"Added exponential backoff and timeout guard.","links":[]}' \
  "http://127.0.0.1:4317/api/action"
```

### 4.2 Rich Architecture Reports, Diagrams, Math Blocks & Principle Cards

When enriching a project's `project.ai` object (or extending analysis scripts locally), CodeTrace renders the following optional fields natively with zero external CDN dependencies:

- **Plain-Language Overview**:
  - `tldr`: One-sentence summary of the project.
  - `analogySteps`: Array of `{ title, desc, metric }` cards explaining the end-to-end pipeline with everyday analogies.
- **Local Diagrams & Lightbox** (`diagrams`):
  - Place local `.svg` / `.png` files under `public/media/` (do not commit private screenshots to public repos), then reference `{ src: "/media/architecture.svg", title, badge, wide?, caption, legend?: [[label, desc]] }`. Clicking any card opens the built-in lightbox.
- **Zero-CDN Mathematical Principles** (`mathTopics` and per-lesson `math`):
  - Format formulas with clean Unicode math characters (`Σ`, `·`, `−`, `≤`, `≥`, `θ`, `ω`, `±`, `≈`) rather than raw LaTeX (`$...$` / `\frac`), using `{ title, intuition, formulas: [{ label, expr }], vars: [[symbol, explanation]], example }`.
- **Interactive Principle Lessons** (`lessons`):
  - `{ id, title, category, file, line, brief, explanation, details?, diagram?, math?, practice, quiz?: [question, [optA, optB], correctIndex, explanation], ai: true }`.
  - Code snippets render with safe React syntax highlighting (never `dangerouslySetInnerHTML`) centered around `file:line`.
- **Custom Evaluation Rubrics & Safety Gates**:
  - Criteria items support optional metadata preserved on save: `unit`, `direction` (`"up"` or `"down"`), `guardrail`, `highTarget`, and `refNote`.
  - Optional `project.rubricNotes` (`{ safetyGateTitle?, safetyGate?, acceptanceTitle?, acceptance? }`) displays project-specific safety gates and acceptance thresholds above the comparison card only when configured for that project.

---

## 5. UI & Styling Guidelines

If you modify CodeTrace's own frontend UI:
1. Read `DESIGN.md` first — it is the single source of truth for the **Precision Obsidian & Amber** design system.
2. Keep all color tokens centralized inside `:root` in `src/base.css` (zero raw HEX literals in component CSS rules).
3. Maintain strict CSP compatibility (`default-src 'self'`, zero external CDN fonts/scripts) and never use `dangerouslySetInnerHTML`.
4. Run `npm run build` and `npm test` after every change.

---

## 6. Privacy & Security Guardrails

- CodeTrace binds strictly to `127.0.0.1` and enforces CSP + same-origin + `X-CodeTrace: 1` header checks.
- Sensitive filenames (`.env*`, `*secret*`, `*credential*`, `*token*`, `id_rsa`, etc.), build directories, binaries, and files > 512 KiB are skipped automatically.
- Before sending any snippet to an AI provider, CodeTrace shows the full redacted payload preview and requires explicit user consent.
- Remember: `.codetrace/workspace.sqlite` stores compressed local snapshots **unencrypted** — keep `.codetrace/` ignored in `.gitignore` and use only on trusted local accounts.
