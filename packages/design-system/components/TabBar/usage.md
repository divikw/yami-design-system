<!-- locale:zh -->
# TabBar — 使用说明

用于 App 和 H5 的底部导航。页内内容切换使用 Tabs。

传入 `items`、受控的当前项 `value` 和导航名称 `aria-label`。每项包含唯一 `value`、短文字 `label`、24px 装饰图标 `icon`，以及导航链接 `href` 或操作回调 `onClick`。同时省略链接和回调时，该项显示为禁用按钮并跳过键盘焦点。组件不自动更改当前项，也不处理路由、数据请求或页面滚动。

`badgeCount` 不传时隐藏角标，0 仍显示，超过 99 显示 99+；读屏名称保留完整数量。当前项使用 `aria-current="page"`。图标与角标不重复朗读，Tab 键依次访问项目，链接支持 Enter，按钮支持 Enter 和空格。

沿用购物车的 49px 导航高度（含 1px 上边线）、48px 点击区域、24px 图标和 10/14 标签，底部另加设备安全区。建议 3–5 个目的地。长标签省略显示但保留完整可访问名称。样式跟随全局主题，图标素材由使用方提供并适配相应主题和当前项。

### 中间项使用纯图片

在 `TabBar` 上设置 `centerImageSrc`。至少三项且总数为奇数时，只有正中一项切换为纯图片，例如五项中的第三项。图片在 46 × 46px 内等比居中显示，替换图标、可见标签和角标。地址为空、图片尚未加载成功或没有唯一中间项时，保留图文样式。

中间项仍需提供 `icon` 和能说明目的地的 `label`。读屏保留名称与完整数量。链接、操作、当前项和禁用行为不变。需要区分选中样式时，由宿主按 `value` 提供相应图片。

组件默认随文档流显示，不自动隐藏桌面端。宿主通过 `className` 控制底部固定、断点及内容避让；不要把系统 Home Indicator 放进组件。`hidden` 可隐藏整条导航，支持 nav 的标准属性和 ref。PROTOTYPE 的模拟安全区由预览外壳负责。

```tsx
import { TabBar } from "@yami/design-system";

<TabBar aria-label="H5 导航" value="home" centerImageSrc={giftGuideImageSrc} items={[
  { value: "home", label: "首页", icon: homeIcon, href: "/" },
  { value: "gifts", label: "送礼指南", icon: giftIcon, href: "/yami-gift" },
  { value: "cart", label: "购物车", icon: cartIcon, badgeCount: 6, href: "/cart" },
]} />
```

<!-- locale:en -->
# TabBar — Usage

Bottom navigation for App and H5 destinations. Use Tabs for switching content panels within a page.

Supply `items`, the controlled current destination `value`, and an `aria-label`. Each item has a unique `value`, short `label`, decorative 24px `icon`, and either a navigation `href` or an action `onClick`. Omit both to display a disabled item outside the tab order. The host owns state updates, routing, data and scrolling.

Omit `badgeCount` to hide the badge. Zero is displayed; counts above 99 display 99+ while the accessible name retains the full number. The current item has `aria-current="page"`. Tab visits each item; links activate with Enter and buttons with Enter or Space.

The bar preserves the cart's 49px height including a 1px top border, 48px targets, 24px icons and 10/14 labels, plus the device bottom safe area. Prefer 3–5 destinations. Long labels truncate visually but retain their accessible names. Surfaces follow the global theme; supply appropriate icon assets for the theme and current destination.

Positioning and breakpoint visibility belong to the host via `className`; the component renders in normal flow on every viewport. Support includes standard nav attributes, ref and `hidden`. Reserve space when fixing it to the bottom. System indicators and PROTOTYPE safe-area simulation belong to the preview shell.

### Image-only center item

Set `centerImageSrc` on `TabBar`. In an odd set of at least three destinations, only the middle item changes, for example the third of five. Its image fits within 46 × 46px without cropping and replaces the icon, visible label and badge. Blank URLs, pending or failed loads, and sets without a unique middle keep the original presentation.

Keep the middle item's `icon` and a descriptive `label`. The accessible name retains the label and full count. The link or action, current destination and disabled behavior stay the same. The host can supply different artwork based on `value` to distinguish the current destination.

See `examples.tsx#CartTabBar` and `examples.tsx#GiftGuideTabBar` for runnable examples.
