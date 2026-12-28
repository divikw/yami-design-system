import { expect, test, type Page } from "@playwright/test";

async function navigateFromPreview(page: Page, path: string) {
  await page.frameLocator("#canvas-preview").locator(".prototype-root").evaluate((_, path) => {
    window.parent.postMessage({ type: "yami-design-system:v1:navigate", path }, window.location.origin);
  }, path);
}

test("redirects old workbench links with their preview settings", async ({ page }) => {
  const query = "project=global-navigation&variant=image-categories&path=%2Fcart&locale=en&previewMode=h5&viewport=402";
  await page.goto(`/workbench?${query}`);
  await expect(page).toHaveURL(`/design?${query}`);
  await expect(page).toHaveTitle("PROTOTYPE · Yami Design System");
  await expect(page.getByText("PROTOTYPE", { exact: true })).toBeVisible();
  await expect(page.locator("#canvas-preview")).toHaveCSS("width", "402px");
  const variant = page.getByRole("combobox", { name: "设计方案" });
  await expect(variant).toHaveAttribute("data-value", "h5-v1");
  await expect(page.getByRole("link", { name: "独立预览" })).toHaveAttribute("href", /variant=h5-v1/);
  await variant.click();
  await expect(page.getByRole("option")).toHaveText(["H5 V1 · 侧边导航", "H5 V2 · 商城切换"]);
  await page.keyboard.press("Escape");
  const pageSelect = page.getByRole("combobox", { name: "页面", exact: true });
  await expect(pageSelect).toHaveText("购物车");
  await pageSelect.click();
  await expect(page.getByRole("option")).toHaveText(["Ecommerce Home"]);
  await page.getByRole("option", { name: "Ecommerce Home", exact: true }).click();
  await expect(page.frameLocator("#canvas-preview").locator('[data-slot="ecommerce-home"]')).toBeVisible();
});

test("opens New Shopper Reco from the third H5 tab and adds a recommended product", async ({ page }) => {
  await page.goto("/design?project=new-shopper-reco&variant=h5&viewport=402");
  const preview = page.frameLocator("#canvas-preview");
  const nav = preview.getByRole("navigation", { name: "H5 navigation" });
  const mobileSearch = preview.locator('[data-slot="header-search"][data-variant="mobile"]');
  await expect(mobileSearch).toHaveAttribute("data-appearance", "emphasis");
  await expect(mobileSearch).toHaveCSS("height", "36px");
  await expect(mobileSearch).toHaveCSS("border-width", "2px");
  await expect(mobileSearch.getByRole("searchbox")).toHaveCSS("font-size", "14px");
  await expect(mobileSearch.getByRole("button", { name: "Search" })).toHaveCSS("width", "48px");
  const reco = nav.getByRole("link", { name: "For You", exact: true });
  const image = reco.locator("img");
  await expect(nav.getByRole("link")).toHaveCount(2);
  await expect(nav.locator(":scope > :nth-child(3)")).toHaveAccessibleName("For You");
  await expect(image).toBeVisible();
  const homeImage = await image.getAttribute("src");
  await expect(image).toHaveCSS("width", "40px");
  await expect(image).toHaveCSS("height", "40px");
  await expect(reco).toHaveCSS("height", "48px");
  await expect(reco).toHaveText("");
  for (const name of ["Shop", "Cart", "Account"]) {
    await expect(nav.getByRole("button", { name, exact: true })).toBeDisabled();
  }
  await nav.getByRole("link", { name: "YAMI" }).focus();
  await page.keyboard.press("Tab");
  await expect(reco).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: "页面", exact: true })).toHaveText("New Shopper Reco");
  await expect(reco).toHaveAttribute("aria-current", "page");
  await expect(image).toBeVisible();
  await expect(image).not.toHaveAttribute("src", homeImage!);
  await expect(image).toHaveCSS("width", "40px");
  await expect(image).toHaveCSS("height", "40px");
  const statusBar = page.locator("[data-phone-preview-status]");
  const header = preview.getByRole("banner");
  await expect(statusBar).toBeVisible();
  const search = mobileSearch.getByRole("link", { name: "Search: Best 300K Asian products to explore", exact: true });
  await expect(header).toHaveCSS("height", "100px");
  await expect(header.locator('[data-slot="header-mobile-bar"]')).toHaveCSS("height", "56px");
  await expect(header.getByRole("link", { name: "Deliver to 91789" })).toBeVisible();
  await expect(header.locator('[data-slot="header-mobile-locale"]')).toHaveText("EN");
  await expect(header.getByRole("img", { name: "United States" })).toBeVisible();
  await expect(header.locator('[data-slot="header-mobile-cart"]')).toHaveCount(0);
  await expect(header.getByRole("search")).toBeVisible();
  await expect(mobileSearch).toHaveAttribute("data-appearance", "standard");
  await expect(mobileSearch).toHaveCSS("height", "36px");
  await expect(mobileSearch).toHaveCSS("border-width", "0px");
  await expect(mobileSearch.getByRole("searchbox")).toHaveCount(0);
  await expect(search).toHaveText("Best 300K Asian products to explore");
  await expect(search.getByText("Best 300K Asian products to explore")).toHaveCSS("font-size", "14px");
  await expect(search).toHaveCSS("height", "36px");
  await expect(search).toHaveCSS("width", "386px");
  await expect(search).toHaveAttribute("href", /path=%2Fsearch%2Fall/);
  await header.getByRole("button", { name: "Open navigation menu" }).click();
  const menu = preview.getByRole("dialog", { name: "Navigation menu" });
  await expect(menu.getByRole("link", { name: "Shop by Categories" })).toBeVisible();
  await menu.press("Escape");
  await expect(menu).toBeHidden();
  await expect(header.getByRole("button", { name: "Open navigation menu" })).toBeFocused();
  await expect.poll(async () => {
    const status = await statusBar.boundingBox();
    const bar = await header.boundingBox();
    return status && bar ? Math.round(bar.y - status.y - status.height) : null;
  }).toBe(0);
  const main = preview.getByRole("main", { name: "New Shopper Reco" });
  const rails = main.locator('[data-slot="product-list"][data-layout="rail"][data-mobile-surface="card"][data-appearance="standard"]');
  await expect(rails.locator('[data-slot="product-list-title"]')).toHaveText([
    "Starter Picks", "TikTok Hits", "Gift Ideas", "Japanese Snack Favorites",
    "Anua Best Sellers", "Matcha at Home", "Calbee Snack Picks",
  ]);
  await expect(main.getByRole("tablist")).toHaveCount(0);
  await expect(rails.locator('[data-slot="product-list-item"]')).toHaveCount(28);
  const first = rails.first();
  await expect(first.getByRole("img", { name: /Fino Premium Touch/ })).toBeVisible();
  await expect.poll(() => first.locator("img").evaluateAll((images) =>
    new Set(images.filter((image) => image.naturalWidth > 0).map((image) => image.currentSrc)).size,
  )).toBeGreaterThanOrEqual(2);
  await expect(nav.locator("button:disabled")).toHaveCount(3);
  await expect(nav.getByRole("button", { name: "Cart", exact: true })).toHaveText("Cart");
  const add = first.getByRole("button", { name: /Add Fino Premium Touch/ });
  await add.press("Enter");
  await expect(add).toBeFocused();
  await expect(preview.getByRole("status")).toHaveText("Added to demo cart");
  await expect(nav.getByRole("button", { name: "Cart 1" })).toBeVisible();
  const list = first.getByRole("list");
  await list.press("ArrowRight");
  await expect.poll(() => list.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await page.reload();
  await expect(reco).toHaveAttribute("aria-current", "page");
  await expect(image).toBeVisible();
  await expect(nav.getByRole("button", { name: "Cart 1" })).toBeVisible();
  await nav.getByRole("link", { name: "YAMI" }).click();
  await expect(preview.locator('[data-slot="ecommerce-home"]')).toBeVisible();
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", homeImage!);
});

test("switches to history-based picks on the same Reco page without category tabs", async ({ page }) => {
  await page.goto("/design?project=new-shopper-reco&variant=h5&path=%2Freco&viewport=360");
  const preview = page.frameLocator("#canvas-preview");
  const main = preview.getByRole("main", { name: "New Shopper Reco" });
  await expect(main.getByRole("heading", { name: "Calbee Snack Picks" })).toBeVisible();
  await page.getByRole("combobox", { name: "设计方案" }).click();
  await page.getByRole("option", { name: "H5 · 有用户历史行为" }).click();
  await expect(main.locator('[data-slot="product-list-title"]')).toHaveText([
    "Starter Picks", "TikTok Hits", "Gift Ideas", "Matcha at Home",
    "Japanese Snack Favorites", "Anua Best Sellers", "Matcha Snacks & Sweets",
  ]);
  await expect(main.getByRole("tablist")).toHaveCount(0);
  await expect(main.getByRole("listitem")).toHaveCount(28);
  await expect(main.getByRole("img").first()).toHaveAttribute("alt", /Matcha Dark Chocolate Oat Crisps/);
  await main.getByRole("button", { name: /Add Matcha Dark Chocolate/ }).click();
  await expect(preview.getByRole("button", { name: "Cart 1" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Starter Picks" })).toBeVisible();
  const row = preview.getByRole("banner").getByRole("search");
  await expect(row).toHaveAttribute("data-appearance", "standard");
  const search = row.getByRole("link", { name: /^Search:/ });
  await expect(search).toHaveCSS("height", "36px");
  await expect(search).toHaveCSS("width", "344px");
  await search.press("Enter");
  await expect(preview.locator('[data-slot="search-results-page"]')).toBeVisible();
});

test("keeps device selection in sync with typed widths and drag boundaries", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/design?project=global-navigation&variant=h5-v2&viewport=806");
  const input = page.getByRole("spinbutton", { name: "宽度（px）" });
  const device = page.getByRole("radiogroup", { name: "设备", exact: true });
  const decrease = page.getByRole("button", { name: "减小预览宽度" });
  const increase = page.getByRole("button", { name: "增大预览宽度" });
  await expect(page.getByRole("radio", { name: "平板", exact: true })).toBeChecked();
  await expect(page.locator('[data-slot="input"]').filter({ has: input }).getByText("PX", { exact: true })).toBeVisible();
  await expect(increase).toBeHidden();
  await input.hover();
  await expect(increase).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(increase).toBeHidden();
  await input.fill("767");
  await increase.click();
  await expect(input).toHaveValue("768");
  await expect(page.locator("#canvas-preview")).toHaveCSS("width", "768px");
  await expect(page.getByRole("radio", { name: "平板", exact: true })).toBeChecked();
  await decrease.press("Space");
  await expect(input).toHaveValue("767");
  await expect(page.getByRole("radio", { name: "手机", exact: true })).toBeChecked();
  for (const [width, label] of [[360, "手机"], [767, "手机"], [768, "平板"], [1023, "平板"], [1024, "桌面"], [1920, "桌面"]] as const) {
    await input.fill(String(width));
    await expect(page.getByRole("radio", { name: label, exact: true })).toBeChecked();
    await input.press("Enter");
    await expect(page.locator("#canvas-preview")).toHaveCSS("width", `${width}px`);
    await expect(device.getByRole("radio", { checked: true })).toHaveCount(1);
  }
  await input.focus();
  await expect(increase).toBeDisabled();
  await input.fill("");
  await expect(page.getByRole("radio", { name: "桌面", exact: true })).toBeChecked();
  await input.press("Escape");
  await page.getByRole("radio", { name: "平板", exact: true }).click();
  await expect(input).toHaveValue("768");
  const handle = page.getByRole("separator", { name: "调整预览宽度" });
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 10, box.y + box.height / 2);
  await expect(input).toHaveValue("748");
  await expect(page.getByRole("radio", { name: "手机", exact: true })).toBeChecked();
  await expect(device.getByRole("radio", { checked: true })).toHaveCount(1);
  await page.mouse.up();
  await expect(page).toHaveURL(/viewport=748/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "手机", exact: true })).toBeChecked();
});

test("locks V2 to English H5 and applies the phone width limits", async ({ page }) => {
  await page.goto("/design?project=global-navigation&variant=h5-v2&locale=zh&previewMode=app");
  const language = page.getByRole("combobox", { name: "语言", exact: true });
  const width = page.getByRole("spinbutton", { name: "宽度（px）" });
  const preview = page.frameLocator("#canvas-preview");
  await expect(language).toBeDisabled();
  await expect(language).toHaveText("English");
  const h5Mode = page.getByRole("radio", { name: "H5", exact: true });
  const appMode = page.getByRole("radio", { name: "App", exact: true });
  await expect(h5Mode).toBeChecked();
  await expect(appMode).toBeVisible();
  await expect(appMode).toBeDisabled();
  await h5Mode.press("ArrowRight");
  await expect(h5Mode).toBeChecked();
  await expect(preview.locator("html")).toHaveAttribute("data-prototype-preview-mode", "h5");
  await expect(width).toHaveValue("402");
  await expect(preview.getByRole("button", { name: "Switch storefront" })).toBeVisible();
  await expect(page.getByRole("link", { name: "独立预览" })).toHaveAttribute("href", /locale=en/);
  await expect(page.getByRole("link", { name: "独立预览" })).toHaveAttribute("href", /previewMode=h5/);

  await width.fill("320");
  await width.press("Enter");
  await expect(width).toHaveValue("360");
  await expect(page.locator("#canvas-preview")).toHaveCSS("width", "360px");
  await expect(page.getByRole("separator", { name: "调整预览宽度" })).toHaveAttribute("aria-valuemin", "360");
  await page.getByRole("radio", { name: "平板", exact: true }).click();
  await page.getByRole("radio", { name: "手机", exact: true }).click();
  await expect(width).toHaveValue("402");

  await page.getByRole("combobox", { name: "设计方案", exact: true }).click();
  await page.getByRole("option", { name: "H5 V1 · 侧边导航", exact: true }).click();
  await expect(language).toBeEnabled();
  await expect(language).toHaveText("中文");
  await expect(appMode).toBeDisabled();
  await h5Mode.press("ArrowRight");
  await expect(h5Mode).toBeChecked();
  await expect(preview.getByRole("button", { name: "打开导航菜单" })).toBeVisible();

  await page.goto("/design?project=global-navigation&variant=h5-v2&locale=zh&viewport=320");
  await expect(width).toHaveValue("360");
  await expect(preview.getByRole("button", { name: "Switch storefront" })).toBeVisible();
  await width.fill("380");
  await page.getByRole("button", { name: "重置演示", exact: true }).click();
  await expect(width).toHaveValue("402");
  await expect(page.locator("#canvas-preview")).toHaveCSS("width", "402px");
  await expect(page).not.toHaveURL(/viewport=/);
  await page.reload();
  await expect(width).toHaveValue("402");
  await page.setViewportSize({ width: 402, height: 812 });
  await page.goto("/prototype?project=global-navigation&variant=h5-v2&locale=zh&previewMode=app");
  await expect(page).toHaveURL(/previewMode=h5/);
  await expect(page.getByRole("button", { name: "Switch storefront" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-prototype-preview-mode", "h5");
  await page.goto("/prototype?project=global-navigation&variant=h5-v1&locale=en&previewMode=app");
  await expect(page).toHaveURL(/previewMode=h5/);
  await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
});

test("keeps the desktop preset disabled and constrains V1 to phone and tablet widths", async ({ page }) => {
  await page.goto("/design?project=global-navigation&variant=h5-v1&viewport=402");
  const frame = page.locator("#canvas-preview");
  const width = page.getByRole("spinbutton", { name: "宽度（px）" });
  const phone = page.getByRole("radio", { name: "手机", exact: true });
  const tablet = page.getByRole("radio", { name: "平板", exact: true });
  const desktop = page.getByRole("radio", { name: "桌面", exact: true });
  const resize = page.getByRole("separator", { name: "调整预览宽度" });
  await expect(phone).toBeChecked();
  await expect(desktop).toBeVisible();
  await expect(desktop).toBeDisabled();
  await tablet.click();
  await expect(frame).toHaveCSS("width", "768px");
  await tablet.press("ArrowRight");
  await expect(desktop).not.toBeChecked();
  await width.fill("1440");
  await width.press("Enter");
  await expect(width).toHaveValue("1023");
  await expect(frame).toHaveCSS("width", "1023px");
  await expect(resize).toHaveAttribute("aria-valuemax", "1023");

  await phone.click();
  await resize.press("End");
  await expect(frame).toHaveCSS("width", "1023px");
  await page.goto("/design?project=global-navigation&variant=h5-v1&viewport=1440");
  await expect(frame).toHaveCSS("width", "1023px");
  await expect(tablet).toBeChecked();
});

test("navigates back and forward, restores history on reload and discards replaced branches", async ({ page }) => {
  await page.goto("/design?project=global-navigation&variant=h5-v1&viewport=768");
  const back = page.getByRole("button", { name: "返回上一步" });
  const forward = page.getByRole("button", { name: "前进到下一步" });
  await expect(back).toBeDisabled();
  await expect(forward).toBeDisabled();
  await expect(back).toHaveText("");
  await expect(forward).toHaveText("");
  await navigateFromPreview(page, "/cart");
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(back).toBeEnabled();
  await navigateFromPreview(page, "/products/demo-product");
  await expect(page).toHaveURL(/path=%2Fproducts%2Fdemo-product/);
  await page.getByRole("combobox", { name: "语言", exact: true }).click();
  await page.getByRole("option", { name: "English", exact: true }).click();
  await page.getByRole("combobox", { name: "设计方案", exact: true }).click();
  await page.getByRole("option", { name: "H5 V2 · 商城切换", exact: true }).click();
  await page.getByRole("radio", { name: "桌面", exact: true }).click();
  await expect(page).toHaveURL(/viewport=1440/);
  await expect(page).toHaveURL(/locale=en/);
  await expect(page).toHaveURL(/variant=h5-v2/);
  await back.click();
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(page).toHaveURL(/locale=en/);
  await expect(page).toHaveURL(/variant=h5-v2/);
  await expect(page).toHaveURL(/viewport=1440/);
  await expect(forward).toBeEnabled();
  await page.reload();
  await expect(forward).toBeEnabled();
  await forward.click();
  await expect(page).toHaveURL(/path=%2Fproducts%2Fdemo-product/);
  await expect(page).toHaveURL(/locale=en/);
  await expect(page).toHaveURL(/variant=h5-v2/);
  await expect(page).toHaveURL(/viewport=1440/);
  await expect(forward).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(forward).toBeEnabled();
  await page.getByRole("radio", { name: "手机", exact: true }).click();
  await expect(page).toHaveURL(/viewport=402/);
  await expect(forward).toBeEnabled();
  await navigateFromPreview(page, "/categories/beauty");
  await expect(page).toHaveURL(/path=%2Fcategories%2Fbeauty/);
  await expect(forward).toBeDisabled();
  await back.click();
  await expect(page).toHaveURL(/path=%2Fcart/);
  await forward.click();
  await expect(page).toHaveURL(/path=%2Fcategories%2Fbeauty/);
  await expect(page).toHaveURL(/viewport=402/);
  await expect(forward).toBeDisabled();
});

test("resizes the preview without reloading and retains custom widths", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/design?project=global-navigation&variant=h5-v2&viewport=768");
  const iframe = page.locator("#canvas-preview");
  const preview = page.frameLocator("#canvas-preview");
  await expect(preview.locator('[data-slot="ecommerce-home"]')).toBeVisible();
  const src = await iframe.getAttribute("src");
  // An in-frame marker detects reloads even if the resulting URL is unchanged.
  await preview.locator("body").evaluate((body) => { body.dataset.resizeTest = "preserved"; });
  const handle = page.getByRole("separator", { name: "调整预览宽度" });
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2, { steps: 5 });
  await expect(iframe).toHaveCSS("width", "868px");
  await expect(page.getByRole("spinbutton", { name: "宽度（px）" })).toHaveValue("868");
  await expect(page).toHaveURL(/viewport=768/);
  await page.mouse.up();
  await expect(page).toHaveURL(/viewport=868/);
  await expect(iframe).toHaveAttribute("src", src!);
  await expect(preview.locator("body")).toHaveAttribute("data-resize-test", "preserved");
  await page.reload();
  await expect(iframe).toHaveCSS("width", "868px");
  await expect(preview.locator('[data-slot="ecommerce-home"]')).toBeVisible();

  const cancelBox = (await handle.boundingBox())!;
  await page.mouse.move(cancelBox.x + cancelBox.width / 2, cancelBox.y + cancelBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(cancelBox.x + cancelBox.width / 2 - 30, cancelBox.y + cancelBox.height / 2);
  await expect(iframe).toHaveCSS("width", "808px");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(iframe).toHaveCSS("width", "868px");
  await expect(page).toHaveURL(/viewport=868/);

  await handle.press("Shift+ArrowRight");
  await expect(iframe).toHaveCSS("width", "878px");
  await handle.press("Home");
  await handle.press("ArrowLeft");
  await expect(iframe).toHaveCSS("width", "360px");
  await handle.press("End");
  await handle.press("ArrowRight");
  await expect(iframe).toHaveCSS("width", "1920px");
  await handle.scrollIntoViewIfNeeded();
  const overflowBox = (await handle.boundingBox())!;
  await page.mouse.move(overflowBox.x + overflowBox.width / 2, overflowBox.y + overflowBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(overflowBox.x + overflowBox.width / 2 - 50, overflowBox.y + overflowBox.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(iframe).toHaveCSS("width", "1870px");
  await page.getByRole("radio", { name: "手机", exact: true }).click();
  await expect(iframe).toHaveCSS("width", "402px");
  const widthInput = page.getByRole("spinbutton", { name: "宽度（px）" });
  await expect(widthInput).toHaveValue("402");
  await expect(page.locator(".stage-bar")).toHaveCount(0);
  await widthInput.fill("1024");
  await widthInput.press("Enter");
  await expect(iframe).toHaveCSS("width", "1024px");
  await expect(page).toHaveURL(/viewport=1024/);
  await widthInput.fill("2500");
  await widthInput.press("Tab");
  await expect(widthInput).toHaveValue("1920");
  await widthInput.fill("");
  await widthInput.press("Tab");
  await expect(widthInput).toHaveValue("1920");
  await widthInput.fill("500");
  await widthInput.press("Escape");
  await expect(widthInput).toHaveValue("1920");
  await expect(iframe).toHaveCSS("width", "1920px");
  await widthInput.fill("868");
  await widthInput.press("Enter");
  await expect(iframe).toHaveCSS("width", "868px");
  await page.screenshot({ path: testInfo.outputPath("prototype-resizable.png"), animations: "disabled" });
});

test("shares a complete variant and retains it through navigation, reload and browser back", async ({ page, browser }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (/Unknown event handler|hydration|Maximum update depth/.test(message.text())) errors.push(message.text()); });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/design?project=global-navigation&variant=h5-v2&locale=en&theme=light&viewport=1440");
  const preview = page.frameLocator('iframe[title="YAMI 原型预览"]');
  await expect(preview.locator('[data-slot="ecommerce-home"]')).toBeVisible();
  await expect(page.locator('iframe[title="YAMI 原型预览"]')).toHaveCSS("width", "1440px");
  await preview.locator('[data-category-id="beauty"]').hover();
  await expect(preview.locator('[data-slot="header-category-menu"]')).toHaveAttribute("data-presentation", "text");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: testInfo.outputPath("prototype-workbench.png") });
  await navigateFromPreview(page, "/products/demo-product");
  await expect(preview.locator('[data-pdp-add-to-cart="true"]')).toBeVisible();
  await preview.locator('[data-pdp-add-to-cart="true"]').click();
  await expect(preview.locator(".prototype-notice")).toContainText("Added to demo cart");
  await preview.locator('a[href*="path=%2Fcart"]:visible').first().click();
  await expect(page).toHaveURL(/variant=h5-v2/);
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(preview.locator('[data-slot="cart-item"]')).toHaveCount(1);
  await page.reload();
  await expect(preview.locator('[data-slot="cart-item"]')).toHaveCount(1);
  await page.getByRole("button", { name: "返回上一步" }).click();
  await expect(page).toHaveURL(/path=%2Fproducts%2Fdemo-product/);

  const shareLink = page.getByRole("link", { name: "独立预览", exact: true });
  await expect(page.getByText("随浏览器宽度显示", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "复制预览链接", exact: true })).toBeVisible();
  await expect(shareLink).toHaveAttribute("href", /path=%2Fproducts%2Fdemo-product/);
  const shared = await shareLink.getAttribute("href");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "复制预览链接", exact: true }).click();
  await expect(page.getByText("已复制预览链接", { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(`http://localhost:3200${shared}`);
  const fresh = await browser.newContext();
  const receiver = await fresh.newPage();
  await receiver.goto(`http://localhost:3200${shared}`);
  await expect(receiver.locator('[data-pdp-add-to-cart="true"]')).toBeVisible();
  await expect(receiver.getByRole("combobox", { name: "设计方案" })).toHaveAttribute("data-value", "h5-v2");
  await receiver.getByRole("link", { name: "购物车", exact: true }).click();
  await expect(receiver.locator('[data-slot="cart-item"]')).toHaveCount(0);
  await receiver.getByRole("link", { name: "工作台", exact: true }).click();
  await expect(receiver).toHaveURL(/\/design\?[^#]*variant=h5-v2[^#]*path=%2Fcart/);
  await fresh.close();
  expect(errors).toEqual([]);
});

test("keeps baskets isolated across variants and resets only the selected variant", async ({ page }) => {
  await page.goto("/prototype?project=global-navigation&variant=h5-v1&path=%2Fproducts%2Fdemo-product&locale=en");
  await page.locator('[data-pdp-add-to-cart="true"]').click();
  await page.getByRole("link", { name: "购物车", exact: true }).click();
  await expect(page.locator('[data-slot="cart-item"]')).toHaveCount(1);
  await page.getByRole("combobox", { name: "设计方案" }).click();
  await page.getByRole("option", { name: "H5 V2 · 商城切换", exact: true }).click();
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(page.locator("html")).toHaveAttribute("data-prototype-preview-mode", "h5");
  await expect(page.locator('[data-slot="cart-item"]')).toHaveCount(0);
  await page.getByRole("button", { name: "重置演示" }).click();
  await page.getByRole("combobox", { name: "设计方案" }).click();
  await page.getByRole("option", { name: "H5 V1 · 侧边导航", exact: true }).click();
  await expect(page.locator('[data-slot="cart-item"]')).toHaveCount(1);
  await page.getByRole("button", { name: "重置演示" }).click();
  await expect(page.locator('[data-slot="cart-item"]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-slot="cart-item"]')).toHaveCount(0);
});

test("keeps search products distinct in the cart and preserves their detail links", async ({ page }) => {
  await page.goto("/prototype?project=global-navigation&variant=h5-v1&path=%2Fsearch%2Fmatcha&locale=en");
  const cards = page.locator('[data-slot="product-card"]');
  const destinations: string[] = [];
  const titles: string[] = [];
  for (const index of [0, 1]) {
    const card = cards.nth(index);
    const link = card.locator('[data-slot="product-card-title-link"]');
    destinations.push((await link.getAttribute("href"))!);
    titles.push((await link.innerText()).trim());
    await card.locator('[data-slot="product-card-quick-add"] button').click();
  }
  expect(destinations[0]).not.toBe(destinations[1]);
  await page.getByRole("link", { name: "购物车", exact: true }).click();
  const items = page.locator('[data-slot="cart-item"]');
  await expect(items).toHaveCount(2);
  await page.reload();
  await expect(items).toHaveCount(2);
  for (const index of [0, 1]) {
    const link = items.nth(index).getByRole("heading").getByRole("link", { name: titles[index], exact: true });
    await expect(link).toHaveAttribute("href", destinations[index]);
    await link.click();
    await expect(page.getByRole("heading", { name: titles[index], exact: true })).toBeVisible();
    await page.getByRole("link", { name: "购物车", exact: true }).click();
  }
});

test("restores search presentation after leaving the page and handles unknown variants explicitly", async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 850 });
  await page.goto("/prototype?project=global-navigation&variant=h5-v1&path=%2Fsearch%2Fmatcha&locale=en");
  await expect(page.locator('[data-slot="search-results-page"]')).toBeVisible();
  await page.getByRole("button", { name: "Switch to list view" }).click();
  const filter = page.locator('[data-search-results-popular-filter="true"]').first();
  await filter.click();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  const firstProduct = page.locator('[data-slot="product-card"] a[href*="path=%2Fproducts"]').first();
  await firstProduct.click();
  await expect(page.locator('[data-pdp-add-to-cart="true"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-slot="search-results-page"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Switch to grid view" })).toHaveAttribute("aria-pressed", "true");
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await page.goto("/prototype?project=global-navigation&variant=missing");
  await expect(page.getByRole("heading", { name: "找不到这个原型方案" })).toBeVisible();
});
