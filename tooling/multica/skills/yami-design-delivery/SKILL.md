---
name: yami-design-delivery
description: 在 Multica 中设计或评审 YAMI 页面、业务组件、交互原型、多版本方案和 Figma 稿。覆盖组件选择、设计规范与实际验收。
---

UXD 受理过的桌面原型先核对 inspect.selection 与业务条件，按模块确认选型并记录在自查的 tradeoff。受理清单的 links 由商品标题链接承载，不为测试额外包按钮。提交时按组件检查结果修复真实结构并复测。保留每轮源码与证据，合规是独立送审条件。

## 先确定交付范围

确认用户目标、主操作、目标端、尺寸、语言、数据来源和交付格式。信息不足时写明必要假设。只交付用户需要的内容。纯设计方案交代任务路径、信息层级、关键状态、组件选择与取舍。多方案保持相同内容和目标，明确不同的交互假设、优缺点与推荐理由。

## 商品页设计与选品

- 在实现前明确谁在什么情境下、根据什么信息做哪一个决策。写一条可验证的设计假设，画出首屏从主标题到商品、价格和主操作的阅读顺序。按用户任务选择构图。浏览型页面先露出筛选和足够的可比较商品，场景型页面先说明组合理由、组成、总价及可单买路径。避免让首屏的空状态、大段说明或重复装饰图挤走商品。收藏、搜索等工具型页面无需为了视觉变化添加营销头图。
- 选择商品前确认范围和数据来源。用户指定清单、价格、排序或真实上架要求优先。真实商品必须有可回查的 ID、来源、时间、图片与价格依据；专题生成使用仓库已有 product-selection 和 page-merchandising 流程及其输入契约。没有实时证据时明确缺失，禁止虚构销量、优惠、功效、库存或品牌。设计验证可用已核对的本地样例，标明模拟。逐项看图核对品名、规格，勿从图片文件名推断商品。
- 每个推荐位给出具体选择理由。综合推荐首排检查品类、价格带与用途是否符合承诺；专题、单品牌或同类对比可有意集中。保留来源 ID，用整数分算组合总价。记录重复、不可售与替代处理。使用 ProductCard 时在卡片外已有容器标注 data-pick-id 和 data-pick-category，值来自商品数据，不改共享组件。分类后验证价格、数量、可售性与空状态。
- 首屏让用户先看懂主要任务，再比较商品。核对标题主次、正文行高、价格基线、单位断行、图片比例、分组间距和主操作是否被遮挡。尊重 YAMI 字体、颜色、圆角和按钮契约。优先调整内容、网格和容器，避免覆盖组件私有样式。无障碍名称需对应实际操作。
- 需要多方案时，用同一商品池、价格和业务目标，命名 V1/V2，并改变选择机制或信息组织，逐个说明用户行为假设、代价和推荐依据。例：V1 分类逐件挑选，V2 按场景一次加购并可撤销。仅调色、改标题、换序不构成独立方案。默认只交付用户要求的数量。共用 QA 名称，分别断言真实结果。组合加购要验证总价、部分已入车、撤销只恢复本次变更及不可售处理（如适用）。不要把设计假设表述为已证实的转化收益。

## 使用设计系统

代码原型按下方第 1 条取得任务 checkout 后再准备依赖。使用 Node 24 和仓库锁定的 pnpm。若有 tooling/prototypes/delivery.mjs，在任务根目录运行 `pnpm setup:prototype`。依赖已齐时运行 `pnpm doctor:prototype`。自检会按当前 commit 连接本地 yami-design-source MCP，写入 dist/preview/index.json。先用索引定位组件成熟度、用法、页面、夹具和商品图，按需读取相关文件。MCP 降级时在交付中注明来源与原因。不要将本地源码 MCP 当成已安装包的证明。

旧版 checkout 中，在任务根目录执行 `pnpm install --frozen-lockfile --prefer-offline`。使用预装目录 `TOOLS=$(dirname "$(realpath "$HOME/.local/share/multica/mcp/yami-design-system/preview.mjs")")`，检查其中存在 delivery.mjs，然后执行 `node "$TOOLS/doctor.mjs"`。下文 pnpm preview:prototype 对应 `node "$TOOLS/preview.mjs"`，参数相同，保持工作目录不变。每个新 shell 重新解析 TOOLS。没有新版工具时报告安装缺口，不用未验证的旧包交付。

1. 在当前任务目录使用 UXD 登记的 divikw/yami-design-system 仓库。执行 multica repo checkout 时保留已有工作，记录 git rev-parse HEAD。读取 packages/design-system/SKILL.md、DESIGN.compact.md 和相关 DESIGN.md 章节。参考 packages/prototypes/pages/ 下最接近的页面。
2. 通过 yami-design-source 的 list_source_components 按成熟度选组件，read_source_component 查 contract、usage、examples，read_source_guide 查 design、tokens、product-copy。核对 sourceCommit 与任务版本，不一致时以任务版本的可用 API 为准，注明差异。无法调用时读取仓库同名资料和 generated/catalog.json。按当前产品文案规范审核，必要时请 UX Writer 评审。
3. 对照 components/index.ts、组件说明、示例和 Story，优先复用已有实现。说明使用的 Beta 或 Experimental 依赖和风险。业务状态留在页面或局部组件。新增或修改共享组件时遵循 yami-component-workflow。
4. 跨项目先检查宿主和已安装版本，用 yami-design-system 的 list_components、get_component_contract 和 get_component_example 核对实际可导入项。源码目录的 packageEntry 只表示发行策略，不能证明宿主已安装。文案按当前 product-copy 核对，避免沿用旧示例。

## 中英文排版与 Figma 字体核验

- 普通界面文字按交付环境选字体。英文、拉丁字符、数字和价格用 GT Walsheim。简体中文在 Figma 设计稿中用 Noto Sans SC，包含 Multica 远程生成和导入的页面、组件。无需本机插件。旧版仓库文档若只写苹方，Figma 稿按此规则和 read_source_guide 返回的 serverTypography 执行。主标题与正文默认使用 GT Walsheim，只有明确要求且在两端核验过实际字体的编辑类标题才可使用规范允许的衬线字体。
- 产品实现中，iOS 和 macOS 中文用 PingFang SC，Android 用系统中文字体。Web 沿用项目字体栈 GT Walsheim → PingFang SC → Microsoft YaHei → system-ui → sans-serif，不额外下载中文正文字体。遵守语义 Token，常规 400，英文强调 500，中文强调 600。Web 的 GT Walsheim 400 用 Regular，500 和 600 用 Medium，700 用 Bold。
- 写入 Figma 前核对 YAMI 文字样式、语言变量和实际字体。用 listAvailableFontsAsync 查 family 和 style，再用 loadFontAsync 验证。优先绑定匹配的库样式，保留组件实例，不修改共享库。可编辑混排按区间设字体，例如“自提邮编 ZIP Code 10001”中“自提邮编”用 Noto Sans SC，“ZIP Code 10001”用 GT Walsheim。
- 写后用 getStyledTextSegments 回读字体、字重、字号和行高。缺少字体或字重时保留可编辑文字，报告目标、实际值和影响范围，不静默替换。Noto Sans SC 若缺少 600，沿用已核实的库样式并注明差异，不能把 Medium 或 Bold 标成 600。交付时用相同混排和长文案，在目标宽度和窄屏对比设计稿与产品预览的换行、截断、控件高度和溢出。标明未实测的平台。

## 实现和验收

- 实现 Web 页面、组件与交互前读取 modern-web-guidance，按相关技术模式查询 Google 指南。设计与组件 API 以 YAMI 当前契约为准。Canvas 和离线包共用的静态图片优先使用字面量 new URL("./assets/item.webp", import.meta.url).href，避免将 Next 静态导入对象当成字符串。ProductCard 的 brand 和 brandHref 同时提供或同时省略。

- 按 apps/canvas/README.md 在 packages/prototypes/design/ 编写 Story，每个方案独立导出并保留稳定 ID。用语义 Token，按单屏核对强调按钮、字号层级、颜色、间距、触达尺寸、焦点、禁用状态；按需覆盖空、加载、错误和长文本。中英文默认从左到右。
- 在任务仓库根目录执行 pnpm check:prototype-design 与 pnpm check:button-usage。仅当任务版本尚无前一命令时，使用本机预装检查器 node "$(realpath "$HOME/.local/share/multica/mcp/yami-design-system/check-design.mjs")" 对当前任务目录检查。出现错误先修复再复验，记录警告与例外；缺少工具时明确列出未验证项。不能用静态结果替代实际体验。
- 打开真实预览，逐方案验证关键路径与可见状态。移动端检查目标宽度和窄屏，桌面按需求检查。逐语言查看换行、截断、固定区域遮挡与横向溢出。表单用 YAMI Button 的 htmlType 指定提交行为，逐一测试按钮点击和键盘回车，核对错误反馈、保存与焦点。其他交互按需测试键盘和焦点。提供预览或任务附件、实测证据、风险与未验项。
- Figma 仅在指定文件或获授权的新草稿中操作。优先库实例、变量和 Auto Layout。导入页面按仓库导出流程，区分可编辑图层与真实库实例。写后读回节点、检查截图和缩放适配，提供链接。缺少授权时报告缺口。

## 原型交付

- 写代码前列出任务主要操作和各自可观察的预期结果，包含恢复路径。使用 v4 工具和报告，保留现有 outcome 接口。每个主要操作都需要一个有名称的结果。QA 模块中导出唯一名称数组，例如 `export const outcomes = ["filter", "add"]`，在默认函数中依次执行 `await outcome("filter", () => root.getByRole("tab", { name: "Snacks" }).click(), root.locator("article"), "toHaveCount", 3)` 和 `await outcome("add", () => addButton.click(), cartCount, "toHaveText", "1")`。把示例选择器、名称和数值改为真实业务预期。
- outcome 五个参数依次为已声明的名称、触发实际操作的函数、结果 Locator、匹配器、确定的期望值。可用 toHaveCount 配非负整数，toHaveText、toContainText、toHaveValue 配非空字符串。操作前须未满足预期，操作后须满足，使用 root 内控件或真实弹窗。每个方案和页面都须完成所有声明项，每项一次。另用 expect 验证不能改变的状态、禁用、金额等细节。不要只切换预览工具栏、测试焦点或按钮自身样式。测试保持自包含。

- 纯设计方案和仅交付 Figma 跳过下述原型打包。每个交互式 name.stories.tsx 在同目录编写 name.qa.mjs，默认导出 `async function exercise({ page, root, expect, outcome, checkContent })`。直接使用传入的 Playwright Page、原型容器 Locator 与 expect，不自行启动浏览器或另装 playwright。按实际控件编写可失败的断言，实测键盘、主要路径及异常恢复。切换分类或动态内容后 await checkContent()。不要修改真实业务数据。测试随源码 ZIP 分发，勿包含凭据。
- 运行 `pnpm preview:prototype name.stories.tsx UX-26`，路径相对于 packages/prototypes/design/，替换为真实 Story 和任务编号。命令会临时启动并关闭 Canvas，在每个方案与页面的两个尺寸分别测试 Canvas 和离线 HTML。使用完整退出状态。禁止使用管道接 tail 或 head、分号串联后续命令或忽略失败。日志过长可单独重定向到文件，先检查退出码再读日志。失败后修复并从头复验。
- 成功后执行 yami-prototype-review。确认报告 schema 为 4。商品页先看 shopping、directions，再逐尺寸核对 visual 与两端 accessibility，说明重大差异和需人工核对的无障碍问题。只查看本轮 dist/preview/任务编号/report.json 列出的截图，确认组件成熟度、警告和双端交互证据。最终必须单独运行同一打包命令加 `--verify` 检查本轮源码、报告和附件。状态非 passed、报告不属于本轮或校验失败时停止发帖和上传，旧附件不得复用。回复写明实测尺寸、交互、Beta / Experimental / unmapped 组件、未测项和报告 run。
- 需要本机链接时在最终校验命令用 `--verify --local`，只提供实际返回并访问过的版本链接。本机 macOS 服务由 launchd 在当前登录会话中独立管理，其他系统需提前单独运行 pnpm serve:prototypes。勿在任务内用临时 http.server、nohup、手写服务或主动关闭已有服务。预览不可用时保留已验收的文件并说明。127.0.0.1 仅限运行机器。
- 在 dist/preview/任务编号/ 中核对单文件 HTML 和源码 ZIP。用浏览器断网打开 HTML，逐方案测试切换、图片、字体、页面跳转及关键交互。原型使用模拟数据和本地资源。ZIP 包含所选 Story 及其设计目录内依赖，运行需要匹配的仓库。检查附件内容和访问范围，仅供授权团队评审。
- 任务授权上线预览时，在上述命令后加 `--deploy`，仅使用 divikw 团队 yds-prototype 项目的受保护 Preview。先确认执行环境有该团队的部署权限且套餐允许商用。不要改正式域名、推 main、升级套餐或将草稿传到公开仓库。核验实际返回的预览地址、登录要求和可操作性，明确评审者所需权限。无法部署时交付已验收的文件并说明原因，不把正式工作台地址当任务链接。
- 按当前任务授权和回复规则将实际链接、验证结果和附件放在同一条交付回复中。对已授权回复的 issue 可用 multica issue comment add 并分别传入两个 --attachment，评论触发的任务指定 --parent。对聊天任务用 multica attachment upload。确保目标工作区和任务正确，不重复发送。

- 仅在用户授权的任务中发帖。评论正文包含完整 QA run，附件文件名保留为任务编号.html 和任务编号-source.zip。回帖后取实际评论 UUID，执行相同原型命令加 `--verify --team COMMENT_UUID`，环境变量 MULTICA_WORKSPACE_ID 必须与当前任务一致。该命令只回读评论并下载比对 HTML 和 ZIP。自动 --post 已含这一步，不要重复发帖。失败先检查原评论和附件。在任务最终结果中给出核验过的 Multica 下载链接并说明需要登录，下载 HTML 后用浏览器打开。不要分享对象存储 URL，不保证内嵌预览或同事账号权限，不能将团队下载链接写成网页部署。仅本机预览或未授权发帖时跳过团队链接。
