<div align="center">

<img src="./public/logo.svg" alt="CodeTrace Logo" width="72" height="72" />

# CodeTrace

**纯本地运行、零外部数据库的代码变更追踪、架构解析、原理学习与量化评估工作台**

*A local-first, zero-external-database workbench for tracking code edits, visualizing dependency impacts, learning system principles, and evaluating changes quantitatively.*

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Storage](https://img.shields.io/badge/Storage-node%3Asqlite%20WAL-0F80CC?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![CSP](https://img.shields.io/badge/Network-127.0.0.1%20%7C%20Zero%20CDN-F5B942)](#隐私与安全设计)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[快速开始](#快速开始) · [核心亮点](#核心亮点) · [AI 助手协作](./AGENT.md) · [设计规范](./DESIGN.md) · [隐私与安全](#隐私与安全设计)

</div>

---

> **干净清空版说明（Clean Empty Edition）**  
> 本仓库不含任何预置示例或个人数据：首次启动后直接呈现清爽的空态引导页（`0` 个预置项目），点击 **`+ 接入第一个项目`** 即可接入你的任意本地代码仓库或 `.zip` 快照，且全程**不会修改目标仓库内的任何源文件**。

<div align="center">
  <img src="./docs/preview-home.png" alt="CodeTrace 本地工作台空态首页" width="100%" />
</div>

<details>
<summary>点击查看更多页面实拍预览（项目解析 / 效果评估）</summary>
<br />
<p align="center">
  <img src="./docs/preview-analysis.png" alt="CodeTrace 项目解析空态" width="49%" />
  <img src="./docs/preview-scores.png" alt="CodeTrace 效果评估空态" width="49%" />
</p>
</details>

---

## 为什么做 CodeTrace？

在高频迭代或配合 AI 编程助手写代码时，最常见的三个痛点往往不是“写不出来”，而是：

1. **改完一堆文件，说不清动了什么、波及了谁** → CodeTrace 在后台自动记录每次保存的增量 **Unified Diff**，并基于静态引用解析自动算出**反向依赖影响拓扑图**与未读影响提醒。
2. **代码越写越长，团队新人（或两周后的自己）看不懂架构与底层原理** → 支持将项目拆解为**生活比喻 + 本地原理图灯箱 + 纯 Unicode 数学推导块 + 绑定真实源码行号与随堂自测的原理学习卡片**。
3. **调参或重构后，靠感觉判断“好像变好了”** → 支持配置 **1~10 维自定义权重、优化方向（`↑`/`↓`）、合格红线与项目级安全门**，随时挑选任意两次历史快照做双轨进度条与趋势对比。

---

## 核心亮点

| 能力模块 | 解决的问题与实现方式 |
| --- | --- |
| **实时追踪 & 语法高亮 Diff** | 本地目录 `650 ms` 防抖自动监听，支持暂停/恢复后离线补记净变更，也支持上传多版本 `.zip` 对比；纯 React 节点词法高亮（零 `dangerouslySetInnerHTML`）。 |
| **多语言静态解析 & 影响图** | 内置 TypeScript AST（`JS / TS / JSX / TSX / Vue / Svelte`）及 `C++17 / CMake / Python / Go / Rust / Java / YAML` 解析，自动构建依赖清单、推荐阅读主链路与反向影响传播图。 |
| **WSL / 网络路径友好** | 访问 Windows `\\wsl.localhost\...` 等 UNC 路径时自动降级为安全**手动扫描模式**，点击顶栏「立即扫描」按需采集，彻底避免原生文件监听器卡死。 |
| **图文解析 + 数学推导 + 原理学习** | 支持一句话总览、生活类比步骤卡、本地 SVG/PNG 图解灯箱、零外链 Unicode 数学公式块（变量表 + 代入算例），以及带真实源码片段和随堂自测的交互式原理卡片。 |
| **自定义量化效果评估** | 自由组合自动静态指标与实测手动维度（`1~10` 项），保留单位、方向、红线阈值、高要求线及可选安全红线横幅，直观追踪每次改动的综合得分曲线。 |
| **可选 AI 深入解析（隐私透明）** | 支持调用本机已登录的 **Codex CLI**、**Antigravity CLI** 或任意 OpenAI 兼容接口；外发前自动遮盖常见密钥行并展示完整发送预览，勾选同意后才会发送。 |
| **精密暗色 UI & 无障碍** | 遵循 [DESIGN.md](./DESIGN.md) 的 **Precision Obsidian & Amber** 三层 CSS Token 体系；零外部 CDN 请求、支持键盘焦点陷阱、`prefers-reduced-motion` 与 `390px` 移动端零横向溢出。 |

---

## 快速开始

### 环境要求

- **Node.js `>= 22.13`**（直接使用内置 `node:sqlite` WAL 模式，无需额外安装数据库或编译 C++ 原生插件）

### 30 秒运行

```bash
# 1. 克隆仓库
git clone https://github.com/VVS211/CodeTrace.git
cd CodeTrace

# 2. 安装依赖并构建前端
npm install
npm run build

# 3. 启动本地服务
npm run serve
```

> 也可以直接运行 `npm start` 一步完成构建与启动，或运行 `npm test` 执行全套后端/解析/脱敏单元测试。

启动后在浏览器打开：**`http://127.0.0.1:4317/`**

> **Windows 一键启动**：直接双击仓库根目录的 `启动 CodeTrace.cmd`，脚本会自动检查 Node 版本、在首次运行时自动执行 `npm install` 与 `npm run build`，随后拉起本地服务并打开浏览器。

### 常用环境变量

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `4317` | 本地监听端口（始终仅绑定 `127.0.0.1`） |
| `CODETRACE_DATA` | `<repo>/.codetrace` | SQLite 数据库与 Gzip 压缩快照存放目录 |
| `CODETRACE_AI_ENDPOINT` | *(空)* | 可选：默认 OpenAI 兼容 Chat Completions 接口地址 |
| `CODETRACE_AI_MODEL` | *(空)* | 可选：默认模型名称 |
| `CODETRACE_AI_KEY` | *(空)* | 可选：服务端环境变量 API Key（绝不存入浏览器存储） |

---

## 配合 AI 编程助手使用（防全局记忆污染）

本仓库内置一份**严格限定作用域、绝不污染用户全局 AI 记忆**的协作指南：**[`AGENT.md`](./AGENT.md)**。

- **安全边界**：`AGENT.md` 顶部已明确规定仅在用户显式操作 CodeTrace 时生效，**禁止写入或修改用户的全局记忆（如 `MEMORY.md` / `SOUL.md` / 全局规则）**，也不会改变你的 AI 在其他仓库里的习惯。
- **即插即用**：想让 Codex、Claude Code、Antigravity 或 Cursor 帮你把某次代码修改、深度架构解析、原理课程或实测评分同步进 CodeTrace 时，直接发一句：
  ```text
  请先阅读本仓库的 AGENT.md，然后通过本地 CodeTrace API 扫描当前项目并记录本次代码改动与解析。
  ```

---

## 项目结构与技术栈

```text
CodeTrace/
├── AGENT.md              # 限域 AI 协作规范（防全局记忆污染 + HTTP API 与数据格式）
├── DESIGN.md             # Precision Obsidian & Amber 视觉与无障碍设计规范
├── 启动 CodeTrace.cmd    # Windows 一键检测、构建与启动脚本
├── public/               # 静态图标（logo.svg / avatar.svg）
├── server/               # Node 22 原生 HTTP 服务、node:sqlite WAL、多语言静态分析与 AI 脱敏
│   ├── index.mjs         # 静态托管 + /api/* 路由 + CSP / 同源 / X-CodeTrace 防护
│   ├── workspace.mjs     # SQLite 持久化、chokidar 监听、ZIP 快照与双向关联
│   ├── analysis.mjs      # TS AST + C++17/CMake/Python/YAML 解析、影响传播与阅读流程
│   ├── ai.mjs & cli.mjs  # 发送前脱敏预览与本机 CLI / OpenAI 兼容接口调用
│   └── launch.mjs        # 端口复用与自动拉起浏览器
├── src/                  # React 19 + Vite 8 前端工作台（三层 CSS Token，零裸 HEX）
│   ├── main.jsx          # 根壳层、Hash 路由、后台暂停轮询、全局 Ctrl+K 搜索与设置
│   ├── Dashboard.jsx     # 概览 KPI、可键盘导航趋势图与反向依赖影响拓扑图
│   ├── Records.jsx       # 修改记录筛选、语法高亮 Unified Diff 抽屉与消息中心
│   ├── Insights.jsx      # 多分区架构报告、图解灯箱、数学公式块与交互式原理学习抽屉
│   ├── Scores.jsx        # 自定义 1~10 维红线评分标准、双轨进度条对比与手动录入
│   └── common.jsx        # 焦点陷阱 Dialog、安全词法高亮器与通用组件
├── scripts/bundle.mjs    # 便携发行包打包脚本
└── tests/                # Node 原生单元测试（监听/Diff/影响链/ZIP 过滤/AI 脱敏）
```

---

## 隐私与安全设计

1. **严格本机回环与请求隔离**：服务端仅监听 `127.0.0.1`，启用 `Content-Security-Policy`（`default-src 'self'`，零外网 CDN 字体或脚本）、同源校验及 `X-CodeTrace: 1` 请求头校验。
2. **只读目标代码与安全过滤**：绝不修改被接入的目标项目文件；自动跳过 `.git`、`node_modules`、`dist`、`build*`、`.env*`、常见密钥证书文件及大于 `512 KiB` 的单文件（单项目上限 `3000` 个可读源文件 / `32 MiB`）。
3. **默认不上传、不外泄**：所有快照与记录仅存于本地 `.codetrace/workspace.sqlite`（已加入 `.gitignore`，请勿提交到公开仓库）；调用 AI 解析前强制预览脱敏内容并需手动勾选确认。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
