---
version: 0.5.0-alpha.1
updated: 2026-08-20
audience: human-designer
projection: compact
---

# YAMI — Style Reference (Compact)

> YAMI should feel like a clean, product-first Asian grocery on a high-contrast neutral canvas: dense enough for shopping, calm enough to scan.
>
> **中文**：YAMI 的界面应像干净、高效的亚洲食品电商：用白色画布承载高密度商品信息，浏览时保持清爽、有秩序。
>
> Red is reserved for operational emphasis: price, primary purchase CTA, promotion / urgency, and error states. Everything else uses near-black type, neutral structure, and measured spacing.
>
> **中文**：红色只用于操作强调：价格、主购买按钮、促销 / 紧急信息与错误状态；其余界面依靠近黑文字、中性色结构和稳定间距建立秩序。

**Surface:** web · **Category:** E-Commerce — Chinese-American Asian grocery, U.S. market · **Voice:** direct, plain shopping language in the requested locale · **Mode:** Light + Dark
**载体**：Web · **品类**：电商——华人亚洲食品，面向美国市场 · **语气**：按目标语言使用直接、平实的购物用语 · **主题**：浅色 + 深色

**EN.** YAMI uses a white canvas with near-black ink in Light, and neutral-950/900 surfaces with light ink in Dark. One operational red ramp carries emphasis. No shadows that grow on hover. ProductCard media may zoom within fixed card geometry. No emoji in product UI. Numerals — every digit, every price — render in GT Walsheim; Chinese UI text uses Noto Sans SC in Figma and native fonts in the product. Theme and `inverse` are independent: inverse means the opposite surface polarity inside either Theme.

**中文。** 浅色主题使用纯白画布与近黑文字；深色主题使用 neutral-950/900 表面与浅色文字。操作红色阶承担强调语义。主题与 `inverse` 相互独立：inverse 表示当前主题内的反向表面，而不是深色模式。悬浮不放大阴影、产品 UI 内不用 emoji。**所有数字都用 GT Walsheim**——价格、计数、SKU 无一例外；中文界面在 Figma 中使用 Noto Sans SC，在产品中使用系统中文字体。

---

## Color — two reds, never mixed

| Slot | Hex | Use |
|---|---|---|
| Brand red | `#FF0000` | **Logo only.** Brand mark, primary brand signals. |
| Operational red (red.500) | `#E00000` | Emphasis CTA (Buy Now / Add to Cart), promotion / urgency, error. |
| Ink | `rgba(0,0,0,0.87)` | All text, primary buttons, component state borders. |
| Canvas | `#FFFFFF` | Page + card surface (no separation needed). |
| Cream wash | `#FBF1EF` (`--brand-tertiary`) | Branded promotional backgrounds; not product-image placeholders. |

Beyond these five anchors: a 50→950 neutral ramp (`#FAFAFA → #0A0A0A`) for chrome, and a 6-color **badge-only** palette (red / blue / green / purple / yellow / neutral) for status and promo tags. Blue also identifies keyboard focus through `--focus-ring` / `--focus-ring-inverse`; decorative color remains forbidden.

---

## Typography — 4 levels, GT Walsheim numerals

- **GT Walsheim** — every digit, every price, every Latin character. Normal text uses 400; ordinary emphasis uses `--font-weight-emphasize`: EN 500 / CN and KO 600 via `lang`, at every breakpoint. Medium glyphs cover CSS 500–600 for Latin text within Chinese/Korean runs; 700 is not a semantic emphasis weight. Explicit serif titles use optical `Source Serif 4 Variable` + `Noto Serif SC` through `--font-family-serif` and keep their existing weight.
- **Figma drafts, including Multica exports** — use Noto Sans SC for Simplified Chinese and GT Walsheim for Latin, digits and prices within mixed text. Check line breaks, clipping and truncation against the rendered product at matching widths.
- **Native CJK body fonts** — PingFang SC on Apple platforms, Microsoft YaHei on Windows, system sans-serif on Android. No Chinese body webfont is downloaded. Mixed strings keep digits and Latin in GT Walsheim.
- **Native Korean fonts** — inherited `lang="ko"` selects Apple SD Gothic Neo → Malgun Gothic → local Noto Korean fonts → system sans-serif through `--font-family-ko`. No Korean webfont download. Body 400 / emphasis request 600, with native weight matching. Nested EN/ZH language boundaries reset the family and emphasis; portals must declare their content language. App Download headings/coupon labels and shared ProductCard titles prefer word wrapping with emergency breaks; amounts stay single-line.
- **Max 4 levels per page**: display / heading / body / caption (or equivalent). If you need a 5th, the page has a hierarchy problem.

Mini scale: Desktop and Desktop-LG remain separate authored modes but share identical typography values. Display is 24/32, 28/36, and 32/40; headings span 14–40, body spans 14–16, captions are 12/14 and 14/20; **price-md stays 24/32 and price-sm stays 18/24 at every PC width**. The 1440px breakpoint may change layout, never typography.

Price format: `$12.99` (USD-leading). Discount: `$12.99  $19.99` (current red, original struck-through grey).

---

## Spacing, radii, depth

- **Base unit** 8px. Scale `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80`.
- **6 semantic radii — nothing else**: tag and popup list row `4px`, component and list popup `8px`, emphasis-button `8px`, surface (Card / centered Dialog) `12px`, mobile Drawer top corners `16px` (`--radius-surface-sheet`, bottom corners square), pill button `9999px`. Never raw values, never primitive `--radius-sm/md/lg/xl` (they exist but are not consumed by components).
- **Figma elevation E100–E500.** Use the named `--elevation-*` tokens for explicit static depth; existing component defaults stay unchanged. Never invent local levels. Hover / press changes `background-color`, not `box-shadow`.

---

## Selected component examples

For the source inventory see [the generated directory](./generated/components.md). For installed projects use the matching knowledge index.

| Component | Variants | Note |
|---|---|---|
| **Button** | emphasis / primary / secondary / tertiary × full/inline/icon × sm/md/lg | Actions only; navigation uses anchors. Emphasis is **rate-limited to 1 per screen**. Full form uses 8px; inline form is pill-shaped. |
| **Tabs** | primary / secondary / tertiary | Responsive tab navigation; Theme and inverse surface polarity remain independent. |
| **Pagination** | controlled updates / native links × default / inverse | PC numbered pagination from 1024px; 32px controls, bilingual labels, blue keyboard focus. Hidden on mobile. |
| **Breadcrumb** | sm / md × default / inverse | Hierarchical native links, explicit current page, wrapping labels and blue focus. Pages own visibility. |
| **Card** | padding × surface primary/secondary/inverse | Independent content items, not ordinary page sections. Default padding 16px, surface radius 12px; ProductCard owns its 8px geometry. **No border or shadow by default.** Native link/button interactions; 32px minimum interactive target. |
| **Badge** | 6 colors × primary (solid) / secondary (tinted) × sm/md | Uses semantic badge colors; keyboard focus has separate blue aliases. Max 2 badges per ProductCard. |
| **Input** | default / focus / error / disabled | Keep state borders; separate 2px blue `--focus-ring` keyboard outline at 2px offset. |
| **Checkbox** | default / hover / selected / disabled / mixed | Neutral multi-select control. Selected state is ink, never red. |
| **RadioGroup** | default / hover / selected / disabled | Exclusive selection with arrow-key navigation. Selected state is ink, never red. |
| **Divider** | default / emphasis × inverse | 1px / 2px strokes; theme-aware semantic colors; horizontal or vertical. |
| **AspectRatio** | required numeric ratio | Style-neutral geometry primitive for responsive media. |
| **ProductCard** *(composite)* | internal Media + Summary + Offer; composes Card + AspectRatio + Badge + ProductCardAddButton | image overlays · identity · behavioral signals · price/campaign/countdown. Exactly 4 type levels. |
| **ProductList** *(composite)* | standard / themed / atmospheric × rail / waterfall | Data-driven responsive collection; layout forces a consistent ProductCard presentation and owns tabs, rail controls, load more, and layout-specific skeletons. |

---

## Hard rules at a glance

These have validators; error-level violations fail `validateDesign`. Full reasoning lives in [DESIGN.md](./DESIGN.md):

1. **red-usage** — two reds, never interchanged.
2. **semantic-color-only** — non-red hues serve status and badges; blue also serves semantic keyboard focus.
3. **numerals-font** — every digit in GT Walsheim.
4. **type-hierarchy** — max 4 levels per page.
5. **no-custom-radii** — use the 6 semantic slots, no raw values like `8.5px` / `16px` / `50%`, no primitive `--radius-sm/md/lg/xl`.
6. **elevation-on-press** — color shift, not shadow.
7. **no-opacity-disabled** — use `--button-disabled` + `--text-disabled`, never CSS `opacity`.
8. **focus-style** — 2px blue `--focus-ring` / `--focus-ring-inverse` keyboard outline, 2px offset; separate from state borders.
9. **border-strength** — 3 strengths only (default 8% / focus 87% / attention red).
10. **emphasis-limit** — 1 emphasis button per screen.
11. **card-no-border** — opt-in border only for dense grids.
12. **tap-target** — Web targets ≥24×24 CSS px or applicable WCAG 2.2 spacing/other exceptions. Prefer 44×44px for important touch actions; do not force layout height or overlap/clip expanded hit areas.
13. **no-emoji** — none in product UI (UGC excepted).
14. **no-decorative-media** — no glassmorphism, hand-drawn illustration, unregistered serif/decorative fonts, pastels, alert-bar cards; approved serif typography uses optical `Source Serif 4 Variable` + `Noto Serif SC` through `--font-family-serif`.
15. **token-exists** — every `var(--x)` reference must exist in `tokens.css`.

---

## Three don'ts that get violated the most

- **Don't** use brand red `#FF0000` on a button. The button takes `#E00000` (operational red).
- **Don't** shrink a disabled button via `opacity`. Use `--button-disabled` for bg, `--text-disabled` for label.
- **Don't** add card shadow on hover. Move to `--surface-secondary` instead.

---

## Reference brands

- **Lawson / Don Quijote (Japan grocery)** — dense info, hardworking type, single sale red.
- **MUJI** — white-canvas-with-photography, restrained type ramp, no decorative color.
- **Sayweee** — same Asian-grocery US category, but louder; YAMI's brief is "calmer Sayweee."
- **Apple product pages** — for the "one CTA per screen + zero box-shadow" depth grammar.

---

> **Want the full token table, semantic alias map, motion spec, agent prompt guide, and validator-linked rule source-of-truth?** See [DESIGN.md](./DESIGN.md) — the comprehensive spec (v0.2.0-alpha.2 merged the prior `DESIGN.extended.md` and rules-only files into one).
