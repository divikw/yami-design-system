# 按风险验证并交付

按[改动范围选择检查](../../../../packages/design-system/SKILL.zh-CN.md#验证产物)。先验证可观察行为，优先复用能发现本次回归的定向检查。

## 先按变更文件同步生成物

只读任务不生成文件。实际改动后以任务版本的[命令](../../../../package.json)、[Catalog](../../../../tooling/catalog/build.mjs)、[Registry](../../../../tooling/registry/build.mjs)和[迁移映射](../../../../tooling/migration/build-migration-map.mjs)为准。以下适用于当前仓库，多个条件命中时按依赖顺序合并执行。

| 变更文件 | 操作 |
| --- | --- |
| 组件目录内的实现、CSS、入口、主 Story、已登记示例、`usage.md`，或 Registry 中的基础文件（含包内 `SKILL*.md`） | 即使 API 不变也会改变内容摘要。依次运行 `pnpm generate:registry` 和 `pnpm generate:migration-map` |
| 组件新增、删除、改名，入口、示例依赖、`component-intents.json` 或 `meta.json` 变化 | 先运行 `pnpm generate:catalog`，再更新 Registry 和迁移映射。新组件按[登记规则](contracts.md)处理 |
| Token 源文件有变化 | 运行 `pnpm generate`，已覆盖 Token、Catalog、Registry 和迁移映射的生成顺序 |
| 仅更新应用中的 Docs 模板、页面或工作区 Skill | 核对实际依赖，未触及上述输入时不重建组件库索引 |

生成后检查差异并运行 `pnpm check:generated`。契约变更同时验证 `pnpm check:design-system-contracts`，已由 `generate:registry` 执行时无需重复。新增共享组件、公共 API 变更、底层原语迁移、跨包改动或要求完整实现验证时运行 `pnpm validate`，其中包含以上两项检查，仍需先生成受影响的文件。

## 按风险验证实际行为

验收页面、模块和 Storybook 草稿时，核对源码的实际导入。例如侧边抽屉复用 YAMI `Drawer`，锚定浮层复用 YAMI `Popover`。`pnpm check:boundaries` 检查页面源码、Story 和草稿辅助代码的 Base UI 直接导入，找到对应的 YAMI 导出时报错，缺少对应导出时提醒并允许通过。

| 改动 | 验收重点 |
| --- | --- |
| 新增组件 | 公共包导入、契约/注册、Docs/PC/Mobile 入口、核心状态与边界 |
| 样式/尺寸 | PC/Mobile 实际页面、长文本与窄容器、明暗主题、受影响消费者；对比原基线 |
| 标题与内容间距 | 按[模块间距规则](../../../../packages/design-system/SKILL.zh-CN.md#模块间距)核对容器的 gap、间距 Token，以及受影响视口中的实际距离 |
| 行为/API/底层迁移 | 受控与非受控、默认值/事件、禁用与只读、键盘和焦点；表单组件检查提交值、校验及 reset；浮层检查 Portal、碰撞、滚动锁定、Escape 层级与焦点恢复；只检查组件实际支持的行为 |
| Docs/模板 | 按 [Docs 验收](../../../../apps/storybook/.storybook/component-docs-template.md#docs-验收)检查单组件文档或共享模板的接入页面与交互 |
| 仅工作区技能（`.agents/skills/`） | 检查技能格式、入口引用、本地链接及规则与当前源码的一致性。组件库三个 Skill 用 `node tooling/design-system/skill-evaluation.mjs --components` 检查入口和用例输入。若有实际评测记录，在命令末尾追加对应的 `result.json` 路径。用例加载成功仅说明输入有效 |
| 包内技能（`packages/design-system/SKILL*.md`）或组件 `usage.md` | 检查文档链接、示例和上表中的生成物 |

涉及示例背景时，在宽屏和窄屏的 Docs 中分别检查浅色和深色主题。检查背景是否从展示区边缘连续覆盖到 iframe 内，内容是否因额外容器而挤压或换行，以及各款文字和描边在对应底色上是否清晰。

涉及横向滚动布局时，在实际宿主中执行[窄屏验收](../../../../packages/design-system/components/HorizontalScrollList/usage.md#verification)。

组件逻辑与语义使用 `packages/design-system/tests/`。真实布局、键盘、浮层和响应式使用 Story `play` 或 `apps/storybook/tests/`。共享交互改动、底层迁移和 API 改动按[改动范围规则](../../../../packages/design-system/SKILL.zh-CN.md#验证产物)复验实际调用模块或页面。行为预期以已安装 Base UI 的实际契约为准，分别核对焦点、选择等状态。

定向测试通过现有命令追加真实文件路径：

```sh
pnpm --filter @yami/design-system exec vitest run <test-file>
pnpm --filter @yami/storybook exec vitest run --project=browser <test-file>
pnpm --filter @yami/storybook exec vitest run --project=storybook <story-file>
```

- 涉及 Storybook 构建产物或 Docgen 时，先运行 `pnpm --filter @yami/storybook build`，再执行 `pnpm check:docgen`。需完整 Storybook 浏览器回归时运行 `pnpm test:storybook`。
- 涉及 Changeset 时按[契约与兼容性](contracts.md#记录-changeset-和兼容性)验证；发布验收以[版本维护指南](../../../../docs/maintainers/zh/maintain-releases.md)为准。

有 UI 改动时实际打开受影响的 Docs、PC 和 Mobile 页面，确认运行服务来自当前工作区及当前代码。检查点击、键盘、禁用、展开/关闭和响应式等相关状态，以及共享改动影响的页面；只需覆盖本次相关行为。构建通过不等于视觉或交互验收通过；没有变更前证据时，不声称“与原版完全一致”。

交付报告包含实际改动、兼容性/消费者影响、可打开的 Storybook 入口、必要的生成与 Changeset 结果、已通过和未完成的验证。失败先定位原因，不掩盖问题或顺带修改无关功能。提交、推送、合并和部署遵循用户本次授权范围，不由维护技能自动触发。
