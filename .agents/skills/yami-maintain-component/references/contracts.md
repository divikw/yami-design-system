# 契约、登记和兼容性

## 同步组件契约

以 [component schema](../../../../packages/design-system/schema/component.json) 和 [契约检查器](../../../../tooling/design-system/check-contracts.mjs) 为准填写 `meta.json`，不要从邻居复制未实现的声明。

| 字段 | 当前项目约定 |
| --- | --- |
| `$schema`、`name` | `$schema` 为 `../../schema/component.json`；`name` 必须等于 PascalCase 目录名 |
| `category` | 只能使用 `action`、`composite`、`display`、`form`、`layout`、`navigation` |
| `status`、`version` | 状态只允许 `experimental`、`beta`、`stable`；版本遵循语义化版本，不能把 `draft` 写进 status |
| `description`、`figma` | 描述实际职责；未绑定设计时使用真实的 null/说明 |
| `props`、`variants` | 与实现的类型、必要性和默认行为一致 |
| `exports`、`composes` | 所有成熟度都登记入口的全部运行时符号，可附公开类型。核对包根导出的值与入口一致。组合依赖只写实际使用的组件 |
| `tokens`、`tokenBindings`、`rules` | 引用存在的 token/ruleId；绑定对应真实 CSS 属性、选择器和必要媒体条件，绑定 token 也必须列入 tokens |
| `accessibility` | 记录实际语义、键盘行为、焦点、名称及触达尺寸，不把声明当成已通过的测试 |
| `dependencies` | 显式列出 `runtime`、`peer`、`devOnly`，与真实依赖匹配 |
| `usageRef`、`examples` | `usageRef` 为 `./usage.md`；示例为可解析的 `./examples.tsx#NamedExport` 等真实文件与命名导出 |
| `testing` | 交互组件用有意义的 `play` 验证行为；纯布局组件可以声明 `interaction: not-applicable` 并说明理由 |

新组件在证据尚不完整时先用 `experimental`；已有明确成熟度要求时按真实证据处理。不要仅为通过检查而标记 stable、声称测试已覆盖或把交互标为不适用。

`exampleKind: "copyable"` 用于整份可复制的源码示例，契约检查会核对公开导入、类型和命名导出。未标记的示例默认仅供演示，直接导入 fixtures 的标为夹具。消费方示例单独放在 `distribution/knowledge/examples/` 并按同版安装包验证。业务别名、适用条件和易混淆项维护在[检索词表](../../../../packages/design-system/component-intents.json)。`usage.md` 解释何时使用、何时不使用、组件与宿主职责、props/默认值、状态、响应式、无障碍及使用示例。中英文分段可使用文档加载器支持的格式：

```markdown
<!-- locale:zh -->
# ComponentName — 使用说明

<!-- locale:en -->
# ComponentName — Usage
```

将示例中的 ComponentName 替换为实际名称，并写入完整说明。每个语言段从一级标题开始；不要新增与已有 Docs 模板重复的说明页面。

## 导出、登记和生成

新增时完成全部登记；编辑时核对并更新实际受影响的契约、导出和产物。

1. 在组件的 `index.ts` 导出组件与公共类型，并加入 [components/index.ts](../../../../packages/design-system/components/index.ts) 的 barrel。`package.json` 已提供 `./components/*` 子路径；常规新增组件无需再添加一条 package exports。
2. 在 [DESIGN.md](../../../../packages/design-system/DESIGN.md) 的 Components 区添加精确格式的登记标题：

   ```markdown
   ### ComponentName — `components/ComponentName/`
   ```

   替换为实际名称，补充职责、API/状态、token 和文档链接。`check:components-in-doc` 会检查目录与此标题的双向一致性。
3. 按[变更文件与验证范围](verification.md#先按变更文件同步生成物)更新相关生成物。Catalog 从 `components/*/meta.json` 发现组件；Registry 自动读取组件包、契约、Story 和示例并计算内容摘要。不要手写 generated JSON 或摘要，也不要宣称这是 shadcn registry。
4. 留意 stable 首次注册的顺序：`generate:registry` 的前置契约检查要求 stable 组件已存在 registry item。新组件先以 experimental 生成条目；满足 stable 的公开导出、Showcase、交互证据和 registry 要求后，再按需要提升成熟度并重新生成，不能绕过检查伪造条目。
5. 检查生成 diff 仅包含这次组件及其必要索引变化。不要扩大到无关分类重组、组件改名、全局视觉调整或发布操作。

## 记录 Changeset 和兼容性

按 [版本维护指南](../../../../docs/maintainers/zh/maintain-releases.md) 为实际共享包改动记录 Changeset；组件 `meta.json.version` 不能替代包级变更记录。

本仓库共享包保持 `private: true`，通过 Changesets 配置的 `privatePackages.version: true` 纳入版本记录，`privatePackages.tag: false` 关闭私有包打标签。若 CLI 提示 `No versionable packages found`，检查私有包配置与 ignore，不通过删除包的 private 标记绕过。

1. 在根目录运行 `pnpm changeset`，将生成的 `.changeset/*.md` 纳入本次交付。新增公共组件涉及 `@yami/design-system`；只有实际修改了其他共享包时才一并选择。遵循 [Changesets 配置](../../../../.changeset/config.json)，不为已忽略的 `@yami/canvas`、`@yami/storybook` 应用包添加发布记录。仅修改技能说明时不创建组件或共享包 Changeset。
2. 依据实际 API、兼容性影响和当前发布规范选择 `patch`、`minor` 或 `major`，遵循已确认的版本决策；仅在无法从任务与规范确定且会影响交付时澄清。记录新增能力、受影响组件与调用方、参数/默认值是否保持，以及视觉、交互、数据形状的变化。存在破坏性影响时补充迁移步骤、验证范围和已知限制；交付说明记录真实的代码基线与回退基线，尚未形成的 commit 不编造。
3. 运行 `pnpm changeset:status`，检查记录可被解析，待处理状态包含本次实际受影响的包及预期变更级别；同时核对新增 Markdown 的包名和说明。状态命令通过不代表变更描述完整，`pnpm validate` 也不包含此检查。

当前配置关闭自动 Changelog 和自动提交，Changeset 不代表已发布或已部署；版本发布与部署按单独获授权的流程处理。
