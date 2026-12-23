# YAMI 组件检索与原型实测 · 2026-12-23

按[三阶段计划](ai-component-and-prototype-plan.md)在本地执行。起点为 `f2c43a946ec387f3b13186900778c7a9971ccb4c` 加工作区已有 30 项改动。使用 Node 24.18.0、pnpm 11.20.0、Python 3.14.5、TypeScript 编译器 API 6.0.3 和 tsc 7.0.2。真实任务使用源码包 0.1.0、Vite 8.4.4 和 Playwright 1.66.0 Chromium。

**结果**　61 个登记组件的 201 个运行时导出全部有元数据。10 个中英文业务查询都在组件组首位返回目标。六份独立生成的原型首次编译通过 4 份，首稿关键操作通过 5 份。修正页面和本地预览入口后，编译和操作均通过 6 份。没有同条件的历史生成记录，不能计算生成质量提升幅度。

## 一、公开接口和检索

旧契约检查通过，实际漏记 Checkbox、HorizontalScrollList、useHorizontalScrollList、RadioGroup、Tabs。现在[契约检查](../../../tooling/design-system/check-contracts.mjs)和打包共用 TypeScript 导出解析，对照组件子路径、包根、元数据及 Registry。4 个组件的 5 项遗漏已补。25 项仅类型导出允许省略元数据，已声明的名称均需真实存在。包根另有单文件 [SectionHeading](../../../packages/design-system/components/SectionHeading.tsx)，没有独立登记目录，故包根运行时总数为 202。没有新增组件导出。

[短目录](../../../packages/design-system/generated/components.md) 10,246 B，[结构化索引](../../../packages/design-system/generated/components.json) 35,628 B，完整 Catalog 从 427,559 B 变为 427,826 B。13 个高频组件补充了[业务词和使用提示](../../../packages/design-system/component-intents.json)。示例区分内部演示、夹具和可复制代码。FilterChip 去掉了内部图标依赖，ProductList 记录筛选和加购结果。负例覆盖漏报、虚构导出、别名、仅类型转导出、私有路径和错误 JSX 参数。

### 同一组查询的前后对照

使用 `python3 tooling/page-design/lookup.py --templates '查询词'`，每组最多三项。两次各查 12 次，每词一次。字节按标准输出的 UTF-8 长度计，含换行。表中列出所有返回项，组内按排名排序。括号内是不同于原查询的命中词，未标注时完整匹配该词。旧版没有组件组。

| 输入 | 原结果 | 当前页面、模块或参考 | 当前组件 | 返回 B，前 → 后 |
|---|---|---|---|---:|
| 商品卡 | 空 | 货架 | ProductCard | 238 → 1,697 |
| product card | 空 | 货架 | ProductCard、Card（card） | 241 → 2,686 |
| 加购 | 空 | 货架 | ProductCard、ProductList | 235 → 2,411 |
| 横滑商品列表 | 结果页（商品列表） | 结果页（商品列表）、货架、网格（商品列表） | ProductList | 576 → 2,034 |
| product rail | 空 | 货架 | ProductList | 241 → 1,384 |
| 筛选弹层 | 筛选栏和参考 02（筛选） | 组合弹层、筛选栏和参考 02（筛选） | FilterChip | 987 → 1,895 |
| search filters | 空 | 组合弹层 | FilterChip | 243 → 1,308 |
| all filters | 组合弹层 | 组合弹层 | FilterChip | 576 → 1,299 |
| 同时选择多个品类 | 空 | 空 | FilterChip、Checkbox（多个品类） | 253 → 1,585 |
| 切换同级面板 | 空 | 空 | Tabs | 247 → 1,193 |
| cardinal | 空 | 空 | 空 | 237 → 309 |
| 无关需求 | 空 | 空 | 空 | 241 → 313 |

10 个业务词中原有 3 个得到非空结果，其中只有 all filters 直接命中所需模块。现在 10 个均有目标组件，2 个无关词仍为空，附调整提示。完整查询输出共 4,315 → 18,114 B。增加了组件、命中依据、限制和下一步文件，单次结果比原来的空结果大。只查组件可用 `node tooling/catalog/lookup.mjs "加购" 1`。未测模型输入成本或后续追问次数。

后续阅读从组件的 `components/<名称>/usage.md`、示例和契约开始。货架看 [EcommerceHome](../../../packages/prototypes/pages/EcommerceHome/EcommerceHome.tsx)，结果页及网格看 [SearchResultsPage](../../../packages/prototypes/pages/SearchResultsPage/SearchResultsPage.tsx)，筛选看 [工具栏](../../../packages/prototypes/pages/SearchResultsPage/ProductFilterToolbar.tsx) 和 [组合弹层](../../../packages/prototypes/pages/SearchResultsPage/AllFiltersDialog.tsx)。参考 02 仅作构图线索。单组多选清除草稿后需确认，跨组弹层的 onClear 会通知宿主。

### 版本边界

- 当前工作区文件查询立即可用。源码 MCP 按提交读取，旧 HEAD 只能回退到该提交的 Catalog 和名称检索。本次未提交，不能从旧 HEAD 读到新增的中文别名。
- 本地构建的私有候选包 1.0.0-candidate.1 和配套 MCP 0.1.0-candidate.9 沿用[发行范围](../../../packages/design-system/distribution.json)。8 个稳定入口和仅从子路径使用的 Beta Header。已验证安装快照中的商品查询、FilterChip 空结果、版本冲突拒绝和分页。截图不能证明组件实际复用。
- 本轮 [Changeset](../../../.changeset/catalog-usage-lookup.md) 为 patch。仓库合并计算为 major，来自既有 ProductCard 变更和 Sheet 移除。未发布候选包。

## 二、原型制作和真实任务

继续使用 [yami-design-system](../../../.agents/skills/yami-design-system/SKILL.md)、[yami-maintain-component](../../../.agents/skills/yami-maintain-component/SKILL.md)、[page-design](../../../.agents/skills/page-design/SKILL.md)。共用规范回到包内中英文文档，使用约束、运行示例和安装知识分别由 usage、examples 和同版本快照维护。补充了[原型指南](../../../.agents/skills/page-design/references/prototype.md)与[模板组合](../../../packages/design-guidance/templates.json)。保留分析、只读评审、局部编辑和变体边界。方案已定且制作方式未指定时，仍由用户选择 Figma 或本地原型。

指南中的最小 Story 在 Storybook 与 PROTOTYPE 以 375px 跑过确认、清草稿、Esc 返回及回焦，验证后移出项目列表。工作站 H5 PDP 同宽切换 V1 → V2 → V1，可见缩略图为 0 → 20 → 0，购买栏均为 375 × 64px。两版分别验证规格、数量 2 和加购结果。

### 六次独立生成

[固定简报、输入及判据](../../../packages/design-system/evals/prototype-cases.json)每项交给单独的 Codex 会话生成一次。指定 page-design 主导、yami-design-system 辅助，在各自的本地目录运行英文 LTR 页面。六次都使用同一模型环境，未测自动路由、跨模型差异或真人盲评。结果由任务作者自测，汇总时复核了源码、首稿记录、截图、类型与构建后的实际操作。

| 任务 | 首次编译 | 首稿结果与最终复测 | 查阅文件 B | 页面返工 |
|---|---|---|---:|---:|
| H5 商品详情 | 通过 | 缺货禁购，10 sheets 加入 2 件再加 1 件，明细累计 3 件。360px 可达末尾 | 695,688 | 0 |
| PC 搜索结果 | 通过 | 12 件筛至 2 件，可排序、清除空结果、保留条件重试。修正默认 8px 页面外距 | 714,257 | 1 |
| 筛选弹层 | 失败 | 预置入口缺 3 个 CSS 类型声明。补齐后原代码通过 375 和 1280px，多选、清除、确认、撤销与回焦均通过 | 313,314 | 0 |
| 横滑推荐 | 通过 | 6 件商品，320 和 360px 首尾各 16px。标题进详情可返回，加购不跳转 | 468,221 | 0 |
| 购物车数量 | 通过 | 失败保留 1 件 5 美元，重试 2 件 10 美元，范围 1–12。修正 320px 提示遮住合计，复测两者相隔 9px | 443,156 | 1 |
| 局部变体 | 失败 | CSS 导入缺声明，改用 CSS Modules。恢复相邻文字字号和标题位置。首稿商品和 Help 链接只改变地址，补齐共用预览入口后复测通过 | 419,824 | 2 |

**首稿计分**　组件命中 6/6，设计系统公开导入 6/6（共 30 次符号导入，含类型），编译 4/6，关键操作 5/6，保护区域 5/6。原版源码均保留，局部变体首稿因链接无可见内容和相邻区域样式变化扣分。首稿实际引用 Token 的 5 份全部有效，变体首稿未直接引用，终版 6/6 均有效。首稿和终稿分别通过原型设计规则检查。

- 4/6 份沿用了整页、筛选工具栏、商品货架组合或原版模块，适用的 4 项全部复用。另两份只复用组件。单组草稿不需要跨组弹层，CartRow 缺少数量错误接口且要求额外商品信息，所以复用 QuantitySelect、Button 和金额函数。
- 首次浏览器脚本直接跑完 2/6。修正通知焦点、图片节点、标题内距和重复链接文本的测试断言共 5 次。关键操作按原始应用代码计，包含修正测试后重放首稿。局部变体首稿的版本切换和加购通过，链接和样式对照失败。测试修改、预览入口修正和 4 次页面返工分开统计。
- 读取量按各任务记录的显式查阅路径去重，部分查阅按整文件计。变体、筛选统计到首次编译，其他任务包含部分调试阅读。各自范围见 observations.md，不直接横比。未取得实际模型消耗、单价或人工用时。记录中的秒数是首稿文件生成到观察记录落盘的时间窗口。

### 已知边界

- 局部变体采用页面内的插槽样式固定两列。390px 时 Help 从 y=340 移到 y=845，需滚动访问，1280px 双列卡片宽至 576px。原稿未提供商品图。
- 1280px 从 V2 返回 V1、原稿从窄屏切到桌面时都捕获到 ResizeObserver 通知延后警告。观测到 [ProductList 更新列数](../../../packages/design-system/components/ProductList/ProductList.tsx)时容器宽 1264px，高从 332 变为 404px，随后十帧无新增通知。操作与布局断言通过。本轮保留共享组件逻辑，未屏蔽警告。
- 使用本地模拟库存、失败和交易。详情页用同款本地主图，静态预览的其他远端图片使用占位图。未验证远端资源、真实交易或真机 Safari。P2 仅在能核验 Figma 组件映射，或真实消费项目反复出现能力缺口时再评估。

## 三、复核和证据

### 代码审查后的定向回归

- 源码 MCP 从仓库根目录和包目录启动时都按仓库根路径查找索引。旧 HEAD 实测回退到同版本 Catalog。有索引的情形用同目录的已提交 Catalog 路径及工作区索引隔离模拟，两个目录都命中 ProductCard、ProductList 和 Tabs。
- 明确设为 `null` 的组件子路径不能再由通配符放行。待复核的 Agent 记录单列，排除在指标分母及读取量、返工统计之外。证据齐全的失败首稿照常计入。11 项定向工具测试及 61 个组件契约检查通过。
- 首次检查只验证了地址和返回。复核首稿确认两个版本均未显示商品及帮助内容，关键操作由 6/6 更正为 5/6。复测时在原稿和变体的入口分别用 [LocalVariantPreview](../../../packages/design-system/evals/fixtures/LocalVariantPreview.tsx) 包裹页面，保留原始输入。两项[浏览器回归](../../../apps/storybook/tests/LocalVariant.browser.test.tsx)通过。开发预览和静态预览均验证了六个商品、Help、360/390/768/1280px 的版本往返、焦点及独立加购、直达链接关闭和 320px 触屏模拟。

### 本轮审查前的完整验证

`pnpm validate` 通过，包含 lint、类型、边界、契约、9 页验证、7 个原型设计文件、147 项工具测试及工作区测试。两轮生成的 69 个文件摘要一致，涵盖 423 个运行时 Token、61 个组件、62 个 Registry 项和 669 项迁移映射。三个 Skill 均通过格式与链接检查，评测工具测试 38 项通过。默认 8 个任务和 12 个组件专项保留并校验输入，未将它们计入真实生成结果。原有静态综合评测 15/15。

Storybook 静态构建和文档检查通过，含 61 份组件指南及 765 个索引条目。相关浏览器测试 124 项、页面工具测试 14 项、预览宿主回归 5 项通过。独立 Next 与 Vite 消费项目从本地包安装，均通过类型、生产构建、两代 stdio MCP 和浏览器验证。

以下命令在仓库根执行。最后一条需要本机留存的六份结果。仅当记录、任务输入和证据摘要匹配时才能汇总，模拟记录另列。

```sh
pnpm check:design-system-contracts
pnpm check:generated
pnpm check:boundaries
pnpm evaluate:design-system-skill
node tooling/design-system/skill-evaluation.mjs --components
node --test tooling/design-system/skill-evaluation.test.mjs
node tooling/design-system/skill-evaluation.mjs --prototypes packages/prototypes/dist/ai-plan/*/result.json
```

- 本机 `packages/prototypes/dist/ai-plan/<任务 ID>/` 保留 brief.txt、first.tsx、App.tsx、observations.md、浏览器脚本、日志、截图和 result.json。六份记录的 296 个原始证据文件保留，另校验 `local-variant/retest-links/` 下 18 份补充材料，含原始评分记录。输入摘要与生成前固定的值一致。补丁摘要按初次汇总时、写本报告前工作区变更文件的 SHA-256 清单计算。
- 本机 `dist/ai-plan/evidence/` 保留前后查询、工作区摘要、各阶段验证与静态预览回归日志。安装验证回执在 `dist/ai-plan/verified/candidate-verification/result.json`。六份页面另用现有 Vite 构建为本地静态预览，逐项重跑关键操作。预览文件在 `dist/ai-plan/six/`，这些本地材料均不纳入仓库发布。
