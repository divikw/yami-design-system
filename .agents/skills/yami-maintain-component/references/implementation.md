# 使用 Base UI 实现 YAMI 组件

新增时使用 PascalCase 目录和公共符号，按相邻组件风格创建；编辑时只更新受影响的文件：

```text
packages/design-system/components/<Name>/
  <Name>.tsx
  <Name>.module.css
  index.ts
  meta.json
  usage.md
  examples.tsx
  <Name>.stories.tsx
```

CSS 文件只在有组件样式时创建；只有真实设计绑定需要维护时才添加 `<Name>.figma.tsx`。有必要的测试按现有位置放在 `packages/design-system/tests/` 或 `apps/storybook/tests/`，不创建空测试、占位文件或无依据的变体。

- 先查看 [共享包依赖](../../../../packages/design-system/package.json)、锁文件和已安装 `@base-ui/react` 的 exports/类型/实现。需要查阅上游时使用 Base UI 官方文档及源码，并核对版本；“同步最新规则”不意味着自动升级依赖。
- 交互和无障碍行为优先由 Base UI 原语管理；YAMI 管理视觉、token、尺寸和业务所需的公共接口。组合方式可参考 shadcn/ui 的 Base UI 版本，但不能把它的封装名称当作 Base UI 导出，也不照搬其视觉样式。
- 调整组件交互时，优先通过 Base UI 的公开 API 修改 YAMI 封装。只有确认问题出在 Base UI 本身时，才考虑升级到包含修复的版本，或在修复发布前用 `pnpm patch` 维护临时补丁。
- 没有对应原语时，按实际需要使用原生 HTML/CSS 或 Base UI 的 `useRender`/属性合并工具；参考现有 AspectRatio、Badge，不能虚构 `@base-ui/react/badge` 等入口。不要为静态展示强加状态层，不重新引入 UI SDK。
- 使用 React、TypeScript 和项目已有基础组件；共享包不得依赖 Next.js、应用路由、Design Labs 或其他应用运行时。保留 Base UI 所需的事件、ref、ARIA 和 data 属性，避免二次维护同一套键盘、焦点或开关状态。
- 公开 props 只覆盖已确定的使用场景；业务请求、商品数据获取、页面导航和异步业务状态由宿主负责。支持真实需要的 HTML 属性、ref、可访问名称与状态传递。
- 优先消费现有语义 token；需要新增 token 时修改 `tokens/**/*.tokens.json` 的源文件，再生成产物，不手改 `generated/tokens.css`。
- 遵循完整规范的语义颜色、字号、圆角、触达尺寸、键盘焦点和禁用状态。导航使用真实链接，操作使用按钮。移动端保留按下/焦点反馈，不引入桌面鼠标 hover 效果。
- 调整表单时，按 [Input 用法](../../../../packages/design-system/components/Input/usage.md)和 [Field 用法](../../../../packages/design-system/components/Field/usage.md)选择规格、标签、填写提示及校验反馈。让实际组件、Storybook 预览和可复制代码遵循同一契约。
- 覆盖必要的长文本、窄容器、禁用、加载、空状态等边界；仅实现该组件实际拥有的状态，不替宿主增加业务流程。
