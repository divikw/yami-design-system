"use client";

import type { ReactNode } from "react";
import { TabBar } from "@yami/design-system";
import type { EcommerceHomeProps } from "./EcommerceHome.types";
import { EcommerceHomeTemplate } from "./EcommerceHome";
import { createEcommerceHomeFixture, type EcommerceHomeLocale } from "./fixtures";
import styles from "./EcommerceHome.module.css";

const recoTabImages = {
  home: new URL("./assets/for-you.png", import.meta.url).href,
  reco: new URL("./assets/for-you-active.png", import.meta.url).href,
};

const navigationIcons = {
  home: new URL("../../../design-system/assets/icons/tabbar/yami.svg", import.meta.url).href,
  shop: new URL("../../../design-system/assets/icons/tabbar/shop.svg", import.meta.url).href,
  reco: new URL("../../../design-system/assets/icons/system/star-fill.svg", import.meta.url).href,
  community: new URL("../../../design-system/assets/icons/tabbar/community.svg", import.meta.url).href,
  cart: new URL("../../../design-system/assets/icons/tabbar/cart-active.svg", import.meta.url).href,
  account: new URL("../../../design-system/assets/icons/tabbar/account.svg", import.meta.url).href,
};

export function MobileHomePreview({ platform, locale, headerContent, staticTabBar = false, recoTab, children, home, hrefFor }: {
  platform: "App" | "H5";
  locale: EcommerceHomeLocale;
  headerContent?: ReactNode;
  staticTabBar?: boolean;
  recoTab?: "home" | "reco";
  children?: ReactNode;
  home?: EcommerceHomeProps;
  hrefFor?: (path: string) => string;
}) {
  const fixture = home ?? createEcommerceHomeFixture(locale);
  const cartCount = fixture.header.cart.count;
  const zh = locale === "zh";
  const storyHref = (id: string) => `./iframe.html?id=${id}&viewMode=story&globals=locale:${locale}`;
  const homeHref = hrefFor?.("/") ?? (recoTab ? "#/" : "#home");
  const destinations = [
    { value: "home", label: "YAMI", href: homeHref },
    { value: "shop", label: zh ? "分类" : "Shop", href: hrefFor?.("/search/all") ?? storyHref("yami-pages-search-results--mobile") },
    recoTab
      ? { value: "reco" as const, label: "For You", href: hrefFor?.("/reco") ?? "#/reco" }
      : { value: "community" as const, label: zh ? "社区" : "Community", href: hrefFor?.("/show") ?? `https://www.yami.com/us/${locale}/show` },
    { value: "cart", label: zh ? "购物车" : "Cart", href: hrefFor?.("/cart") ?? storyHref("yami-pages-cart--mobile"), badgeCount: recoTab && cartCount === 0 ? undefined : cartCount },
    { value: "account", label: zh ? "我的" : "Account", href: hrefFor?.("/account") ?? `https://customer.yami.com/us/${locale}/orders` },
  ] as const;

  return (
    <div className={styles.mobileStory} data-h5-home-draft={staticTabBar || undefined} data-reco-preview={recoTab}
      data-slot={recoTab === "reco" ? "new-shopper-reco-page" : undefined}>
      {recoTab === "reco" ? <>
        {headerContent}
        <main className={styles.main} aria-label="New Shopper Reco">{children}</main>
      </> : <EcommerceHomeTemplate
        {...fixture}
        header={platform === "H5" ? { ...fixture.header, mobileVariant: "h5-home" } : fixture.header}
        headerContent={headerContent}
      />}
      <div className={styles.storyNavigation} data-slot="tab-bar-container">
        <TabBar
          aria-label={zh ? `${platform} 导航` : `${platform} navigation`}
          value={recoTab ?? "home"}
          centerImageSrc={recoTab ? recoTabImages[recoTab] : undefined}
          inert={staticTabBar}
          items={destinations
            .filter((item) => !staticTabBar || item.value !== "community")
            .map((item) => ({
              ...item,
              href: recoTab && item.value !== "home" && item.value !== "reco" ? undefined : item.href,
              icon: <span className={styles.storyNavigationIcon} style={{ maskImage: `url("${navigationIcons[item.value]}")` }} />,
            }))}
        />
      </div>
    </div>
  );
}
