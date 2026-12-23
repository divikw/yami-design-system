---
name: yami-design-system
description: 查询 YAMI 设计规范、Token 和组件 API，比较选型、解释公开组合用法、审查组件一致性。Use for component lookup, selection, usage and conformance. 业务模块与页面体验由 page-design 主导，共享组件改动由 yami-maintain-component 主导。
---

# YAMI 设计系统使用

按用户要解决的问题选择入口。即使给了整页截图或源码，只问某个组件怎么用、选得对不对、有没有真实复用时，由这里回答。只查用法、选型或评审时，允许查目标契约和检查获准的现有界面，给出依据、结论和限制后停止。不改文件、不启动制作、打包、发布或额外的 Web 技术检索。

## 确定目标版本

- **设计系统源码仓库**　修改或验证 UI 前完整阅读[设计系统规范入口](../../../packages/design-system/SKILL.md)。单项查询直接核对相关资料。先查[源码短目录](../../../packages/design-system/generated/components.md)或按[业务词检索](references/environment.md#在设计系统源码里工作)，需要完整元数据时查 [Catalog](../../../packages/design-system/generated/catalog.json)，核对[公开导出](../../../packages/design-system/components/index.ts)、类型、`meta.json`、`usage.md`、示例和 Story。常用组件表仅列示例。
- **消费项目、工具查询或资料有限**　按[版本与资料来源](references/environment.md)核对目标项目的安装版本、公开导入和同版资料。源码中存在的组件可能未随该版本发布。没有 MCP 时查本地契约，只有截图时标明无法核实的实现或绑定。
- **Token**　按用途查设计规范和目标版本的 CSS 声明，核对语义、主题、作用域和实际值。反例不能作为可用变量。缺少所需 Token 时说明缺口，不自行创造名称或复制原始值。

## 选型、用法与评审

1. 选型时按[组件选型](references/component-selection.md)核对操作语义和适用条件。即使指定了组件，也要检查它能否表达所需行为。已满足时直接沿用，有冲突时先说明证据和替代方式。
2. 示例、组合与组件一致性评审按[使用与验证](references/component-usage.md)核对公开接口、实际渲染、状态与样式。给代码只用已核实的公开导入。简单问题只回答相关项。
3. 业务模块、页面或购物路径由 [page-design](../page-design/SKILL.md) 组织体验与业务状态。确需改变共享契约或修复共享实现时，交由 [yami-maintain-component](../yami-maintain-component/SKILL.md) 评估，写入需获授权。作为辅助时只返回选型、证据和约束，原任务继续负责交付。

独立使用时，先看本 Skill 内的参考文档。缺少其他 Skill 或仓库资料时按现有证据回答，说明影响判断的缺口。
