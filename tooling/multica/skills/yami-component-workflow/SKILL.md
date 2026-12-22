---
name: yami-component-workflow
description: 为 YAMI 选择、组合、创建和维护组件，区分页面业务模块与设计系统共享组件，检查契约与消费者。
---

选型先查任务版本 tooling/multica/component-policy.mjs 的业务场景和对应组件 usage、Story。内容分区和可叠加筛选分开判断，成组商品查列表内置的单元格。按模块记录候选、采用的公开组件、参考路径与例外原因。基础容器、相同样式和仅导入都不能证明复用。现有契约有冲突时报告具体缺口，在受理阶段解决。

先查 yami-design-source 目录和任务仓库的公开导出、usage.md、示例与 Story。现有组件能完成需求时直接复用，按职责组合。说明公开属性、交互状态、键盘操作、窄屏与长文案行为。页面专用组件跟随原型，业务数据与回调由宿主负责，不写入共享库。

用户要求新增或修改共享组件时，先完整读取仓库 .agents/skills/yami-maintain-component/SKILL.md 和 packages/design-system/SKILL.md，按任务范围执行。核查最接近的已有组件与调用方，复用语义 Token，保持公开 API 兼容。同步实现、公开导出、meta.json、usage.md、examples.tsx、Storybook、测试及适用的 Changeset。新组件按证据标记成熟度，不伪造 Figma 绑定。

按维护指南再生成必要的 Catalog、Registry 和迁移映射，检查生成结果。验证目标尺寸、键盘与关键消费者。新增共享组件或变更公共 API 时运行 pnpm validate 和适用的浏览器测试。明确兼容性、差异和未覆盖项。修改共享库、发布、提交和推送分别遵循用户授权。
