# YAMI Design System

按本次任务选用仓库内的入口，沿用当前组件、设计令牌和生成流程。

- 仅启动、打开或检查本地 Storybook 或设计工作站（PROTOTYPE）是否可用时，直接查 [README](README.md) 和 [package.json](package.json) 确认入口与启动命令，不加载 Skill。
- 共享组件、组件文档和 Storybook 的开发与维护用 [yami-maintain-component](.agents/skills/yami-maintain-component/SKILL.md)。查现有组件与令牌用 [yami-design-system](.agents/skills/yami-design-system/SKILL.md)。
- 整页和购物流程用 [page-design](.agents/skills/page-design/SKILL.md)。专题页编排用 [page-orchestration](.agents/skills/page-orchestration/SKILL.md)，生成后验收用 [page-review](.agents/skills/page-review/SKILL.md)。
- 产品文案用 [ux-writing](.agents/skills/ux-writing/SKILL.md)，包括只比较界面文字的字符数、空格或长度差。单点修改无需启动整页流程。

对齐 shadcn 或 Base UI 组件时，默认覆盖中英文从左到右布局。仅在明确要求时增加 RTL 专属配置、示例、文档章节或验收项。保留已有兼容能力。

按改动运行相关测试。交互改动在实际界面验证键盘、焦点和主要操作。涉及生成物时修改源文件并核对生成结果。
