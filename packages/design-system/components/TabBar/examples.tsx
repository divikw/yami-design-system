import { TabBar, type TabBarItem } from "./TabBar";

export const giftGuideImageSrc = new URL("./assets/gift-guide.png", import.meta.url).href;

const icons = {
  home: new URL("../../assets/icons/tabbar/yami.svg", import.meta.url).href,
  shop: new URL("../../assets/icons/tabbar/shop.svg", import.meta.url).href,
  community: new URL("../../assets/icons/tabbar/community.svg", import.meta.url).href,
  gifts: new URL("../../assets/icons/base/gift.svg", import.meta.url).href,
  cart: new URL("../../assets/icons/tabbar/cart-active.svg", import.meta.url).href,
  account: new URL("../../assets/icons/tabbar/account.svg", import.meta.url).href,
};

export function tabBarExampleItems(locale: "zh" | "en" = "en", badgeCount = 6, center: "community" | "gifts" = "community"): (TabBarItem & { value: keyof typeof icons })[] {
  const values = ["home", "shop", center, "cart", "account"] as const;
  const labels = locale === "zh"
    ? ["YAMI", "分类", center === "gifts" ? "送礼指南" : "社区", "购物车", "我的"]
    : ["YAMI", "Shop", center === "gifts" ? "Gift Guide" : "Community", "Cart", "Account"];
  const paths = ["/", "/search", center === "gifts" ? "/yami-gift" : "/show", "/cart", "/account"];
  return values.map((value, index) => ({
    value, label: labels[index], href: paths[index],
    icon: <img src={icons[value]} width={24} height={24} alt="" />,
    ...(value === "cart" ? { badgeCount } : {}),
  }));
}

export function selectableTabBarItems(locale: "zh" | "en", onSelect: (value: string) => void, center: "community" | "gifts" = "community"): TabBarItem[] {
  return tabBarExampleItems(locale, 6, center).map(({ value, label, badgeCount }) => ({
    value, label, badgeCount,
    onClick: () => onSelect(value),
    icon: <span style={{ display: "block", width: "100%", height: "100%", background: "currentColor", mask: `url("${icons[value]}") center / contain no-repeat` }} />,
  }));
}

export function CartTabBar() {
  return <TabBar aria-label="App navigation" value="cart" items={tabBarExampleItems()} />;
}

export function GiftGuideTabBar() {
  return <TabBar aria-label="H5 navigation" value="home" items={tabBarExampleItems("en", 6, "gifts")} centerImageSrc={giftGuideImageSrc} />;
}
