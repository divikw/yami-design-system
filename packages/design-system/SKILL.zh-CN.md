---
name: yami-design-system
version: 0.6.0-alpha.1
updated: 2026-12-23
audience: ai-agent
purpose: 为使用 YAMI 品牌制作界面的 AI 提供规范入口。
---

# YAMI 设计系统 — AI Skill 规范

本文件是 YAMI 源码仓库的界面规范入口。使用已安装的组件包时，先核实包版本、公开导出和对应的知识快照。源码中存在的组件可能未随该版本发布。

---

仓库任务由[工作区入口](../../AGENTS.md)分工。本文件提供共用规范。只读查询查明契约后停止。

---

## 首先阅读：品牌概览（不超过 30 秒）

打开 [`DESIGN.compact.md`](./DESIGN.compact.md)（约 120 行）。

其中简要说明：

- 两种红色：品牌红 `#FF0000` 与操作红 `#E00000`，以及各自的使用范围。
- 6 个语义圆角槽位（含移动端 Drawer 的 16px 顶部圆角）和 8px 间距网格。
- 界面字体按交付环境选择。英文、数字和价格使用 GT Walsheim。Figma 稿的简体中文用 Noto Sans SC，iOS 和 macOS 用 PingFang SC，Android 用系统中文字体，Web 沿用项目字体栈。导入后逐段核对混排字体，并在相同宽度比较设计稿和产品的换行、截断与溢出。
- 当前维护的组件类别及其用途。
- 15 条必须遵守的规则。

如果用户只需要项目介绍或入门说明，读到这里即可。

---

## 开始实现前：完整规范与规则

按任务查阅 [`DESIGN.md`](./DESIGN.md) 中对应的完整设计规范与规则。

- **完整 Token 表：** 颜色、字体、间距、圆角、断点和语义别名，每个值都对应 `generated/tokens.css` 中实际存在的 CSS 变量。
- **组件结构：** 当前维护组件的组成，以及 `tokenBindings` 摘要。
- **按主题编排的规则：** 每个 `<!-- rule-id: X -->` 标记位于对应的颜色、字体、间距、组件或图像章节；文末另有中英文规则汇总表。
- **页面原型：** [`../prototypes/pages/`](../prototypes/pages/) 中维护的页面组合。**生成新页面前，先查看最接近的现有页面。**
- **AI 提示词指南：** 颜色速查和 5 份可直接使用的组件提示词，覆盖主视觉、商品卡片、促销横幅、表单字段和弹窗。
- **常见 AI 错误案例：** 5 类反复出现的生成问题，以及规范中的修正方式。
- **错误做法清单：** 中英文列出的禁用实现，例如用 `opacity` 表示禁用状态、悬浮时增加 `box-shadow`、在加购按钮中使用 🛒 表情、编造 Token。
- **快速开始：** 可复制的 `:root {}` CSS 自定义属性和 Tailwind v4 `@theme {}` 代码。

---

## 必须遵守的规则与自动检查范围

规则标记位于 `DESIGN.md` 的对应章节，中英文完整说明见规则汇总表。每个 `<!-- rule-id: X -->` 标记关联 [`principles/principles.ts`](./principles/principles.ts) 及 `principles/validators/X.ts` 中的静态校验器。规则标识如下：

`red-usage`、`semantic-color-only`、`numerals-font`、`type-hierarchy`、`no-custom-radii`、`elevation-on-press`、`no-opacity-disabled`、`focus-style`、`border-strength`、`emphasis-limit`、`card-no-border`、`tap-target`、`no-emoji`、`no-decorative-media`、`token-exists`。

**AI 最容易违反的三条规则：**

- `emphasis-limit`：每屏只允许 1 个强调型 Button，出现 2 个即不符合要求。
- `no-opacity-disabled`：禁用按钮使用 `--button-disabled` 和 `--text-disabled`，不得使用 CSS `opacity`。
- `token-exists`：不得编造尺寸 Token，例如使用不存在的 `heading-lg`，而规范列出的是 `-md`、`-xl`、`-2xl`。文档由 `check:tokens-in-docs` 检查；`validateDesign` 检查已支持的代码模式，不能覆盖所有运行时结果。

---

## 组件目录

[源码目录](./generated/components.md)和[机器索引](./generated/components.json)列出运行时导出与示例。查[完整元数据](./generated/catalog.json)核对状态、Token 绑定和可访问性。按[入口](./components/index.ts)与组件类型判断公开 API，行为边界查 usage，运行示例查 examples。只有标记 copyable 的源码示例可按工作区公开路径复制。安装项目按[分发范围](./DISTRIBUTION.md#范围)核对同版知识与示例。

## 语言与方向

YAMI 页面、组件和 Storybook 的中文与英文默认使用从左到右布局。对齐 shadcn/ui 或 Base UI 时，仅在用户明确要求的情况下加入 RTL 专属 API、配置、Story、示例、Docs 章节或验收测试。保留底层原语的原生行为。

## 模块间距

模块标题与内容上下排列时，由两者共用的 Flex 或 Grid 容器通过 `row-gap` 或 `gap` 控制垂直间距。按布局选用现有间距 Token，将相邻边上的子元素外边距设为零，由 gap 决定实际距离。内容与模块边缘的留白由容器的 `padding` 控制。

## 按行为选择操作入口

- 保存、提交、打开弹窗或生成收据使用 Button；导航和已有文件的直接下载需要按钮外观时，使用带真实 `href` 的 ButtonLink；文字导航使用普通链接。Button 没有 `href`、`as` 或 `asChild` API，不使用点击回调重定向来模拟链接。
- 链接和按钮允许并列，明确对齐、间距、焦点顺序与换行，不要求相同填充。相关 Button 和 ButtonLink 优先使用 ButtonGroup，保持同一尺寸并提供分组名称；普通文字链接与按钮并列时使用普通布局容器。
- 修正视觉时保留用户的标签、目标地址和操作含义，不能为统一外观把“查看订单”替换成“打印订单”。视觉层级按业务优先级选择，并非每张卡片都需要主按钮或红色强调按钮。
- ButtonLink 共享 Button 样式并渲染原生链接，保留链接的激活方式和浏览器操作。支持 inline/full 形态，没有 loading/disabled API；导航不可用时显示静态说明。不在页面中复制 Button 的私有 CSS。具体示例见上述组件用法文档。

## 原型中的 Storybook 与 Registry

- 在生成的 [Catalog](./generated/catalog.json) 中找组件，核对[公开导出](./components/index.ts)，以维护中的 Storybook Story 为视觉和交互依据。
- 只有依赖的组件同时有目录契约和维护中的 Story，才把原型描述为基于组件目录。仅在规范中列出的组件可作设计参考，交付时说明原型中自行实现的部分。
- 内部源码分发使用 [Registry v2](./generated/registry.json) 及其[条目](./generated/registry-items/)核对文件映射、依赖、设计约束和内容摘要。分发范围见 [ADR 009](../../docs/adr/009-agent-ready-contracts-and-distribution.md)。

---

## 将 Storybook 页面导出到 Figma

仅在获准向指定目标导出时，按[导出与回读步骤](./SKILL.md#export-a-storybook-page-to-figma)选择正确的 Story、尺寸与状态，检查图层可编辑性、实际字体和窄屏适配。参考链接本身不授权写入。

## 验证产物

按改动范围选择检查，从仓库根目录执行。

- **页面或局部 UI 改动。** 在实际 Storybook 或页面预览验证受影响的行为，并运行相关定向检查。核对受影响宽度下的布局、焦点和裁切。
- **共享组件交互改动。** 运行相关 Storybook 或浏览器测试，并在实际调用模块或页面复验。焦点、键盘、Portal 和滚动等行为改动均适用，包括公开 API 保持原样的情况。
- **文档或技能改动。** 检查链接、可运行示例及依赖改动文件的生成产物。
- **新增共享组件、公共 API 变更、底层迁移或跨包改动。** 运行 `pnpm validate`，并验收受影响的消费者。用户要求完整实现验证时也使用该命令。同时运行适用的浏览器检查，Storybook 产物受影响时还需构建 Storybook。

---

## 包边界与隔离

`packages/design-system/` 是供 Canvas、Storybook 和页面原型使用的工作区源码包，必须独立于应用运行环境：

- 不引入 Next.js、Motion、Zod、Design Labs 或 Astryx 运行时模块。
- 不把 Token 数值复制到应用专属样式表中。
- 保持 `tokens/**/*.tokens.json` 为 Token 的唯一来源。

Canvas 和 Storybook 通过公开导出使用该包；页面原型负责页面组合和可序列化的方向解析。

---

## 代码生成流程

用户要求制作 YAMI 页面或组件时：

1. **先匹配现有页面。** 对于商品列表、详情、搜索、首页或活动页，先查看 [`../prototypes/pages/`](../prototypes/pages/)，优先复用最接近的维护页面组合。
2. **先读取使用组件的契约。** 修改或组合组件前，阅读 `meta.json`、`usage.md`、相关 Story 和公开导出，不能只看属性表。操作类组件须阅读 [Button 用法](./components/Button/usage.md) 和 [ButtonGroup 用法](./components/ButtonGroup/usage.md)。不要重新定义 `tokenBindings`。
   实现横向列表前，先确定滚动区域的边界。移动端贴屏幕边缘的列表把内容留白放进滚动容器。卡片或弹层内的列表沿用宿主边界。参考[横向列表布局示例](./components/HorizontalScrollList/usage.md#scroll-boundaries)。
3. **使用语义 Token。** 例如在[生成的 CSS](./generated/tokens.css) 中核对 `:root` 与 `.dark` 下的 `--text-emphasis` 和 `--button-primary`，按需确认语言和视口覆盖规则。
4. **加载同版样式。** 消费项目按安装版本的[样式入口](./DISTRIBUTION.md#样式主题与语言)接入，沿用项目已有主题。快速开始代码仅供示例。
5. **拒绝错误做法。** 对照 [`DESIGN.md → AI 常见错误做法`](./DESIGN.md)；有疑问时，拒绝该做法并说明原因。
6. **最后验证。** 按[改动范围选择检查](#验证产物)。涉及横向列表时，在实际页面预览中执行[窄屏验收](./components/HorizontalScrollList/usage.md#verification)。

---

## 相关文件

| 文件 | 用途 |
| --- | --- |
| [`README.md`](./README.md) | 包概览、目录结构和文案风格速查 |
| [`DESIGN.md`](./DESIGN.md) | AI、研发和 CI 校验共同使用的完整规范与规则 |
| [`DESIGN.compact.md`](./DESIGN.compact.md) | 面向设计师、产品经理和相关成员的 30 秒品牌概览 |
| [`decisions.md`](./decisions.md) | 各项规则与决策的原因 |
| [`CHANGELOG.md`](./CHANGELOG.md) | Token、组件和文档的版本记录 |
| [产品文案规范（草案）](./content/product-copy.md) | 品牌语气、语言格式、组件与交易用词、无障碍和评审 |
| [`motion/`](./motion/) | 动效模式、时长和缓动 |
| [`generated/tokens.css`](./generated/tokens.css) | 自动生成的 CSS 自定义属性，来源为 DTCG JSON 格式的 `tokens/*.tokens.json` |
| [`principles/`](./principles/) | AST 校验器和同步检查 |
| [`generated/catalog.json`](./generated/catalog.json) | 维护中的 Storybook 组件清单 |
| [`generated/registry.json`](./generated/registry.json) | 确定性的内部源码 Registry |
| [`../prototypes/pages/`](../prototypes/pages/) | 维护中的页面组合和 Storybook Story |
