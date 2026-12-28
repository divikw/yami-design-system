import { createRef } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { TabBar, type TabBarItem } from "@yami/design-system";
import { giftGuideImageSrc, tabBarExampleItems } from "../../../packages/design-system/components/TabBar/examples";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/fonts.css";
import "@yami/design-system/styles/base.css";

for (const locale of ["zh", "en"] as const) for (const dark of [false, true]) {
  test(`TabBar keeps usable targets, links, counts and keyboard actions in ${locale}/${dark ? "dark" : "light"}`, async () => {
    const viewport = { width: innerWidth, height: innerHeight };
    const theme = document.documentElement.className;
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const ref = createRef<HTMLElement>();
    const action = vi.fn();
    const navigation = vi.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault());
    const labels = locale === "zh" ? ["分类", "购物车"] : ["Shop", "Cart"];
    const items = tabBarExampleItems(locale, 123).map((item) => item.value === "cart"
      ? { value: item.value, label: item.label, icon: item.icon, badgeCount: 123, onClick: action }
      : { ...item, href: `/${item.value}`, onClick: navigation });
    try {
      await page.viewport(320, 812);
      document.documentElement.classList.toggle("dark", dark);
      flushSync(() => root.render(<TabBar ref={ref} lang={locale} aria-label="App navigation" value="cart" items={items} />));
      const nav = ref.current!;
      expect(nav.getBoundingClientRect().height).toBe(49);
      expect([...nav.querySelectorAll("a, button")].every(el => el.getBoundingClientRect().height >= 48 && el.getBoundingClientRect().width >= 48)).toBe(true);
      expect(nav.scrollWidth).toBeLessThanOrEqual(320);
      await expect.poll(() => [...nav.querySelectorAll("img")].every(img => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(nav.querySelector('[data-slot="badge"]')!.textContent).toBe("99+");
      const cart = page.getByRole("button", { name: `${labels[1]} 123`, exact: true });
      await expect.element(cart).toHaveAttribute("aria-current", "page");
      await page.getByRole("link", { name: labels[0], exact: true }).click();
      expect(navigation).toHaveBeenCalledOnce();
      await userEvent.tab();
      await userEvent.tab();
      await expect.element(cart).toHaveFocus();
      expect(getComputedStyle(cart.element()).outlineWidth).toBe("2px");
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard(" ");
      expect(action).toHaveBeenCalledTimes(2);
      // Host state remains the only source of current destination and badges.
      flushSync(() => root.render(<TabBar ref={ref} aria-label="App navigation" value="shop" items={tabBarExampleItems(locale, 0)} />));
      expect(nav.querySelector('[aria-current="page"]')!.textContent).toBe(labels[0]);
      expect(nav.querySelector('[data-slot="badge"]')!.textContent).toBe("0");
      flushSync(() => root.render(<TabBar hidden aria-label="App navigation" value="cart" items={items} />));
      expect(nav.getBoundingClientRect().height).toBe(0);
      flushSync(() => root.render(<TabBar aria-label="App navigation" value="cart" items={[]} />));
      expect(container.children.length).toBe(0);
    } finally {
      root.unmount(); container.remove();
      document.documentElement.className = theme;
      await page.viewport(viewport.width, viewport.height);
    }
  });
}

test("only the middle destination can show an image, without changing its link, focus or neighbors", async () => {
  const container = document.createElement("div");
  container.style.width = "320px";
  document.body.append(container);
  const root = createRoot(container);
  const activate = vi.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault());
  const items = tabBarExampleItems("en", 123, "gifts").map(item => ({ ...item, onClick: activate }));
  const render = (destinations: TabBarItem[], src?: string) => flushSync(() => root.render(
    <TabBar aria-label="H5 navigation" value="gifts" items={destinations} centerImageSrc={src} />,
  ));
  try {
    render(items, giftGuideImageSrc);
    const nav = container.querySelector("nav")!;
    const center = page.getByRole("link", { name: "Gift Guide", exact: true });
    const link = center.element();
    await expect.poll(() => link.textContent).toBe("");
    expect([...nav.children].map(item => item.textContent)).toEqual(["YAMI", "Shop", "", "99+Cart", "Account"]);
    expect(link.getAttribute("href")).toBe("/yami-gift");
    expect(link.getAttribute("aria-current")).toBe("page");
    const image = link.querySelector("img")!;
    expect(image.alt).toBe("");
    expect(getComputedStyle(image).objectFit).toBe("contain");
    expect(image.getBoundingClientRect()).toMatchObject({ width: 46, height: 46 });
    expect(nav.getBoundingClientRect().height).toBe(49);
    expect(link.getBoundingClientRect().height).toBe(48);
    expect(image.getBoundingClientRect().x - nav.getBoundingClientRect().x).toBe(137);
    (nav.children[1] as HTMLElement).focus();
    await userEvent.tab();
    await expect.element(center).toHaveFocus();
    expect(getComputedStyle(link).outlineWidth).toBe("2px");
    await userEvent.keyboard("{Enter}");
    expect(activate).toHaveBeenCalledOnce();

    render(items, "data:image/png;base64,broken");
    const broken = link.querySelector("img")!;
    await expect.poll(() => broken.complete).toBe(true);
    expect(broken.naturalWidth).toBe(0);
    expect(broken.getBoundingClientRect().width).toBe(0);
    await expect.element(center).toHaveTextContent("Gift Guide");
    await expect.element(center).toHaveFocus();
    render(items, giftGuideImageSrc);
    await expect.poll(() => link.textContent).toBe("");
    render(items);
    expect(link.textContent).toBe("Gift Guide");
    render(items.slice(0, 4), giftGuideImageSrc);
    expect([...nav.children].map(item => item.textContent)).toEqual(["YAMI", "Shop", "Gift Guide", "99+Cart"]);
    expect(nav.querySelector(`img[src="${giftGuideImageSrc}"]`)).toBeNull();

    const action = vi.fn();
    const featured = { value: "gift", label: "送礼指南", icon: "礼", badgeCount: 7, onClick: action };
    render([items[0], featured, items[4]], giftGuideImageSrc);
    const button = page.getByRole("button", { name: "送礼指南 7" });
    await expect.poll(() => button.element().textContent).toBe("");
    await button.click();
    await userEvent.keyboard(" ");
    expect(action).toHaveBeenCalledTimes(2);
    render([items[0], { ...featured, onClick: undefined }, items[4]], giftGuideImageSrc);
    await expect.element(button).toBeDisabled();
    render([items[0], featured, items[4]], "  ");
    expect(button.element().textContent).toBe("礼7送礼指南");
  } finally {
    root.unmount();
    container.remove();
  }
});
