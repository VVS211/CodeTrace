# CodeTrace · 本地代码工作台（Clean Empty Edition）

CodeTrace 是一个**纯本地运行、零外部数据库、开箱即用的代码追踪与架构理解工作台**。它帮助开发者与 AI 编程助手在无需提交 Git 的情况下实时追踪代码修改、分析上下游依赖影响、沉淀带图解与数学推导的原理知识，并按自定义指标量化评估每次改动效果。

> 本开源仓库为**干净清空版（0 预置项目）**：首次启动后呈现清爽的空态引导页，点击 **+ 接入第一个项目** 即可接入你的任意本地代码仓库或 ZIP 快照。

---

## 核心特性

- **实时修改追踪与安全语法高亮 Diff**：后台自动监听本地目录（650ms 连续保存防抖合并）或一键手动扫描；支持 ZIP 多版本快照对比；自动跳过构建目录、二进制文件与 `.env` 等常见敏感文件。
- **多语言静态解析与影响拓扑图**：内置 TypeScript AST（JS / TS / JSX / TSX / Vue / Svelte）与 C++17 / CMake / Python / Go / Rust / Java 等静态依赖解析，自动构建文件引用关系、阅读主链路、反向依赖影响传播图（Impact Graph）及未读影响提醒。
- **通俗图解 + 零外链数学推导 + 原理学习**：支持一句话总览、生活类比、本地 SVG/PNG 原理图灯箱放大、纯 Unicode 数学公式排版块（含变量表与数字代入示例），以及绑定真实源码行号与随堂自测的交互式原理学习卡片。
- **可自定义量化效果评估**：支持 1~10 个自定义维度（静态自动指标 + 实测手动维度）、权重比例、方向标签（`↑`/`↓`）、合格红线与项目级安全红线提示，随时任选两次历史记录做双轨进度条对比。
- **可选 AI 深入解析（隐私透明）**：支持本机 Codex CLI、Antigravity CLI 或任意兼容 OpenAI Chat Completions 的接口；发送前自动遮盖常见密钥行并展示完整发送预览，勾选确认后才发送。
- **Precision Obsidian & Amber 暗色美学**：遵循 [DESIGN.md](./DESIGN.md) 三层 CSS Token 架构，无外部 CDN 请求（严格兼容 CSP `default-src 'self'`），完整支持键盘焦点陷阱、减弱动效与 `390px` 移动端零横向溢出。

---

## 快速开始

### 环境要求

- **Node.js 22.13 或更高版本**（直接使用内置 `node:sqlite`，无需编译 C++ 原生数据库插件）

### 安装、构建与启动

首次克隆后请先安装依赖并构建前端产物：

```bash
git clone https://github.com/VVS211/CodeTrace.git
cd CodeTrace

npm install
npm run build
npm run serve
```

也可以一步完成构建并启动：

```bash
npm start
```

服务启动后在浏览器访问：`http://127.0.0.1:4317/`

> **Windows 快捷方式**：双击根目录 `启动 CodeTrace.cmd` 即可自动检测 Node 版本、在缺少 `node_modules` 或 `dist/` 时自动安装构建，并启动服务打开浏览器。

### 常用环境变量与脚本

- `PORT`：自定义本地监听端口（默认 `4317`，仅绑定 `127.0.0.1`）
- `CODETRACE_DATA`：自定义 SQLite 数据目录（默认项目根目录下 `.codetrace/`）
- `npm test`：运行全部后端、静态分析、ZIP 过滤与 AI 脱敏单元测试

---

## 配合 AI 编程助手使用

本仓库内置一份**严格限域、不污染全局记忆**的 AI 使用指南：[AGENT.md](./AGENT.md)。

- 如果你希望让 Codex、Claude Code、Antigravity 等 AI 助手帮你操作 CodeTrace、同步修改记录或沉淀带图解/公式的项目解析，只需让 AI 阅读本仓库的 [`AGENT.md`](./AGENT.md)；
- `AGENT.md` 顶部已明确声明仅在本仓库显式任务内生效，**绝不写入或覆盖用户自身的全局记忆与跨项目规则**。

---

## 架构与设计规范

- 前端：`src/`（React 19 + Vite 8 + Lucide 图标 + 零裸 HEX 三层 CSS Token，详见 [DESIGN.md](./DESIGN.md)）
- 后端：`server/`（Node 原生 `node:http` + `node:sqlite` WAL 模式 + `typescript` AST + `chokidar` + `diff` + `fflate`）
- 测试：`tests/workspace.test.mjs`

---

## 隐私与安全说明

1. 服务默认仅监听本机 `127.0.0.1`，开启 `Content-Security-Policy`（`default-src 'self'`）、同源校验与 `X-CodeTrace: 1` 请求头防护。
2. 自动忽略 `.git`、`node_modules`、`dist`、`build*`、`.env*`、常见密钥文件名与大于 `512 KiB` 的文件；单项目上限 3000 个可读源文件（合计 32 MiB）。
3. 本地数据库 `.codetrace/workspace.sqlite` 中保存压缩后的历史快照与评分（未加密），已被 `.gitignore` 忽略，请勿提交到公开仓库。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
