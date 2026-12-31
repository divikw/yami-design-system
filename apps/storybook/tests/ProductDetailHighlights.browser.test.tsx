import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ProductDetailPage } from "../../../packages/prototypes/pages/ProductDetailPage/ProductDetailPage";
import { createProductDetailPageFixture } from "../../../packages/prototypes/pages/ProductDetailPage/fixtures";
import { createFoodProductDetailPageFixture } from "../../../packages/prototypes/pages/ProductDetailPage/food-fixtures";
import { createBeverageProductDetailPageFixture } from "../../../packages/prototypes/pages/ProductDetailPage/beverage-fixtures";
import "@yami/design-system/tokens.css";

test("Mobile highlights stay expanded and other details open sheets; PC remains collapsible", async () => {
  const viewport = { width: innerWidth, height: innerHeight };
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    for (const createFixture of [createProductDetailPageFixture, createFoodProductDetailPageFixture, createBeverageProductDetailPageFixture]) {
      for (const locale of ["en", "zh"] as const) {
        const fixture = createFixture(locale);
        await page.viewport(375, 812);
        flushSync(() => root.render(<ProductDetailPage key={`${fixture.title}-${locale}`} {...fixture} />));
        const highlights = container.querySelector<HTMLElement>('[data-pdp-detail-module="highlights"]')!;
        const content = highlights.querySelector<HTMLElement>('[data-slot="product-detail-disclosure-content"]')!;
        if (fixture.mobileDescription && fixture.mobileDescriptionPlatforms?.includes("mobile")) {
          const mobileDescription = container.querySelector<HTMLElement>('[data-slot="pdp-mobile-description"]')!;
          expect(mobileDescription).toBeTruthy();
          expect(mobileDescription.querySelector("h2")?.textContent).toBe(fixture.mobileDescription.title);
          expect(mobileDescription.querySelector('[data-pdp-mobile-section="key-info"]')).toBeTruthy();
          expect(mobileDescription.querySelector('[data-pdp-mobile-section="highlights"]')).toBeTruthy();
          const desktopDetails = container.querySelector<HTMLElement>('[data-slot="product-detail-details"]')!;
          expect(getComputedStyle(desktopDetails).display).toBe("none");
        } else {
          await expect.poll(() => highlights.querySelector("button")).toBeNull();
          expect(highlights.querySelector('[data-slot="product-detail-disclosure-arrow"]')).toBeNull();
          expect(content.hidden).toBe(false);
          const title = page.getByRole("heading", { name: fixture.copy.productHighlights, exact: true });
          await title.click();
          await userEvent.keyboard("{Enter}{Space}");
          expect(content.hidden).toBe(false);
          const sheetTitles = [fixture.copy.specifications, fixture.copy.disclaimer];
          if (fixture.ingredients) sheetTitles.push(fixture.ingredients.title);
          for (const sheetTitle of sheetTitles) {
            const trigger = page.getByRole("button", { name: sheetTitle, exact: true });
            await expect.element(trigger).toHaveAttribute("aria-haspopup", "dialog");
            await expect.element(trigger).not.toHaveAttribute("aria-expanded");
            await trigger.click();
            const sheet = document.querySelector<HTMLDivElement>("[data-drawer]")!;
            expect(sheet.getAttribute("aria-modal") === "true").toBe(true);
            expect(sheet.querySelector("h2")!.textContent).toBe(sheetTitle);
            await expect.poll(() => sheet.getBoundingClientRect().top).toBe(48);
            expect(getComputedStyle(document.body).overflow).toBe("hidden");
            const close = sheet.querySelector("button")!;
            const last = sheet.querySelector("a") ?? close;
            expect(document.activeElement).toBe(close);
            await userEvent.tab({ shift: true });
            expect(document.activeElement).toBe(last);
            await userEvent.tab();
            expect(document.activeElement).toBe(close);
            await userEvent.keyboard("{Escape}");
            await expect.poll(() => document.querySelector("[data-drawer]")).toBeNull();
            expect(document.activeElement?.textContent).toBe(sheetTitle);
            expect(getComputedStyle(document.body).overflow).not.toBe("hidden");
          }
        }

        await page.viewport(1024, 900);
        await expect.poll(() => highlights.querySelector("button")?.getAttribute("aria-expanded")).toBe("true");
        const desktopToggle = highlights.querySelector<HTMLButtonElement>("button")!;
        desktopToggle.click();
        await expect.poll(() => desktopToggle.getAttribute("aria-expanded")).toBe("false");
        expect(content.hidden).toBe(true);
        await page.viewport(375, 812);
        await expect.poll(() => content.hidden).toBe(false);
        expect(highlights.querySelector("button")).toBeNull();
        await page.viewport(1024, 900);
        await expect.poll(() => highlights.querySelector("button")?.getAttribute("aria-expanded")).toBe("false");
      }
    }
  } finally {
    root.unmount();
    container.remove();
    window.scrollTo(0, 0);
    await page.viewport(viewport.width, viewport.height);
  }
}, 60_000);
