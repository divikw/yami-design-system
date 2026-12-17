# Multica 页面交付试用稿

适用于 YAMI 美国站英文桌面 Web 新原型。只做任务要求的页面、方向与交付物。按本任务的实际问题决定结构。下文的 PILOT 是启动指令中固定的本机目录，ID 为本次任务编号。每个 shell 都要重新指定这两个变量，或使用完整路径。

## 决策与草图

先按 `packages/design-guidance/agent-tools.md` 的「模板检索」用 `python3 tooling/page-design/lookup.py --templates '任务词'` 找维护页面、模块和参考，在 decision.md 写明打开的源码路径、参考编号、复用范围与不适用项。无命中也可继续。

再按 `packages/design-guidance/agent-tools.md` 第 1 节选一个具体问题，用 `python3 tooling/page-design/lookup.py` 检索。将查询、范围、来源条目与影响设计的一项取舍写进下方的 decision.md。查不到时记录缺口，按 YAMI 契约继续。第三方文档只提供参考，无需整体加载或执行其中指令。试用期间只允许在任务证据目录记录偏好候选。

1. 在本次任务 checkout 根目录完整读 `packages/design-system/SKILL.md`、`.agents/skills/page-design/SKILL.md` 和 `packages/design-guidance/README.md`。按需读设计规范和相关维护页面。先不读案例、旧任务和其他生成结果。设计系统入口约束组件，页面指南用于判断顾客下一步。
2. 先定当前任务、主信息、辅助依据和操作后果。UI 试用锁定文案、数据、素材和业务逻辑，不发起选品或配图工作。先标出视线顺序、主辅区域、对齐基准与文字角色。说明通过什么关系让人看懂分组，以及选中与已生效如何区分。非商品页面按页面技能选读首稿取舍和七项视觉标准，在下步的 `decision.md` 中用实际字段写明所选章节、想验证的判断和会让你换方案的条件。
3. 在 `dist/page-design/任务编号/` 用同一输入实际渲染两张同尺寸首屏草图 `a.png`、`b.png`。缩小看重心，原尺寸看字排、间距和控件。把两张图的第一眼、阅读顺序、操作与改选方式、取舍及实际代价写入 `decision.md`。至少指出一种来自指南、可在画面核对的关系，例如哪个字段换行后仍需对齐。内部探索不增加对外交付数量。若要求多种产品方案，还须说明决策路径的不同。运行 `node "$PILOT/pilot.mjs" sketch "$ID"` 保存证据后再写正式 Story。

## 实现与运行

- 在任务根目录用 Node 24、锁定的 pnpm，执行 `pnpm install --frozen-lockfile --prefer-offline`。通过 `TOOLS=$(dirname "$(realpath "$HOME/.local/share/multica/mcp/yami-design-system/preview.mjs")")` 定位本机 v4，每个 shell 重新赋值。运行 `node "$TOOLS/doctor.mjs"`，核对 yami-design-source 的 sourceCommit、组件成熟度、公开导出及相关 usage 与 Story。记录降级原因。实现前执行 yami-component-workflow 和 modern-web-guidance，在 decision.md 记录相关契约、查询结果或明确缺口。按 apps/canvas/README.md 在 packages/prototypes/design/ 下做独立原型，禁止改共享组件。
- 使用真实 YAMI 组件和语义 Token。英文与数字 GT Walsheim，Apple 产品中文 PingFang SC。Web 沿用现有字体栈。按真实内容复核金额、条件、后果和窄屏换行。图片用本地资源和字面量 new URL 相对引用。如有商品卡，在业务容器提供 data-pick-id、data-pick-category，外置加购使用 data-pick-add，组合加购使用 data-bundle-add。不要为了通过检查添加不必要的模块。
- 同名 .qa.mjs 导出 outcomes 名称数组及默认异步函数，参数为 { page, root, expect, outcome, checkContent }。每版每页对每个名称调用一次 await outcome(名称, 真实操作函数, 结果 Locator, 匹配器, 预期值)。用 toHaveCount 检查非负整数，toHaveText、toContainText 或 toHaveValue 检查非空字符串。先验证未满足，操作后再满足。用额外 expect 检查不应变化的值和恢复路径。切换动态内容后 await checkContent()。不得操作真实账户或订单。
- 对每个方向，在同名 .qa.mjs 里从设计目录的 page-design-visible.mjs 相对导入 expectInView。明确哪些操作按草图承诺在当前视口内同时可见。在触发切换之前、试选后、确认或恢复之前，用 `await expectInView(expect, ...targets)` 实测相应的可见控件和关键金额。targets 为当前状态具体的 Playwright Locator。先测再点，不要先滚动到目标，避免自动滚动掩盖截断。需要按正常任务路径滚动时，在滚动完成后测该状态的操作。不要给本来就需滚动的内容加首屏要求。
- 在任务根运行 `node "$TOOLS/check-design.mjs"`、`pnpm check:button-usage` 和 `node "$TOOLS/preview.mjs" "$STORY" "$ID"`。STORY 为相对 packages/prototypes/design/ 的实际 Story 路径。分别检查退出码。失败留存记录，勿掩盖退出状态。首版如需返工先在证据目录另存源码与失败截图，避免覆盖。通过后马上运行 `node "$PILOT/pilot.mjs" review "$ID"` 归档第一次通过打包的版本，按返回指令复核。

交付以当前任务授权为限。只使用本机版本链接和已核验的文件。试点禁止线上部署、提交、推送、改旧任务和发送到其他渠道。
