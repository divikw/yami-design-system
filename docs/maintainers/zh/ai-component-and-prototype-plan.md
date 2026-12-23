# YAMI 组件检索、原型生成与 Skill 维护计划

本轮目标是让 AI 从业务描述找到正确的组件，使用目标版本的公开 API 生成可操作的页面，并在组件升级后及时发现知识偏差。按下列三阶段连续实施，每阶段先复现问题，再以同一输入复测。

## 范围与分工

| 入口 | 负责 | 交接条件 |
|---|---|---|
| [yami-design-system](../../../.agents/skills/yami-design-system/SKILL.md) | 查版本、检索、选型、组合用法、复用审查 | 说明采用依据、可用接口、限制及证据缺口 |
| [yami-maintain-component](../../../.agents/skills/yami-maintain-component/SKILL.md) | 维护组件契约、示例、文档和验证 | 确认共享缺口后评估兼容性，页面专属问题回到调用处 |
| [page-design](../../../.agents/skills/page-design/SKILL.md) | 需求、模块、页面状态、原型、评审与迭代 | 复用前两者的结论，回到原始业务任务验证用户可见结果 |

沿用现有 Catalog、Registry、只读 MCP、Storybook 和 PROTOTYPE。保留三个通用 Skill，按需增加参考资料。只修改组件库仓库，不改 Multica、UX Writing、Topic 或本机控制器，不恢复旧 v4 流程。保留现有工作及独立保存的改动。暂不新增框架、外部服务或发布流程。

## 起点与对照

先在当前工作区核对以下观察，记录基线提交、已有改动、任务输入与工具版本。基线数字仅用于比较，测试以实际源码和分发策略为准。

- 源码 Catalog 有 61 个组件。当前[候选包策略](../../../packages/design-system/distribution.json)只有 8 个稳定入口及 1 个 Beta 入口。区分源码工作区、固定提交的源码 MCP 和外部项目安装的知识快照。
- 对照 TypeScript 实际运行时导出，元数据遗漏 Checkbox、HorizontalScrollList、useHorizontalScrollList、RadioGroup、Tabs。现有契约检查仍能通过。
- [模板检索](../../../tooling/page-design/lookup.py)对「商品卡」「加购」「search filters」无命中。「筛选弹层」返回筛选栏，未定位组合筛选弹层。记录输入、前三项、命中依据、返回字节数与需要继续读取的文件。
- 现有[组件专项用例](../../../packages/design-system/evals/component-cases.json)覆盖 12 个场景。保留这些场景和已有综合评测。分别记录静态检查、模拟记录、浏览器实测与真实 Agent 首次结果。

## 第一阶段 · 让 AI 找到并正确使用组件

### 1. 校准公开 API 和可复制示例

- 先为漏报、错误声明、类型与值混淆、别名和转导出补失败用例。复用[包构建器](../../../tooling/distribution/pack.mjs)的类型解析方式，核对组件入口、包根导出、元数据和 Registry。补齐已知差异，按成熟度处理现有规则。不要为了示例把内部实现提升为公开 API。
- 区分内部演示、夹具和消费方可复制示例。先解决 [FilterChip 示例](../../../packages/design-system/components/FilterChip/examples.tsx)依赖内部图标的问题。为筛选及商品列表补充公开导入、真实状态和回调示例，在各自可用环境验证类型和行为。
- 仅调整源文件及必要生成物。保持候选包公开范围、已有组件行为和兼容性。若变更共享包，按仓库约定判断 Changeset。

**验收**　公开符号与声明差异可解释，已知遗漏清零。负例能触发检查。可复制示例使用目标版本有效的入口，缺失组件时给出可行替代或明确缺口。

### 2. 增加轻量检索

- 从同一数据源生成便于 AI 阅读的短目录和结构化索引。优先复用已存在的知识索引，避免重复维护。名称、状态、导出、链接、示例从源码生成。中英文别名、适用条件和易混淆项由维护者补充，先覆盖高频购物任务。
- 基于现有检索工具，分组返回页面、模块、组件和参考，说明命中理由及下一步可读文件。保留原有模板查询兼容性，优先精确匹配和业务别名。无匹配时返回空结果与可调整条件。
- 让本地文件查询与仓库内只读 MCP 共用匹配规则。源码查询绑定提交，安装包查询只列目标版本的公开入口，保留原有工具和分页。无 MCP 时可从文件完成任务。不要把整个源码 Catalog 当作消费项目可导入清单。

| 查询或条件 | 预期行为 |
|---|---|
| 商品卡、product card、加购 | 定位 ProductCard 与宿主加购回调，交代用户可见结果 |
| 横滑商品列表、product rail | 优先定位 ProductList，区分非商品横向容器 |
| 筛选弹层、search filters、all filters | 找到相关筛选模块，弹层查询可定位 AllFiltersDialog |
| 同时选择多个品类、切换同级面板 | 分别识别筛选控件与 Tabs，保留业务语义 |
| 候选包缺少 FilterChip，只提供截图，或知识版本不符 | 不生成不存在的导入，不声称已验证实际复用 |

**验收**　源码目录覆盖全部已登记组件。用固定中英文样本检查前三项、误命中和空结果，保留旧检索回归。与基线比较首轮读取字节数和查询次数，不把字节数换算为未经测量的模型成本。

## 第二阶段 · 用真实组件生成和迭代原型

1. **明确任务模式。** 在 page-design 中区分新建、参考还原、局部编辑、方案变体和只读评审。保留只分析时停止、已指定方式不重复确认、选定方案后未指定方式先确认 Figma 或本地原型、方式受阻不自行切换等规则。
2. **补足制作指南。** 增加按需读取的原型制作说明，引用[工作站约定](../../../apps/canvas/README.md)与[多版本示例](../../../packages/prototypes/design/h5-pdp.stories.tsx)。覆盖设计目录、命名 Story、稳定项目与变体 ID、数据夹具、路由、状态隔离、运行和预览地址。提供经实际运行验证的最小模板。局部迭代保留既有入口与未指定区域。
3. **复用页面模式。** 扩展[现有模板索引](../../../packages/design-guidance/templates.json)。优先覆盖商品货架与网格、搜索筛选、商品购买、运营区、表单反馈和确认操作。每项关联已有实现、适用限制、组件职责、宿主状态及关键路径。缺少证据时标注限制。
4. **验证页面结果。** 通过真实 Storybook 或工作站在目标视口操作，检查可达性、焦点、初态、操作后变化、错误恢复、窄容器和长内容。只在涉及多个宿主时分别验证。使用本地模拟数据，不触发真实交易。离线页面检查按需使用。

**验收**　至少用一个筛选模块和一个商品展示或购买模块走通可交互原型。验证清除草稿与确认提交、加购反馈与跳转隔离、版本切换与返回。用局部改动前后对照证明未指定区域和原版本保留。复用已有案例和测试夹具，避免为评测向工作站加入无关演示项目。

## 第三阶段 · 降低维护成本并验证真实任务

- **知识归属。** Skill 管任务边界，设计规范管品牌及通用规则，元数据管机器可读信息，usage 管行为约束，examples 管可运行用法，分发知识随安装版本提供。收敛工作区入口与包内规范的重复触发描述。核对中英文规范、README 和分发策略中的组件范围。自动化检查以源码为准。
- **回归检查。** 复用[现有评测器](../../../tooling/design-system/skill-evaluation.mjs)。覆盖索引过期、文档链接、示例公开导入、Token、无关 Skill 隔离、来源版本不符和变体冲突。保留默认综合评测，组件专项只依赖三个核心入口与必要的项目资料。优先让新增断言进入现有测试命令。
- **真实任务。** 固定以下六类简报、样例、受保护区域、验收条件和记录方式。能在本地完成的生成、运行与浏览器检查直接完成。需要额外外部授权或独立模型环境的项目单列，不以手工样例、模拟成绩或脚本成功代替真实 Agent 结果。

| 简报 | 核心判据 |
|---|---|
| H5 商品详情页 | 规格与库存关联、购买反馈、窄屏滚动 |
| PC 搜索结果页 | 筛选、排序、空结果与重试 |
| 筛选弹层 | 草稿、清除、确认、关闭、焦点恢复 |
| 横滑推荐商品 | 真实商品组件、首尾留白、加购与跳转分离 |
| 购物车数量修改 | 数量边界、失败反馈、恢复及合计变化 |
| 已有页面局部调整和变体 | 保留原版，比较设计差异，复测相邻状态 |

**验收**　记录每项输入版本、首轮结果、可复核证据、失败原因、修正与复测。分别统计组件命中、公开导入正确性、可复用模块实际复用、首次编译、关键操作、Token、越界修改、读取量和返工次数。注明分母，未测项单列。没有可比基线时不声称提升幅度。

## 验证和交付

| 范围 | 验证方式 |
|---|---|
| 组件、契约和生成物 | 按依赖生成 Catalog、Registry 和迁移映射，执行 `pnpm check:design-system-contracts`、`pnpm check:generated`、`pnpm check:boundaries`，核对重复生成结果 |
| 检索与 Skill | 三个 Skill 的格式与引用检查，`node tooling/design-system/skill-evaluation.mjs --components`、`node --test tooling/design-system/skill-evaluation.test.mjs`、`pnpm evaluate:design-system-skill`，以及新增检索、MCP 和示例测试 |
| 原型 | `pnpm check:prototype-design`、`pnpm check:page-validation`，相关页面与浏览器测试，并实际操作关键路径 |
| 交付 | 按影响执行 lint、类型检查、必要的 `pnpm validate` 及受影响消费者验证。对照初始工作区、检查差异和保护范围，报告新增与既有问题 |

每阶段修复可复现的回归，再推进后续工作。遇到外部依赖缺失时先完成独立项，报告受影响项和最小缺口。完成后给出改动摘要、可复查的结果和已验证的本地入口。保留本地工作，不自行提交、推送、发布或写入 Figma。

## 参考与后续决策

- [OpenAI 插件仓库中的组件选型](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/shadcn-best-practices/SKILL.md)与[任务评测](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/shadcn-best-practices/evals/evals.json)用于设计查询和回归任务。
- [Anthropic 的工具分类](https://github.com/anthropics/knowledge-work-plugins/blob/main/product-management/CONNECTORS.md)与[需求分析](https://github.com/anthropics/knowledge-work-plugins/blob/main/product-management/skills/write-spec/SKILL.md)用于划分任务、知识与可选工具。
- [Google Stitch 的生成模式](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-design/skills/generate-design/SKILL.md)用于区分新建、参考、修改和变体。
- [Vercel UI SDK 的消费方 Skill](https://github.com/vercel-labs/ui/blob/main/packages/core/skills/ui-sdk/SKILL.md)与[维护说明](https://github.com/vercel-labs/ui/blob/main/AGENTS.md)用于规划同版资料、按需读取和维护边界。

保留 P2 后续决策。仅在具备可核验的 Figma 组件映射或真实消费项目反复出现能力缺口时，再评估扩展绑定与候选包范围。本轮不扩大公开 API 或发布范围。
