# Multica UXD 发布与恢复

YAMI Design System 仓库维护 UX Writer 定义、5 个已绑定 Skill 和设计版本配置。只在此处编辑源文件。UXD 接收构建结果，保留原 Skill ID、Agent 绑定和历史修订。发布由维护人在运行控制器的 Mac 上手动执行。CI 通过 `pnpm test` 运行离线测试，不向 UXD 写入。

| 维护位置 | 范围 |
| --- | --- |
| [UX Writer](./ux-writer.md) | Agent 的角色、查库方式和权限边界。简介在 `uxd.json` 的 `writerDescription`。发布时用工作区和两份知识库文档的实际 ID 渲染模板。 |
| [ux-writing](../../.agents/skills/ux-writing/SKILL.md) | UX Writer 使用的完整文案包。沿用 [打包脚本](../distribution/pack-ux-writing.py) 和仓库文案数据，生成的引用文件随包校验。 |
| [skills](./skills/) | Product Designer 绑定的 modern-web-guidance、yami-component-workflow、yami-design-delivery 和 yami-prototype-review。 |
| [uxd.json](./uxd.json) | 工作区、项目、Skill 与 Agent 的映射、设计仓库提交、桌面工具、控制器、报告格式和评分协议版本。 |
| [integrate.mjs](./integrate.mjs) 和 [runtime.mjs](./runtime.mjs) | 现有 v4 控制器的接入逻辑、工作流取值、运行检查和周期版本锁定。 |

独立评审仍由 Design Reviewer 执行。发布器保留项目原有状态、负责人和人工定稿条件，不创建工单，不改动未绑定的旧文案 Skill。其他仓库 Skill 由设计流程按指定 Git 提交读取。

## 日常发布

在仓库根目录执行。要求 Node 24、pnpm、Python 3、Git，线上命令还需要已登录 UXD 并有管理权限的 Multica CLI 和本机已接入的 v4 控制器。首次接入需要匹配的 v4 项目配置、评审器和工具目录。核对项目与工作区后用 `pnpm multica:uxd init` 保存线上基线并安装本机适配代码。已接入的机器无需再初始化。

1. 修改对应源文件。如果文案数据变动，先执行 `pnpm pack:ux-writing` 并核对生成的引用文件。
2. 执行 `pnpm test:multica` 和 `pnpm multica:uxd build`。构建在临时目录内校验文案包和回归用例，列出各包文件数与 SHA-256 摘要。
3. PR 合并后执行 `git fetch origin main`，在目标合并提交的干净检出目录运行 `pnpm multica:uxd diff`。核对 `targetRef`、本次预期变化和线上变动。
4. 确认变更范围后执行 `pnpm multica:uxd publish`。仅当确实要移除线上多余文件时使用 `publish --prune`。工具先检查设计队列、Agent 和待处理工单，按修订号逐文件写入并回读。工作流改动会预演，涉及工单迁移时停止。无差异时重复执行不会生成新修订。
5. 执行 `pnpm multica:uxd verify`。它要求仓库构建、线上内容、当前发布记录一致，再用已验证的线上回读文件跑文案回归，并执行控制器检查。

`diff` 退出码 0 表示一致，2 表示有差异或未完成的发布，1 表示命令或前置检查失败。请分别看以下字段。

- `delta` 列出从线上到当前仓库目标需要改动的文件和配置。
- `drift` 列出相对已登记状态的非预期变化。出现此项时停止发布，核实变动来源并在仓库中审查要保留的内容。绑定不匹配等错误也会直接阻断。
- `interrupted` 指向未完成操作的恢复点。先处理这次操作，再发布其他改动。
- `source` 描述已发布来源。旧记录的 `workingTree: true` 表示来源包含工作区变动，恢复该版本需要保留快照。新发布会拒绝有未提交变动的发布源和未进入 `origin/main` 的提交。

## UX Writer 版本与回归

离线构建列出 Agent 模板和简介的摘要。联网预检在 UXD 工作区按完整标题查找规范和词库。缺失、重名或标识无效时停止。标题变化需同步核对 [文档映射](./ux-writer.mjs)。`diff` 的 `writer`、`targetWriter` 分别表示已登记和待发布的渲染结果摘要，`delta.writer` 列出变化字段。Agent 通过 `ux-writing` 的现有绑定定位。发布前重读，单次更新简介与指令，回读成功后记录进度。保留权限、模型、其他设置及绑定。单独更新文案定义不参与设计周期标识计算。

首次升级旧发布记录时，工具仅接受已核对的 Revision 26 配套 Agent 定义摘要。`writerBaseline: new` 表示发布前将另存一份包含旧定义的基线。使用发布输出的 `previous` 可一并恢复 Agent 和 Skill。更早且不含 Agent 的历史快照只恢复其原有范围，保留当前 UX Writer。无需重新初始化。后续 `verify` 比对 Agent 定义、仓库、快照和线上回读。现有设计控制器的周期检查仍独立运行。

在 Multica 中，Agent 按任务调用包内的 [multica_context.py](../../.agents/skills/ux-writing/scripts/multica_context.py)。脚本按部署时解析的 ID，通过运行时的 `MULTICA_CLI_PATH` 只读查询。验收时看本次工具结果是否包含实际入口和对应流程正文。查库须核对来源、修订号和命中状态，区分未命中与不可用。仅看到命令、文件已安装或回复正确都不足以证明检查已执行。计数应额外比对原问和脚本入参的空白码点。

仅在 Multica 私聊的计数模式，入口利用 `kiro-cli chat --list-sessions --format json` 限定当前工作目录，必须唯一匹配。只对最近一次用户消息里明确引用的原串计数，返回顺序、计数和空白码点，不回显其他上下文。此能力依赖本机 Kiro 会话格式。来源不明或不可用时回到 Skill 的原串核实流程。句数与行数检查使用最终交付的字段或整段回复，仍需独立对照实际发送结果。

[文案任务集](./evals/ux-writer.json) 包含提问、验收要点、查库与脚本预期。比较版本时每次使用独立会话，只向模型提供提问、相应版本的 Agent 和 Skill。草案冲突与资料不可用用只读模拟接口复现。分开记录答案准确性、格式、工具调用和耗时。长金额任务用同一字体和布局实测常规值与长值。模型实测独立于离线 CI。

## 设计版本

`uxd.json` 中的 `design.ref` 默认为 `HEAD`。发布时解析为本次检出的完整提交号，写入项目资源与运行记录。后续 Git 更新不会自动改变 UXD。若需要独立固定设计版本，配置已进入主线且包含 page-design 的完整提交号。切换桌面工具前需在本机备好相应目录和可执行入口。协议限定为现有 v4、schema 4 和 pilot-1，升级协议或适配代码需要同时迁移并测试控制器。

发布同步项目资源、工作流、Product Designer 的版本读取指令和本机 `v4/config/release.json`。控制器在分发前检查线上配置。每个设计周期记录 `designId`，同一周期提交或返工遇到不同设计版本会停止。先完成当前周期，或恢复相符版本。若设计提交和其他配置均不变，单独更改 UX Writer 的文案包不改变设计周期标识。旧流程保留原版本。

## 回滚与中断恢复

快照目录为 `~/.local/share/multica/yami-releases/uxd/`。其中包含私有工作流、指令与 Skill 正文，应留在受控本机并安全备份，勿复制到 Git。保留旧版桌面工具。首次接入前的本机文件另存于 `before-integration/`。

使用发布输出的 `previous` 或该目录带时间戳的快照文件名，省略 `.json`。执行 `pnpm multica:uxd rollback <快照名>` 后再执行 `pnpm multica:uxd diff`。回滚恢复该快照的内容、版本配置与工作流，保留接入机制，修订号继续增加。若仓库还保留新版，预期 `drift` 为空且 `delta` 显示新版差异。待仓库与要使用的版本一致后再运行 `verify`。

跨文件和工作流的发布分步执行。`write.lock` 防止本机并发写入，`pending.json` 记录已核验的进度。发生中断时先确认没有进程仍在执行，核对 `diff`。进度与线上完全一致时，可用 `interrupted` 指定的快照回滚。如果线上另有改动、运行文件校验失败或锁仍存在，保留现场，核对进程、快照和远端修订历史。不要删除版本记录、重新初始化或强行覆盖他人的修改。

## 组件选型与验收

在 [component-policy.mjs](./component-policy.mjs) 维护场景、受理说明、盲评条款和可执行检查。发布时将同一份策略交给控制器。组件 API 和使用边界仍以任务版本的 Catalog、usage 和 Story 为准。新需求由受理人先选场景，匿名简报之外单独冻结清单。原需求已有清单时必须与其一致。例如：

```text
COMPONENT_PLAN_BEGIN
{"sections":["all","featured"],"products":{"count":4,"lists":1,"after":{"featured":2}},"links":{"view-tea":"Green Tea"}}
COMPONENT_PLAN_END
```

- 同级分区用 sections，独立开关用 filters。检查选中语义分别用 selected 和 pressed。links 用标题定位商品链接，保持键盘和返回焦点。products.after 的每个动作都从全新初态执行。初始为空或异步加载的集合需要单独设计状态验收，不能将缺证当成已通过。
- Product Designer 提交前检查本轮源码包、预览输入、四档离线界面和两种宿主的商品检测结果。控制器在创建独立评审任务之前再次运行。组件不符时先本地修复，合规失败不能靠分数放行。其他模块说明具体选型和理由，特殊豁免须在原始需求记录。原型动态路径、未覆盖的组件及真实服务仍需另外核验。
- 盲评只接收对应场景的通用可观察规范。封存后才将组件证据、业务结果、独立评分与复验结论合并到交付材料。控制器备份保存在本机发布目录的 hooks 文件中，回滚同步恢复适配代码、工作流和 Skill。保留历史快照和对应备份。
