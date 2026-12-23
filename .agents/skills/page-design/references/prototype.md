# 制作和迭代本地原型

仅在已确定本地制作后使用。先找[设计项目](../../../../packages/prototypes/design/)和[维护页面](../../../../packages/prototypes/pages/)，再读[工作站约定](../../../../apps/canvas/README.md#project-delivery)。已有项目沿用原入口。独立验证样例在隔离目录运行，验收后不留在工作站项目列表。

## 选定入口和边界

- 新建时在 `packages/prototypes/design/` 下放 `*.stories.tsx`。参考 [H5 PDP](../../../../packages/prototypes/design/h5-pdp.stories.tsx) 的命名导出。Storybook 与工作站依次选用变体 render、项目 render、项目 component。组件内使用 Hook，固定夹具从页面入口导入。设计系统组件从已核实的公共入口导入。
- 新变体保留原导出，复用数据和未改区域。保持 `parameters.project.id`、`args.id`、meta 的 `id` 与各 Story 的 `parameters.__id` 稳定。检查[发现规则](../../../../packages/prototypes/design/projects.ts)中的重复、隐藏和保留 ID。同项目不能复用变体 ID，Story ID 全局唯一。
- 局部改动先保存目标 URL、视口、语言、选中状态和相邻区域基线。按同样输入比对原版及改版的 DOM、画面或回调。只改指定区域，不借机移动其他模块或改共用默认值。

## 最小可操作样例

以下示例只适用于本仓库源码。将它作为独立的 `category.stories.tsx` 试跑。沿用现有文件时先换成目标项目的标识。多选菜单自己管理草稿，宿主仅接收确认值。

```tsx
import { useState } from "react";
import { FilterChipMenu } from "@yami/design-system/components/FilterChip";

function Category() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <main>
      <FilterChipMenu label="Category" selectionMode="multiple"
        options={[{ label: "Tea", value: "tea" }, { label: "Snacks", value: "snacks" }]}
        value={selected} onValueChange={setSelected} clearLabel="Clear" applyLabel="Apply" />
      <output>{selected.join(", ") || "All categories"}</output>
    </main>
  );
}

export default {
  title: "YAMI/design/Category", id: "yami-design-category",
  parameters: { project: { id: "category", pages: [{ value: "/", label: "Category" }] } },
  component: Category,
};

export const V1 = { args: { id: "v1" }, parameters: { __id: "yami-design-category--v1" } };
```

商品模块可接入[货架示例](../../../../packages/design-system/components/ProductList/examples.tsx)，根据已提交条件传入商品。保留标题链接和独立的加购回调。在同一列表改选条件时，核对结果、空态和恢复。跨组筛选先看 [AllFiltersDialog](../../../../packages/prototypes/pages/SearchResultsPage/AllFiltersDialog.tsx) 的 onClear 调用，它会通知宿主。要求只清草稿时不要同时重置已提交条件。

## 运行及回访

从仓库根启动目标宿主。先用索引或界面确认实际 Story ID，检查下列样例地址时需已放入对应 Story。

- `pnpm dev:storybook` 后打开 `http://localhost:6006/?path=/story/yami-design-category--v1`，直接操作可用 `/iframe.html?id=yami-design-category--v1&viewMode=story`。
- `pnpm dev:canvas` 后打开 `http://localhost:3200/design?story=yami-design-category--v1`。独立地址为 `/prototype?project=category&variant=v1&path=%2F&locale=en&theme=light`。核对固定模式、宽度与路径，单独验证工作站和独立视口的差异。
- 跨页时用宿主的 `hrefFor` 和实际已接入的路径，Storybook 提供本地可到达的回退地址。工作站支持的会话字段按项目和变体隔离，见[状态约定](../../../../apps/canvas/README.md#experience-state)。组件局部 state 随卸载重置。验证切换、返回、刷新和重置时别把二者混在一起。
- 用 `pnpm check:prototype-design`、`pnpm check:page-validation` 和[注册测试](../../../../apps/canvas/tests/design-registry.test.ts)核对静态约束。再按[状态与迭代](iteration.md)实测窄屏、长内容、键盘提交、关闭回焦和错误恢复。只接本地模拟回调，避免真实交易。
