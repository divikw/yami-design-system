# 复用 Docs 模板并维护 Storybook

## Docs

涉及 Docs 时，按[模板接入说明](../../../../apps/storybook/.storybook/component-docs-template.md)处理章节、相邻导航、设备预览、背景、代码块和文档样式。

- 常规页面复用 [ComponentGuide](../../../../apps/storybook/.storybook/component-guide.tsx)，参考 [AspectRatio Docs](../../../../apps/storybook/.storybook/aspect-ratio-docs.tsx)。需要自定义章节时，使用 [ComponentDocsTemplate](../../../../apps/storybook/.storybook/component-docs-template.tsx) 及其 `DocsExample`、`CodeBlock`、`DocsApiTable`，参考 [CollectionCard Docs](../../../../apps/storybook/.storybook/product-display-docs.tsx)。
- 新增或明确重做 Docs 时接入共享模板，并在 [Docs 路由](../../../../apps/storybook/.storybook/component-docs.tsx) 注册。局部组件修复按影响范围更新示例，保留已有 URL、锚点及入口。
- 使用公开导出的 YAMI 组件，确保示例代码与预览、API 表格一致。文案提供中英文并复用全局 locale/theme；需要更新属性说明时同步 [属性说明字典](../../../../apps/storybook/.storybook/arg-descriptions.ts)。
- 特定背景示例按组件契约配对前景与底色，参考 [Button 反色示例](../../../../apps/storybook/.storybook/button-docs.tsx)和 [Badge 背景示例](../../../../apps/storybook/.storybook/badge-docs.tsx)。全局弹层使用[文档预览模式](../../../../apps/storybook/.storybook/component-docs-template.md#预览模式)。
- 组件、文档示例和 Storybook 验收遵循设计系统的[语言与方向规则](../../../../packages/design-system/SKILL.zh-CN.md#语言与方向)。
- 保留已接入的 Properties 入口。新增属性试用时，按[模板接入 Properties](../../../../apps/storybook/.storybook/component-docs-template.md#接入-properties)，用同一份属性值渲染真实组件并生成代码。代码示例使用模板的代码块。

## Stories

- [main.ts](../../../../apps/storybook/.storybook/main.ts) 自动发现 `components/**/*.stories.tsx`；基础组件使用平铺 `YAMI/Components/<Name>`，商业组合模块沿用 `YAMI/Modules/Commerce/...`。`meta.json.category` 与侧栏分组分开维护。
- canonical Story 绑定 `component`，使用 `Meta<typeof Component>`、`StoryObj<typeof meta>`，保留真实 `Showcase` 供契约、Registry 和交互测试使用。现有 Playground/测试 Story 按需要保留，不作为额外可见入口。
- 可见入口依次为 **Docs、Properties（已接入时）、PC、Mobile**。参考 [Select Stories](../../../../packages/design-system/components/Select/Select.stories.tsx) 的设备预览：`component-device`、`dev`、`autodocs`、`!test` tags，`globals.viewport` 使用现有 `yamiDesktop`/`yamiMobile`，`play: undefined`。隐藏的行为 Story 继续参与测试。不要让预览一打开就自动执行交互。
- 保留组件名的大小写以及现有 `meta.id`、Story 导出和 URL；不要为调整显示名称批量改名。草稿组件按现有 Draft/version 约定处理，不能借草稿豁免公开组件的文档与验收。
- `play` 验证可观察行为，Portal 按实际挂载位置查询。PC/Mobile 页面复用全局语言、主题和 viewport，不另建平行状态。
