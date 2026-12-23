---
name: yami-design-system
version: 0.6.0-alpha.1
updated: 2026-12-23
audience: ai-agent
purpose: Entry point for AI agents producing UI under the YAMI brand.
---

# Yami Design System — AI Skill Manifest

This is the canonical reference for YAMI UI in the source repository. For an installed package, check its version, public exports and matching knowledge snapshot before using a component. Source availability alone does not establish what a consumer can import.

---

Use the [workspace instructions](../../AGENTS.md) for task routing. This reference supplies shared design rules. Stop after answering a read-only contract question.

---

## First read — brand context (≤ 30 seconds)

Open [`DESIGN.compact.md`](./DESIGN.compact.md) (~120 lines).

It tells you in one screen:
- The two reds (`#FF0000` brand vs `#E00000` operational), what each is allowed on.
- The 6 semantic radius slots (including 16px mobile Drawer top corners), the 8px spacing grid.
- UI typography by surface. Latin text and numerals use GT Walsheim. Chinese uses Noto Sans SC in Figma and native fonts in the product, including PingFang SC on Apple devices.
- The maintained component families and what they do.
- The 15 hard rules as one-liners.

Stop after this if the user just wants a description or onboarding answer.

---

## Implementation read — full spec + rules (when actually generating code)

Read the relevant sections of [`DESIGN.md`](./DESIGN.md) for the full design specification and rules.

- **Full token tables** — colors, typography, spacing, radii, breakpoints, semantic aliases — every value tied to a real CSS variable from `generated/tokens.css`.
- **Component anatomy** for the maintained components with `tokenBindings` summaries.
- **Rules inline by topic** — each `<!-- rule-id: X -->` marker sits in the section it governs (Colors / Typography / Spacing / Components / Imagery). Plus a **bilingual Hard Rules summary table** at the end for navigation.
- **Page prototypes** — maintained page compositions under [`../prototypes/pages/`](../prototypes/pages/) — **consult the closest existing page before generating a new one**.
- **Agent Prompt Guide** — quick color reference + 5 ready-to-paste component prompts (Hero / ProductCard / Promo banner / Form field / Modal).
- **Known AI Failure Gallery** — 5 documented cases of AI generators repeatedly producing bad output, with the canonical fix.
- **Anti-patterns table** — bilingual list of refuse-on-sight code patterns (e.g. `opacity` for disabled, `box-shadow` on hover, 🛒 emoji on Add-to-Cart, fabricated tokens).
- **Quick Start** — copy-paste `:root {}` CSS Custom Properties + Tailwind v4 `@theme {}` blocks.

---

## Hard rules and automated coverage

Rule markers live inline in `DESIGN.md` topic sections; full bilingual prose is in the Hard Rules summary table. Each `<!-- rule-id: X -->` marker is wired to [`principles/principles.ts`](./principles/principles.ts) and a static validator at `principles/validators/X.ts`. The rule names alone:

`red-usage`, `semantic-color-only`, `numerals-font`, `type-hierarchy`, `no-custom-radii`, `elevation-on-press`, `no-opacity-disabled`, `focus-style`, `border-strength`, `emphasis-limit`, `card-no-border`, `tap-target`, `no-emoji`, `no-decorative-media`, `token-exists`.

**Three rules cause most AI failures**:
- `emphasis-limit` — 1 emphasis Button per screen. Output 2 → instant fail.
- `no-opacity-disabled` — disabled buttons use `--button-disabled` + `--text-disabled`. Never CSS `opacity`.
- `token-exists` — fabricating size tokens (e.g. a `heading-lg` size that doesn't exist — only `-md` / `-xl` / `-2xl` do). CI checks docs with `check:tokens-in-docs`; `validateDesign` checks supported code patterns, not every runtime outcome.

---

## Components catalog

The [source directory](./generated/components.md) and [machine index](./generated/components.json) list runtime exports and examples. Check [metadata](./generated/catalog.json) for maturity, token bindings and accessibility, [exports](./components/index.ts) and component types for public APIs, usage for behavior and examples for runnable code. Only source examples marked copyable target workspace public imports. Installed projects use their own [versioned inventory](./DISTRIBUTION.md#范围) and examples.

## Languages and direction

Use left-to-right layouts for Chinese and English YAMI pages, components, and Storybook. When aligning with shadcn/ui or Base UI, add RTL-specific APIs, configuration, stories, examples, Docs sections, or acceptance tests only when explicitly requested. Preserve the underlying primitive’s native behavior.

## Module spacing

For a module heading stacked above its content, set the vertical spacing on their shared flex or grid container with `row-gap` or `gap`. Use the existing spacing token for each layout. Set the child margins along the shared edge to zero so the gap controls the full distance. Use container padding for spacing between the content and the module edges.

## Choose actions by behavior

- Use Button for actions such as saving, submitting, opening a dialog, or generating a receipt. Use ButtonLink with a real `href` for navigation or a direct file download with button appearance; use a plain anchor for text navigation. Button has no `href`, `as`, or `asChild` API; do not redirect from its click handler to imitate a link.
- Links and buttons may share a layout. Keep their semantics, align them deliberately, preserve focus order, and allow wrapping. Matching filled appearance is optional. Prefer ButtonGroup for related Button and ButtonLink entries with consistent sizes and an accessible name. Use a normal layout container for plain text links mixed with buttons.
- Preserve the user's labels, destinations, and actions when repairing visuals. Do not turn “View order” into “Print order” to make an example easier to style. Choose visual priority from the business task; not every card needs a primary or emphasis button.
- ButtonLink shares Button styles and renders a native anchor. Preserve native link activation and browser actions. It supports inline/full forms and has no loading/disabled API; render static content when navigation is unavailable. Do not copy private Button CSS into pages. Detailed examples belong in the usage documents above.

## Storybook and Registry for prototypes

- Find components in the generated [Catalog](./generated/catalog.json). Verify
  the [public exports](./components/index.ts), then use maintained Storybook
  stories as the reference for appearance and interaction.
- Describe a prototype as catalog-backed only when the components it relies on
  have Catalog contracts and maintained stories. Use spec-only components as
  design references and identify prototype-specific implementations in handoff.
- For internal source distribution, use [Registry v2](./generated/registry.json)
  and its [item records](./generated/registry-items/) for file mappings,
  dependencies, design constraints, and digests. See [ADR 009](../../docs/adr/009-agent-ready-contracts-and-distribution.md).

### Export a Storybook page to Figma

Use this procedure only for an authorized export to a specified destination. A reference link alone does not authorize a write.

Start Storybook with `pnpm dev:storybook`. Run `pnpm export:figma` with --list
against that server to discover the available page, device and state by story ID.
Pass its ID with --story, for example yami-pages-cart--mobile.
With no story argument the command exports the H5 homepage. For a specific
state, select the story that renders that state. Use the --url option for a
different server and --width to override the device's default viewport.
English and light are the defaults. Locale and theme can be changed on stories
that allow those globals. Keep the server reachable until capture finishes.

To onboard another completed page, tag its deterministic Storybook story
with `figma-mobile` or `figma-desktop`. These tags opt into the shared
capture preview and make the story discoverable in the CLI. Check the rendered
page, including content below the fold and assets, before publishing the tag.
Pages with animations or asynchronous states may need page-specific preparation,
as in the homepage's custom preview.

Request a capture from the official Figma MCP for the destination file and
node. Pass the official fragment to the same CLI via its --capture-fragment option
along with the same story ID, URL, width, locale and theme. The CLI uses a 3× device
pixel ratio at the original CSS viewport, waits for the official upload, and
selects the ready page. Poll the capture ID for the new frame. Responsive
images use the browser's higher-density source candidates; verify the actual
image fill pixels against the available original. The partnership seal and
navigation icons should contain editable vector paths.

From the preflight JSON, execute `prepareLayout` and then `fitPrices` (when present) via
the official `use_figma` tool. Replace `CAPTURED_FRAME_ID` in each string
with the ID of the newly imported frame. The first step restores device
variable inheritance, reflows editable text, and restores wrapping labels
and responsive layout. The second fits product price wrappers. On a temporary copy, lengthen a visible label and a product price, then
narrow the frame and compare wrapping and product columns with the source
at the same width. For mobile cart, compare both a cart-item title and a
recommendation card. For search results, compare a result card and its title.
Inspect the bottom controls, the grid row heights and a long sale/original
price pair. Report a remaining difference with the measured source and Figma
dimensions. For the H5 homepage, change Trending to Trending Now, lengthen the Load more label and a sale
price, then narrow the frame from 390 to 360 px. Check for two-line wrapping,
button width, two equal product columns, and the 4 px discount-price gap.
Compare heading glyph widths with the browser, inspect the inherited mobile
mode, then remove the copy.

Check the actual font of each mixed-language text range after import. Use Noto Sans SC for Simplified Chinese in Figma and GT Walsheim for Latin text, prices and digits. Preserve the host font stack in code. Compare wrapping and clipping at matching widths.

Compare the exported frame to the preview, check the section order, images
and last action, and confirm that text is individually editable. Return the
frame link. The export uses editable page layers.

---

## Validate your output

Choose checks for the scope of the change and run them from the repository root.

- **Page-only or localized UI changes.** Check the affected behavior in the actual Storybook or page preview and run relevant targeted checks. Verify layout, focus, and clipping at the affected viewport sizes.
- **Shared component interaction changes.** Run relevant Storybook or browser tests and verify the changed behavior in actual consuming modules or pages. Apply this to changes in focus, keyboard handling, portals, and scrolling, including changes that preserve the public API.
- **Documentation and skill changes.** Check links, runnable examples, and any generated artifacts that depend on the edited files.
- **New shared components, public API changes, primitive migrations, or changes spanning packages.** Run `pnpm validate` and verify affected consumers. Use the same repository-wide command when full implementation validation is requested. Also run the applicable browser checks and build Storybook when its output is affected.

---

## Isolation

`packages/design-system/` is a workspace source package consumed by Canvas,
Storybook, and prototypes. It must remain independent from application runtimes:

- Do not import Next.js, Motion, Zod, Design Labs, or Astryx runtime modules.
- Do not copy token values into an application-specific stylesheet.
- Keep `tokens/**/*.tokens.json` as the token source of truth.

Canvas and Storybook consume the package through its public exports; prototypes
own page composition and serializable direction resolution.

---

## Quick start for code generation

When the user asks for a YAMI page or component:

1. **Match the request to an existing page.** For PLP, PDP, search, home, or campaign work, inspect [`../prototypes/pages/`](../prototypes/pages/) and reuse the closest maintained page composition before adding a new one.
2. **Read the used component contracts.** Inspect `meta.json`, `usage.md`, the relevant Story, and public exports before editing or composing components; metadata alone does not define usage boundaries. For actions, follow [Button usage](./components/Button/usage.md) and [ButtonGroup usage](./components/ButtonGroup/usage.md). Never re-declare `tokenBindings`.
   For horizontal lists, identify the intended scroll boundary before styling. A mobile page-edge list extends to the page edges and keeps the content inset inside the scroll container. A list inside a card or dialog uses the host's boundary. Follow the [horizontal list layout example](./components/HorizontalScrollList/usage.md#scroll-boundaries).
3. **Use semantic tokens.** For example, check `--text-emphasis` and `--button-primary` in [generated CSS](./generated/tokens.css) under both `:root` and `.dark`. Verify any relevant language and viewport overrides.
4. **Load the matching styles.** In a consuming project, follow the installed package's [style entry points](./DISTRIBUTION.md#样式主题与语言) and reuse the existing theme. Treat the Quick Start examples as illustrations.
5. **Refuse the Anti-patterns** in [`DESIGN.md → Anti-patterns AI agents repeatedly produce`](./DESIGN.md). When in doubt: refuse and explain.
6. **Verify the result.** Follow the [checks for the scope of the change](#validate-your-output). For horizontal lists, use the [narrow-viewport checks](./components/HorizontalScrollList/usage.md#verification) in the actual page preview.

---

## Cross-references

| Document | Role |
|---|---|
| [`README.md`](./README.md) | Package overview, dir inventory, voice quick-reference |
| [`DESIGN.md`](./DESIGN.md) | Comprehensive spec + rules SSOT (AI / engineer / CI validator) |
| [`DESIGN.compact.md`](./DESIGN.compact.md) | 30-second brand entry (designer / PM / stakeholder) |
| [`decisions.md`](./decisions.md) | "Why" behind every rule / decision |
| [`CHANGELOG.md`](./CHANGELOG.md) | Version history (tokens / components / documentation) |
| [Product copy standard (draft)](./content/product-copy.md) | Voice, formatting, commerce, accessibility and copy review |
| [`motion/`](./motion/) | Motion patterns / durations / easings |
| [`generated/tokens.css`](./generated/tokens.css) | Auto-generated CSS Custom Properties (source: `tokens/*.tokens.json` DTCG JSON) |
| [`principles/`](./principles/) | AST validators + sync checks |
| [`generated/catalog.json`](./generated/catalog.json) | Maintained Storybook component inventory |
| [`generated/registry.json`](./generated/registry.json) | Deterministic internal source registry |
| [`../prototypes/pages/`](../prototypes/pages/) | Maintained page compositions and Storybook stories |
