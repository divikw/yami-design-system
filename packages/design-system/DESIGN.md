---
version: 0.5.0-alpha.1
updated: 2026-09-02
audience: ai-agent
roles: [spec, rules-ssot]
name: YAMI
category: e-commerce
surface: web
mode: light-dark
voice: bilingual-cn-en
brand:
  anchor_red: "#FF0000" # Logo only
  operational_red: "#E00000" # CTA / promo / error
  ink: "rgba(0,0,0,0.87)"
  canvas: "#FFFFFF"
  cream_wash: "#FBF1EF"
typography:
  brand: "GT Walsheim"
  cn_figma: "Noto Sans SC"
  cn_ios: "PingFang SC"
  cn_android: "system-ui"
  cn_windows: "Microsoft YaHei"
  serif_en: "Source Serif 4 Variable"
  serif_cn: "Noto Serif SC"
  weights: [400, 500, 600] # normal 400; emphasis EN 500 / CN and KO 600; serif 600 preserved
status:
  success: "#27812B" # emerald-700 — WCAG-AA on white
  warning: "#9E4303" # amber-700  — WCAG-AA on white
  info: "#0066EB" # blue-600
  error: "#E00000" # red-500
spacing:
  base: 8
  scale: [2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80]
radii:
  tag: 4
  component: 8
  emphasis_button: 8
  surface: 12
  pill: 9999
rules_source: ./DESIGN.md
tokens_source: ./tokens.css
---

# YAMI — Style Reference

> YAMI should feel like a clean, product-first Asian grocery on a white canvas: dense enough for shopping, calm enough to scan. Red is reserved for operational emphasis — price, primary purchase CTA, promotion / urgency, and error states — while the rest of the interface relies on near-black type, neutral structure, and measured spacing.

**Surface:** web · **Category:** E-Commerce — Chinese-American Asian grocery, U.S. market · **Voice:** direct, plain shopping language in the requested locale · **Mode:** Light + Dark

In Light, YAMI's product surfaces sit on a pure white canvas (`#FFFFFF`) with near-black ink. In Dark, page and component surfaces use neutral-950/900 with light reading colors. The operational red ramp carries action, promotion, and error semantics in both themes; brand red (`#FF0000`) remains Logo-only. **No box-shadow growth on hover.** **No emoji in product UI.** Numerals — every price, every count, every SKU — always render in **GT Walsheim**; CJK body text is native system fonts: **PingFang SC** on Apple platforms, **Microsoft YaHei** on Windows, and the system sans-serif fallback on Android, with embedded digits and Latin characters staying in GT Walsheim. The rhythm is dense but never noisy: an 8px base grid, six semantic radius slots (`4 / 8 / 8 / 12 / 16 / 9999`) covering every container, and a hard cap of **one emphasis button per screen** keeping conversion priority unambiguous.

> **Two-file projection model**: this file (`DESIGN.md`) is the comprehensive spec + rules SSOT. For a 30-second brand entry (designers / PMs / stakeholders), read [`DESIGN.compact.md`](./DESIGN.compact.md) instead. Repository CI validates the migrated sources with `pnpm test`, `pnpm check:generated`, and `pnpm check:boundaries`.

---

## Tokens — Colors

<!-- rule-id: red-usage -->
<!-- rule-id: semantic-color-only -->

> **Rules governing this section** — `red-usage` (two reds, never mixed), `semantic-color-only` (non-red hues in status + badge palette; blue also in semantic keyboard focus). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

### Theme and surface polarity

- Light semantic aliases are defined in `tokens/semantic/colors.tokens.json` and emitted under `:root`.
- Dark semantic aliases are defined in `tokens/themes/dark.tokens.json` and emitted under `.dark`. Apply `.dark` to `html` or any subtree; primitives do not change.
- Theme and polarity are independent axes. `inverse` means “opposite surface polarity within the current Theme,” not “Dark mode.” Therefore Light × Inverse is typically a dark surface, while Dark × Inverse is typically a light surface.
- Components must not add a `dark` prop. They consume default semantic tokens automatically and expose `inverse` only when they support placement on the opposite-polarity surface.

### Brand anchors

| Name 名称                        | Value              | Token                                              | Role (EN)                                                                                                               | 用途（中文）                                                           |
| -------------------------------- | ------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Brand Red 品牌红                 | `#FF0000`          | `--color-brand-red`                                | **Logo only.** Brand mark, primary brand signals — never a button, never a badge, never decorative.                     | **仅用于 Logo**。品牌标识与品牌信号——不得用作按钮、徽章或装饰。        |
| Operational Red 操作红 (red.500) | `#E00000`          | `--color-red-500`                                  | The page's one permission-to-act color: emphasis CTA fill, promotion / urgency surfaces, error state, attention border. | 全站唯一的"允许操作"色：强调 CTA 填充、促销/限时、错误状态、警示边框。 |
| Ink 墨色 (black.900)             | `rgba(0,0,0,0.87)` | `--color-black-900`                                | All primary text, primary button fill, component state borders.                                                                | 所有主要文字、主按钮填充、组件状态边框。                               |
| Canvas 画布                      | `#FFFFFF`          | `--color-white-1000`                               | Page background **and** card surface — separation comes from radius + spacing, not from a different fill.               | 页面背景**与**卡片表面——靠圆角和间距分层，不靠另一种填充。             |
| Cream Wash 奶油粉                | `#FBF1EF`          | `--color-red-50` _(aliased to `--brand-tertiary`)_ | Branded promotional background blocks.                                                                                  | 品牌促销背景块。                                                       |

### Red ramp (used by semantic aliases)

| Token             | Value     | Used by                                                                                                          |
| ----------------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| `--color-red-50`  | `#FBF1EF` | `--brand-tertiary`, `--fill-error-secondary`, `--fill-promotion-secondary`                                       |
| `--color-red-500` | `#E00000` | `--text-emphasis`, `--button-emphasis`, `--fill-error-primary`, `--fill-promotion-primary`, `--border-attention` |
| `--color-red-600` | `#C40009` | `--button-emphasis-active` (pressed state of CTAs)                                                               |
| `--color-red-700` | `#9B000D` | `--badge-fg-secondary-red`                                                                                       |

### Neutrals (50 → 950)

| Token                 | Value     | Common role                                                             |
| --------------------- | --------- | ----------------------------------------------------------------------- |
| `--color-neutral-50`  | `#FAFAFA` | `--fill-tertiary` — image placeholder, skeleton background              |
| `--color-neutral-100` | `#F5F5F5` | `--background-secondary`, `--surface-secondary`, tertiary neutral badge |
| `--color-neutral-200` | `#EBEBEB` | `--button-disabled`                                                     |
| `--color-neutral-300` | `#D4D4D4` | `--fill-disabled`                                                       |
| `--color-neutral-900` | `#222222` | `--brand-secondary`, `--surface-inverse`, `--fill-inverse`              |
| `--color-neutral-950` | `#0A0A0A` | reserved for darkest accents                                            |

### Black / White alpha (the chrome system)

| Token                | Value              | Role                                                                              |
| -------------------- | ------------------ | --------------------------------------------------------------------------------- |
| `--color-black-100`  | `rgba(0,0,0,0.04)` | `--divider-default`                                                                |
| `--color-black-200`  | `rgba(0,0,0,0.08)` | `--border-default`                                                                 |
| `--color-black-400`  | `rgba(0,0,0,0.29)` | `--text-disabled`, `--divider-subtle`                                             |
| `--color-black-600`  | `rgba(0,0,0,0.55)` | `--text-secondary`                                                                |
| `--color-black-700`  | `rgba(0,0,0,0.68)` | `--overlay-scrim` _(modal backdrop — the only gradient-adjacent surface allowed)_ |
| `--color-black-900`  | `rgba(0,0,0,0.87)` | `--text-primary`, `--border-focus`, `--divider-emphasis`, `--button-primary`      |
| `--color-black-1000` | `#000000`          | `--button-primary-active` (pressed state of dark button)                          |

### Status semantics (single-value anchors)

| Concept     | Token                                               | Value                             | Where used                                                                                    |
| ----------- | --------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------- |
| Success     | `--color-emerald-500` / `-600` / `-700`             | `#3DC24F` / `#33A33D` / `#27812B` | `--fill-success-primary` (.500) / `--badge-bg-primary-green` (.700) / `--text-success` (.700) |
| Warning     | `--color-yellow-500` / `--color-amber-600` / `-700` | `#FABD05` / `#D26204` / `#9E4303` | `--fill-warning-primary` / secondary foreground (.700)   |
| Info        | `--color-blue-500` / `-600`                         | `#3383FF` / `#0066EB`             | `--text-info`, `--fill-info-primary` / `--badge-bg-primary-blue`                              |
| Highlight   | `--color-yellow-500`                                | `#FABD05`                         | `--fill-highlight` — marketing recommendation banner                                          |
| Rating star | `--text-emphasis`                                   | `#E00000`                         | ProductCard rating star follows the current Figma desktop component.                          |

### Badge palette (6 colors — separate from status and keyboard focus semantics)

| Color   | Primary BG token                                  | Secondary BG token                        | Foreground (on secondary)                 |
| ------- | ------------------------------------------------- | ----------------------------------------- | ----------------------------------------- |
| Red     | `--badge-bg-primary-red` (`#E00000`)              | `--badge-bg-secondary-red` (`#FBF1EF`)    | `--badge-fg-secondary-red` (`#9B000D`)    |
| Blue    | `--badge-bg-primary-blue` (`#0066EB`)             | `--badge-bg-secondary-blue` (`#F0F3FA`)   | `--badge-fg-secondary-blue` (`#005CC2`)   |
| Green   | `--badge-bg-primary-green` (`#27812B`)            | `--badge-bg-secondary-green` (`#ECF9F0`)  | `--badge-fg-secondary-green` (`#27812B`)  |
| Purple  | `--badge-bg-primary-purple` (`#6C30F7`)           | `--badge-bg-secondary-purple` (`#F7F0FF`) | `--badge-fg-secondary-purple` (`#531EE3`) |
| Yellow  | Not supported; resolves to secondary           | `--badge-bg-secondary-yellow` (`#FEF7E6`) | `--badge-fg-secondary-yellow` (`#9E4303`) |
| Neutral | `--badge-bg-primary-neutral` (`rgba(0,0,0,0.87)`) | `--badge-bg-tertiary-neutral` (`#F5F5F5`) | `--badge-fg-default` (`rgba(0,0,0,0.87)`) |

---

## Tokens — Typography

<!-- rule-id: numerals-font -->
<!-- rule-id: type-hierarchy -->

> **Rules governing this section** — `numerals-font` (all digits in GT Walsheim, even inside CN strings), `type-hierarchy` (max 4 type levels per page). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

### Families

For standard UI text, choose the Chinese font by **delivery surface**.

- **Figma** uses Noto Sans SC for Simplified Chinese, including imported pages and remote generation. Use GT Walsheim for Latin text, digits and prices, even within a Chinese string. Resolve the YAMI text style and language variables, load the exact available weights and check each styled range. For example, in “自提邮编 ZIP Code 10001”, only “自提邮编” uses Noto Sans SC.
- **Product UI** uses PingFang SC on iOS and macOS, the system Chinese font on Android and the existing platform stack on the Web. Keep GT Walsheim first for Latin and numbers. Keep the native fallbacks below and avoid downloading a Chinese body font.
- **Handoff** compares the same mixed and long strings at the target and narrow widths. Check wrapping, truncation, line height, control height and overflow in Figma and the rendered product. Report unavailable fonts and untested surfaces. Preserve the explicit editorial serif styles.

| Token                   | Value                          | Use                                                                    |
| ----------------------- | ------------------------------ | ---------------------------------------------------------------------- |
| `--font-family-ios`     | `GT Walsheim` → `PingFang SC` → `Microsoft YaHei` → `system-ui` → `sans-serif` | Brand Latin, numerals, prices, and CN fallback for iOS / web surfaces. |
| `--font-family-android` | `GT Walsheim` → `PingFang SC` → `Microsoft YaHei` → `system-ui` → `sans-serif` | Shared native fallback stack; legacy platform name.                                   |
| `--font-family-win`     | `GT Walsheim` → `PingFang SC` → `Microsoft YaHei` → `system-ui` → `sans-serif` | Shared native fallback stack; legacy platform name.                                   |
| `--font-family-ko`      | `GT Walsheim` → `Apple SD Gothic Neo` → `Malgun Gothic` → `Noto Sans CJK KR` → `Noto Sans KR` → `system-ui` → `sans-serif` | Native Korean stack, selected by inherited `lang="ko"` on all three legacy platform tokens. |
| `--font-family-serif`   | `Source Serif 4 Variable` + `Noto Serif SC` | Approved editorial display and heading variants only; Latin uses optical sizing; never body or functional text. |

### Weights

| Token                     | Value | Use                                            |
| ------------------------- | ----- | ---------------------------------------------- |
| `--font-weight-normal`    | `400` | Body, captions, default reading.               |
| `--font-weight-emphasize` | EN `500` / CN and KO `600` | Headings, prices, short titles, button labels; resolved from inherited `lang`. |
| `--font-weight-semibold` | `600` | Explicit serif heading weight; independent of language. |

Use `--font-weight-emphasize` for all ordinary emphasis, including `strong` and
`b`. The generated token CSS matches inherited `lang="zh"` (including `zh-CN`)
and `lang="en"` (including `en-US`), plus `lang="ko"` (including `ko-KR`), on both desktop and mobile. Nested language
changes reset the token. Callers must declare the content language; mixed-language
emphasized elements need their own `lang` and must consume the emphasis token.
Regular text stays 400. Shared sans section headings use 20px/400 by default on
mobile; the 16px option uses the language-aware emphasis weight. Explicit serif
titles retain their existing weight.

Korean uses locally installed system fonts; no Korean webfont is downloaded.
Apple platforms prefer Apple SD Gothic Neo, Windows prefers Malgun Gothic, and
Android/other hosts use available Noto Korean fonts or their system sans-serif.
The CSS emphasis request is 600; hosts may match the available system weight, so
platform glyphs, stroke weight, and line breaks can differ. Sizes and line heights
keep the existing typography tokens. Within Korean content, explicit language
boundaries select the sans stack; explicit serif and monospace styles retain their own family. Existing English/Chinese host font overrides remain unchanged. Portal
content must declare its content language when the portal host differs.
App Download Korean headings and coupon labels prefer word boundaries; shared
ProductCard titles allow emergency wrapping within long words and retain their line clamp. Amounts remain
single-line under the owning component's layout rules, without global `keep-all`.

GT Walsheim Medium covers CSS weights 500–600 so Latin letters and numerals in a
Chinese or Korean emphasis run still render the approved Medium glyphs. A separately tagged
English run computes to 500; Chinese and Korean compute to 600. Do not use 700 for ordinary
emphasis, or replace the literal serif token with the language-aware token.

### Type Scale (Desktop = Desktop-LG; separate authored modes)

| Role        | Size    | Line height | Token (size)              | Notes                                                                                         |
| ----------- | ------- | ----------- | ------------------------- | --------------------------------------------------------------------------------------------- |
| display-xl  | 32      | 40          | `--font-size-display-xl`  | Hero / first-screen marketing                                                                 |
| display-md  | 28      | 36          | `--font-size-display-md`  | `h1` baseline                                                                                 |
| display-sm  | 24      | 32          | `--font-size-display-sm`  | sub-hero                                                                                      |
| heading-4xl | 40      | 48          | `--font-size-heading-4xl` | Page main title                                                                               |
| heading-3xl | 32      | 40          | `--font-size-heading-3xl` | Page-level section title                                                                      |
| heading-2xl | 24      | 32          | `--font-size-heading-2xl` |                                                                                               |
| heading-xl  | 20      | 28          | `--font-size-heading-xl`  | `h2` baseline                                                                                 |
| heading-md  | 18      | 24          | `--font-size-heading-md`  | `h3` baseline                                                                                 |
| heading-sm  | 16      | 20          | `--font-size-heading-sm`  | `h4` baseline                                                                                 |
| heading-xs  | 14      | 20          | `--font-size-heading-xs`  | Compact heading / label emphasis                                                              |
| body-xl     | 16      | 20          | `--font-size-body-xl`     | Long-form reading, lg button label                                                            |
| body-md     | 14      | 20          | `--font-size-body-md`     | **Default body.** sm/md button label                                                          |
| caption-md  | 14      | 20          | `--font-size-caption-md`  | Rating row in ProductCard                                                                     |
| caption-sm  | 12      | 14          | `--font-size-caption-sm`  | ProductCard brand row, smallest legal text and helper labels                                  |
| app-tabbar-label | 10 | 14 | `--font-size-app-tabbar-label` | App bottom navigation labels and quantity badges only; Figma Cart Tabbar |
| link-xl     | 16      | 20          | `--font-size-link-xl`     | Large inline link                                                                              |
| link-md     | 14      | 20          | `--font-size-link-md`     | Inline link                                                                                   |
| link-sm     | 12      | 16          | `--font-size-link-sm`     | Compact link                                                                                  |
| price-md    | 24      | 32          | `--font-size-price-md`    | Primary price on PDP                                                                          |
| price-sm    | 18      | 24          | `--font-size-price-sm`    | Price in ProductCard                                                                          |
| strike-md   | 14      | 20          | `--font-size-strike-md`   | Original price (line-through)                                                                 |
| strike-sm   | 12      | 16          | `--font-size-strike-sm`   | Compact original price                                                                        |

`html, body` defaults: font-family `--font-family-ios`, color `--text-primary`, background `--background-primary`.

Desktop and Desktop-LG remain separate authored token modes, but every
`font-size` and `line-height` value is aligned between them. Components must not
swap typography roles in a `1440px` media query; when a component truly needs
another density, expose a semantic presentation variant or respond to its own
container instead of the global viewport.

### Letter spacing

| Token                     | Value  | Use                                                 |
| ------------------------- | ------ | --------------------------------------------------- |
| `--letter-spacing-normal` | `0`    | Default for body, captions, most headings.          |
| `--letter-spacing-tight`  | `-1px` | Large display sizes (`h1`-baseline uses `-0.01em`). |

---

## Tokens — Spacing & Layout

<!-- rule-id: no-custom-radii -->
<!-- rule-id: elevation-on-press -->
<!-- rule-id: no-opacity-disabled -->

> **Rules governing this section** — `no-custom-radii` (only the 6 semantic radius tokens; never raw `16px` or primitives like `--radius-xl`), `elevation-on-press` (hover/press changes color, never shadow), `no-opacity-disabled` (use `--button-disabled` + `--text-disabled`, never CSS `opacity`). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

### Spacing scale (base 8px)

| Token          | Value  | Common use                                                             |
| -------------- | ------ | ---------------------------------------------------------------------- |
| `--space-0`    | `0`    | Edge-aligned layouts                                                   |
| `--space-025`  | `2px`  | Icon-to-text micro gap                                                 |
| `--space-050`  | `4px`  | Tight inline gap, badge padding-inline in both sizes                    |
| `--space-100`  | `8px`  | Card padding sm, button label↔icon gap                           |
| `--space-150`  | `12px` | Form item gap, sm button padding-inline                                |
| `--space-200`  | `16px` | **Default content padding**, md button padding-inline, Card padding md |
| `--space-250`  | `20px` | Comfortable section gap, lg button padding-inline                      |
| `--space-300`  | `24px` | Card / module internal layering, Card padding lg                       |
| `--space-400`  | `32px` | Module-level gutter                                                    |
| `--space-500`  | `40px` | Section separation                                                     |
| `--space-600`  | `48px` | Large container breathing room                                         |
| `--space-800`  | `64px` | Page-level major rhythm                                                |
| `--space-1000` | `80px` | First-screen / hero anchor                                             |

### Radii — **only these 6 slots**

| Token                        | Value    | Use                                                           |
| ---------------------------- | -------- | ------------------------------------------------------------- |
| `--radius-tag-primary`       | `4px`    | Badges, tags, status chips, popup list rows                    |
| `--radius-component-default` | `8px`    | Inputs, selects, search bar, list popups                      |
| `--radius-button-emphasis`   | `8px`    | Emphasis CTA (Buy Now / Submit) — square-ish for high gravity |
| `--radius-surface-default`   | `12px`   | Cards, centered Dialogs, desktop Drawers, content popovers     |
| `--radius-surface-sheet`     | `16px`   | Mobile bottom Drawer: top corners only, bottom corners square |
| `--radius-button-primary`    | `9999px` | Primary / secondary / tertiary pill buttons                   |

> **Hard rule:** the 6 semantic slots above are the **only** sanctioned consumption surface. Never raw values like `8.5px` / `16px` / `50%`, and **never** primitive tokens like `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl` (they exist in tokens.css as building blocks for the semantic slots but components must reach for the semantic name).

### Depth — Figma elevation effects

The [Figma Elevation page](https://www.figma.com/design/6oOAy72DBff4P6NzJYc2hi/YAMI-UI-UX-Guidelines?node-id=2651-5692) defines five Effect Styles (source status: Draft, synced 2026-10-16). `tokens/semantic/elevation.tokens.json` preserves their names, composite shadow values and Figma style keys. Storybook → Foundations → Elevation previews the generated CSS tokens.

| Token | CSS shadow | Intended layer |
| --- | --- | --- |
| `--elevation-100-canvas` | `0px 1px 2px -1px rgba(0, 0, 0, 0.04)` | Canvas / card base; barely raised content |
| `--elevation-200-raised-surface` | `0px 2px 4px -2px rgba(0, 0, 0, 0.08)` | Raised independent surfaces |
| `--elevation-300-tooltip` | `0px 4px 8px -4px rgba(0, 0, 0, 0.12)` | Immediate feedback and lightweight floating information |
| `--elevation-400-menu-panel` | `0px 4px 12px -6px rgba(0, 0, 0, 0.16)` | Menus, dropdowns and action panels |
| `--elevation-500-modal-window` | `0px 8px 16px -8px rgba(0, 0, 0, 0.24)` | Highest interaction layer; requires an overlay |

These are static depth styles, not hover or press feedback. Existing component defaults remain unchanged; do not automatically add shadows to Card or migrate page styles when consuming this scale. Do not invent local elevation variables. The source provides no separate dark-mode effects, so these values are shared across themes. `component-add-to-cart-glass` is a separate business-component effect and is not part of this five-level scale.

### Breakpoints

| Token                      | Value    | Note                                                                   |
| -------------------------- | -------- | ---------------------------------------------------------------------- |
| `--breakpoints-mobile`     | `402px`  | iPhone SE width baseline                                               |
| `--breakpoints-tablet`     | `768px`  | Reserved — no current `@media` emissions                               |
| `--breakpoints-desktop`    | `1024px` | **Layout overrides apply.** Page margins jump to 48px.                 |
| `--breakpoints-desktop-lg` | `1440px` | Desktop-LG layout mode; typography remains aligned with Desktop.      |
| `--breakpoints-desktop-wide` | `1680px` | Wide desktop layout breakpoint; product rails show seven cards. Typography remains aligned with Desktop. |
| `--breakpoints-desktop-xl` | `1920px` | Extra-wide desktop layout breakpoint; product rails show eight cards. |

Storybook validates mobile layouts at 360px (supported floor), 375px (primary
design target), and 402px (supplemental Figma target). These are verification
viewports, not CSS `min-width` constraints.

### Layout

| Token                          | Mobile | ≥ 1024px | Use                                  |
| ------------------------------ | ------ | -------- | ------------------------------------ |
| `--layout-page-margin-default` | `16px` | `48px`   | Default page side margin             |
| `--layout-page-margin-card`    | `8px`  | `48px`   | Card-heavy listing (PLP) side margin |

---

## Tokens — Semantic Aliases

<!-- rule-id: border-strength -->
<!-- rule-id: focus-style -->

> **Rules governing this section** — `border-strength` (3 strengths only: default 8% / focus 87% / attention red), `focus-style` (2px blue `--focus-ring` outline at 2px offset, independent of state borders). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

The aliases below are the **only** identifiers a component should reference. If you find yourself reaching for a raw `--color-*-500` outside an alias definition, you're probably outside the system.

### Brand & text

| Alias                                              | → Raw token           | Use                                                        |
| -------------------------------------------------- | --------------------- | ---------------------------------------------------------- |
| `--brand-primary`                                  | `--color-brand-red`   | Brand mark, logo strokes. **No buttons.**                  |
| `--brand-secondary`                                | `--color-neutral-900` | Dark brand surfaces                                        |
| `--brand-tertiary`                                 | `--color-red-50`      | Cream-wash branded and promotional blocks                  |
| `--brand-inverse`                                  | `--color-white-1000`  | Brand mark on inverse-polarity surface (dark in Light)     |
| `--text-primary`                                   | `--color-black-900`   | Default reading text                                       |
| `--text-secondary`                                 | `--color-black-600`   | Captions, supporting copy                                  |
| `--text-disabled`                                  | `--color-black-400`   | Disabled labels — **never** opacity-faded text             |
| `--text-emphasis`                                  | `--color-red-500`     | Prices, urgency callouts, the single allowed red text role |
| `--text-success` / `-warning` / `-error` / `-info` | semantic ramps        | Status text only                                           |

### Surfaces

| Alias                    | →                     | Use                                                  |
| ------------------------ | --------------------- | ---------------------------------------------------- |
| `--background-primary`   | `--color-white-1000`  | Page canvas                                          |
| `--background-secondary` | `--color-neutral-100` | Sectional zone background                            |
| `--surface-primary`      | `--color-white-1000`  | Card, list, module                                   |
| `--surface-secondary`    | `--color-neutral-100` | Nested container surface, **interactive Card hover** |
| `--surface-inverse`      | `--color-neutral-900` | Dark card variant                                    |

### Fills

| Alias                                               | →                     | Use                                                                                               |
| --------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------- |
| `--fill-primary` / `-secondary` / `-tertiary`       | white → neutral-50    | Layered fill                                                                                      |
| `--fill-disabled`                                   | `--color-neutral-300` | Disabled control fill                                                                             |
| `--fill-skeleton`                                   | `--color-black-200`   | Loading placeholder shimmer base                                                                  |
| `--fill-success-primary`                            | `--color-emerald-500` | Success block                                                                                     |
| `--fill-error-primary` / `--fill-promotion-primary` | `--color-red-500`     | Error state / promo banner (note: **two semantic roles share one color** — context disambiguates) |
| `--fill-highlight`                                  | `--color-yellow-500`  | Marketing recommendation banner                                                                   |

### Borders & dividers — semantic colors

| Role      | Token                                    | Value              | Use                                          |
| --------- | ---------------------------------------- | ------------------ | -------------------------------------------- |
| Default border | `--border-default`                 | `rgba(0,0,0,0.08)` | Border structure                             |
| Default divider | `--divider-default`               | Theme-dependent | 1px ordinary content separator               |
| Subtle    | `--divider-subtle`                       | `rgba(0,0,0,0.29)` | Decorative low-weight separation             |
| State border | `--border-focus` | `rgba(0,0,0,0.87)` in Light; white in Dark | Existing component focus / selection borders; not the keyboard outline |
| Keyboard focus | `--focus-ring` / `--focus-ring-inverse` | Theme and surface dependent blue | 2px keyboard outline, normally at 2px offset |
| Attention | `--border-attention`                     | `--color-red-500`  | Error / risk border                          |
| Emphasis  | `--divider-emphasis`                     | `rgba(0,0,0,0.87)` | Major module separator                       |

The `Divider` component exposes only `default` and `emphasis`; `--divider-subtle`
remains available to existing compositions such as Header and Footer. Divider's
`inverse` boolean selects the opposite-polarity color token within either theme.

### Keyboard focus — separate from state borders

| Theme / background | Token | Color |
| --- | --- | --- |
| Light / default light | `--focus-ring` | `--color-blue-600` (`#0066EB`) |
| Light / inverse dark | `--focus-ring-inverse` | `--color-blue-400` (`#66A1FF`) |
| Dark / default dark | `--focus-ring` | `--color-blue-400` (`#66A1FF`) |
| Dark / inverse light | `--focus-ring-inverse` | `--color-blue-600` (`#0066EB`) |

Use these aliases for `:focus-visible` indicators, not permanent borders or selected states. Keep the existing `--border-focus` / `--border-focus-inverse` colors for component borders and selection. Inputs retain their existing state border and add a separate keyboard outline around the field. Normally use a 2px outline with 2px offset; Primary B Tabs outline their visible capsule with a 0px offset on horizontal tabs and a 2px offset otherwise; scrolling Tabs without segmented-track gutters use a 2px inset to avoid clipping, and existing inset indicators and composite panel offsets remain supported. Check at least 3:1 contrast against the adjacent background and avoid clipping the indicator. A fixed light/dark band must use the alias for its actual background polarity.

Focus geometry follows the visible control boundary and its corner radius, not an invisible hit-area extension. Reserve 4px gutters for an external 2px outline plus 2px gap; inside a scroll or crop boundary, use a 2px inset instead. Thumbnail focus stays 2px away from the existing state border using a border-aware inset. Keep text truncation on a label layer so it does not clip the interactive link's outline.

焦点框跟随可见控件的边界和圆角，不跟随透明扩展点击区域。外描边需要为 2px 描边加 2px 间距预留 4px 留白；滚动或裁切容器内可使用 2px 内偏移。图片缩略图按现有边框粗细计算内偏移，保持与状态边框 2px 间距。文字截断应放在标签层，避免一起裁掉链接的焦点框。

键盘焦点使用独立的蓝色 `--focus-ring` / `--focus-ring-inverse`，不替代常驻边框或选中状态。保留现有 `--border-focus` / `--border-focus-inverse`；输入框在原状态边框外另加键盘焦点轮廓。通常为 2px 描边、2px 偏移，既有内描边和组合面板偏移可保留。与相邻背景至少达到 3:1 对比度，并检查是否被容器裁切。固定明暗背景按实际极性选择颜色。

### Buttons

| Alias                       | →                               | State                                                          |
| --------------------------- | ------------------------------- | -------------------------------------------------------------- |
| `--button-emphasis`         | `--color-red-500`               | Default — CTAs                                                 |
| `--button-emphasis-active`  | `--color-red-600`               | Hover / pressed                                                |
| `--text-on-emphasis`        | `--color-white-1000`            | Label / icon on operational-red CTAs                           |
| `--button-primary`          | `--color-black-900`             | Dark default button                                            |
| `--button-primary-hover`    | `--color-neutral-800`           | Desktop hover                                                  |
| `--button-primary-active`   | `--color-black-1000`            | Pressed                                                        |
| `--button-secondary`        | `--color-black-100` (8% black)  | Soft secondary                                                 |
| `--button-secondary-active` | `--color-black-200` (17% black) | Hover / pressed                                                |
| `--button-tertiary`         | `--color-white-0`               | Transparent low-emphasis button                                 |
| `--button-tertiary-active`  | `--color-black-100`             | Subtle hover / pressed fill                                     |
| `--button-disabled`         | `--color-neutral-200`           | Disabled bg — **paired with `--text-disabled`, never opacity** |

### Overlays

| Alias               | →                               | Use                                                                     |
| ------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| `--overlay-default` | `--color-black-300` (17% black) | Light dimming, non-blocking                                             |
| `--overlay-scrim`   | `--color-black-700` (68% black) | Modal backdrop — **the one and only allowed gradient-adjacent surface** |

---

## Components

<!-- rule-id: emphasis-limit -->
<!-- rule-id: card-no-border -->
<!-- rule-id: tap-target -->


Web target sizing follows [WCAG 2.2 SC 2.5.8 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): a 24×24 CSS px target or an applicable spacing, equivalent-control, inline, user-agent-control or essential exception. For the spacing exception, 24px-diameter circles centered on undersized target bounding boxes must not intersect another target or another undersized target's circle. A 44×44 CSS px target is an enhanced [SC 2.5.5 (AAA)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) goal and a recommendation for frequent or important touch actions. It is not a global component height. Native pt/dp guidance must not be treated as Web CSS-pixel layout requirements.

Static checks cannot infer hit areas from a `size` prop. Runtime bounds below 24px request review of actual hit areas and exceptions; they are not a definitive WCAG failure. Bounds alone cannot verify circular geometry, pseudo-element hit areas, clipping, overlapping targets or all exceptions. Existing component-specific 44px hit-area enhancements may remain; they do not require every component to reserve 44px in layout.

> **Rules governing this section** — `emphasis-limit` (1 emphasis Button per screen), `card-no-border` (Cards default to no border), `tap-target` (Web 24×24 CSS px minimum or applicable exceptions; 44×44px recommended for important touch controls). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

YAMI's current inventory is generated in [`generated/catalog.json`](./generated/catalog.json). Full anatomy, props, and `tokenBindings` live in each component's `meta.json` and `usage.md` under `components/<name>/`. Below is the canonical at-a-glance map.

### Button — `components/Button/`

Button, Checkbox, Tabs, QuantitySelect, Coupon and ProductCard mouse-hover feedback requires a viewport of at least 1024px plus `(hover: hover) and (pointer: fine)`. Mobile layouts have no hover feedback even when previewed with a desktop mouse. Press/active, selection and keyboard focus remain available. / 移动端不显示鼠标悬停反馈，保留按下、选中和键盘焦点反馈。

Choose by behavior: actions use Button; navigation and direct file downloads use anchors with real `href`. ButtonLink shares the inline, full and icon forms. Button has no `href`, `as`, or `asChild` API. Links and buttons may share a layout; preserve labels, destinations, and actions when repairing presentation. See [Button usage](./components/Button/usage.md) for link forms and grouping. / 先判断行为：操作使用 Button，导航和文件直接下载使用链接；修正外观时保留业务含义，链接与按钮允许并列。

|                |                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------ |
| **Variants**   | `emphasis` · `primary` · `secondary` · `tertiary` · `destructive` (subtle red fill and red text for actions such as deleting data) |
| **Sizes**      | `sm` / `md` / `lg`: 32 / 40 / 48px. Full form at ≥1024px: 40 / 48 / 56px. |
| **States**     | default · hover · active · disabled · loading · focus-visible                                    |
| **Radius**     | `form=full` → `--radius-component-default` (8px). Inline and icon use `--radius-button-primary` for pill and circular shapes. |
| **Typography** | `--font-family-ios` + `--font-weight-emphasize` (EN 500 / CN and KO 600); sm/md `body-md`, lg `body-xl`; desktop (≥1024px) text-bearing lg uses `--font-size-button-lg-desktop` (18px), retaining 20px line-height. |
| **Tap target** | Web: compact SM/MD targets use pseudo-elements to reach ≥44px without reserving layout space. Avoid clipping or overlap. Web targets follow the 24px baseline and applicable exceptions. |
| **Rate limit** | **`emphasis` = 1 per screen.** No exceptions. (rule `emphasis-limit`)                            |
| **Disabled**   | `--button-disabled` bg + `--text-disabled` fg. **Never `opacity`.** (rule `no-opacity-disabled`) |
| **Focus**      | 2px `--focus-ring` outline, 2px offset. (rule `focus-style`)                                   |
| **Icon-only**  | Requires `aria-label`; dev-time console warning if missing.                                      |

### ButtonGroup — `components/ButtonGroup/`

Related actions composed from Button. Base UI's `useRender` renders the named group. The group provides an 8px gap (`--space-100`), without overriding child colors, sizes, states, or keyboard behavior.

- Default layout follows content width and wraps when space is limited.
- `full` gives direct child Buttons equal widths in one row, capped at 480px. Use Button `form="full"` for this layout.
- Prefer 2–3 short action labels with a consistent Button size. Long labels use Button's truncation; avoid overcrowding narrow containers.
- Require `aria-label`; Tab visits the buttons in DOM order. Loading and related disabled states remain caller-owned.
- Public contract: `ButtonGroup`, `ButtonGroupProps`; see `usage.md` and the Showcase, Playground, and Interaction stories.

### Breadcrumb — `components/Breadcrumb/`

Hierarchical navigation extracted from PDP, documentation and blog pages. / 从商品详情页、文档页和博客页面抽取的层级导航。

- Base UI's `useRender` renders the named `nav` with an ordered list and slash separators hidden from assistive technology. Native links retain browser behavior; `renderLink` lets applications retain framework navigation without a framework dependency in the component.
- `items` provide labels, optional URLs and an explicit `current` flag. Only the actual page receives `aria-current="page"`; a static parent category is not automatically current. Empty paths render nothing.
- `sm` preserves PDP caption-md typography; `md` preserves docsite body-md typography. Links are underlined on mouse hover by default; the docsite disables this with `underline={false}`. Long labels wrap. For a collapsed path, the host can replace intermediate levels with a static `BreadcrumbEllipsis` label.
- Preserve 24px PC links and 44px links below 1024px. A 4px root gutter with compensating outer margins keeps the existing page alignment and protects the 2px blue focus outline at a 2px offset. Use default/inverse semantic aliases.
- Pages own visibility: PDP and documentation hide mobile breadcrumbs; blog articles keep them visible. Labels, navigation names and usage guidance support Chinese and English. No independently verified Figma component mapping. See [usage](./components/Breadcrumb/usage.md).

### Pagination — `components/Pagination/`

PC-only numbered pagination, shown from 1024px and hidden below it. / 仅 PC 使用的数字分页，1024px 起显示，移动端隐藏。

- Base UI's `useRender` renders the navigation container.
- Controlled `page` / `pageCount`; use `onPageChange` for result updates or `getPageHref` for native links. The host owns data, routing, and result focus.
- Fixed first nine pages, one ellipsis and last page; up to ten pages render in full. No middle expansion. A collapsed current page has no visible current marker. / 固定前 9 页、省略号和末页，不展开中间段。
- 32px controls with 4px gaps; neutral current-page fill, `aria-current="page"` when visible, and a static ellipsis. Only numbered pages are interactive. Compact PC geometry does not claim native touch minimums.
- Default / inverse surfaces use the existing 2px blue focus aliases at 2px offset; a 4px gutter prevents clipping. Labels and usage guidance support Chinese and English.
- Extracted from SearchResultsPage; no independently verified Figma component mapping. See [usage](./components/Pagination/usage.md).

### TabBar — `components/TabBar/`

Shared App and H5 destination navigation. / App 和 H5 共用的底部导航。

- `items` supply labels, decorative icons, optional native links or action callbacks and optional quantity badges. Items without either destination or action are disabled; `value` identifies the current destination with `aria-current="page"`.
- Preserves the 49px bar, 48px targets, 24px icons, app-tabbar-label typography, semantic surfaces and count Badge. Counts above 99 display 99+ while accessible names retain the full quantity.
- Optional `centerImageSrc` replaces only the middle item's visuals in an odd set of at least three. Artwork fits within 46 × 46px. Until it loads successfully the original icon, label and badge remain visible.
- Host pages own routes, fixed positioning, breakpoint visibility and state updates. The component owns safe-area padding and blue keyboard focus; system chrome remains preview-owned.
- No independently verified Figma component mapping. See [usage](./components/TabBar/usage.md) and the Showcase, Playground and Interaction stories.

### Tabs — `components/Tabs/`

Base UI Tabs manages selection and keyboard focus. YAMI retains arrow-key activation by default and keeps inactive panels mounted. Use `activateOnFocus`, `loopFocus`, and `keepMounted` for explicit overrides. The list aliases `default` and `line` use Primary B and Primary A respectively.

|                         |                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| **Variants**            | `primary` · `secondary` · `tertiary`                                                                    |
| **Primary styles**      | `styleVariant="a"` underline tabs · `styleVariant="b"` segmented tabs                                   |
| **Surfaces**            | default · inverse                                                                                       |
| **States**              | active · inactive · disabled · focus-visible · skeleton                                                 |
| **Responsive behavior** | Filled Primary Style B and Tertiary selection surfaces are 32px below `1024px` and 36px from the shared Desktop breakpoint. Horizontal Secondary sizes to its labels with no default side padding. |
| **Typography**          | Primary Style A uses `body-xl` (16/20) on Mobile and WEB; compact tabs use `body-md` (14/20).           |
| **Geometry**            | Primary A: 56px horizontal / 44px vertical trigger; Primary B: 32px mobile / 36px desktop horizontal trigger with 2px track padding, 44px vertical trigger; Secondary: 40px trigger at every breakpoint. Vertical Primary A and Secondary use 4px item gaps. |
| **Tap target**          | Tertiary visual, layout, and hit-target heights match: 32px on Mobile/Tablet and 36px on Desktop. No invisible extension overlaps adjacent controls. |
| **Focus**               | 2px `--focus-ring` outline; inverse uses `--focus-ring-inverse`.                                    |
| **ARIA**                | Named `tablist` / `tab` / `tabpanel`; one roving Tab stop, arrow keys, Home/End, automatic/manual activation, controlled and uncontrolled state. Values preserve distinct IDs across languages. |

### Accordion — `components/Accordion/`

Inline disclosure extracted from ProductDetailPage's DetailDisclosure. / 从商品详情页现有 DetailDisclosure 抽取的内联折叠面板。

- Panels use shadcn/ui composition: `Accordion`, `AccordionItem`, `AccordionTrigger` and `AccordionContent`. The root uses Base UI's single expansion by default, `multiple` for simultaneous expansion, and `defaultValue` or controlled `value` / `onValueChange`.
- `AccordionTrigger` includes Base UI Header (h3) internally. `disabled` on the root disables the group; on an item it disables that item. Disabled triggers keep a transparent background and use `--text-disabled` for text and icons.
- Headings are 14px on Mobile and 16px from 1024px, with a 20px line height. The 16px plus/minus icon, minimum 44px Web trigger and adjacent-panel separators apply at all widths. Semantic text/divider/disabled tokens adapt to Light and Dark; keyboard focus uses a 2px `--focus-ring` outline at 2px offset. No height animation or hover treatment.
- A native button controls a labelled content region. Long labels wrap and collapsed content leaves the focus order. Set `keepMounted` on Accordion to retain child state when collapsed. Page-specific mobile Drawer behavior remains host-owned.
- Public exports: `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent` and their Props types. Experimental, without an independent Figma binding. See [usage](./components/Accordion/usage.md).

### Card — `components/Card/`

Static cards can compose CardHeader, CardTitle, CardDescription, CardAction, CardContent and CardFooter. Header, body and footer share the root inset.

Base UI's `useRender` preserves the polymorphic root. On a `div` Card, `size="sm"` selects the YAMI 8px inset unless `padding` is supplied.

Use Card for a discrete, self-contained content item (an order, product summary, or saved address), not ordinary page sections. Use headings, spacing, and layout containers for settings groups and page structure. Mixed actions belong inside a static Card; do not nest controls inside an anchor or button Card. / Card 用于订单、商品摘要、已保存地址等独立内容项；普通设置分组和页面结构使用标题、间距与布局容器。多个操作放在静态 Card 内，不嵌套在链接或按钮卡片中。

|                 |                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Padding**     | `none` 0, `sm` 8px, `md` (default) 16px, `lg` 24px on every device. The mobile homepage uses an 8px inset for the card surfaces of ProductList and BrandProductRail. Use `padding="sm"` for that density on a base Card. The component-local CSS property --card-spacing overrides the inset and section spacing together. See the [Card spacing example](./components/Card/usage.md#choosing-padding). |
| **Content and actions** | Leave 4px between a title and description. Use the card spacing (default 16px) after a header and before a footer. Place auxiliary actions at the trailing edge of the header and group card-level actions in the footer. Allow actions to wrap on narrow cards. |
| **Surface**     | `primary` · `secondary` · `inverse`                                                                                                                                |
| **Border**      | **none by default** (rule `card-no-border`). `bordered={true}` only for dense listing grids.                                                                       |
| **Radius**      | `--radius-surface-default` (12px). ProductCard owns its compact geometry via `--radius-component-default` (8px); no arbitrary numeric overrides. |
| **Interactive** | Inferred for `as="button"` or `as="a"` with `href`; minimum 32×32px target. Hover mixes 8% reading color into the selected surface; press mixes 16%. Preserves polarity and geometry; no shadow. Hover requires a fine pointer; reduced motion disables transitions. |
| **Focus**       | 2px `--focus-ring` outline with 2px offset, following the surrounding canvas theme rather than the card's own surface polarity. Focus remains available when `interactive={false}`. |
| **Overflow**    | Visible: preserve child focus outlines and extended hit areas. Crop media separately; give wide code/tables their own scroll region. / 保留子控件焦点框与扩展点击区域，媒体单独裁切，宽内容独立滚动。 |
| **Disabled**    | Native button `disabled` prevents activation and hover/press changes; preserve surface, use disabled text tokens, no opacity. |
| **Semantics**   | Static `div` has no group role or tab stop. Explicit `as="a"` + `href` for navigation; `as="button"` defaults to `type="button"` and supports native Enter/Space activation. Custom hosts own semantics. |

### Badge — `components/Badge/`

|                |                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------ |
| **Colors**     | `red` · `blue` · `green` · `purple` · `yellow` · `neutral` (6 only — rule `semantic-color-only`) |
| **Emphasis**   | `primary` (solid) · `secondary` (tinted)                                                         |
| **Yellow**     | Always resolves to `secondary`, even when `primary` is requested; no solid style or primary token |
| **Size**       | Explicit `sm` (default, 20px) / `md` (24px); both are breakpoint-independent                    |
| **Padding**    | 4px inline at every size and breakpoint; flag artwork stays flush-left with 4px right padding    |
| **Red usage**  | `color="red"` is **promotion / urgency / sale only** (rule `red-usage`). Never decorative.       |
| **Radius**     | `--radius-tag-primary` (4px)                                                                     |
| **Typography** | `--font-family-ios` + weight 400; `sm` uses `12/16`, `md` uses `14/20`                           |
| **Foreground** | Primary uses theme-aware foregrounds (white in Light; green uses emerald.700 for AA contrast); `tone="dark"` uses white on 68% black   |
| **Constraint** | ProductCard renders **max 2** badges; extras truncate silently.                                  |

### Tag — `components/Tag/`

Base UI's `useRender` renders the static label and supports an equivalent text element via `render`.

Static full-pill label for short descriptive keywords. Its three independent color axes are placement `context` (`content` or `overlay`), surface `mode` (`light` or `dark`), and container `variant` (`filled` or `outline`). Tags are 32px on mobile and 36px on PC, switching at 1024px. Text-only tags have 12px inline padding. Optional leading artwork follows Search geometry: a 2px leading inset, 4px label gap, an image slot 4px smaller than the Tag, and artwork 8px smaller. Filled uses transparent black at 4% with dark text in light mode and transparent white at 8% with light text in dark mode. Outline remains transparent with an 8% black stroke in light mode or 8% white stroke in dark mode. Tag is display-only and never substitutes for an interactive FilterChip.

### Avatar — `components/Avatar/`

Non-interactive circular image-only avatar, built on Base UI Avatar. Sizes are `sm` 32px, `md` 40px (default), and `lg` 48px on both mobile and desktop. Supply `alt` and an optional `src`; images use cover cropping. Omitting `src`, loading, or failed custom images display the built-in YAMI mascot avatar. The component only renders images, with `--surface-secondary` behind them. The root exposes one accessible name; use `alt=""` beside a visible name. This code-defined component has no verified Figma binding yet.

`AvatarGroup` places named avatars in an overlapping row. It uses an 8px overlap and a theme-aware surface outline to separate each face. Add `AvatarGroupCount` with the same size as the avatars to show additional members. The caller supplies the display value and can give it a localized accessible label.

Optional `membershipTier="ruby-0" | "ruby" | "silver" | "gold"` adds a 2px membership ring and an original MembershipIcon at the bottom-right. A 2px white separator sits between the ring and portrait in both themes; outer diameters stay unchanged and portrait diameters become 24/32/40px. The image clips separately so the icon remains visible; its backing content area is 12/16/20px for sm/md/lg and extends 2px beyond the avatar border edge using -4px right/bottom offsets. The icon has an opaque circular membership-colored pale backing (gray/red/blue/gold) that stays consistent in both themes, plus a 1px tier-colored border (outer diameter 14/18/22px); its artwork canvas is centered at 10/14/18px. The accessible name includes the tier once; the native `lang` prop selects an English suffix by default or Chinese for `zh` / `zh-CN`. Storybook follows the language toolbar unless overridden. Membership ring tokens `--membership-ring-ruby-0`, `--membership-ring-ruby`, `--membership-ring-silver`, and `--membership-ring-gold` preserve identity colors in both themes. Ruby's ring comes from the live YAMI account avatar; the other rings use original icon colors, pending verification of those live account states.

### MembershipIcon — `components/MembershipIcon/`

Static membership artwork verified against Figma node `5960:91035`. Exposes `tier="ruby-0" | "ruby" | "silver" | "gold"`, defaulting to `ruby-0`, plus an accessible `alt` override. Preserves a 24px canvas and each SVG's intrinsic dimensions and placement. Keep the original colors and gradients in both themes; these are membership identity assets. Use `alt=""` beside an equivalent tier label.

### MembershipBadge — `components/MembershipBadge/`

Static membership artwork verified against Figma node `1632:21283`. Exposes the same tiers and accessible `alt` contract as MembershipIcon. Preserves the original 56×20px SVG, including colors, gradients, and lettering in both themes. It does not alter generic Badge variants.

### Input — `components/Input/`

Base UI Input renders the native field. Both `onChange` and `onValueChange` are supported, and `aria-invalid` alone applies the YAMI error border.

Opt-in `action` composes a shared tertiary Button inside the field border, with underlined 14px action text and 14px value text. It preserves native form submission, disabled and error behavior. Ordinary inputs keep their current appearance; cart uses the option only on mobile. See [usage](./components/Input/usage.md).

`density="compact"` is a code-defined short-input variant: external label, one value row, 40px on PC and Mobile. Default uses an embedded label and is 56px on PC and Mobile. By explicit product request, clear uses a 24×24px hit area and 20px icon in both densities, centered inside the field without an invisible extension. This meets the Web target-size baseline; larger targets remain a touch recommendation. / 紧凑规格用于折扣码等短输入，标签外置；清空点击区域为 24×24px，图标 20px，保留独立键盘焦点。

|              |                                                                              |
| ------------ | ---------------------------------------------------------------------------- |
| **States**   | default · hover · focus · error · disabled                                   |
| **Radius**   | `--radius-component-default` (8px)                                           |
| **Border**   | `--border-default` → `--border-focus` (focus) → `--border-attention` (error) |
| **Focus**    | Tab/Shift+Tab adds a separate 2px blue `--focus-ring` outline at 2px offset. Pointer focus retains only the state border, including label/clear clicks; keyboard clearing preserves the ring on return focus.                                       |
| **Disabled** | `--fill-tertiary` bg, `--text-secondary` fg, not-allowed cursor; keep this appearance alongside error borders/messages. |

### FilterChip — `components/FilterChip/`

Interactive filter-pill family with filled and outlined treatments, selected state, optional icons, and single-, multiple-, or hierarchical selection. Groups retain native horizontal overflow on narrow surfaces and expose selection through accessible pressed-state controls.

Base UI Toggle handles pressed state. Use `pressed` or `defaultPressed` with `onPressedChange`, or keep the existing controlled `selected` and `onClick` pattern. Disabled chips use `--button-disabled` and `--text-disabled`.

### QuantitySelect — `components/QuantitySelect/`

Controlled cart quantity input with a 60×32px visible pill and a minimum 32px trigger target: accessible popup options 1–9 and an inline 10+ input that commits on blur or Enter. Non-digits are filtered; empty/zero becomes 1 and over-limit values are clamped with an accessible, centered 2.5-second toast that does not change row height. Escape preserves the last committed quantity. The host supplies a positive stock/purchase limit and owns asynchronous updates. Includes busy, disabled and error states with semantic tokens and bilingual labels. See [usage](./components/QuantitySelect/usage.md).

### Drawer — `components/Drawer/`

Contextual modal for coupons and unavailable items. Uses Base UI Drawer with modal focus and scroll locking. PC is flush right, 480px wide and full viewport height with square edge-attached corners; Mobile opens from the bottom at full height by default. Use size="half" for a 50% starting height that snaps to the available full height, leaving at least 48px above the panel. The handle supports dragging and keyboard arrows. Explicit swipeDirection selects any edge. Vertical panels support custom snap points. Nested drawers and non-modal panels are available for secondary tasks. The header and default scrolling body use the same padding on all four sides: 24px from 1024px wide and 16px below. Body text is 16px, with mobile bottom safe-area clearance. Header and optional footer stay outside the scrolling body. See [usage](./components/Drawer/usage.md).

### Coupon — `components/Coupon/`

Controlled coupon card with title, scope and optional localized validity text. Claim mode uses a top-right Button with available, claiming and claimed states managed by the host. Selection mode composes Checkbox with a circular marker, transparent ticket cutouts and a dashed divider. The host owns eligibility, selection limits and saving; the cart commits its zero-or-one selection only on Save and discards drafts on dismissal. See [usage](./components/Coupon/usage.md).

### Alert — `components/Alert/`

Persistent inline feedback with an optional icon, title, description and action. Destructive messages use semantic error text. [Usage](./components/Alert/usage.md).

### AlertDialog — `components/AlertDialog/`

Base UI modal confirmation with YAMI centered surface, semantic typography and Button actions. Compose AlertDialog / Trigger / Content / Header / Title / Description / Footer / Cancel / Action. Outside presses never dismiss; Escape and explicit actions close and restore focus. Place Cancel first for safe initial focus. Controlled open/onOpenChange supports host-owned async work; synchronous Action closes immediately. Destructive confirmation opts into one emphasis action. Content stays centered with 16px minimum side margins and a scrolling header/message for long content. From 1024px, PC uses a 480px maximum width, left-aligned 24px title, 16px description, 24px outer spacing, no corner close control and a right-aligned ButtonGroup with pill-shaped secondary Cancel and black primary confirmation. Mobile retains the 400px maximum width, centered title and equal-width md (40px) pill actions without extra hit-area extension or corner close. This does not replace the existing draft Dialog API.

### Dialog — `components/Dialog/`

Base UI modal for short forms, editing and general information on mobile and desktop. Use DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter and DialogClose for uncontrolled or controlled composition. DialogContent and DialogFooter accept independent showCloseButton settings. The shorthand open/title/onClose/footer API remains available. Default Close occupies a separate row above the title. In the default layout, leave 12px above the corner close icon, or 20px above the heading when the corner icon is hidden. Side insets are 24px from 1024px and 16px below. The header has 8px of bottom padding. The body has 8px of vertical padding. Footer actions have 16px above them. Bottom padding is 20px on desktop and 16px on mobile, with extra clearance for the safe area. The 24px Close icon aligns to the top and right header insets, with a 4px focus-ring radius and a centered 44px hit area. Headings are 24px on desktop and 20px on mobile. Footer has no divider; ButtonGroup actions use md pills, right-aligned on PC and equal-width on Mobile. Base UI manages focus trapping, Escape, outside dismissal, scroll locking and focus restoration. Popup is a portalled div rather than a native dialog; native showModal/close/method=dialog are not supported. New critical confirmations use AlertDialog. The legacy confirmation variant centers its title and uses explicit footer actions without a close button; the default variant keeps a close action. The legacy `role="alertdialog"` only changes semantics and still permits outside dismissal; use AlertDialog for new irreversible confirmations. Mobile keeps 16px side margins, content height is intrinsic up to the safe viewport limit, and overflowing body content scrolls between a fixed header and optional footer. Use `Drawer` for filters, details, child views, and long mobile content.

### Checkbox — `components/Checkbox/`

|                |                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **States**     | default · hover · selected · disabled-selected · disabled-unselected · focus-visible · indeterminate (code-only)               |
| **Geometry**   | 20×20px layout with a centered 18×18px visible square · 4px `--radius-tag-primary`                                                                  |
| **Color**      | Neutral selection: `--text-primary`, never brand or operational red.                                                           |
| **Disabled**   | `--fill-disabled`; never CSS opacity.                                                                                          |
| **Behavior**   | Base UI checkbox with controlled/uncontrolled state, hidden native form input, Space-key toggle, and ARIA checked/mixed state. |
| **Tap target** | All checkboxes use 32×32px from 1024px and 40×40px below. The focus outline follows the visible square.                                                |

### RadioGroup — `components/RadioGroup/`

|                |                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **States**     | default · hover · selected · disabled-selected · disabled-unselected · focus-visible                                              |
| **Geometry**   | 20px layout · centered 18px outer circle · selected: 2px stroke, 2px gap, 10px dot                                                                                |
| **Color**      | Neutral selection: `--text-primary`, never brand or operational red.                                                              |
| **Disabled**   | `--fill-disabled`; never CSS opacity.                                                                                             |
| **Behavior**   | Base UI radiogroup/radio composition with exclusive selection, roving focus, arrow-key navigation, and hidden native form inputs. |
| **Tap target** | 32×32px pointer target from 1024px, 40×40px below; focus outline follows the visible circle.                                                            |

### Divider — `components/Divider/`

|               |                                                                      |
| ------------- | -------------------------------------------------------------------- |
| **Strengths** | `default` · `emphasis`; colors use semantic divider tokens          |
| **Stroke**    | `default`: `--stroke-default` (1px); `emphasis`: `--stroke-thick` (2px) |
| **Polarity**  | Separate `inverse` boolean; opposite-polarity colors within Light or Dark |
| **Orientation** | Horizontal fills available width; vertical stretches in a flex / grid row with a 1em minimum height |
| **Semantics** | Base UI Separator renders a horizontal `<hr>` or a decorative vertical `<span aria-hidden="true">`. |

### AspectRatio — `components/AspectRatio/`

|                       |                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Purpose**           | Style-neutral layout primitive that preserves a caller-provided width-to-height ratio.                                       |
| **API**               | Required numeric `ratio`; `1` is square, `16 / 9` is landscape.                                                              |
| **Responsibility**    | Geometry only. Media semantics, cropping, loading states, backgrounds, radii, and overlays belong to the consumer.           |
| **ProductCard usage** | The image area composes `AspectRatio ratio={1}` while retaining ProductCard-specific image, placeholder, and Badge behavior. |

### CollectionCard — `components/CollectionCard/`

A whole-card collection link with a 20px title and up to four product thumbnails on the secondary surface. The parent controls card width and section layout. [Usage](components/CollectionCard/usage.md).

### HorizontalScrollList — `components/HorizontalScrollList/`

Style-neutral finite horizontal list with native scrolling, hidden scrollbars, item snapping, keyboard focus, and a shared controller for YAMI rail navigation. Consumers own card anatomy and section presentation.

### ProductCard — `components/ProductCard/` _(composite: composes Card + AspectRatio + Badge + ProductCardAddButton)_

Canonical YAMI product tile. Anatomy (top → bottom):

| Slot            | Token / spec                                                                                                                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Media**       | Internal `ProductCardMedia`: `AspectRatio ratio={1}` with theme-aware neutral `--fill-tertiary` fallback. The media link shares the product `href` with the title link in every presentation. Up to 2 horizontal secondary `Badge`s at `--space-050`, restricted to Sale / Low Price / Discount / New / Hot / Exclusive / Choice; rich and minimal presentations overlay `ProductCardAddButton` bottom-right. |
| **Presentation** | `rich` is the compatibility default. `minimal` keeps image, price badge, and quick add. `compact` arranges a 118px image beside identity and pricing as a standalone horizontal product row, with quick add aligned to the right of price.                                                                                                 |
| **Brand row**   | Internal `ProductCardSummary`: `caption-sm` (12/14) at every viewport, GT Walsheim 400, `--text-primary`; when brand is present, its destination is required and includes a trailing arrow.                                                                                                  |
| **Title**       | Required product link sharing the media destination; `body-md`, target Chinese font (CN) / GT Walsheim (EN), 2-line ellipsis clamp, `--text-primary`                                                                                                                                                 |
| **Signals**     | Optional ranking Badge, rating + review count, and sold count. Rating star follows Figma `--text-emphasis`.                                                                                                                                                                                 |
| **Offer**       | Internal `ProductCardOffer`: `price-sm` current price; red only when discounted, `strike-sm` original price, unit/bundle price, campaign rows, and countdown.                                                                                                                               |
| **Add button**  | Dedicated public `ProductCardAddButton`; rich and minimal cards position it above the media link, while compact rows position it beside price. It remains independent from product navigation, stops propagation, and requires `aria-label`.                                                                                                                |
| **Type levels** | Exactly **4** — brand caption / title body / price / rating caption. Hits cap (rule `type-hierarchy`).                                                                                                                                                                                      |

### ProductList — `components/ProductList/` _(composite: composes ProductCard + Tabs + Button)_

Data-driven product collection for homepage, campaign, and discovery surfaces.

| Axis | Contract |
| --- | --- |
| **Layout** | `rail` and `waterfall` default to rich cards. `presentation` can override the shared ProductCard anatomy for composed patterns; one collection never mixes presentations. |
| **Responsive geometry** | Waterfall uses two columns on mobile. Rail cards are 152px mobile; PC shows 4 cards at 1024px and increases to 8 cards at 1920px. |
| **Rail** | Mobile uses native horizontal overflow and scroll snap. PC clips overflow and pages only through YAMI icon Buttons, which advance one visible page and disable at boundaries. Reduced motion uses immediate scrolling. |
| **Tabs** | Composes tertiary `Tabs`; only selection is reported. Filtering remains the caller's responsibility. |
| **Appearance** | `standard` uses the primary surface; `themed` requires a semantic banner; `atmospheric` uses decorative CSS artwork while retaining primary product-card surfaces. |
| **Loading** | Layout-specific skeleton geometry consumes `--fill-skeleton`. The section sets `aria-busy`; skeletons are `aria-hidden`; localized loading copy remains available to assistive technology. |
| **Structure** | The visible heading labels the section. Product containers use `list` / `listitem`; product navigation and quick add remain independent controls. |

### ThemeProductList — `components/ThemeProductList/`

Theme storytelling composition built on the standard product rail. It places an image-led content panel and description before the shared ProductCard collection while preserving ProductList paging, tokens, and accessibility contracts.

### ProductMediaGallery — `components/ProductMediaGallery/`

Accessible PDP gallery with one square viewing window, thumbnail selection, shared previous/next rail controls, an active-image counter, and responsive thumbnail placement. Only one product image is presented as active at a time.

### ProductReviewSection — `components/ProductReviewSection/`

Full PDP review composition with aggregate score, five-star distribution, filters, native sorting, review metadata, responsive review cards, and progressive disclosure. It uses YAMI Button and FilterChip primitives and semantic typography tokens.

### ReviewList — `components/ReviewList/`

Responsive curated-review rail that composes ReviewCard children with the shared section heading and horizontal-list behavior. Use it for compact recommendations or editorial review highlights, not as a substitute for the full PDP review section.

### Billboard — `components/Billboard/` _(composite)_

Display name: **Floating Bars / 活动快捷浮动栏**.

Full-bleed promotional band linking to one campaign.

| Axis | Contract |
| --- | --- |
| **Composition** | One link contains the campaign artwork. The optional mobile fallback shows the same offer as text. |
| **Geometry** | The band spans the page with 48px padding on all sides from 1024px (`--space-600`) and 16px below 1024px (`--space-200`). Artwork is centered with a 1440px maximum width and `--radius-surface-default` corners. |
| **Responsive behavior** | `image.mobile` swaps artwork below 1024px; use `mobileLabel` when its copy differs. Both artworks share the destination. Set `mobileTextFallback` to show `label` when that artwork is unavailable. Supply each image's intrinsic `width` and `height` to reserve space before it loads. |
| **Structure** | `label` names the region and the link. Use empty image `alt` when it would repeat the label. The mobile text fallback uses the label as visible copy. |

### BrandProductRail — `components/BrandProductRail/` _(composite: composes ProductList + ProductCard + Button)_

Brand-led commerce rail for homepage trend and discovery sections.

| Axis | Contract |
| --- | --- |
| **Composition** | Every brand panel is an existing themed `ProductList`; its three rows are existing `ProductCard`s with the `compact` presentation. |
| **Geometry** | Desktop uses 48px page padding, four equal campaign panels with 16px gaps, 160px brand banners, and 108px product media. |
| **Responsive behavior** | Desktop paging composes shared rail Buttons. Narrow layouts retain native horizontal overflow and scroll snap with one campaign panel emphasized at a time. |
| **Content** | Campaign and product data are consumer-provided. Landscape brand art remains semantic; brand text sits over a token-backed bottom scrim, and the optional partnership badge may be decorative or explicitly labelled. |
| **Structure** | The visible heading labels a list of brand campaigns. Each panel contains a labelled ProductList and independent campaign, product, quick-add, and view-all controls. |

### ThemeHero — `components/ThemeHero/` _(composite: composes Button)_

Full-width theme storytelling module for a curated landing page.

| Axis | Contract |
| --- | --- |
| **Composition** | Selectable heading and supporting copy sit beside optional campaign artwork. Omit `image` for a compact, single-column introduction on a theme-aware surface. |
| **Geometry** | Desktop is a flush 448px full-bleed band. Its centered 1440px two-column content container is flush vertically with 48px inline insets; the grid gap is excluded from each half-width track. |
| **Responsive behavior** | Below 1024px, copy and artwork stack in DOM order while keeping the foreground image's intrinsic ratio. |
| **Action** | One optional primary inverse Button follows the copy. The component does not introduce secondary actions or navigation chrome. |
| **Structure** | A section with an `h2`, selectable description, meaningful foreground image and optional native button. The blurred duplicate is decorative. |

### HeroBanner — `components/HeroBanner/` _(composite: composes Button)_

Responsive homepage campaign rail shared by PC and Mobile.

| Axis | Contract |
| --- | --- |
| **Responsive geometry** | Mobile uses fixed `320 × 360` cards with an 8px swipe gap and page margin. PC keeps the 8:9 ratio and fills two cards at 1024px, three at 1200px, and four from 1440px. |
| **Content** | `HeroBanner` delegates each item to one of four public cards: image only, image with text, image with text and products, or products only. Three thumbnails form a strip; four form a 2 × 2 grid. |
| **Campaign surface** | Image variants sample the artwork's bottom-edge dominant color and use it for the content surface and Figma-specified functional 24px fade. Caller-provided `backgroundColor` is the loading and cross-origin fallback. |
| **Paging** | Mobile uses native overflow and scroll snap. PC composes 36px YAMI icon Buttons, pages one visible group, reports progress, and disables controls at boundaries. |
| **Structure** | The region contains a semantic list of campaign links. Image-only cards use the image alt as the link name. Use empty alt when the visible title already describes the destination and the image adds no essential information. Products-only cards require visible campaign copy. |

### SectionBanner — `components/SectionBanner/` _(composite)_

Page-middle campaign module that composes SectionHeading above HeroBanner. The required h2 labels the banner region. Desktop uses 32px block padding and a 24px heading gap; mobile uses 16px for both. Only image-text-products and products-only cards are accepted. The heading supports start or center alignment. Desktop uses vertically centered side arrows without a bottom progress indicator; mobile retains swipe navigation.

### Header — `components/Header/`

Web storefront navigation with desktop and mobile layouts. `StickyStorefrontHeader` keeps search available while the document scrolls and compacts the default mobile header after scrolling. The candidate package exposes Header through its Beta component subpath.

| Axis | Contract |
| --- | --- |
| **Geometry** | One band, two rows, 130.6px: a 64px utility row (brand lockup · hall switcher · deliver-to · search · account · locale · cart) closed by a 1px rule, then a 63.6px category rail closed by a `--stroke-thick` `--divider-emphasis` rule. Page margin is `--space-600` on both rows; the PC brand lockup renders 48px tall at its intrinsic aspect ratio; the band caps at 1920px. |
| **Category entries** | Artwork, not icon components. Each entry renders `categories[].image` as a 24px `<img>` above a `caption-sm` label capped at 76px, so campaign teams reskin categories without a component release. Omitting the image yields the built-in grid glyph, reserved for the leading Categories entry. `startsGroup` opens the regional block with one 1px × 32px divider. |
| **Halls** | `All \| Beauty` switches the **storefront**, not the search query, so it sits in the brand group as an exclusive `radiogroup` and reports through `onHallChange`. **EN-only** — the CN storefront ships no hall switcher, and the lockup is separated from deliver-to by a rule instead. The two locales are separate CMS feeds, so their rails differ in count, labels, order, and some artwork. |
| **Promotion badges** | Optional per-category counts and promotion flags in `--text-emphasis`, stacked above the artwork and clipped to one line so a multi-badge entry cannot change the row height. This is the **only** red permitted in the chrome, and only for promotions (rule `red-usage`). |
| **Search** | Desktop uses a 40px pill with a 52 × 32 submit. Mobile `HeaderSearch` uses a 36px pill and 14px text. Home uses `emphasis` (default) with an outline and a 48 × 28 trailing button. New Shopper Reco uses `standard` with `--fill-secondary` and a 16px leading icon. Choose with `appearance` or `Header.mobileSearchAppearance`. Passing `openHref` or `Header.mobileSearchHref` makes the pill a link that shows the current value or placeholder and navigates on activation. |
| **Rail paging** | 36px controls overlaid on the rail edges, ringed with `--border-default` rather than a shadow (rule `elevation-on-press`). They page one viewport minus a single anchor entry and **unmount** at the boundaries, matching production's `display: none`, so no dead control sits in the chrome. |
| **Structure** | `banner` landmark containing a `search` landmark and a `nav` region wrapping a list of category links. The account control shows its label visibly; the cart is icon-only and folds its item count into `aria-label`, since the chrome renders no visible count. |

### ActivityPageHeader — `components/ActivityPageHeader/`

Compact mobile navigation for campaign and editorial landing pages. It combines the approved YAMI lockup, visible page title, and independent search and cart actions without reusing the PC-only global Header geometry.

### Footer — `components/Footer/`

PC global site footer. **PC only** — the mobile footer stacks differently and is a separate component, not yet shipped. Geometry and token bindings are reconciled against the production storefront footer; sanctioned-value substitutions are tabled in the component's `usage.md`.

| Axis | Contract |
| --- | --- |
| **Geometry** | Three bands inside one `contentinfo` landmark. The masthead is a fixed **50/50** grid parted by a full-height `--stroke-default` `--divider-subtle` rule: link columns on `--surface-secondary` (padded `--space-050` / `--space-600` / `--space-600`) against the newsletter and app bands on `--surface-primary` (each padded `--space-400` block, `--space-600` inline-start). The closing bar is `--surface-inverse` at `--space-600`. The landmark caps at 1920px. |
| **Link columns** | Production packs five titled groups into three visual columns, so a column owns an **ordered list of groups** rather than one. Columns are **equal-width with no gap** — a 214px column on a 214/215px pitch at 1480px — so the pitch holds at every width instead of drifting with label length. Group titles are real `h3`s, making the footer navigable by heading. Stacked groups are parted by `--space-400`. |
| **Destinations** | Every `href` is optional, matching Header: the footer is CMS-routed, so the DS hardcodes no destination and an entry without `href` renders as a plain unlinked label. An unconfigured footer therefore exposes no empty links. |
| **Optional bands** | `subscribe`, `socialLinks`, `appTitle`, and `appLinks` are each independently optional — a links-only footer is a supported configuration. The keep-in-touch band closes with a `--stroke-default` `--divider-subtle` rule only when it renders — the same weight and color as the masthead split, so the two never read as mismatched. |
| **Newsletter** | The only stateful slot in the landmark, and deliberately **validation-free**: it fires `onSubmit` and renders the caller's `error`, wiring `aria-invalid` and `aria-describedby` itself. Its 246 × 40 field uses `--radius-component-default`; field and submit share `link-md` so the pair cannot drift, and both center on the row. The submit is text-only in `--text-emphasis` and is the **only** red in the landmark (rule `red-usage`). |
| **App buttons** | 246 × 40 `--surface-inverse` pills exported standalone as `FooterAppButton`, so app-download modules outside the footer reuse the control without lifting the landmark. Badge artwork is a **caller-supplied** image slot — the Apple and Google marks are licensed and stay out of the DS bundle. |
| **Structure** | Social glyphs are decorative (empty alt) and their anchors name themselves; payment marks carry the scheme name as alt because no visible label repeats it. Legal entries may override their accessible name via `ariaLabel` where the visible label under-describes the target. Column links and social glyphs keep production's visual size and gain transparent 44px hit areas rather than growing their rows (a component-level touch enhancement; rule `tap-target` does not require 44px layout height). |

### UserReviews — `components/UserReviews/`

Homepage app download module with native App Store and Google Play links, a linked QR code, and ordered groups of user reviews. Review tiles compose Card and use the theme-aware surface, text, focus, and spacing tokens. Containers under 640px show a single ButtonLink for app downloads with 16px panel padding. See the [bilingual usage guide](./components/UserReviews/usage.md) for the public API and responsive behavior.

### ServiceCommitment — `components/ServiceCommitment/`

Bottom service commitments strip with localized copy, filled icons, and a top divider. The centered content area has an 80px minimum height. Below 928px of usable width in Chinese and 1120px in English, items wrap into centered rows with 16px between items and 8px between rows. See the [bilingual usage guide](./components/ServiceCommitment/usage.md).

### ShortcutRail — `components/ShortcutRail/` _(composite: composes Button)_

Responsive shortcut navigation for homepage and discovery surfaces.

| Axis | Contract |
| --- | --- |
| **Geometry** | Every entry keeps a 64px `--surface-secondary` icon circle and a 32px image slot. Labels use `caption-md` (14/20) on PC and `caption-sm` (12/14) below 1024px. Page padding follows `--layout-page-margin-default`. |
| **Surface** | `plain` spans the available width. `card` uses `--layout-page-margin-card`, `--radius-surface-default`, and `--surface-primary` with no border or shadow; Ecommerce Home uses the card surface while discovery pages may remain plain. |
| **Responsive behavior** | Mobile uses compact icon geometry with `caption-sm`; PC uses desktop geometry with `caption-md`. Touch and trackpad users retain native horizontal scrolling without progress chrome; desktop adds edge controls only when content overflows. |
| **Paging** | Each edge composes the shared YAMI `RailNavigationButton`. A functional `--surface-primary` to transparent mask sits behind the control so clipped content remains legible without adding a shadow. |
| **Structure** | A labelled `nav` contains a semantic list of destination links. Visible labels name the links; icon artwork is decorative and uses empty alt text. |

### SocialMediaGallery — `components/SocialMediaGallery/` _(composite: composes Button)_

Responsive image and video post discovery rail for homepage and editorial surfaces.

| Axis | Contract |
| --- | --- |
| **Composition** | The gallery delegates every entry to the exported `SocialVideoCard` child component. Image posts use `images` (falling back to `posterSrc`): one stays still, multiple cycle every five seconds while visible and reset to the first image offscreen; reduced motion keeps images still. Video posts use `videoSrc`. Both support text-only, single-product, and multi-product footers on PC and mobile. There is no built-in post viewer. |
| **PC geometry** | The section uses a 1px `--divider-default` top rule, 48px inline and 32px block padding, and one to six equal cards based on the available rail container width (2 at 376px, 3 at 572px, 4 at 768px, 5 at 1184px, 6 at 1344px). Each card crops a 9:16 source into a 3:4 media area and adds a 72px footer. |
| **Mobile geometry** | The section becomes a rounded surface. Cards are fixed at 240px in a native horizontal rail; media is 240 × 320 and the footer is 68px. |
| **Content** | Creator identity, optional platform icon, and captions are caller-provided. One product renders image plus copy, multiple products render image tiles and an optional more count, and omission renders the caption in a text-only footer. The more count refers to products, not images. |
| **Structure** | The visible heading labels a semantic list of article cards. All visible videos play concurrently, muted and looped; offscreen videos release their sources and restart when visible again. Video, product, view-all, and paging destinations remain independent controls; desktop paging composes shared rail Buttons. |

### TrendingSearches — `components/TrendingSearches/` _(composite: composes ProductCard + SectionHeading + RailNavigation)_

Ranked search terms with the results behind each one.

| Axis | Contract |
| --- | --- |
| **Composition** | One tree serves both breakpoints. Each term carries its search destination, a tagline, a mobile-only thumbnail, and the products it returns; the products render as `ProductCard`. |
| **PC geometry** | 48px inline and 32px block padding, 24px below the heading, then a keyword-card rail on BrandProductRail's per-view ladder — two cards at 1024, three from 1025, four from 1440, each rung filling the row exactly on a 16px gap. At 1920 that lands on the 444px card the frame was drawn at. |
| **Mobile geometry** | The section becomes one of the page's rounded white cards, on SocialMediaGallery's sequence: the card pads once at 8px and nothing inside pads again. Terms stack as 56px rows of a fixed 24px rank column, a 40px thumbnail tile and the term on a 1px divider. The tile composites like ProductCard's media — the fill behind, the shot multiplied onto it — so a catalogue photo's white ground takes the grey instead of covering it, each row taking 4px of its own inline padding; the open row adds a tinted tagline, a result rail that bleeds to the card's edges so a card can scroll flush, and a full-width 44px search CTA. |
| **Content** | Give each term three or more products. Desktop previews the leading two and mobile scrolls the set, so a term with exactly two leaves the mobile rail nothing to scroll. Taglines hold exactly two lines on desktop — reserved so every card's results start on the same line, clamped so a third line clips rather than pushing the products out; the mobile pill hugs its copy, having nothing beside it to align to. |
| **Structure** | Below 1024px each row is a button with `aria-expanded` and `aria-controls`; above it the rows are gone and each card carries a link instead. Each is `display: none` at the other breakpoint, so only one structure reaches the accessibility tree. Rank numbers are `aria-hidden` — list order already carries them. One term is open at a time on mobile; every card is open on desktop. |

---

### NavigationMenu — `components/NavigationMenu/`

Base UI site navigation with direct links and keyboard- or touch-operated disclosure panels. Uses semantic menu elevation, surface, text and focus tokens. [Usage](./components/NavigationMenu/usage.md).

### Progress — `components/Progress/`

Read-only task completion with optional label and localized value. A null value indicates unknown progress and respects reduced motion. The track and fill use YAMI neutral fill tokens. [Usage](./components/Progress/usage.md).

### Slider — `components/Slider/`

Select one value or multiple values along a scale using Base UI. Give each thumb a distinct name. Base UI owns range inputs, pointer dragging and keyboard navigation. See [usage](./components/Slider/usage.md).

### EmptyState — `components/EmptyState/`

Compose empty states with media, a heading, descriptive text and optional actions. The title is an h2. Controls provided by the host retain their native semantics. See [usage](./components/EmptyState/usage.md).

### Skeleton — `components/Skeleton/`

A decorative loading placeholder sized to the content it replaces. Decorative span hidden from assistive technology. The host loading region manages aria-busy. See [usage](./components/Skeleton/usage.md).

### Spinner — `components/Spinner/`

An indeterminate loading indicator that inherits its size and color. A named spinner exposes a status. Unnamed spinners are decorative beside an existing status or busy button. See [usage](./components/Spinner/usage.md).

### Switch — `components/Switch/`

YAMI switch with a 36×20px default track, a 28×16px small track and a 32px minimum control height. Supports controlled/uncontrolled state, read-only, disabled and native forms. Uses Base UI with existing YAMI semantic tokens. See [usage](./components/Switch/usage.md) for composition, state and accessibility.

### Combobox — `components/Combobox/`

Search and select one or more options with Base UI. Input and chip controls share 56px default and 40px compact minimum heights on PC and Mobile. Single-select embeds its label at default density and places it above the input at compact density. Both multi-select densities place the label above the control and grow as chips wrap. The field and popup use the default component radius. The popup uses menu elevation and each option uses the tag radius. See [usage](./components/Combobox/usage.md) for grouped options, chips and form submission.

### Select — `components/Select/`

YAMI single-value select with 56px embedded-label and 40px external-label trigger densities on PC and Mobile. Compose SelectTrigger, SelectValue, SelectContent and SelectItem for keyboard navigation, disabled options and native forms. Uses Base UI with existing YAMI semantic tokens. See [usage](./components/Select/usage.md) for composition, state and accessibility.

### Popover — `components/Popover/`

YAMI non-modal popover using the existing filter menu surface. Supports anchored positioning, collision handling, Escape dismissal and focus restoration. The caller chooses a Drawer on mobile. Uses Base UI with existing YAMI semantic tokens. See [usage](./components/Popover/usage.md) for composition, state and accessibility.

### Textarea — `components/Textarea/`

Native multiline control with Base UI Field integration. Uses the YAMI form background and semantic state borders, `--radius-component-default`, and a separate `--focus-ring` outline. Omitting rows enables content sizing in supporting browsers, with a three-row fallback. Explicit rows retain native sizing. See [usage](./components/Textarea/usage.md).

### Field — `components/Field/`

Choose one `density` for Input, Select and Combobox in the same form group, especially when they share a row. Use 56px with embedded labels or 40px with external labels on both PC and Mobile. Multi-select Combobox places its label above the control at both densities. Give each Field the same density so its control inherits the size. Supporting text and errors sit outside the control and can increase the overall Field height.

Use FieldSet and FieldLegend for named groups and FieldGroup for stacked or responsive columns. Field also supports horizontal and container-responsive label layouts, choice cards, separators, and external error lists. Base UI field composition connects a control to its label, description, and validation message. Parts use `--space-050` spacing, caption typography, and semantic text and error colors. See [usage](./components/Field/usage.md).

### DropdownMenu — `components/DropdownMenu/`

Base UI action menus support grouped commands, checkboxes, radio choices and submenus. Panels use YAMI surface, border and menu elevation tokens with 4px inner padding. [Usage](./components/DropdownMenu/usage.md).

### Toast — `components/Toast/`

Transient Base UI notifications with semantic status icons, undo actions and promise updates. Toaster supports six positions. By default notifications sit at the bottom right on desktop and bottom center below 1024px. [Usage](./components/Toast/usage.md).

### Tooltip — `components/Tooltip/`

Base UI hover and keyboard-focus hint with collision-aware placement and Escape dismissal. Uses YAMI inverse fill and text, caption typography, and a directional arrow facing the trigger. DismissibleTooltip initially opens a nonmodal hint with a close button. Both forms use `--radius-component-default` (8px), 6px vertical padding, and 8px horizontal padding. Keep essential information visible for touch users. See [usage](./components/Tooltip/usage.md).

## Motion System

Functional, not decorative. State feedback uses **color shift first** (the `-active` token); motion is secondary. Never block input. Always respect `prefers-reduced-motion`.

> **Note**: Motion values are inline **literal numbers**, not CSS variables. YAMI does not yet expose `--duration-*` / `--ease-*` tokens in [tokens.css](./tokens.css) — no `tokens/motion/` DTCG source. Promotion to real tokens is tracked in [decisions.md](./decisions.md).

**Tier summary** (full spec is in [`motion/patterns.md`](./motion/patterns.md), durations in [`motion/durations.md`](./motion/durations.md), easings in [`motion/easing.md`](./motion/easing.md)):

| Tier   | Value                       | Where                                         |
| ------ | --------------------------- | --------------------------------------------- |
| Fast   | `100ms` + default easing    | Button / Card hover & press (color flip only) |
| Base   | `150ms` + enter/exit easing | Modal / dropdown / toast in & out             |
| Slow   | `300ms` + default easing    | Page transition fade                          |
| Linear | `1000ms` / `1500ms` linear  | Spinner rotation, skeleton shimmer            |

**Hard motion rules**:

- Hover feedback must be declared inside `@media (hover: hover) and (pointer: fine)`, never inferred from viewport width. Touch devices keep `:active`, `:focus-visible`, and semantic selected/checked states without a sticky Hover state.
- Hover / press changes `background-color` only — no scale, no shadow, no rotation. ProductCard media is the sole scale exception: the image may zoom to `1.03` while its card geometry remains fixed. (per `elevation-on-press` rule.)
- We **do not animate** `height`, `width`, `flex-direction`, `border-width`, `font-size`, or grid reflow card positions. Let them snap.
- `prefers-reduced-motion: reduce` → all `transition-duration` / `animation-duration` go to `0ms`. Exception: essential loading spinners still rotate at reduced speed.

---

## Imagery

<!-- rule-id: no-emoji -->
<!-- rule-id: no-decorative-media -->

> **Rules governing this section** — `no-emoji` (no emoji in product UI; UGC excepted), `no-decorative-media` (no glassmorphism / hand-drawn / unregistered serif or decorative fonts / patterns / pastels / colored-left-border alerts; approved serif typography uses `--font-family-serif`). Full bilingual prose: [Hard Rules summary](#hard-rules-validator-linked).

- **Product photography** — naturalistic, warm, product-forward. Pure white or a neutral gray background; avoid branded pink behind catalog imagery.
- **No moody, no stylized, no hand-drawn.** Food photography that looks like a real product, not a magazine cover.
- **Missing image fallback** — `--fill-tertiary` neutral gray with a quiet, compact 8px-spaced diagonal SVG pattern; no icon, text, or spinner.
- **No decorative illustration** in the chrome. Empty states are short copy + a single product hint, not a mascot.

---

## Tone & Voice

Follow the requested locales or the existing page language. For a new page with no language brief, draft Simplified Chinese and English. In paired layouts, preserve the full conditions, costs and actions in each language. Use Title Case for English buttons and sentence case for prose and state headings. **No emoji in product UI** (UGC excepted).

Full specifications:

- [YAMI product copy standard (draft)](./content/product-copy.md) — App, H5 and PC
- [`content/voice.md`](./content/voice.md) — tone, personality, voice attributes
- [`content/bilingual.md`](./content/bilingual.md) — CN-EN parity rules, language fallback
- [`content/copy-patterns.md`](./content/copy-patterns.md) — labelled patterns (CTA, error, empty state, etc.)
- [`content/casing-numerals.md`](./content/casing-numerals.md) — title case rules, price / count formatting
- [`content/writing-standards.md`](./content/writing-standards.md) — house style guide

Copy library: [`copy/`](./copy/) (UI strings indexed by feature).

---

## Page Prototypes

Maintained page compositions and their interaction stories live in [`../prototypes/pages/`](../prototypes/pages/). Before creating a YAMI page, inspect the closest existing Ecommerce Home, Search Results, Product Detail, Topic Landing, or email composition and reuse its public components, fixture shapes, and page-width strategy. A page type without a maintained prototype is a system gap to flag rather than an invitation to invent a recipe path.

---

## Storybook and generated contracts

Storybook stories are the maintained visual and interaction reference. [`generated/catalog.json`](./generated/catalog.json) records the active component inventory, while [`generated/registry.json`](./generated/registry.json) and [`generated/registry-items/`](./generated/registry-items/) define installable source contracts. Browser verification remains necessary for layout, responsive, and computed-style behavior that static validators cannot observe.

---

## Hard Rules (validator-linked)

These rules are the canonical source-of-truth for this design system. Each `<!-- rule-id: X -->` marker above in its governing section is wired to [`principles/principles.ts`](./principles/principles.ts) and an AST validator at [`principles/validators/<rule-id>.ts`](./principles/validators/). CI's `pnpm check:principles-sync` enforces three-way consistency.

For the **why** behind each rule (trade-offs, history, edge cases), see [`decisions.md`](./decisions.md).

> **Versioning convention**: 15 rules are currently active. Rule additions and retirements—including the retired `no-gradient` rule—are recorded in [`decisions.md`](./decisions.md). Any rule added in a later release will be tagged inline as `(since v0.x.y)`.

<!-- rule-id: token-exists -->

| Rule                      | EN                                                                                                                                                                                        | 中文                                                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **`red-usage`**           | Two reds, never mixed. `--color-brand-red` is **Logo only**. `--color-red-500` is the **only** red allowed on buttons, badges, promo, and error.                                          | 双红互斥。`--color-brand-red` 只用于 Logo；`--color-red-500` 是唯一可出现在按钮、徽章、促销、错误状态上的红。                              |
| **`semantic-color-only`** | Blue / green / purple / yellow serve semantic status and the Badge palette; blue also identifies keyboard focus through `--focus-ring` / `--focus-ring-inverse`. No decorative use.                                           | 蓝/绿/紫/黄用于语义状态和徽章；蓝色还可通过 `--focus-ring` / `--focus-ring-inverse` 表达键盘焦点。禁止装饰用途。                                            |
| **`numerals-font`**       | Every digit renders in GT Walsheim, including inside mixed CN strings.                                                                                                                    | 所有数字一律 GT Walsheim——包括中文字符串中嵌入的数字与拉丁字符。                                                                           |
| **`type-hierarchy`**      | Max 4 type levels per page. If you need a 5th, the page has a hierarchy problem.                                                                                                          | 每页最多 4 个字号层级。若需要第 5 级，是页面层级有问题，不是字号问题。                                                                     |
| **`no-custom-radii`**     | Only the 6 semantic radius tokens, including mobile Drawer top corners at 16px. Never raw `8.5px` / `16px` / `50%`, never primitives like `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl`.                               | 仅 6 个语义圆角槽位，含移动端 Drawer 的 16px 顶部圆角。不得用 `8.5px` / `16px` / `50%` 等裸值，也不得用 `--radius-sm` / `-md` / `-lg` / `-xl` 这类原子 token。               |
| **`elevation-on-press`**  | Hover / press changes `background-color` (the `-active` token). **Never `box-shadow`.**                                                                                                   | 悬浮/按压用 `background-color`（`-active` token）变化反馈，**绝不**修改 `box-shadow`。                                                     |
| **`no-opacity-disabled`** | Disabled states use `--button-disabled` + `--text-disabled`. Never CSS `opacity`.                                                                                                         | 禁用态用 `--button-disabled` + `--text-disabled` 一对 token，不得用 CSS `opacity` 降透明度。                                               |
| **`focus-style`**         | 2px blue `--focus-ring` outline, normally 2px offset. Use `--focus-ring-inverse` on opposite-polarity backgrounds; keep component borders and selection separate.                                                                                                                                 | 2px 蓝色 `--focus-ring` 键盘外描边，通常偏移 2px；反色背景使用 `--focus-ring-inverse`。与组件边框和选中状态分开。                                                                         |
| **`border-strength`**     | Borders use 3 strengths only: default 8% black, focus 87% black, attention red.                                                                                                           | 边框只允许 3 档强度：默认 8% 黑、focus 87% 黑、attention 操作红。                                                                          |
| **`emphasis-limit`**      | 1 emphasis Button per screen. No exceptions.                                                                                                                                              | 每屏最多 1 个强调按钮。无例外。                                                                                                            |
| **`card-no-border`**      | Cards default to no border. Opt-in `bordered` only for dense listing grids.                                                                                                               | 卡片默认无边框。仅在密集列表网格中可显式 `bordered`。                                                                                      |
| **`tap-target`**          | Web: target size ≥24×24 CSS px, or meet a WCAG 2.2 SC 2.5.8 exception (including sufficient spacing). Prefer 44×44px for frequent or important touch controls; do not force layout size. Expanded targets must not overlap adjacent controls or be clipped.                                                                          | Web 点击目标至少 24×24 CSS px，或满足 WCAG 2.2 SC 2.5.8 的间距等例外。高频、重要触控操作建议 44×44px，不强制布局尺寸；扩展热区不得重叠或被裁切。                                                         |
| **`no-emoji`**            | No emoji in product UI (buttons, nav, status, empty states). UGC excepted.                                                                                                                | 产品 UI 内禁用 emoji（按钮、导航、状态、空态）。UGC 内容例外。                                                                             |
| **`no-decorative-media`** | No glassmorphism, hand-drawn illustration, unregistered serif/decorative fonts, patterns / noise / grain, pastel palettes, colored-left-border alert cards. Approved serif typography must use `--font-family-serif`. | 不用毛玻璃、手绘插画、未注册的衬线/装饰字体、纹理/噪点/颗粒、粉彩色板、左侧色条警示卡；批准的衬线样式必须使用 `--font-family-serif`。 |
| **`token-exists`**        | Every `var(--name)` reference must exist in `tokens.css`. AI generators commonly fabricate plausible-but-fake tokens; CI's `check:tokens-in-docs` catches this on the documentation side. | 每个 `var(--name)` 引用必须真实存在于 `tokens.css`。AI 常见错误是捏造看似合理的 token；CI 的 `check:tokens-in-docs` 在文档层拦截这类问题。 |

Decisions of note (selected):

- [`2026-04-red-scope`](./decisions.md) — Why two reds, not one.
- [`2026-09-gradients-permitted`](./decisions.md) — Why gradients are no longer a prohibited medium.
- [`2026-04-type-hierarchy-commerce-exception`](./decisions.md) — Why commerce templates (Cart / PDP) get a per-file pragma.
- [`2026-04-tap-target-self-contradiction`](./decisions.md) — Why the tap-target validator's warning text is itself unsatisfying.

### How to add a new rule

1. Add a new `<!-- rule-id: <kebab-name> -->` marker in the topic section it governs (Colors / Typography / etc.).
2. Add a row in this Hard Rules summary table (EN + 中文 prose).
3. Add corresponding entry to [`principles/principles.ts`](./principles/principles.ts).
4. Create AST validator at `principles/validators/<kebab-name>.ts`.
5. CI `pnpm check:principles-sync` will flag any 3-way inconsistency.

Design rule authoring is open to designers / PMs / brand owners — write natural Markdown. Engineers implement the validator after the rule is stable.

### Author syntax for anti-pattern examples

CI's `check:tokens-in-docs` scans every `var(--x)` / inline-backtick `--x` reference in this file (and `DESIGN.compact.md` / `content/**/*.md`) against the real token set in `tokens.css`. When you need to **show** a fake / wrong token name in a doc (to teach what _not_ to do), use one of these three escape hatches — otherwise CI will fail.

1. **Block wrapper** (preferred for multi-line examples). Surround the bad code with HTML comment markers:
   - Opening: `<!-- anti-pattern -->`
   - Closing: `<!-- /anti-pattern -->`
   - Inside the wrapper you can put any number of lines, including fenced code blocks. Validator erases everything between the markers (newlines preserved for line accuracy).

2. **Inline wrapper** (single occurrence in prose). Place the open + close markers on the same line, around the bad token: `... use --your-token, not --fake-token ...`. Same `<!-- anti-pattern -->` / `<!-- /anti-pattern -->` syntax works inline.

3. **`✗` line prefix** (single-line bullet examples). Start the line with `✗` or `❌` and the whole line is skipped from token scanning. Useful for short one-line examples in lists.

Placeholder names (`--x`, `--name`, `--your-token`, `--foo`, etc.) in the PLACEHOLDERS set inside `principles/check-tokens-in-docs.ts` are always skipped — extend that set if a new pedagogical placeholder becomes common.

---

## Known AI Failure Gallery

Observed failures from real `validateDesign` runs + audit findings in [`decisions.md`](./decisions.md). Each entry: the failure, why AI does it, the fix. Use these as prompt-injection material when briefing a new agent.

### F1. Fabricated size token in a real scale family

<!-- anti-pattern -->

**What AI wrote**: `font-size: var(--font-size-heading-lg);`
**Why**: The scale has `-sm` / `-md` / `-xl` / `-2xl` etc.; the agent extrapolates a "missing" `-lg` step.
<!-- /anti-pattern -->

**Why it's wrong**: The `-lg` step doesn't exist in `tokens.css`. YAMI's heading scale is `-sm` (16) / `-md` (18) / `-xl` (20) / `-2xl` (24) / `-3xl` (32) / `-4xl` (40) — no `-lg` step.
**Fix**: `font-size: var(--font-size-heading-xl);` (inspect `generated/tokens.css` to enumerate the real scale).
**Catch**: `pnpm check:tokens-in-docs` on docs; `principles/validators/token-exists.ts` on code.

### F2. CSS `opacity` for disabled state

<!-- anti-pattern -->

**What AI wrote**:

```css
.button[disabled] {
  opacity: 0.5;
}
```

<!-- /anti-pattern -->

**Why**: It's the "intuitive" web default since 1995. Most frameworks demo it this way.
**Why it's wrong**: `opacity` produces a low-contrast result that fails WCAG AA on real backgrounds; it also dims everything uniformly (icon, label, background) which destroys the semantic "this is unavailable" signal. (rule `no-opacity-disabled`)
**Fix**: `background: var(--button-disabled); color: var(--text-disabled);` — semantic tokens with calibrated contrast.

### F3. Box-shadow growth on hover

<!-- anti-pattern -->

**What AI wrote**:

```css
.card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}
```

<!-- /anti-pattern -->

**Why**: Material Design grammar; "elevation increase signals interactivity".
**Why it's wrong**: Figma elevation effects express static depth, not interaction feedback. Hover changes `background-color`, never shadow (rule `elevation-on-press`).
**Fix**: `background: var(--surface-secondary);` on hover. Keep Card shadow-free.

### F4. Hardcoded focus ring

<!-- anti-pattern -->

**What AI wrote**: `outline: 2px solid #0066ff;` for focus.
<!-- /anti-pattern -->

**Why**: Copied browser defaults or an isolated component color without semantic tokens.
**Why it's wrong**: Hardcoding bypasses theme and surface adaptation. Keyboard focus uses a dedicated blue `--focus-ring` or `--focus-ring-inverse` outline; `--border-focus` remains a separate component state border.
**Fix**: `outline: 2px solid var(--focus-ring); outline-offset: 2px;`

### F5. Emoji in commerce UI

<!-- anti-pattern -->

**What AI wrote**: `<button>🛒 Add to Cart</button>` or 🎉 in a success toast.
<!-- /anti-pattern -->

**Why**: Modern UI vibes; emoji are seen as "friendly" in many design systems.
**Why it's wrong**: YAMI's positioning is "calm, disciplined, content-forward" — emoji clash with the brand's restraint discipline (rule `no-emoji`). The cart icon should be a proper SVG from `assets/icons/`, rendered consistently across platforms (emoji render differently iOS vs Android vs Windows).
**Fix**: SVG icon component, or remove and rely on label-only.

> **How to extend this gallery**: when `validateDesign` catches a recurring violation pattern in production, capture: (a) the exact code AI produced, (b) one-sentence "why" for AI's mistake, (c) the rule violated, (d) the canonical fix. Append as a new F# entry. A future `pnpm gen:failure-gallery` script will aggregate from `principles/runtime/` logs.

---

## Agent Prompt Guide

### Quick color reference

```
Page background:    #FFFFFF                (--background-primary)
Card surface:       #FFFFFF                (--surface-primary)
Primary text:       rgba(0,0,0,0.87)       (--text-primary)
Secondary text:     rgba(0,0,0,0.55)       (--text-secondary)
Disabled text:      rgba(0,0,0,0.29)       (--text-disabled)
Emphasis text:      #E00000                (--text-emphasis)         ← prices, urgency
Hairline border:    rgba(0,0,0,0.08)       (--border-default)
Focus ring:         #0066EB / #66A1FF      (--focus-ring)            ← theme-dependent blue, 2px, 2px offset
Brand cream wash:   #FBF1EF                (--brand-tertiary)
Logo red:           #FF0000                (--color-brand-red)        ← Logo ONLY
CTA / promo red:    #E00000                (--button-emphasis)        ← Buy Now / sale
Rating star:        #FA8005                (--color-amber-500)
```

### Example component prompts

**Hero section (Home / Category landing)**

> Full-width band, background `--background-primary` (`#FFFFFF`). Centered eyebrow caption in GT Walsheim 500, `--text-secondary`. Display-xl headline in the target Chinese font for CN / GT Walsheim for EN, `--text-primary`. Single emphasis CTA below at 48px height, fill `--button-emphasis`, text `--text-on-emphasis`, radius `--radius-button-emphasis`. **Exactly one CTA.**

**Product card (PLP grid)**

> 8px component radius on `--surface-primary`, **no border**, no shadow. Image area uses theme-aware neutral `--fill-tertiary` when missing. Top-left badges are horizontal at `--space-050`, max 2. Title clamps to 2 lines. Price uses `--text-emphasis` only when discounted. Rating star follows `--text-emphasis`. `ProductCardAddButton` overlays bottom-right with `aria-label="Add to cart"`.

**Promo banner (limited-time sale)**

> Full-width, background `--fill-promotion-secondary` (`#FBF1EF`). Heading in GT Walsheim 500 `--font-size-heading-xl`, text `--text-emphasis` (red). Body in target Chinese font 400 `--font-size-body-md` `--text-primary`. Countdown digits in GT Walsheim 500 `--font-size-price-md` `--text-emphasis`. **No decorative pattern.** CTA: emphasis button.

**Form field (with error)**

> Input height `--space-500` (40px), radius `--radius-component-default` (8px), border `--border-default`. Focus: outline 2px `--focus-ring`, offset 2px. Error: border `--border-attention` (`#E00000`), helper text in `--text-error`. **Never use placeholder text in lieu of a label.** Keep the target at least 24×24 CSS px or meet an applicable exception; prefer 44×44px for important touch actions without forcing layout height.

**Modal**

> Backdrop: `--overlay-scrim` (`rgba(0,0,0,0.68)`) full-screen. Modal surface: `--surface-primary`, radius `--radius-surface-default` (12px), padding `--space-300`. Header: heading-md, `--text-primary`. Body: body-md. Footer: action row right-aligned, secondary button + emphasis button (≤ 1 emphasis).

### Anti-patterns AI agents repeatedly produce — refuse these

<!-- anti-pattern -->

| EN — refuse this                                         | 中文 — 拒绝输出               | Violates              |
| -------------------------------------------------------- | ----------------------------- | --------------------- |
| `opacity: 0.5` on a disabled button                      | 用 `opacity` 让禁用按钮变透明 | `no-opacity-disabled` |
| A second emphasis button on the same screen              | 同一屏 2 个强调按钮           | `emphasis-limit`      |
| `box-shadow: 0 8px 24px rgba(0,0,0,0.2)` on `:hover`     | 悬浮时放大 `box-shadow`       | `elevation-on-press`  |
| `outline: 2px solid #0066ff` for focus                   | 硬编码颜色，未使用焦点 token     | `focus-style`         |
| 🛒 emoji on Add-to-Cart                                  | 按钮里加 emoji（🛒/❤️）       | `no-emoji`            |
| `var(--font-size-heading-lg)` (doesn't exist; use `-xl`) | 捏造形似真但不存在的 token    | `token-exists`        |

<!-- /anti-pattern -->

### When in doubt

1. **Reach for an alias, not a raw token.** Use `--text-primary`, not `--color-black-900`.
2. **No new colors. No new radii.** If you need one, it's a system gap — flag it, don't invent it.
3. **One red rule** — if it's not Logo, it's `--color-red-500`.
4. **One emphasis CTA per screen** — if you want two, restructure the page.

---

## Quick Start

### CSS Custom Properties

```css
:root {
  /* === Brand anchors === */
  --color-brand-red: #ff0000; /* Logo ONLY */
  --color-red-500: #e00000; /* CTA / promo / error */
  --color-red-600: #c40009; /* CTA pressed */
  --color-red-50: #fbf1ef; /* Cream wash */
  --color-white-1000: #ffffff;
  --color-black-900: rgba(0, 0, 0, 0.87);
  --color-black-600: rgba(0, 0, 0, 0.55);
  --color-black-400: rgba(0, 0, 0, 0.29);
  --color-black-200: rgba(0, 0, 0, 0.08);
  --color-black-700: rgba(0, 0, 0, 0.68);

  /* === Neutral ramp === */
  --color-neutral-50: #fafafa;
  --color-neutral-100: #f5f5f5;
  --color-neutral-200: #ebebeb;
  --color-neutral-900: #222222;

  /* === Status === */
  --color-amber-500: #fa8005;
  --color-emerald-500: #3dc24f;
  --color-yellow-500: #fabd05;
  --color-blue-400: #66a1ff;
  --color-blue-500: #3383ff;
  --color-blue-600: #0066eb;

  /* === Semantic aliases === */
  --brand-primary: var(--color-brand-red);
  --brand-tertiary: var(--color-red-50);
  --text-primary: var(--color-black-900);
  --text-secondary: var(--color-black-600);
  --text-disabled: var(--color-black-400);
  --text-emphasis: var(--color-red-500);
  --background-primary: var(--color-white-1000);
  --surface-primary: var(--color-white-1000);
  --surface-secondary: var(--color-neutral-100);
  --button-emphasis: var(--color-red-500);
  --button-emphasis-active: var(--color-red-600);
  --button-primary: var(--color-black-900);
  --button-disabled: var(--color-neutral-200);
  --border-default: var(--color-black-200);
  --border-focus: var(--color-black-900);
  --focus-ring: var(--color-blue-600);
  --focus-ring-inverse: var(--color-blue-400);
  --border-attention: var(--color-red-500);
  --overlay-scrim: var(--color-black-700);

  /* === Typography families === */
  --font-family-ios: "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-family-android: "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-family-win: "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-weight-normal: 400;
  --font-weight-emphasize: 500;

  /* === Type scale (mobile baseline) === */
  --font-size-display-xl: 32px;
  --font-size-display-md: 28px;
  --font-size-display-sm: 24px;
  --font-size-heading-4xl: 40px;
  --font-size-heading-3xl: 32px;
  --font-size-heading-xl: 20px;
  --font-size-heading-md: 18px;
  --font-size-heading-xs: 14px;
  --font-size-body-md: 14px;
  --font-size-caption-md: 14px;
  --font-size-link-md: 14px;
  --font-size-price-md: 24px;
  --font-size-price-sm: 18px;
  --font-size-strike-md: 14px;

  /* === Spacing scale (base 8px) === */
  --space-050: 4px;
  --space-100: 8px;
  --space-150: 12px;
  --space-200: 16px;
  --space-250: 20px;
  --space-300: 24px;
  --space-400: 32px;
  --space-500: 40px;
  --space-600: 48px;
  --space-800: 64px;
  --space-1000: 80px;

  /* === Radii (5 slots — never invent more) === */
  --radius-tag-primary: 4px;
  --radius-component-default: 8px;
  --radius-button-emphasis: 8px;
  --radius-surface-default: 12px;
  --radius-surface-sheet: 16px;
  --radius-button-primary: 9999px;

  /* === Layout === */
  --layout-page-margin-default: 16px;
  --layout-page-margin-card: 8px;
}

@media (min-width: 1024px) {
  :root {
    --layout-page-margin-default: 48px;
    --layout-page-margin-card: 48px;
  }
}

```

### Tailwind v4 `@theme`

> **Note**: token names below match YAMI's canonical [tokens.css](./tokens.css) namespace verbatim — `--space-*` (not Tailwind's default `--spacing-*`), `--radius-*-primary` / `--radius-*-default` (full names, not the short <!-- anti-pattern -->`--radius-tag`<!-- /anti-pattern --> etc). This ensures any `tw-merge` / class lookup stays consistent with the runtime CSS variables.

```css
@theme {
  /* Colors */
  --color-brand-red: #ff0000;
  --color-red-500: #e00000;
  --color-red-600: #c40009;
  --color-red-50: #fbf1ef;
  --color-neutral-50: #fafafa;
  --color-neutral-100: #f5f5f5;
  --color-neutral-200: #ebebeb;
  --color-neutral-900: #222222;
  --color-amber-500: #fa8005;
  --color-emerald-500: #3dc24f;
  --color-blue-400: #66a1ff;
  --color-blue-500: #3383ff;
  --color-blue-600: #0066eb;

  /* Font families — full token names */
  --font-family-ios:
    "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-family-android:
    "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-family-win:
    "GT Walsheim", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  /* Type scale */
  --font-size-display-xl: 32px;
  --font-size-heading-xl: 20px;
  --font-size-body-md: 14px;
  --font-size-caption-md: 14px;
  --font-size-price-md: 24px;

  /* Spacing (YAMI namespace: --space-*, not Tailwind default --spacing-*) */
  --space-050: 4px;
  --space-100: 8px;
  --space-200: 16px;
  --space-300: 24px;
  --space-500: 40px;

  /* Radii — semantic slots, full token names */
  --radius-tag-primary: 4px;
  --radius-component-default: 8px;
  --radius-button-emphasis: 8px;
  --radius-surface-default: 12px;
  --radius-surface-sheet: 16px;
  --radius-button-primary: 9999px;
}
```

Full canonical token surface: [`tokens.css`](./tokens.css), DTCG JSON sources: [`tokens/`](./tokens/).

---

## Similar Brands (reference, not aspiration)

- **MUJI** — White-canvas-with-photography, restrained type ramp, zero decorative color. YAMI inherits the canvas philosophy; departs in keeping numerals geometric (GT Walsheim) rather than humanist.
- **Lawson / Don Quijote (Japan grocery)** — Dense information, hardworking type, single bright sale red. YAMI matches the density discipline and the one-red-only emphasis grammar.
- **Apple product pages** — Zero box-shadow depth, single permission-to-act color, sticky dual-nav pattern. YAMI takes the no-shadow interaction grammar and the one-CTA-per-screen rule.
- **Sayweee (direct competitor — Asian grocery US)** — Same category, **louder** visual language; YAMI's brief explicitly is "a calmer, more disciplined Sayweee."

---

> **For 30-second brand entry** → [`DESIGN.compact.md`](./DESIGN.compact.md)
> **For canonical token values** → [`tokens.css`](./tokens.css), DTCG sources in [`tokens/`](./tokens/)
