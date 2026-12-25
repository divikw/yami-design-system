import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createCartPageFixture } from "../../../packages/prototypes/pages/CartPage";
import { CartCheckoutPreview } from "../../../packages/prototypes/pages/CheckoutPage/CartCheckoutPreview";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/base.css";

const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true });
const checkbox = (name: string | RegExp) => page.getByRole("checkbox", { name });
const summary = page.getByRole("complementary");
const back = page.getByRole("link", { name: /^(Back to cart|返回购物车)$/ });
let root: ReturnType<typeof createRoot>;

beforeEach(async () => {
  const viewport = { width: innerWidth, height: innerHeight };
  const { state } = history;
  const url = location.href;
  await page.viewport(1440, 900);
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  return async () => {
    root.unmount();
    container.remove();
    history.replaceState(state, "", url);
    await page.viewport(viewport.width, viewport.height);
  };
});

test("a PC cart carries selected lines, saved items and committed coupons both ways", async () => {
  const cart = createCartPageFixture("en");
  const [first, jelly, sunscreen, snack] = cart.initialItems;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Checkout").click();
  await expect.element(page.getByRole("alert")).toBeVisible();
  await checkbox(`Select ${first.title}`).click();
  await checkbox(`Select ${snack.title}`).click();
  await button(`Save for later ${sunscreen.title}`).click();
  const quantity = page.getByRole("combobox", { name: `${first.title} quantity` });
  await quantity.click();
  await page.getByRole("option", { name: "2", exact: true }).click();
  await summary.getByRole("textbox", { name: "Promo code" }).fill("demo10");
  await userEvent.keyboard("{Enter}");
  await expect.element(summary.getByText("$272.96")).toBeVisible();
  await button("Checkout (3)").click();
  await expect.element(back).toHaveFocus();
  await expect.element(summary.getByText("2 packages, 3 items")).toBeVisible();
  await expect.element(summary.getByText("$275.96")).toBeVisible();
  await expect.element(page.getByRole("heading", { name: /Huichi Huixuan Snacks.*China/ })).toBeVisible();
  await button("Package 1, view 2 items").click();
  const details = page.getByRole("dialog", { name: "Items in package" });
  await expect.element(details.getByText(first.title)).toBeVisible();
  await expect.element(details.getByText("×2")).toBeVisible();
  await expect.element(details.getByText(jelly.title)).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(details).not.toBeInTheDocument();
  await summary.getByRole("textbox", { name: "Promo code" }).fill("demo5");
  await userEvent.keyboard("{Enter}");
  await expect.element(summary.getByText("$280.96")).toBeVisible();
  await back.click();
  await expect.element(button("Checkout (3)")).toHaveFocus();
  await expect.element(summary.getByText("$277.96")).toBeVisible();
  await expect.element(summary.getByRole("textbox", { name: "Promo code" })).toHaveValue("");
  await expect.element(quantity).toHaveTextContent("2");
  await expect.element(checkbox(`Select ${jelly.title}`)).not.toBeChecked();
  await expect.element(page.getByRole("tab", { name: "Save for later (3)" })).toBeVisible();
  await checkbox(`Select ${first.title}`).click();
  await button("Checkout (1)").click();
  await expect.element(summary.getByText("1 package, 1 item")).toBeVisible();
  await expect.element(summary.getByRole("textbox", { name: "Promo code" })).toHaveValue("");
  await expect.element(summary.getByText("$25.98")).toBeVisible();
  await expect.element(page.getByRole("radio", { name: /Local Express/ })).not.toBeInTheDocument();
  await button("Continue with Alipay").click();
  await expect.element(page.getByRole("dialog", { name: "Demo checkout complete" }).getByText(/25.98/)).toBeVisible();
});

test("the coupon condition error tracks the current basket without applying the entered code", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  const code = summary.getByRole("textbox", { name: "折扣码" });
  const warning = summary.getByText(/尚未满足使用条件/);
  const all = checkbox(/^全选/);
  await back.click();
  await all.click();
  await checkbox(/选择 日本丸久/).click();
  await button("去结算 (3)").click();
  await expect.element(summary.getByText("$98.97")).toBeVisible();
  await code.fill("demo10");
  await userEvent.keyboard("{Enter}");
  await expect.element(warning).toBeVisible();
  await expect.element(code).toHaveFocus();
  await back.click();
  await code.fill("DEMO10");
  await userEvent.keyboard("{Enter}");
  await expect.element(warning).toBeVisible();
  await all.click();
  await expect.element(warning).not.toBeInTheDocument();
  await expect.element(code).toHaveValue("DEMO10");
  await button("去结算 (11)").click();
  await expect.element(warning).not.toBeInTheDocument();
  await expect.element(code).toHaveValue("demo10");
  await expect.element(summary.getByText("$195.69")).toBeVisible();
  await button("兑换").click();
  await expect.element(summary.getByText("$233.86")).toBeVisible();
});

test("a coupon condition error waits for eligible merchandise, even after clearing the selection", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  const all = checkbox(/^Select all/);
  const promo = summary.getByRole("textbox", { name: "Promo code" });
  const error = summary.getByText("Requirements not met");
  await back.click();
  await all.click();
  await checkbox(/Select Aoarashi/).click();
  await button("Checkout (3)").click();
  await promo.fill(" DEMO10 ");
  await userEvent.keyboard("{Enter}");
  await expect.element(error).toBeVisible();
  await back.click();
  await checkbox(/Select Aoarashi/).click();
  await expect.element(button("Checkout")).toBeVisible();
  await checkbox(/Select Aoarashi/).click();
  await page.getByRole("tab", { name: "Recently viewed" }).click();
  await button(/Add to cart KAO CUREL/).click();
  await button("Checkout (4)").click();
  await expect.element(promo).toHaveValue(" DEMO10 ");
  await expect.element(error).toBeVisible();
  await back.click();
  await all.click();
  await button("Checkout (12)").click();
  await expect.element(error).not.toBeInTheDocument();
  await expect.element(promo).toHaveValue(" DEMO10 ");
  await expect.element(summary.getByText("20% off")).toBeVisible();
});

test("checkout starts with a matching cart and reprices the percentage coupon after quantity changes", async () => {
  await page.viewport(1024, 768);
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "credits", initialPayment: "card", cartHref: "#cart" }} />));
  await checkbox(/礼品卡余额/).click();
  await checkbox(/600 积分/).click();
  await page.getByRole("radio", { name: /Mastercard/ }).click();
  await button("保存并继续").click();
  await expect.element(summary.getByText("$164.69")).toBeVisible();
  await back.click();
  await expect.element(summary.getByText("$192.69")).toBeVisible();
  const quantity = page.getByRole("combobox", { name: /青岚石磨抹茶粉/ });
  await expect.element(quantity).toHaveTextContent("3");
  await quantity.click();
  await page.getByRole("option", { name: "2", exact: true }).click();
  await expect.element(summary.getByText("$166.30")).toBeVisible();
  await button("去结算 (10)").click();
  await expect.element(summary.getByText("$138.30")).toBeVisible();
  await expect.element(page.getByText("Mastercard •••• 4444")).toBeVisible();
  await button("编辑银行卡").click();
  await expect.element(page.getByRole("radio", { name: /Mastercard/ })).toBeChecked();
  await button("取消").click();
  await expect.element(button("包裹 1，查看10 件商品")).toBeVisible();
  await button("编辑优惠券").click();
  await checkbox(/立享 20%/).click();
  await button("保存").click();
  await expect.element(button("编辑优惠券")).toHaveFocus();
  await back.click();
  await expect.element(summary.getByText("$207.87").first()).toBeVisible();
  await expect.element(summary.getByText("2 张可用优惠券")).toBeVisible();
  await button("去结算 (10)").click();
  await expect.element(summary.getByText("$179.87")).toBeVisible();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
});

test.each(["replaced", "removed and re-added"])("paid shipping follows a continuing package but resets when %s", async change => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "multi-package", initialPayment: "alipay", cartHref: "#cart" }} />));
  const method = (number: number, name: RegExp) => page.getByRole("radiogroup", { name: `包裹 ${number} 配送方式` })
    .getByRole("radio", { name });
  const first = method(1, /Standard Shipping/);
  const standard = method(2, /Standard Shipping/);
  const upgrade = method(2, /5.99 - Local Express/);
  const powder = checkbox(/选择 BALANCE/);
  const masks = checkbox(/选择 VOOLGA/);
  await first.click();
  await upgrade.click();
  await expect.element(summary.getByText("$201.68")).toBeVisible();

  // Keep the paid upgrade while the package still contains the masks.
  await back.click();
  await powder.click();
  await button("去结算 (10)").click();
  await expect.element(upgrade).toBeChecked();
  await expect.element(summary.getByText("$190.25")).toBeVisible();

  await back.click();
  await masks.click();
  if (change === "removed and re-added") {
    await button("去结算 (8)").click();
    await expect.element(standard).not.toBeInTheDocument();
    await back.click();
  }
  await powder.click();
  await button("去结算 (9)").click();
  await expect.element(first).toBeChecked();
  await expect.element(standard).toBeChecked();
  await expect.element(summary.getByText("$176.26")).toBeVisible();
  await upgrade.click();
  await expect.element(summary.getByText("$182.25")).toBeVisible();
});

test("deselecting and reselecting items does not lose active editors or leave a stale submission block", async () => {
  const cart = createCartPageFixture("en");
  const [first, , , snack] = cart.initialItems;
  first.selected = snack.selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "card", cartHref: "#cart" }} />));
  await button("Checkout (2)").click();
  await checkbox("This is a gift").first().click();
  const message = page.getByRole("textbox", { name: "Gift message" });
  await message.fill("For you");
  await button("Redeem a gift card +").click();
  const code = page.getByRole("textbox", { name: "Demo number" });
  await code.fill("GIFT25");
  await back.click();
  const yami = checkbox(`Select ${first.title}`);
  const direct = checkbox(`Select ${snack.title}`);
  await direct.click();
  await yami.click();
  await button("Checkout").click();
  await expect.element(page.getByRole("alert")).toBeVisible();
  await yami.click();
  await button("Checkout (1)").click();
  await expect.element(message).toHaveValue("For you");
  await expect.element(code).toHaveValue("GIFT25");
  await code.click();
  await userEvent.keyboard("{Escape}");
  await back.click();
  await direct.click();
  await yami.click();
  await button("Checkout (1)").click();
  await expect.element(checkbox("This is a gift")).not.toBeChecked();
  await expect.element(button("Place order")).not.toHaveAttribute("aria-disabled", "true");
  await back.click();
  await yami.click();
  await button("Checkout (2)").click();
  await expect.element(button("Place order")).not.toHaveAttribute("aria-disabled", "true");
});

// Browser history can return to checkout even when the cart has no selection.
async function visitEmptyCheckout() {
  await back.click();
  await checkbox(/^(Select all|全选)/).click();
  await expect.element(button(/^(Checkout|去结算)$/)).toBeVisible();
  history.back();
  await expect.element(page.getByRole("heading", { name: /No items to check out|暂无可结算/ })).toBeVisible();
  await expect.element(page.getByRole("banner").getByRole("link")).toHaveFocus();
  await expect.element(summary).not.toBeInTheDocument();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("textbox")).not.toBeInTheDocument();
}

async function restoreSelection() {
  history.forward();
  const all = checkbox(/^(Select all|全选)/);
  await expect.element(all).not.toBeChecked();
  await all.click();
  await button(/^(Checkout|去结算) \(11\)$/).click();
  await expect.element(back).toHaveFocus();
}

test("paid shipping is cleared after visiting checkout with no packages", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "multi-package", initialPayment: "alipay", cartHref: "#cart" }} />));
  const upgrade = page.getByRole("radio", { name: /5.99 - Local Express/ });
  await upgrade.click();
  await expect.element(summary.getByText("$201.68")).toBeVisible();
  await visitEmptyCheckout();
  await restoreSelection();
  await expect.element(upgrade).not.toBeChecked();
  await expect.element(summary.getByText("$195.69")).toBeVisible();
});

test("empty checkout keeps the gift card balance and rejects a second redemption of the same code", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  async function redeem() {
    await button("兑换礼品卡 +").click();
    await page.getByRole("textbox", { name: "演示卡号" }).fill("GIFT25");
    await page.getByRole("textbox", { name: "CVC" }).fill("123");
    await button("兑换礼品卡").click();
  }
  await redeem();
  await expect.element(summary.getByText("$170.69")).toBeVisible();
  await visitEmptyCheckout();
  await restoreSelection();
  await expect.element(checkbox(/礼品卡余额 \$25.00/)).toBeChecked();
  await redeem();
  await expect.element(page.getByText("这张礼品卡已兑换")).toBeVisible();
  await expect.element(summary.getByText("$170.69")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await button("使用支付宝继续").click();
  await expect.element(page.getByRole("dialog", { name: "模拟结算完成" }).getByText(/支付宝.*170.69/)).toBeVisible();
});

test("empty checkout keeps the order destination separate from the address book default", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("更换地址").click();
  const jamie = page.getByRole("radio", { name: /Jamie Lin/ });
  await jamie.click();
  await button("保存并继续").click();
  await expect.element(button("更换地址")).toHaveFocus();
  await visitEmptyCheckout();
  await restoreSelection();
  await button("更换地址").click();
  await expect.element(jamie).toBeChecked();
  await expect.element(page.getByRole("radio", { name: /Alex Chen.*默认地址/ })).toBeVisible();
  await expect.element(page.getByRole("radio", { name: /默认地址/ })).not.toBeChecked();
});

test("empty checkout restores the billing, card, note and redemption drafts and their submission guards", async () => {
  await page.viewport(1024, 720);
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "default", initialPayment: "card", cartHref: "#cart" }} />));
  const field = (name: string | RegExp) => page.getByRole("textbox", { name, exact: true });
  await button(/Edit card Visa/).click();
  await field("Name on card").fill("Demo Li");
  await checkbox("Use shipping address for billing").click();
  await field("First name").fill("Taylor");
  await button(/Add delivery instructions/).click();
  await field(/Delivery instructions/).fill("At the gate");
  await button("Redeem a gift card +").click();
  await field("Demo number").fill("GIFT25");
  await visitEmptyCheckout();
  expect(JSON.stringify(history.state)).not.toMatch(/Demo Li|Taylor|At the gate|GIFT25/);
  await restoreSelection();
  await expect.element(field("Name on card")).toHaveValue("Demo Li");
  await expect.element(field("First name")).toHaveValue("Taylor");
  await expect.element(field(/Delivery instructions/)).toHaveValue("At the gate");
  await expect.element(field("Demo number")).toHaveValue("GIFT25");
  await expect.element(button("Place order")).toHaveAttribute("aria-disabled", "true");
  for (const name of [/Delivery instructions/, "Demo number", "Name on card"]) {
    await summary.getByRole("link", { name: /cancel|Cancel/ }).click();
    await expect.element(field(name)).toHaveFocus();
    await userEvent.keyboard("{Escape}");
  }
  await expect.element(button("Place order")).not.toHaveAttribute("aria-disabled", "true");
});

test("empty checkout restores saved and unfinished gifts to the original packages", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "multi-package", initialPayment: "alipay", cartHref: "#cart" }} />));
  const gifts = checkbox("This is a gift");
  const message = page.getByRole("textbox", { name: "Gift message" });
  await gifts.first().click();
  await message.fill("Saved gift");
  await checkbox(/Email the recipient/).click();
  await button("Save").click();
  await gifts.last().click();
  await message.fill("Unfinished gift");
  await page.getByRole("textbox", { name: "Recipient email" }).fill("demo@example.com");
  await visitEmptyCheckout();
  await restoreSelection();
  await expect.element(page.getByText("Saved gift")).toBeVisible();
  await expect.element(message).toHaveValue("Unfinished gift");
  await expect.element(page.getByRole("textbox", { name: "Recipient email" })).toHaveValue("demo@example.com");
  await summary.getByRole("link", { name: /package 2/ }).click();
  await expect.element(message).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(gifts.last()).not.toBeChecked();
  await expect.element(gifts.first()).toBeChecked();
  await expect.element(button("Continue with Alipay")).not.toHaveAttribute("aria-disabled", "true");
});

test("empty checkout does not transfer a gift to unrelated products from the same seller", async () => {
  const cart = createCartPageFixture("en");
  const [first, second] = cart.initialItems;
  first.selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Checkout (1)").click();
  await checkbox("This is a gift").click();
  await page.getByRole("textbox", { name: "Recipient email" }).fill("demo@example.com");
  await back.click();
  await checkbox(`Select ${first.title}`).click();
  await expect.element(button("Checkout")).toBeVisible();
  history.back();
  await expect.element(page.getByRole("heading", { name: "No items to check out" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Back to cart" }).click();
  await checkbox(`Select ${second.title}`).click();
  await button("Checkout (1)").click();
  await expect.element(checkbox("This is a gift")).not.toBeChecked();
  await expect.element(page.getByRole("textbox", { name: "Recipient email" })).not.toBeInTheDocument();
  await expect.element(button("Continue with Alipay")).not.toHaveAttribute("aria-disabled", "true");
});

test("forward to empty checkout hides old actions, then reprices a partial package without losing its gift", async () => {
  const cart = createCartPageFixture("en");
  const [first, second] = cart.initialItems;
  first.selected = second.selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Checkout (2)").click();
  await checkbox("This is a gift").click();
  await page.getByRole("textbox", { name: "Gift message" }).fill("Keep with this package");
  await checkbox(/Email the recipient/).click();
  await button("Save").click();
  history.back();
  const selectFirst = checkbox(`Select ${first.title}`);
  await selectFirst.click();
  await checkbox(`Select ${second.title}`).click();
  await expect.element(button("Checkout")).toBeVisible();
  history.forward();
  await expect.element(page.getByRole("heading", { name: "No items to check out" })).toBeVisible();
  await expect.element(button("Continue with Alipay")).not.toBeInTheDocument();
  await expect.element(page.getByRole("navigation", { name: "Skip to" })).not.toBeInTheDocument();
  history.back();
  await selectFirst.click();
  await expect.element(button("Checkout (1)")).toBeVisible();
  history.forward();
  await expect.element(back).toHaveFocus();
  await expect.element(page.getByText("Keep with this package")).toBeVisible();
  await expect.element(summary.getByText("1 package, 1 item")).toBeVisible();
  await expect.element(summary.getByText("$132.99")).toBeVisible();
});

test("Yami coupons and points exclude third-party items added from browsing history", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "credits", initialPayment: "alipay", cartHref: "#cart" }} />));
  await back.click();
  await checkbox(/^Select all/).click();
  await checkbox(/Select Aoarashi/).click();
  await page.getByRole("tab", { name: "Recently viewed" }).click();
  await button(/Add to cart KAO CUREL/).click();
  // $98.97 from Yami, $21.99 from Japan and $25.90 shipping. Only $98.97 qualifies.
  await expect.element(summary.getByText("$127.07")).toBeVisible();
  await button("Edit Coupons").click();
  await expect.element(checkbox(/20% off/)).toBeChecked();
  await expect.element(checkbox(/\$10 off/)).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await button("Checkout (4)").click();
  await expect.element(summary.getByText("$130.07")).toBeVisible();
  await expect.element(page.getByText(/\$79.18 after discounts/)).toBeVisible();
  await checkbox(/Use 600 points/).click();
  await expect.element(summary.getByText("$124.07")).toBeVisible();
  await button("Edit coupons").click();
  await expect.element(checkbox(/\$10 off/)).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await back.click();
  await checkbox(/Select Aoarashi/).click();
  await button("Checkout (1)").click();
  await expect.element(summary.getByText("No available coupons")).toBeVisible();
  await expect.element(summary.getByText("$50.89")).toBeVisible();
  await expect.element(checkbox(/No items shipped by Yami/)).toBeDisabled();
  await expect.element(checkbox(/No items shipped by Yami/)).not.toBeChecked();
  await expect.element(summary.getByText("Points")).not.toBeInTheDocument();
  await expect.element(page.getByRole("banner").getByText("Fast delivery")).not.toBeInTheDocument();
  await button("About points").click();
  const help = page.getByRole("dialog", { name: "Using points" });
  await expect.element(help.getByText("Maximum discount")).toBeVisible();
  expect(help.getByText("Maximum discount").element().parentElement?.textContent).toContain("$0.00");
  await userEvent.keyboard("{Escape}");
  await expect.element(button("About points")).toHaveFocus();
  await button("Continue with Alipay").click();
  await expect.element(page.getByRole("dialog", { name: "Demo checkout complete" }).getByText(/50.89/)).toBeVisible();
  await button("Done").click();
  await back.click();
  await checkbox(/Select Aoarashi/).click();
  await button("Checkout (4)").click();
  await expect.element(checkbox(/Use 600 points/)).not.toBeChecked();
});

test("mixed checkout splits order-wide offers, previews points and pays the remainder with gift credit", async () => {
  await page.viewport(1024, 768);
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "mixed-merchants", initialPayment: "alipay", cartHref: "#cart" }} />));
  await expect.element(summary.getByText("4 个包裹，6 件商品")).toBeVisible();
  await expect.element(summary.getByText("$286.67")).toBeVisible();
  await expect.element(page.getByRole("radio", { name: /Local Express/ })).toBeChecked();
  const points = checkbox(/18908 积分/);
  await points.click();
  await expect.element(summary.getByText("-$189.08")).toBeVisible();
  await expect.element(summary.getByText("$97.59")).toBeVisible();
  await button("查看积分帮助").click();
  const drawer = page.getByRole("dialog", { name: "积分规则说明" });
  await expect.element(drawer.getByText(/按商品金额比例分摊/)).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(button("查看积分帮助")).toHaveFocus();
  await button("编辑优惠券").click();
  await checkbox(/满 \$50 减 \$5/).click();
  await expect.element(page.getByText("预计小计 $98.47")).toBeVisible();
  await expect.element(summary.getByText("$97.59")).toBeVisible();
  await button("取消").click();
  await expect.element(points).toBeChecked();
  await checkbox(/礼品卡余额/).click();
  await expect.element(summary.getByText("$72.59")).toBeVisible();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
  await button("使用支付宝继续").click();
  await expect.element(page.getByRole("dialog", { name: "模拟结算完成" }).getByText(/72.59/)).toBeVisible();
});

test("midnight updates the next checkout without changing the submitted delivery promise", async () => {
  const express = page.getByRole("radio", { name: /Local Express/ });
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  try {
    vi.setSystemTime(new Date(2026, 11, 24, 23, 59, 59));
    flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "zh", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
    expect(express.element()).toHaveAccessibleName(/12月25日 周五/);
    const submit = button("使用支付宝继续").element();
    if (!(submit instanceof HTMLButtonElement)) throw new Error("Missing submit button");
    flushSync(() => submit.click());
    flushSync(() => vi.advanceTimersByTime(1000));
    expect(page.getByRole("dialog").element().textContent).toContain("预计 12月25日 周五 送达");
  } finally {
    vi.useRealTimers();
  }
  await button("完成").click();
  await expect.element(express).toHaveAccessibleName(/12月26日 周六/);
});

test("Brea address lookup enables express and submission repeats the selected delivery date", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "no-address", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Add new address").click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("textbox", { name: "Full name" }).fill("Jamie Lee");
  await drawer.getByRole("textbox", { name: "Phone number" }).fill("7145550123");
  await drawer.getByRole("combobox", { name: "Search addresses" }).fill("92821");
  await expect.element(page.getByRole("option", { name: /Brea/ })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.element(drawer.getByRole("textbox", { name: "City" })).toHaveValue("Brea");
  await button("Save and continue").click();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const arrival = "Arrives " + tomorrow.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  await expect.element(page.getByRole("radio", { name: new RegExp("Local Express.*" + arrival) })).toBeChecked();
  await expect.element(page.getByRole("banner").getByText("Fast delivery")).toBeVisible();
  await button("Continue with Alipay").click();
  await expect.element(page.getByRole("dialog", { name: "Demo checkout complete" }).getByText(arrival)).toBeVisible();
});

test("a cart with no saved coupons can redeem codes and discard unsaved drawer changes", async () => {
  flushSync(() => root.render(<CartCheckoutPreview checkout={{ locale: "en", scenario: "no-coupons", initialPayment: "card", cartHref: "#cart" }} />));
  await back.click();
  await button("Edit Coupons").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Promo code" }).fill("DEMO10");
  await userEvent.keyboard("{Enter}");
  await expect.element(checkbox(/\$10 off/)).toBeChecked();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(summary.getByText("No available coupons")).toBeVisible();
  await summary.getByRole("textbox", { name: "Promo code" }).fill("DEMO20");
  await userEvent.keyboard("{Enter}");
  await expect.element(summary.getByText("$192.69")).toBeVisible();
  await button("Checkout (11)").click();
  await expect.element(summary.getByText("$195.69")).toBeVisible();
});

test("history navigation from a cart anchor dismisses uncommitted coupon drawers", async () => {
  history.replaceState({ anchor: true }, "", "#cart-main");
  const cart = createCartPageFixture("en");
  cart.initialItems[0].selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Checkout (1)").click();
  await button("Edit coupons").click();
  await checkbox(/\$10 off/).click();
  history.back();
  await expect.element(button("Checkout (1)")).toBeVisible();
  expect(history.state.anchor).toBe(true);
  await button("Edit Coupons").click();
  await checkbox(/\$5 off/).click();
  history.forward();
  await expect.element(back).toHaveFocus();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(summary.getByText("$132.99")).toBeVisible();
  await back.click();
  await expect.element(button("Checkout (1)")).toHaveFocus();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("going back from a demo result never marks an updated cart as submitted", async () => {
  const cart = createCartPageFixture("en");
  const [first, jelly] = cart.initialItems;
  first.selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "alipay", cartHref: "#cart" }} />));
  await button("Checkout (1)").click();
  await button("Continue with Alipay").click();
  const result = page.getByRole("dialog", { name: "Demo checkout complete" });
  await expect.element(result).toBeVisible();
  history.back();
  await expect.element(button("Checkout (1)")).toBeVisible();
  await checkbox(`Select ${jelly.title}`).click();
  await button("Checkout (2)").click();
  await expect.element(summary.getByText("1 package, 2 items")).toBeVisible();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(back).toHaveFocus();
});

test("browser back and forward use the latest cart and do not store checkout details in history", async () => {
  const cart = createCartPageFixture("en");
  const [first, jelly] = cart.initialItems;
  first.selected = true;
  flushSync(() => root.render(<CartCheckoutPreview cart={cart}
    checkout={{ locale: "en", scenario: "default", initialPayment: "card", cartHref: "#cart" }} />));
  await button("Checkout (1)").click();
  await expect.element(back).toBeVisible();
  await button(/Edit card Visa/).click();
  const holder = page.getByRole("textbox", { name: "Name on card" });
  await holder.fill("Demo Li");
  expect(JSON.stringify(history.state)).not.toContain("Demo Li");
  history.back();
  await expect.element(button("Checkout (1)")).toBeVisible();
  await checkbox(`Select ${jelly.title}`).click();
  await expect.element(button("Checkout (2)")).toBeVisible();
  history.forward();
  await expect.element(summary.getByText("1 package, 2 items")).toBeVisible();
  await expect.element(holder).toHaveValue("Demo Li");
  await expect.element(button("Place order")).toHaveAttribute("aria-disabled", "true");
});
