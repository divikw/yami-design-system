# Yami Design System

由 AI 驱动的 Yami 设计系统与原型制作平台。

## Local development

```bash
corepack pnpm install
pnpm generate
pnpm dev
pnpm dev:storybook
pnpm dev:docsite
```

The UX Writing package and its tests use the Python 3 standard library. Make sure
`python3` is on your PATH before running `pnpm pack:ux-writing`, `pnpm test` or `pnpm validate`.

TypeScript 7 provides `tsc` through the `@typescript/native` alias. The root
`typescript` alias uses `@typescript/typescript6` for ESLint and the design-system
validators that require the compiler API. Keep both aliases when updating dependencies
([TypeScript migration guidance](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0)).

### Storybook Token annotations

All Storybook stories support Token annotations in Codex's built-in browser. Open a story as a top-level page using Storybook's “Open in new tab” action, or `/iframe.html?id=<story-id>&viewMode=story` on the Storybook host. The browser API requires HTTPS or localhost and is unavailable inside the normal Storybook manager's preview iframe.

Enter Annotation mode, select an element, and expand Adjust. Custom controls show authored variable references for colors, typography, spacing, radii, borders, shadows, and dimensions. Theme and responsive rules resolve through the browser's CSS cascade. Single-variable hex colors support reversible previews; other controls display the reference and resolved value alongside the built-in style editors. Each element shows up to 12 custom controls, with a count in the heading when more are available.

Style analysis starts only when Annotation mode is first entered; subsequent hover inspection stops outside that mode. Active registrations are capped at 64 and styles are cleaned up when the preview unmounts. Browsers without the annotation API add no inspection styles or listeners. This integration lives only in `apps/storybook`; it does not ship to Canvas or Docsite. Logical spacing and borders follow YDS's maintained horizontal LTR layouts. Authored styles must be readable through CSSOM; cross-origin stylesheets and shadow roots are outside this integration's scope.

Regression check: `pnpm --filter @yami/storybook exec vitest run --project=browser tests/TokenAnnotations.browser.test.tsx`.

## Cross-project component candidate

Start with [在现有项目使用 YAMI](apps/docsite/content/docs/zh/consume-package.md) /
[Use YAMI in an existing project](apps/docsite/content/docs/en/consume-package.md)
for installation, project-scoped Skill/MCP configuration, troubleshooting and rollback.
The optional local [yami-design-cli](packages/yami-design-cli/README.md) candidate
provides `init`, `init --dry-run` and read-only `doctor` for standalone Next.js/Vite
consumers using npm or pnpm. It installs the paired packages and connects project
Skill/MCP configuration; host CSS and client trust remain explicit steps.
Maintainers can run `pnpm pack:yami-design-cli` and `pnpm verify:yami-design-cli`;
append `--native-codex` to the verifier for local Codex discovery checks without
model calls. CLI artifacts remain private and unpublished.
Delivery locks and API/Token upgrade checks are described in
[UPGRADING.md](packages/design-system/UPGRADING.md).

`pnpm pack:design-system-candidate` builds a local `.tgz` for Button, Input, Card,
ProductCard and ProductList, with versioned English/Chinese Skills, design rules,
component contracts and consumer examples. `pnpm verify:design-system-candidate`
installs it in independent Next.js and Vite projects, compiles the packaged examples,
and checks production builds and browser behavior. It also creates the optional
private `@yami/design-system-mcp` companion and verifies its read-only stdio tools
and resources against the installed knowledge in both consumers.
Read the [candidate consumption contract](packages/design-system/DISTRIBUTION.md)
for supported versions, styles, client boundaries and asset restrictions.
This does not publish the package or change workspace source consumption.
See [MCP setup](packages/design-system/distribution/MCP.md) for local client
configuration, query examples and version/integrity boundaries.

YAMI borrows shadcn's structured distribution and AI-discovery ideas through its
own package, internal Registry, Skill and MCP. shadcn CLI/Registry compatibility
is outside the roadmap. See [ADR 009](docs/adr/009-agent-ready-contracts-and-distribution.md)
for the current scope and follow-up order: main-branch verification, AI task
evaluation, an authorized business-project pilot, evidence-driven coverage
expansion, and a separate delivery decision. Packages remain unpublished.

## 可独立安装的 UX Writing Skill

在仓库根目录运行 `pnpm pack:ux-writing`，即可把[撰写、审核和本地化流程](.agents/skills/ux-writing/SKILL.md)、文案规范和五语词库打包到 `dist/ux-writing.zip`。将 ZIP 发给同事后，对方可以在 Codex 中说「请将下载目录里的 ux-writing.zip 安装到我的个人 skills 目录」。在新对话输入 `$ux-writing` 并说明需求，技能会按任务选择流程，多语撰写和译文审核可组合使用。随附的[自动检查](.agents/skills/ux-writing/SKILL.md#自动检查)用 Python 3 标准库核对变量、货币符号和代入后的字符数与空格。

同事也可以直接在 Codex 对话里粘贴这一行，安装已发布的版本。

```text
$skill-installer 请从 https://github.com/divikw/yami-design-system/tree/ux-writing-v0.1.0/.agents/skills/ux-writing 安装 UX Writing 到我的个人 skills 目录。
```

## AI workflow

For multi-page project delivery, use the PROTOTYPE workbench's project and variant
controls. Versioned variants have independent `/prototype?project=…&variant=…`
links and per-variant browser-session state. See [PROTOTYPE delivery](apps/canvas/README.md)
for the demonstration flow, sharing, state boundaries and authoring instructions.

Yami Design System does not call a model at runtime. Legacy `DirectionManifestV1`
JSON drafts are home-only overlays loaded from local storage by old direction
links. Use `/design?story=<story-id>` to preview a single Storybook page.

No API key, login, or database is required.

See [`docs/ai-workflow.md`](docs/ai-workflow.md) for the reusable agent prompt
and import contract.

- PROTOTYPE: http://localhost:3200/design
- Canvas Preview: http://localhost:3200/preview?locale=en
- Storybook: http://localhost:6006
- Docsite: http://localhost:3400/zh

## Hosted environments

- PROTOTYPE: https://yds-prototype.vercel.app/design
- Canvas Preview: https://yds-prototype.vercel.app/preview?locale=en
- Storybook: https://yds-storybook.vercel.app
- Docsite: https://yds-docsite.vercel.app/zh

Docsite is a separate Vercel target at `apps/docsite`. Pull requests create
Preview deployments and updates to `main` create Production deployments.

The source repository and Vercel Production deployments are public. Canvas,
Storybook and Docsite all configure automatic Git deployments. The configuration
takes effect when it reaches the connected repository; verify the resulting
deployment before reporting a site update.
No Vercel project receives an AI secret. See
[`ADR 003`](docs/adr/003-public-production-and-manual-deployments.md) for the
current release policy.

Public availability does not grant reuse or redistribution rights for the
licensed fonts, brand marks or product photography. The asset-rights conflict
is recorded but not cleared; review the asset notices before forking, mirroring
or packaging static assets.
