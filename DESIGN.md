---
version: 1.0
name: CodeTrace-Design-System
description: >
  A precision obsidian-and-amber local developer workbench inspired by Linear's
  four-step dark surface architecture, ClickHouse's high-contrast dark-and-yellow
  analytics clarity, and Raycast's tactile desktop command chrome. Built around
  deep obsidian canvas (#0b0c0e), hairline translucent borders, subtle top-edge
  catchlights, crisp system/Inter + JetBrains Mono typography (zero external CDN),
  and disciplined single-accent amber (#f5b942) reserved strictly for primary
  actions, active navigation, focus rings, and peak data signals.

colors:
  # Brand & Accent
  primary: "#f5b942"
  primary-hover: "#ffc95c"
  primary-active: "#e0a12b"
  primary-soft: "rgba(245, 185, 66, 0.12)"
  primary-subtle: "rgba(245, 185, 66, 0.06)"
  primary-border: "rgba(245, 185, 66, 0.26)"
  primary-disabled-bg: "#2b2518"
  primary-disabled-fg: "#7e7255"
  primary-disabled-border: "rgba(245, 185, 66, 0.14)"
  on-primary: "#141005"

  # Surfaces (4-Step Obsidian Ladder)
  canvas: "#0b0c0e"
  sidebar: "#0f1115"
  surface-1: "#13151a"
  surface-2: "#1a1d24"
  surface-3: "#222630"
  code-well: "#0d0f13"
  overlay: "rgba(5, 6, 10, 0.72)"

  # Hairlines & Catchlight
  hairline: "rgba(255, 255, 255, 0.075)"
  hairline-strong: "rgba(255, 255, 255, 0.14)"
  hairline-catchlight: "rgba(255, 255, 255, 0.04)"

  # Text Ink Ladder
  ink-primary: "#f4f5f7"
  ink-strong: "#d5d9e2"
  ink-secondary: "#a1a6b3"
  ink-tertiary: "#7e8494"
  ink-disabled: "#565b68"

  # Semantic Status & Syntax Accents
  semantic-success: "#3ed697"
  semantic-danger: "#f87171"
  semantic-info: "#60a5fa"
  semantic-violet: "#a78bfa"
  semantic-cyan: "#38bdf8"
  semantic-rose: "#fb7185"
  syntax-keyword: "#c4b5fd"
  syntax-string: "#86efac"
  syntax-comment: "#7b8496"
  syntax-number: "#fcd34d"
  syntax-fn: "#93c5fd"

typography:
  page-title:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: -0.02em
  kpi-number:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif"
    fontSize: 32px
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: -0.03em
    fontVariantNumeric: tabular-nums
  panel-title:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif"
    fontSize: 15.5px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: -0.01em
  body:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  body-sm:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0
  caption:
    fontFamily: "'Inter', 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.01em
  code:
    fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Cascadia Mono', Consolas, ui-monospace, monospace"
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: 0

rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 14px
  pill: 9999px

spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 20px
  6: 24px
  8: 32px
---

# CodeTrace DESIGN.md

## 1. Visual Theme & Atmosphere

CodeTrace is a calm, precision-engineered local developer workbench for real-time code change tracking, static impact analysis, quality evaluation, and interactive principle learning.

- **Design Philosophy**: Precision Obsidian & Amber — blending Linear's four-step dark surface ladder and translucent hairlines, ClickHouse's high-contrast dark + yellow data authority, and Raycast's tactile desktop command bar.
- **Surface Hierarchy**: Elevation is communicated through subtle luminance shifts (`#0b0c0e` → `#0f1115` → `#13151a` → `#1a1d24` → `#222630`), 1px translucent hairline borders (`rgba(255,255,255,0.075)`), and a 1px top-edge inner catchlight (`inset 0 1px 0 rgba(255,255,255,0.04)`). Static cards never use heavy drop shadows.
- **Accent Restraint**: Refined Amber (`#f5b942`) is the single brand voltage. Reserve solid amber strictly for the highest-priority primary CTA per view (1–2 per viewport), active sidebar navigation, visible keyboard focus rings, and peak data highlights.

## 2. Color Palette & Token Architecture

CodeTrace uses a strict three-layer CSS variable architecture defined exclusively inside `:root` in `src/base.css`:

1. **Primitive Layer** (`--p-*`): Raw obsidian, ink, amber, and status hex values.
2. **Semantic Layer** (`--bg-*`, `--border-*`, `--text-*`, `--accent-*`, `--status-*`, `--syn-*`): Purpose-driven aliases with guaranteed WCAG AA+ contrast.
3. **Component Layer** (`--panel-*`, `--btn-*`, `--kbd-*`, `--scrollbar-*`): Component-scoped styling bindings.

**Rules:**
- **Zero raw HEX outside `:root`** across all 5 CSS files (`base.css`, `dashboard.css`, `records.css`, `scores.css`, `insights.css`).
- **WCAG AA+ Contrast Baseline**:
  - Primary ink (`#f4f5f7`) on canvas (`#0b0c0e`): **17.94:1** (AAA).
  - Secondary ink (`#a1a6b3`) on surface-1 (`#13151a`): **7.57:1** (AAA).
  - Tertiary metadata (`#7e8494`) on sidebar/surface-1: **≥ 4.9:1** (AA).
  - On-primary ink (`#141005`) on amber (`#f5b942`): **10.76:1** (AAA).
- **Disabled Primary Buttons**: Never apply `opacity: 0.5` to solid amber (produces muddy olive). Use dedicated semantic tokens `--accent-disabled-bg` (`#2b2518`), `--accent-disabled-fg` (`#7e7255`), and `--accent-disabled-border` (`rgba(245,185,66,0.14)`).
- **Color-Blind Independence**: All deltas, diff lines, and status badges pair color with directional icons or signs (`↗`, `↘`, `+`, `−`).

## 3. Typography Rules

- **CSP-Safe Offline Font Stack**: Strictly zero external CDN requests (`default-src 'self'`). Uses locally installed `"Inter", "Segoe UI Variable", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", system-ui, sans-serif` with `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`, and `"JetBrains Mono", "Cascadia Code", "Cascadia Mono", Consolas, ui-monospace, monospace` for all code, diff, path, and symbol surfaces.
- **Tabular Numerals**: Apply `font-variant-numeric: tabular-nums` universally to KPI values, trend axes, score rings, progress counters, history tables, and code line numbers.
- **Negative Display Tracking**: Pull `h1` to `-0.02em` and KPI figures to `-0.03em` for crisp engineering precision.
- **Reading Measure**: Constrain long-form prose in Principle Learning drawers and AI Analysis reports to `max-width: 66ch`.

## 4. Component Stylings

- **Panels & Cards**: `background: var(--bg-surface-1); border: 1px solid var(--border-hairline); border-radius: var(--radius-lg) (12px); box-shadow: var(--shadow-card);`. Interactive cards transition to `--bg-surface-2` and `--border-strong` on hover.
- **Topbar Command Search**: Raycast-inspired structured bar (`height: 36px`, `min-width: 260px`, `background: var(--bg-surface-1)`, `border: 1px solid var(--border-hairline)`, `border-radius: 8px`) with tactile keycap `<kbd>` (`--kbd-bg` gradient + inset bevel).
- **Buttons & Inputs**: `height: 36px` desktop (`40px` mobile), `border-radius: 8px`. Visible `2px` amber `focus-visible` ring (`--focus-ring`) on every interactive element, including text inputs, selects, and interactive chart regions.
- **Category & KPI Icons**: Low-saturation tinted containers (`9%` color mix + `1px` `18%` tint border) so iconography aids scanning without competing with primary CTAs.
- **Learn Cards**: Footer action (`开始学习 →`) rests in `--text-secondary` and illuminates to `--accent-primary` on card hover or `:focus-within`.
- **Code & Diff Blocks**: Recessed `--bg-code` (`#0d0f13`) container with `3.2em` compact line-number gutter and safe React-element syntax highlighting (never `dangerouslySetInnerHTML`).
- **Dialogs & Right Drawers**: Centered modals (`radius: 14px`) appear with subtle vertical scale (`150ms`); right drawers slide smoothly horizontally (`translateX(20px) → 0`, `180ms cubic-bezier(0.22,1,0.36,1)`). All dialogs enforce keyboard focus trapping and restore focus on close.

## 5. Layout Principles

- **4px Base Grid**: All gaps and paddings step in multiples of `4px` (`8 / 12 / 16 / 20 / 24 / 32`).
- **App Shell**: Fixed `224px` sidebar (collapsible to `72px` mini rail), `60px` topbar, fluid content padding `clamp(20px, 2.4vw, 40px)`, max content width `1640px`.
- **Dashboard Rhythm**: 4-column KPI strip → `1.57fr : 1fr` Trend + Impact Graph split → Recent Changes table.

## 6. Depth & Elevation

| Level | Surface Token | Border / Shadow | Usage |
|---|---|---|---|
| 0 | `--bg-canvas` (`#0b0c0e`) | None | Viewport floor |
| 1 | `--bg-surface-1` (`#13151a`) | `1px` `--border-hairline` + top catchlight | Cards, panels, tables |
| 2 | `--bg-surface-2` (`#1a1d24`) | `1px` `--border-strong` | Hovered cards, nested callouts, active tabs, swap controls |
| 3 | `--bg-surface-3` (`#222630`) | `--shadow-popover` | Dropdowns, chart tooltips, keycaps |
| 4 | `--bg-surface-1` on `--bg-overlay` | `--shadow-dialog` + `blur(4px)` | Modals and slide-over drawers |

## 7. Do's and Don'ts

- **DO** preserve the geometric amber cube logo (`public/logo.svg`) and keep the owner's preferred original 8-bit pixel avatar (`public/avatar.svg`) as the personal workspace mark in the topbar.
- **DO** include `@media (prefers-reduced-motion: reduce)` to suppress transforms and continuous animations.
- **DO** pause `/api/version` polling when `document.hidden` is true and resync on tab focus.
- **DON'T** introduce external CDN fonts, scripts, or images.
- **DON'T** use raw HEX literals inside component CSS rules.
- **DON'T** allow mobile charts or graphs to clip labels at panel boundaries.

## 8. Responsive Behavior

- Breakpoints: `1250px` (compact desktop) · `1050px` (narrow desktop) · `800px` (mobile drawer nav) · `600px` (compact mobile).
- Mobile (`<= 600px`): Zero horizontal overflow (`scrollWidth - innerWidth === 0`), minimum `40×40px` icon touch targets, `2×2` KPI grid, generous `ImpactGraph` height (`>= 296px`) preventing bottom node clipping, and grouped score comparison rows.

## 9. Agent Implementation Checklist

1. Keep all color/radius/spacing/typography definitions centralized inside `:root` in `src/base.css`.
2. Verify zero raw HEX matches outside `:root` across all `src/*.css` files.
3. Keep syntax highlighting pure-React (zero `dangerouslySetInnerHTML`).
4. Run `npm run build` and `node --test tests/workspace.test.mjs` after every change.
5. Visually verify `1440×900` desktop and `390×844` mobile views with zero console/network errors.
