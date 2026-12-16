# Multica 页面设计试用

范围为美国站英文桌面 Web 交互原型。线上 Product Designer 的现有技能保持不变。试用副本通过同一台机器上的固定目录读取[交付指令](delivery.md)和[评审指令](review.md)。页面方法由[仓库技能](../../.agents/skills/page-design/SKILL.md)维护。使用前先看[优化计划](../../docs/maintainers/zh/page-design-optimization-plan.md)中的对照范围和采用条件。

## 固定一次试用版本

在有本机 v4 的可信工具仓库根目录运行。使用与目标 checkout 同一提交、刚通过原型 `--verify` 的 v4 报告。报告只用于核对工具版本，不把历史题目、答案或图片传给新任务。工具位置沿用[本机原型流程](../mcp/README.md)。

```sh
node --test tooling/page-design/*.test.mjs
node tooling/page-design/pilot.mjs pack "$REPORT" "$HOME/.local/share/multica/yami-page-design"
```

REPORT 为报告绝对路径。命令打印以 SHA-256 命名的目录。只打包本次所需的技能、指南、两份流程指令、运行脚本、可见性检查和清单。相同输入得到同一路径。内容变化时新建版本，保留旧目录用于复核。仅将本机受信任的目录交给试用副本。

试用包还包含[离线资料及固定摘要](library/sources.json)、[工具说明](../../packages/design-guidance/agent-tools.md)、已确认偏好和回归脚本。检索需 Python 3，浏览器脚本使用项目已有依赖。机器只有本机 Chrome 时可设置 `YAMI_BROWSER_CHANNEL=chrome` 运行本目录的检查。打包校验资料摘要，加载只写入缺失文件，拒绝覆盖不同内容。只有隔离任务执行记录及决策说明可证明 Agent 实际参考了哪些材料。

## 任务隔离

- 在 UXD 用 Product Designer 的私有副本试用。核对运行环境、模型参数、组件技能、Web 指南及 yami-design-source。停用副本里的旧交付和旧评审指令，避免泄露固定例子。保留原 Agent 和原技能绑定。试用副本不处理发布、Figma 或共享组件修改。
- 在副本的 Agent 指令中指定本机版本目录和 manifest.json 中的 commit。让副本在新任务工作目录执行 `multica repo checkout` 并指定该 commit，进入独立仓库根目录。将 PILOT 设为打印目录下的 `tooling/page-design`，ID 为本次任务编号。首先执行 `node "$PILOT/pilot.mjs" load "$ID"`，然后按输出继续。业务简报与运行指令分开，简报只写业务和交付要求。
- 一个任务用一个隔离 checkout。不得强制重置其他目录。报告、截图和草图只在内部试点留存。需要回退时将新任务交给原 Agent，无需更改旧任务、版本目录或预览服务。

## 什么算加载成功

| 操作 | 留下的证据 | 维护者要复核的事 |
|---|---|---|
| load | 任务根目录、提交、文件与工具摘要写入 load.json | 对照 Multica 执行记录确认实际读过技能和指南。文件存在只能证明已放入任务目录 |
| sketch | a.png、b.png、decision.md 的摘要写入 sketch.json | 同尺寸的两图是否真的改变第一眼、判断依据和修改路径。记录使用了指南中的哪个判断 |
| review | 校验本次 v4 产物并保存首次通过打包的 first-pass，打印评审指令 | 首次打包成功与首次可操作稿分开记录。失败、返工、审美分歧均保留。若先前已有可操作稿，单独保存 |
| finish | 重新调用 v4 校验，把本次 run、首次通过的 run、草图、状态图和自查摘要写入 finish-<run>.json | 逐方向核对实际操作与恢复图、业务结果和运行报告。独立评审只收匿名画面与简报，单独存放结论 |

证据目录为 `dist/page-design/<任务编号>/`。每步校验固定提交、工具及指南。仅检查 PNG 头部、尺寸和文件摘要，脚本无法判断构图质量或推断模型是否理解内容。版本不匹配、证据被替换或运行未完成的任务保留失败原因，不计为通过。需要改变设计取舍时先保留原草图和判断，在自查中描述修正，并复测原失败状态。

## 从配送选择试用中补入的回归

UX-30 原件的脚本能完成取消，但在 768px 高度点击前看不全按钮。试用包现在将 [expectInView](visible.mjs) 放到隔离任务的设计目录，组件和 v4 保持不变。交互原型的 finish 检查报告是否含同一版辅助文件。每个方向还须按报告的 variant 值保存 `<variant>-action.png` 和 `<variant>-recovery.png`。同一对图应为不同状态，均使用 1366×768 或均使用 1024×768。只有实际调用才能验证可见性，仍需复核每个方向的 QA 顺序。在需要做决定的状态下，先测完整可见和中心点命中，再点击。标注与验证只针对顾客在这个状态应能使用的操作。
