---
name: yami-maintain-component
description: 设计、新增、排查、修复或迁移 YAMI 共享组件，维护公共 API、组件文档和 Storybook。Use for shared component changes, Base UI migrations and Docs. 用法查询与组件一致性评审用 yami-design-system，业务模块与页面调整用 page-design。
---

# YAMI 组件维护

## 确定范围与前提

- 只要求诊断、评估或维护方案时，核对获准的资料和现有行为，说明影响、证据与验证计划后停止。不写入、不升级依赖、不打包、发布或额外检索 Web 技术资料。
- 共享库写入需要明确授权、可定位的任务版本、对应源码和维护指南。页面或原型任务不自动授权修改共享库。缺少必要资料时给出可核实的影响分析，暂停相关写入，不在消费项目或其他仓库替代修改。
- 在目标仓库根检查工作区，保留已有改动。写入前完整阅读本入口和目标版本的[设计系统规范入口](../../../packages/design-system/SKILL.md)，修改 UI 时按需查[精简规范](../../../packages/design-system/DESIGN.compact.md)与[完整规范](../../../packages/design-system/DESIGN.md)。工程路径相对设计系统仓库根。

## 先确定改动位置

- 新需求沿用已核实的[组件选型结论](../yami-design-system/references/component-selection.md)，缺失时用 [yami-design-system](../yami-design-system/SKILL.md) 核对公开能力。已有组合能满足需求时不扩展 API。共享缺口按[组件设计与影响分析](references/component-design.md)决定扩展或新增，保留兼容性。
- 修复尽量先复现，改造前保留可复核的基线。对照独立 Story 和真实调用方，核对版本、挂载组件和触发条件。仅宿主复现时优先排查调用处，页面范围的处理交还 [page-design](../page-design/SKILL.md)，不改共享默认值。独立复现后先定位原因，再改受影响部分。仅更新文档时核对实际契约和展示位置即可。

## 按影响选择资料

| 任务 | 读取与执行 |
| --- | --- |
| 新建、调整样式或交互、对齐 shadcn 或迁移 Base UI | [组件实现](references/implementation.md)与[Web 技术指导](../yami-design-system/references/environment.md)。以实际安装版本为准，保留原语的焦点、键盘、事件与 ref 行为。默认覆盖中英文从左到右，保留已有兼容能力 |
| 更新 API、元数据、示例、导出或登记 | [契约、生成与兼容性](references/contracts.md)。新增组件完成登记，已有组件只同步受影响内容。按证据标记成熟度和 Figma 绑定 |
| 调整 Docs、Properties、Story 或预览 | [Storybook 维护](references/storybook.md)。同步真实组件、可复制代码与必要的交互测试，保留既有入口和 URL |

## 验证与交付

所有改动都按[变更文件与验证范围](references/verification.md)判断生成物及回归范围，包括只改 CSS 或 Story。新增共享组件、公共 API 变更、底层原语迁移、跨包改动或明确要求完整实现验证时，运行 `pnpm validate` 及适用的浏览器检查，复验受影响的消费者。缺陷修复优先补回归用例。交互变化要实际操作键盘、焦点和核心路径。实际共享包变更按[版本约定](references/contracts.md#记录-changeset-和兼容性)处理 Changeset。

说明实际变化、消费者影响、兼容性、验证结果和缺口。提交、推送、合并或发布按各自授权执行。
