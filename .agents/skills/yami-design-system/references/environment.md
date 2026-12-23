# 版本与资料来源

先辨认要使用组件的项目。工具名称和安装路径因环境而异，使用当前获准的只读能力，按实际返回的版本和公开声明判断。

## 在设计系统源码里工作

从任务仓库根定位 `packages/design-system/`。用 `node tooling/catalog/lookup.mjs "加购"` 查当前工作区，或在[轻量索引](../../../../packages/design-system/generated/components.json)查名称和别名。路径相对组件包根。示例分为可复制的 copyable、依赖夹具的 fixture 和内部演示 demo。runtime 只列值，类型查入口声明。

有源码 MCP 时，可用 `list_source_components` 查成熟度，传 `query` 和可选 `limit` 查业务词，旧快照可能只支持名称。用 `read_source_component` 按需读 contract、usage、examples，`read_source_guide` 查 design、tokens 或相关的 product-copy。按 `nextLine` 读完相关段落。核对返回的 `sourceCommit` 与任务提交。源码服务可能只读取提交快照，当前工作区有相关修改时还要看本地差异。

服务缺失或版本不符时，直接读任务版本的 `generated/catalog.json`、`components/index.ts` 和组件目录，核对类型、用法与 Story。Token 查 `DESIGN.md` 与 `generated/tokens.css`。标明影响结论的版本差异。目录里的 `packageEntry` 仅描述发行策略。

## 在消费项目里工作

在目标应用解析实际安装的 `@yami/design-system`，核对包版本、exports 和公开类型。若提供 `./knowledge/index.json`，检查快照的 packageVersion、sourceCommit、sourceDirty 和对应组件条目，优先采用同版随包示例。版本不符时弃用该快照，不能用另一份 checkout 补出当前包没有的 API。

在本仓库可运行 `node tooling/catalog/lookup.mjs "product rail" 3 <已安装包根目录> <目标版本>` 核验候选快照并查询。没有 FilterChip 时说明缺口，可建议宿主已有的多选控件，避免导入源码依赖。

有发行包 MCP 时可用 `list_components`、`get_component_contract` 和 `get_component_example` 查同版资料。支持 query 的 list_components 仅匹配该安装包的入口。无接口时检查已安装包、随包知识与锁文件。仅凭锁文件可判断解析版本，不能证明某符号已公开导出。源码内部依赖和 `composes` 也不证明可直接导入。

注意区分包根导出与组件子路径。例如[仓库候选包](../../../../packages/design-system/DISTRIBUTION.md#范围)中的预览组件 Header 只能从 `@yami/design-system/components/Header` 导入。给其他版本写示例前，仍需检查该版本的公开声明。

## 可确认的范围

只能读取文档或截图时，根据可见行为解释选择，标出仍需核实的版本、公开导入或状态。不要虚构工具调用、组件来源或实际操作。查不到共享源码时可以提供使用建议，不能声称已修改共享库或验证消费者。

## 实现 Web UI

仅实际实现或修改 Web 界面时，按具体技术问题核对项目约定、已安装版本与适用的官方资料。若有可用的 `modern-web-guidance`，可用通用技术词查询焦点管理、响应式图片等模式，不发送业务内容或源码。缺少该工具时沿用项目已有能力，无需安装或升级。查询、选型、只读评审和纯设计稿跳过此步。技术建议不能替代目标组件契约或实际验收。
