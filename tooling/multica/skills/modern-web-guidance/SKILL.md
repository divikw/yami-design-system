---
name: modern-web-guidance
description: 在实现或修改 Web 原型、组件、HTML、CSS 和客户端交互前，按需查询 Google Chrome 的 Modern Web Guidance，并在验收时核对采用结果。
---

使用 Google Chrome 官方发布的 CLI。当前验证版本 1.0.5，来源 https://github.com/GoogleChrome/modern-web-guidance 。不向项目增加运行时依赖。仅涉及 Figma、文案、方案说明、构建脚本和纯类型调整时跳过。

1. 在写前端实现前，根据实际需求拆出 Web 能力，以 2–5 个英文单词单独检索每个相关模式，如 load responsive images、manage dialog focus。只发送通用技术词，避免内部需求、源码、客户或商品信息进入查询。
2. 使用 Node 22 以上，在独立的临时目录执行查询，避免 pnpx 修改任务仓库的 pnpm-workspace.yaml。运行 `pnpx modern-web-guidance@1.0.5 search "load responsive images" --skill-version 2026_12_03-43a3eefc`。按返回描述选择命中的条目，再执行 `pnpx modern-web-guidance@1.0.5 retrieve optimize-image-priority`，替换为实际匹配的 ID。若返回文件，读完指南。无关结果换一个具体说法重查一次。网络不可用可用本地缓存重试，仍不可用则标明缺口，沿用已验证的 YAMI 实现。
3. 在 YAMI 组件公开 API、语义 Token 和项目浏览器范围内应用建议。已有组件负责的焦点、键盘和交互行为先验证，避免重复实现。核对浏览器支持与降级。例：首屏 LCP 候选图避免 lazy，只提高真正关键资源的优先级，非首屏商品图保留 ProductCard 的默认懒加载。
4. 交付时核实实际结果，简述采用的一条建议或无法验证的原因。指南检索不代替类型检查、设计规则、真实渲染及交互验收。仅在用户提出全项目旧模式审计时考虑 legacy-scan，逐项人工复核。
