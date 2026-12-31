import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import "@yami/design-system/tokens.css";
import meta, { V1, V2 } from "../../../packages/prototypes/design/h5-pdp.stories";

test.each([V1.args.id, V2.args.id])("H5 PDP %s keeps image selection through preview and resize", async (id) => {
  const swipeGallery = id === "v2";
  const viewport = [innerWidth, innerHeight] as const;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await page.viewport(375, 812);
    flushSync(() => root.render(<meta.component locale="zh" id={id} />));
    const gallery = container.querySelector<HTMLElement>('[data-slot="product-media-gallery"]')!;
    const counter = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-counter"]')!;
    const slides = gallery.querySelectorAll<HTMLElement>('[data-slot="product-media-gallery-slide"]');
    const thumbs = gallery.querySelectorAll<HTMLButtonElement>('[data-slot="product-media-gallery-thumbnail"]');
    expect(slides).toHaveLength(20);
    expect(counter.textContent).toBe("1 / 20");
    const counterStyle = getComputedStyle(counter);
    expect(counterStyle.clipPath).toBe("none");
    expect(counterStyle.fontSize).toBe("12px");
    expect(counterStyle.lineHeight).toBe("14px");
    expect(counterStyle.paddingInline).toBe("6px");
    expect(counterStyle.minWidth).toBe("0px");
    const firstBadge = counter.getBoundingClientRect();
    expect(firstBadge.height).toBe(20);
    const sources = Array.from(slides, (slide) => slide.querySelector("img")!.src);
    expect(new Set(sources).size).toBe(20);
    if (swipeGallery) {
      expect(innerWidth - firstBadge.right).toBe(12);
      expect(slides[1]!.getBoundingClientRect().left).toBeLessThan(innerWidth - 24);
      gallery.focus();
      await userEvent.keyboard("{ArrowRight}");
    } else {
      expect(thumbs).toHaveLength(slides.length);
      await page.elementLocator(thumbs[1]!).click();
    }
    await expect.poll(() => gallery.dataset.activeIndex).toBe("1");
    expect(counter.textContent).toBe("2 / 20");
    const trigger = slides[1]!.querySelector("button")!;
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => gallery.querySelector("dialog")?.open).toBe(true);
    const floating = container.querySelector<HTMLElement>('[data-slot="pdp-floating-actions"]')!;
    expect(floating.getClientRects()).toHaveLength(0);
    const previewThumbs = gallery.querySelectorAll('[data-slot="product-media-preview-thumbnails"] > button');
    expect(previewThumbs).toHaveLength(slides.length);
    expect(previewThumbs[1]!.parentElement!.scrollLeft).toBe(0);
    for (const thumb of previewThumbs) {
      expect(getComputedStyle(thumb).borderRadius).toBe("4px");
      expect(getComputedStyle(thumb).borderWidth).toBe(thumb.matches('[aria-pressed="true"]') ? "2px" : "1px");
    }
    expect(getComputedStyle(gallery.querySelector('[data-slot="product-media-preview-image"]')!).borderRadius).toBe("0px");
    await userEvent.keyboard("{ArrowRight}{Escape}");
    await expect.poll(() => gallery.querySelector("dialog")).toBeNull();
    expect(gallery.dataset.activeIndex).toBe("2");
    expect(counter.textContent).toBe("3 / 20");
    expect(document.activeElement).toBe(gallery);
    expect(floating.getClientRects()).toHaveLength(1);

    const widths = swipeGallery ? [320, 328, 402, 408, 480, 752, 885, 1023, 375] : [320, 402, 408, 480, 375];
    for (const width of widths) {
      await page.viewport(width, 760);
      const image = slides[2]!.getBoundingClientRect();
      expect(image.left).toBeGreaterThanOrEqual(0);
      expect(image.right).toBeLessThanOrEqual(width);
      expect(image.height).toBeCloseTo(image.width, 0);
      if (swipeGallery) {
        const strip = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-rail"]')!;
        const rail = strip.getBoundingClientRect();
        const next = slides[3]!.getBoundingClientRect();
        const badge = counter.getBoundingClientRect();
        expect(rail.right).toBe(width);
        expect(slides[1]!.getBoundingClientRect().right).toBeLessThanOrEqual(rail.left);
        expect(image.width).toBe(320);
        expect(image.left).toBe(Math.min((width - 320) / 2, 8));
        expect(image.top - gallery.getBoundingClientRect().top).toBe(8);
        expect(getComputedStyle(slides[2]!).borderRadius).toBe("12px");
        expect(next.width).toBe(320);
        expect(next.left - image.right).toBe(4);
        if (width === 375) expect(rail.right - next.left).toBe(43);
        if (width === 402) expect(rail.right - next.left).toBe(70);
        if (width === 480) expect(rail.right - next.left).toBe(148);
        if (width === 885) expect(rail.right - slides[4]!.getBoundingClientRect().left).toBe(229);
        if (width === 1023) expect(rail.right - slides[5]!.getBoundingClientRect().left).toBe(43);
        if (width === 752) {
          expect(rail.right - slides[4]!.getBoundingClientRect().left).toBe(96);
          const touch = new Touch({ identifier: 0, target: slides[2]! });
          strip.dispatchEvent(new TouchEvent("touchstart", { touches: [touch] }));
          const snapTargets = () => Array.from(slides).filter((slide) => getComputedStyle(slide).scrollSnapAlign !== "none");
          expect(snapTargets()).toEqual([slides[1], slides[2], slides[3]]);
          strip.dispatchEvent(new Event("scrollend"));
          expect(snapTargets()).toHaveLength(slides.length);
          // A vertical page scroll ends without a horizontal scrollend or click.
          strip.dispatchEvent(new TouchEvent("touchstart", { touches: [touch] }));
          strip.dispatchEvent(new TouchEvent("touchend"));
          expect(snapTargets()).toHaveLength(slides.length);
        }
        expect(width - badge.right).toBe(12);
        expect(image.bottom - badge.bottom).toBe(8);
      } else {
        const first = thumbs[0]!.getBoundingClientRect();
        const bounds = gallery.getBoundingClientRect();
        const rail = thumbs[0]!.parentElement!.getBoundingClientRect();
        expect(bounds.height).toBe(width - 52);
        expect(image.width).toBe(width - 68);
        expect(image.left - bounds.left).toBe(8);
        expect(image.top - bounds.top).toBe(8);
        const badge = counter.getBoundingClientRect();
        expect(image.right - badge.right).toBe(8);
        expect(image.bottom - badge.bottom).toBe(8);
        expect(first.left - image.right).toBe(4);
        expect(first.width).toBe(48);
        expect(first.height).toBe(48);
        expect(thumbs[1]!.getBoundingClientRect().top - first.bottom).toBe(4);
        expect(rail.height).toBe(image.height);
        const stage = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-stage"]')!;
        expect(getComputedStyle(stage).borderRadius).toBe("8px");
        expect(getComputedStyle(stage).overflow).toBe("hidden");
        for (const slide of slides) {
          expect(getComputedStyle(slide).borderRadius).toBe("0px");
          expect(getComputedStyle(slide.querySelector("img")!).borderRadius).toBe("0px");
        }
        expect(slides[3]!.getBoundingClientRect().left).toBe(image.right);
        expect(getComputedStyle(thumbs[2]!).borderRadius).toBe("4px");
        const list = thumbs[0]!.parentElement!;
        if (width === 402) {
          // ResizeObserver recenters the selected thumbnail after the viewport changes.
          await expect.poll(() => list.getBoundingClientRect().bottom - thumbs[6]!.getBoundingClientRect().top).toBe(22);
        }
        if (width === 408) {
          await expect.poll(() => getComputedStyle(list).maskImage).toContain("16px");
          expect(list.hasAttribute("data-fade-top")).toBe(false);
          expect(list.hasAttribute("data-fade-bottom")).toBe(true);
        }
        if (width === 480) expect(list.hasAttribute("data-fade-bottom")).toBe(true);
        expect(thumbs[2]!.getAttribute("aria-pressed")).toBe("true");
      }
    }

    if (swipeGallery) {
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    } else {
      thumbs[5]!.focus();
      await userEvent.keyboard("{Enter}");
    }
    await expect.poll(() => gallery.dataset.activeIndex).toBe("5");
    expect(slides[5]!.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth);
    if (!swipeGallery) {
      const strip = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-rail"]')!;
      const list = thumbs[0]!.parentElement!;
      const centerY = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return rect.top + rect.height / 2;
      };
      // Scroll the main rail in both directions, including moves between already visible thumbnails.
      for (const index of [10, 11, 10, 5]) {
        strip.scrollLeft = index * strip.clientWidth;
        await expect.poll(() => thumbs[index]!.getAttribute("aria-pressed")).toBe("true");
        await expect.poll(() => Math.abs(centerY(thumbs[index]!) - centerY(list))).toBeLessThanOrEqual(0.5);
      }
      // Manual scrolling between selections should not pull the list back.
      const middle = (list.scrollHeight - list.clientHeight) / 2;
      list.scrollTop = middle;
      await expect.poll(() => list.hasAttribute("data-fade-top") && list.hasAttribute("data-fade-bottom")).toBe(true);
      expect(Math.abs(list.scrollTop - middle)).toBeLessThanOrEqual(0.5);
      expect(gallery.dataset.activeIndex).toBe("5");
    }
    slides[5]!.querySelector("button")!.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => gallery.querySelector("dialog")?.open).toBe(true);
    const row = gallery.querySelector<HTMLElement>('[data-slot="product-media-preview-thumbnails"]')!;
    const preview = gallery.querySelector<HTMLElement>('[data-slot="product-media-preview-rail"]')!;
    const centerX = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    };
    const expectCentered = async (index: number) => {
      const thumb = row.children[index]!;
      await expect.poll(() => thumb.getAttribute("aria-pressed")).toBe("true");
      await expect.poll(() => Math.abs(centerX(thumb) - centerX(row))).toBeLessThanOrEqual(0.5);
    };
    await expectCentered(5);
    preview.scrollLeft = 6 * preview.clientWidth;
    await expectCentered(6);
    await page.elementLocator(row.children[5]!).click();
    await expectCentered(5);
    await page.viewport(402, 760);
    await expectCentered(5);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => gallery.querySelector("dialog")).toBeNull();
    expect(window.scrollY).toBe(0);
    gallery.focus();
    await userEvent.keyboard("{ArrowRight}".repeat(14));
    await expect.poll(() => gallery.dataset.activeIndex).toBe("19");
    expect(counter.textContent).toBe("20 / 20");
    expect(counter.getBoundingClientRect().width).toBeGreaterThan(firstBadge.width);
    expect(slides[19]!.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth);
    slides[19]!.querySelector("button")!.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => gallery.querySelector("dialog")?.open).toBe(true);
    expect(gallery.querySelector<HTMLImageElement>('[data-slot="product-media-preview-image"]')!.src).toBe(sources[19]);
    const lastRow = gallery.querySelector<HTMLElement>('[data-slot="product-media-preview-thumbnails"]')!;
    expect(lastRow.scrollLeft).toBe(lastRow.scrollWidth - lastRow.clientWidth);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => gallery.querySelector("dialog")).toBeNull();
    if (!swipeGallery) {
      const rail = thumbs[19]!.parentElement!;
      // The final scroll event can update the fades a frame after the rail reaches its edge.
      const fades = () => ({
        top: rail.hasAttribute("data-fade-top"),
        bottom: rail.hasAttribute("data-fade-bottom"),
      });
      await expect.poll(() => ({
        gap: rail.getBoundingClientRect().bottom - thumbs[19]!.getBoundingClientRect().bottom,
        ...fades(),
      })).toEqual({ gap: 0, top: true, bottom: false });
      expect(gallery.dataset.activeIndex).toBe("19");
      expect(window.scrollY).toBe(0);
      await userEvent.keyboard("{ArrowLeft}".repeat(19));
      await expect.poll(() => ({ gap: rail.scrollTop, ...fades() })).toEqual({ gap: 0, top: false, bottom: true });
      expect(gallery.dataset.activeIndex).toBe("0");

      // Hold a swipe halfway and check both sides of the seam at the top edge.
      const strip = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-rail"]')!;
      strip.style.scrollSnapType = "none";
      strip.scrollLeft = Math.floor(strip.clientWidth / 2);
      const { left, top } = slides[1]!.getBoundingClientRect();
      expect(slides[0]!.contains(document.elementFromPoint(left - 1, top + 1))).toBe(true);
      expect(slides[1]!.contains(document.elementFromPoint(left + 1, top + 1))).toBe(true);
    } else {
      // The last photo snaps against the right gutter instead of the left.
      const last = slides[19]!.getBoundingClientRect();
      expect(gallery.getBoundingClientRect().right - last.right).toBe(8);
      expect(innerWidth - counter.getBoundingClientRect().right).toBe(12);
      expect(last.bottom - counter.getBoundingClientRect().bottom).toBe(8);
      // At the widest H5 size, the last two photos must still have distinct snap points.
      await page.viewport(767, 812);
      gallery.focus();
      await userEvent.keyboard("{ArrowLeft}");
      const rail = gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-rail"]')!;
      await expect.poll(() => rail.scrollLeft).toBeLessThan(rail.scrollWidth - rail.clientWidth);
      expect(gallery.dataset.activeIndex).toBe("18");
      expect(innerWidth - counter.getBoundingClientRect().right).toBe(12);
      await userEvent.keyboard("{ArrowLeft}");
      await expect.poll(() => gallery.dataset.activeIndex).toBe("17");
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => rail.scrollLeft).toBeLessThan(rail.scrollWidth - rail.clientWidth);
      expect(counter.textContent).toBe("19 / 20");
      slides[18]!.querySelector("button")!.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => gallery.querySelector("dialog")?.open).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => gallery.querySelector("dialog")).toBeNull();
      await page.viewport(752, 812);
      await expect.poll(() => rail.scrollLeft).toBeLessThan(rail.scrollWidth - rail.clientWidth);
      expect(counter.textContent).toBe("19 / 20");
      expect(innerWidth - counter.getBoundingClientRect().right).toBe(12);
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => counter.textContent).toBe("20 / 20");
      expect(slides[19]!.getBoundingClientRect().right).toBe(innerWidth - 8);
      expect(innerWidth - counter.getBoundingClientRect().right).toBe(12);
      // Multiple photos fit at tablet widths. Every visible photo must remain selectable.
      for (const width of [885, 1023]) {
        await page.viewport(width, 812);
        expect(slides[19]!.getBoundingClientRect().right).toBe(width - 8);
        for (const [key, index] of [["Left", 18], ["Left", 17], ["Right", 18], ["Right", 19]] as const) {
          await userEvent.keyboard(`{Arrow${key}}`);
          await expect.poll(() => counter.textContent).toBe(`${index + 1} / 20`);
          const active = slides[index]!.getBoundingClientRect();
          expect(width - counter.getBoundingClientRect().right).toBe(12);
          expect(active.left - slides[index - 1]!.getBoundingClientRect().right).toBe(4);
        }
      }
    }
  } finally {
    root.unmount();
    container.remove();
    await page.viewport(...viewport);
  }
});

test.each([V1.args.id, V2.args.id])("H5 PDP %s changes only the selected option's background on hover", async (id) => {
  const viewport = [innerWidth, innerHeight] as const;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await page.viewport(375, 812);
    flushSync(() => root.render(<meta.component locale="zh" id={id} />));
    for (const group of ["mask-type", "packaging"]) {
      const options = container.querySelector<HTMLElement>(`[data-pdp-option-group="${group}"]`)!;
      options.scrollIntoView({ block: "center" });
      const selected = options.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!;
      const other = options.querySelector<HTMLButtonElement>('[aria-pressed="false"][data-availability="available"]')!;
      await page.elementLocator(other).hover();
      const hoverColor = getComputedStyle(other).backgroundColor;
      const { backgroundColor, border, boxShadow } = getComputedStyle(selected);
      expect(hoverColor).not.toBe(backgroundColor);
      await page.elementLocator(selected).hover();
      const hovered = getComputedStyle(selected);
      expect(hovered.backgroundColor).toBe(hoverColor);
      expect(hovered.border).toBe(border);
      expect(hovered.boxShadow).toBe(boxShadow);
    }
  } finally {
    root.unmount();
    container.remove();
    await page.viewport(...viewport);
  }
});

test.each([
  { id: V1.args.id, locale: "en" },
  { id: V2.args.id, locale: "zh" },
] as const)("H5 PDP $id keeps the offer visible and shows the app button on scroll down ($locale)", async ({ id, locale }) => {
  const viewport = [innerWidth, innerHeight] as const;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const zh = locale === "zh";
  try {
    await page.viewport(402, 812);
    flushSync(() => root.render(<meta.component locale={locale} id={id} />));
    const row = container.querySelector<HTMLElement>('[data-slot="pdp-floating-actions"]')!;
    const app = row.querySelector<HTMLButtonElement>('button[aria-disabled="true"]')!;
    const offer = row.querySelector<HTMLAnchorElement>("a[href]")!;
    const coupon = offer.querySelector("img")!;
    const bar = container.querySelector('[data-slot="product-detail-purchase-checkout"]')!;
    expect(app.textContent).toBe(zh ? "在 App 内购物" : "Shop in the App");
    expect(app.closest("a")).toBeNull();
    expect(app.inert).toBe(true);
    expect(offer.href).toBe("https://m.yami.com/us/en/story/pgZ6Y3m82?type=story");
    expect(offer.target).toBe("_blank");
    expect(offer.getAttribute("aria-label")).toBe(zh ? "查看新人优惠" : "View welcome offer");
    await Promise.all([coupon.decode(), app.querySelector("img")!.decode(), document.fonts.ready]);
    expect([coupon.naturalWidth, coupon.naturalHeight]).toEqual([192, 144]);
    expect(coupon.getBoundingClientRect()).toMatchObject({ width: 64, height: 48 });
    const initial = offer.getBoundingClientRect();
    expect(initial).toMatchObject({ width: 72, height: 48, right: 390, bottom: 740 });

    const scrollTo = async (top: number, visible: boolean) => {
      window.scrollTo(0, top);
      // Allow each scroll to reach React even when visibility should stay unchanged.
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      await expect.poll(() => app.inert).toBe(!visible);
      await expect.poll(() => getComputedStyle(app).opacity).toBe(visible ? "1" : "0");
      expect(offer.getBoundingClientRect().bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top - 8);
    };
    await scrollTo(63, false);
    await scrollTo(64, true);
    await scrollTo(64 - 23, true);
    await scrollTo(64 - 24, false);
    await scrollTo(40 + 63, false);
    await scrollTo(40 + 64, true);
    await scrollTo(180, true);
    expect(offer.getBoundingClientRect().right).toBe(initial.right);
    for (const action of [app, offer]) {
      expect(getComputedStyle(action).boxShadow).toBe(
        "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px, rgba(0, 0, 0, 0.12) 0px 4px 8px -4px",
      );
    }
    for (const width of [320, 344, 360, 372, 375, 402]) {
      await page.viewport(width, 812);
      const button = app.getBoundingClientRect();
      const badge = offer.getBoundingClientRect();
      expect(button.height).toBe(48);
      expect(button.bottom).toBe(badge.bottom);
      expect(button.left + button.right).toBeCloseTo(width, 0);
      expect(width - badge.right).toBe(12);
      expect(badge.left - button.right).toBeGreaterThanOrEqual(4);
      expect(app.scrollWidth).toBeLessThanOrEqual(app.clientWidth);
    }

    // Wider fallback fonts must fit without clipping the label or covering the offer.
    app.style.fontFamily = "monospace";
    await page.viewport(320, 812);
    const prompt = app.getBoundingClientRect();
    expect(offer.getBoundingClientRect().left - prompt.right).toBeGreaterThanOrEqual(4);
    expect(prompt.left + prompt.right).toBeCloseTo(320, 0);
    const label = app.lastElementChild!;
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    expect(label.scrollHeight).toBeLessThanOrEqual(prompt.height);
    app.style.removeProperty("font-family");
    await page.viewport(402, 812);

    const originalUrl = location.href;
    app.focus();
    await userEvent.keyboard("{Enter}{Tab}");
    expect(location.href).toBe(originalUrl);
    expect(document.activeElement).toBe(offer);
    expect(getComputedStyle(offer).outlineWidth).toBe("2px");
    expect(window.scrollY).toBe(180);
    expect(app.inert).toBe(false);
    // Changing direction starts a new 24px hide or 64px reveal distance.
    await scrollTo(160, true);
    await scrollTo(170, true);
    await scrollTo(147, true);
    await scrollTo(146, false);
    await scrollTo(180, false);
    await scrollTo(80, false);
    await scrollTo(80 + 63, false);
    await scrollTo(80 + 64, true);
    await scrollTo(0, false);
    expect(offer.getBoundingClientRect().right).toBe(initial.right);
    await page.viewport(1024, 812);
    await expect.poll(() => container.querySelector('[data-slot="pdp-floating-actions"]')).toBeNull();
  } finally {
    root.unmount();
    container.remove();
    await page.viewport(...viewport);
  }
});

test.each([
  { id: V1.args.id, locale: "zh" },
  { id: V2.args.id, locale: "en" },
] as const)("H5 PDP $id shows the side menu and compact purchase bar ($locale)", async ({ id, locale }) => {
  const viewport = [innerWidth, innerHeight] as const;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await page.viewport(402, 812);
    flushSync(() => root.render(<meta.component locale={locale} id={id} hrefFor={(path) => path} />));
    const header = container.querySelector('header[data-layout="standard"]')!;
    const menu = header.querySelector("button")!;
    expect(header.getBoundingClientRect().height).toBe(56);
    expect(header.querySelector('a[href="/search/all"]')).toBeTruthy();
    expect(header.querySelector('a[href="/cart"]')).toBeTruthy();
    menu.focus();
    await userEvent.keyboard("{Enter}");
    const drawer = () => document.querySelector('[data-slot="storefront-navigation-drawer"]');
    await expect.poll(() => drawer()?.querySelector('a[href="/categories/all"]')).toBeTruthy();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("false");

    const bar = container.querySelector('[data-slot="product-detail-purchase-checkout"]')!;
    const stepper = bar.querySelector('[data-slot="product-detail-stepper"]')!;
    const [minus, plus] = stepper.querySelectorAll("button");
    const add = bar.querySelector("[data-pdp-add-to-cart]")!;
    expect(add.textContent).toBe(locale === "en" ? "Add to Cart" : "加入购物车");
    for (const width of [402, 320, 375]) {
      await page.viewport(width, 812);
      expect(header.querySelector('a[href="/cart"]')!.getBoundingClientRect().right).toBeLessThanOrEqual(width);
      expect(bar.getBoundingClientRect()).toMatchObject({ height: 64, bottom: 812 });
      expect(stepper.getBoundingClientRect()).toMatchObject({ left: 16, width: 120, height: 48 });
      expect(add.getBoundingClientRect()).toMatchObject({ left: 144, width: width - 160, height: 48 });
      expect(add.scrollWidth).toBeLessThanOrEqual(add.clientWidth);
      for (const button of [minus!, plus!]) {
        expect(button.getBoundingClientRect()).toMatchObject({ width: 24, height: 24 });
        expect(getComputedStyle(button, "::before").width).toBe("44px");
      }
    }
    expect(minus!.getAttribute("aria-disabled")).toBe("true");
    await page.elementLocator(plus!).click();
    expect(stepper.querySelector("output")!.textContent).toBe("2");
    minus!.focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(stepper.querySelector("output")!.textContent).toBe("1");
    expect(minus!.getAttribute("aria-disabled")).toBe("true");
  } finally {
    root.unmount();
    container.remove();
    await page.viewport(...viewport);
  }
});
