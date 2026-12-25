import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { CheckoutPage } from "./CheckoutPage";
import { CartCheckoutPreview } from "./CartCheckoutPreview";
import { paymentMethods, scenarios } from "./checkout";

const cartPath = "./?path=/story/yami-pages-cart--pc";

const meta = {
  id: "yami-pages-checkout",
  title: "YAMI/Pages/Checkout",
  component: CheckoutPage,
  tags: ["!autodocs", "draft"],
  globals: { theme: "light", viewport: { value: "yamiDesktopLg", isRotated: false } },
  parameters: {
    layout: "fullscreen",
    controls: { include: ["scenario", "initialPayment", "payLaterAvailable"] },
    docs: { description: { component: "PC 结算页。使用脱敏示例，所有操作只在预览内生效。Demo checkout only. No orders or payments are processed." } },
  },
  argTypes: {
    scenario: { control: "select", options: [...scenarios], description: "切换场景会重置本地选择。Changing scenarios resets the demo." },
    payLaterAvailable: { control: "boolean", description: "模拟 PayPal 分期资格 / Show Pay Later for eligible demo orders" },
    initialPayment: { control: "select", options: [...paymentMethods], description: "初始支付方式 / Initial payment method" },
  },
  args: { locale: "zh", scenario: "default", initialPayment: "alipay", payLaterAvailable: false, cartHref: cartPath },
  render: ({ scenario, initialPayment, payLaterAvailable, cartHref }, { globals }) => {
    const locale = globals.locale === "en" ? "en" : "zh";
    return <CheckoutPage key={`${locale}-${scenario}-${initialPayment}`} locale={locale} scenario={scenario} initialPayment={initialPayment} payLaterAvailable={payLaterAvailable}
      cartHref={`${cartHref}&globals=locale:${locale};theme:light&args=scenario:selected`} />;
  },
} satisfies Meta<typeof CheckoutPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const PC: Story = {
  render: ({ scenario, initialPayment, payLaterAvailable }, { globals }) => {
    const locale = globals.locale === "en" ? "en" : "zh";
    return <CartCheckoutPreview key={`${locale}-${scenario}-${initialPayment}`} checkout={{
      locale, scenario, initialPayment, payLaterAvailable,
      cartHref: `${cartPath}&globals=locale:${locale};theme:light&args=scenario:selected`,
    }} />;
  },
};

// Interaction checks stay out of the sidebar and never run on the review page.

export const AddressAndNotes: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const change = page.getByRole("button", { name: "更换地址" });
    await userEvent.click(change);
    const drawer = within(await body.findByRole("dialog"));
    await userEvent.click(drawer.getByRole("button", { name: "添加新地址" }));
    await userEvent.click(drawer.getByRole("button", { name: "保存并继续" }));
    await expect(drawer.getByRole("textbox", { name: /姓名/ })).toHaveFocus();
    await expect(drawer.getByText("请选择州")).toBeVisible();
    await expect(drawer.getByRole("textbox", { name: "邮政编码" })).toHaveValue("92618");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(drawer.getByRole("radio", { name: /Jamie Lin/ }));
    await userEvent.click(drawer.getByRole("button", { name: "保存并继续" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await expect(page.getByText("Jamie Lin")).toBeVisible();
    await expect(change).toHaveFocus();
    await userEvent.click(page.getByRole("button", { name: /添加送货备注/ }));
    const note = page.getByRole("textbox", { name: /送货备注/ });
    const save = page.getByRole("button", { name: "保存并继续" });
    await expect(save.getBoundingClientRect().right).toBeCloseTo(note.getBoundingClientRect().right, 0);
    await userEvent.type(note, "放在前台");
    await userEvent.click(save);
    await expect(page.getByText("放在前台")).toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "删除备注" }));
    await expect(page.queryByText("放在前台")).toBeNull();
  },
};

export const ShippingAndCoupons: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "multi-package" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const shipping = within(page.getByRole("radiogroup", { name: "Shipping method for package 2" }));
    await userEvent.click(shipping.getByRole("radio", { name: /Local Express/ }));
    await expect(page.getByText("$201.68")).toBeVisible();
    const edit = page.getByRole("button", { name: "Edit coupons" });
    await userEvent.click(edit);
    const drawer = within(await body.findByRole("dialog"));
    await userEvent.click(drawer.getByRole("checkbox", { name: /10 off/ }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(page.getByText("$201.68")).toBeVisible();
    await userEvent.click(edit);
    const reopened = within(await body.findByRole("dialog"));
    await expect(reopened.getByRole("checkbox", { name: /20% off/ })).toBeChecked();
    await userEvent.click(reopened.getByRole("checkbox", { name: /10 off/ }));
    await userEvent.click(reopened.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await expect(page.getByText("$239.85")).toBeVisible();
    const promo = page.getByRole("textbox", { name: "Promo code" });
    await userEvent.type(promo, "invalid{Enter}");
    await expect(promo).toHaveFocus();
    await expect(page.getByText(/Invalid promo code/)).toBeVisible();
    await userEvent.clear(promo);
    await userEvent.type(promo, "demo20{Enter}");
    await expect(page.getByText("$201.68")).toBeVisible();
  },
};

export const PaymentAndCredits: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "credits" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.click(page.getByRole("radio", { name: "PayPal" }));
    await userEvent.keyboard("{ArrowDown}");
    await expect(page.getByRole("radio", { name: "微信支付" })).toBeChecked();
    await expect(await page.findByRole("button", { name: "使用微信支付继续" })).toBeVisible();
    const gift = page.getByRole("checkbox", { name: /礼品卡余额/ });
    await userEvent.click(gift);
    await userEvent.click(page.getByRole("checkbox", { name: /600 积分/ }));
    await expect(page.getByText("$164.69")).toBeVisible();
    await userEvent.click(gift);
    await expect(page.getByText("$189.69")).toBeVisible();
  },
};

export const ReviewPrice: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "price-change" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const pay = page.getByRole("button", { name: "Continue with Alipay" });
    await expect(pay).toHaveAttribute("aria-disabled", "true");
    const problem = page.getByRole("link", { name: "Review the updated item total." });
    await expect(problem).toHaveAttribute("href", "#order-details");
    await userEvent.click(problem);
    const accept = page.getByRole("button", { name: "Accept new total" });
    await expect(accept).toHaveFocus();
    await expect(page.getByRole("alert")).toHaveTextContent("Voolga masks (×2) changed from $12.14 to $14.14");
    await expect(page.getByText("$244.86")).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(page.getByText("$198.89")).toBeVisible();
    await expect(pay).not.toHaveAttribute("aria-disabled", "true");
  },
};

export const RetrySubmission: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "submit-error" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const pay = page.getByRole("button", { name: "使用支付宝继续" });
    await userEvent.click(pay);
    await expect(pay).toHaveAttribute("aria-busy", "true");
    await userEvent.keyboard("{Escape}");
    const failed = await body.findByRole("dialog", { name: "提交失败" }, { timeout: 3000 });
    await expect(failed).toHaveTextContent("支付宝 · $195.69");
    await expect(failed).toHaveTextContent("包裹 1 · Local Express");
    await userEvent.click(body.getByRole("button", { name: "重试" }));
    await expect(pay).toHaveAttribute("aria-busy", "true");
    await expect(await body.findByRole("dialog", { name: "模拟结算完成" }, { timeout: 3000 })).toHaveTextContent("支付宝 · $195.69");
    await userEvent.click(body.getByRole("button", { name: "完成" }));
    await waitFor(() => expect(pay).toHaveFocus());
  },
};

export const MissingAddress: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "no-address" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const pay = page.getByRole("button", { name: "Continue with Alipay" });
    await expect(pay).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("button", { name: "Add new address" }));
    const drawer = within(await body.findByRole("dialog"));
    for (const [name, value] of [
      ["Full name", "Morgan Lee"], ["Phone number", "7145550132"], ["Street address", "55 Example St"],
      ["City", "Irvine"], ["ZIP code", "92618"],
    ]) {
      await userEvent.click(drawer.getByText(name, { selector: "label" }));
      await expect(drawer.getByRole("textbox", { name })).toHaveFocus();
      await userEvent.keyboard(value);
    }
    await userEvent.click(drawer.getByRole("combobox", { name: "State" }));
    await userEvent.click(await body.findByRole("option", { name: "CA" }));
    await userEvent.click(drawer.getByRole("button", { name: "Save and continue" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await expect(page.getByText("Morgan Lee")).toBeVisible();
    await expect(pay).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("button", { name: "Edit address" }));
    const editor = within(await body.findByRole("dialog"));
    await userEvent.clear(editor.getByRole("textbox", { name: "ZIP code" }));
    await userEvent.type(editor.getByRole("textbox", { name: "ZIP code" }), "00000");
    await userEvent.click(editor.getByRole("button", { name: "Save and continue" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await expect(page.getByRole("link", { name: /can’t deliver/ })).toHaveAttribute("href", "#shipping-address");
    await expect(pay).toHaveAttribute("aria-disabled", "true");
  },
};

export const GiftCardAndItems: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(page.getByRole("button", { name: /查看11 件商品/ }));
    const drawer = within(await body.findByRole("dialog", { name: "商品清单" }));
    const rows = drawer.getAllByRole("listitem");
    await expect(rows).toHaveLength(5);
    await expect(rows[0]).toHaveTextContent("丸久小山园");
    await expect(rows[0].querySelector("del")).toHaveTextContent("$39.99");
    await expect(rows[3]).toHaveTextContent("$14.29/件");
    await expect(rows[3]).toHaveTextContent("×1");
    await expect(rows[4]).toHaveTextContent("$12.14/件");
    await expect(rows[4]).toHaveTextContent("×2");
    await expect(rows[4]).toHaveTextContent("$24.28");
    await expect(drawer.getByText("$240.86")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    const gift = page.getByRole("checkbox", { name: "设为礼物" });
    const icon = gift.closest("label")!.querySelector("img");
    await waitFor(() => expect(icon?.naturalWidth).toBe(48));
    await expect(icon).toHaveAttribute("alt", "");
    await expect(icon!.getBoundingClientRect()).toMatchObject({ width: 24, height: 24 });
    await userEvent.click(gift);
    const message = page.getByRole("textbox", { name: /赠言/ });
    await userEvent.clear(message);
    await userEvent.type(message, "Happy birthday!");
    await userEvent.click(page.getByRole("button", { name: /兑换礼品卡/ }));
    const cvc = page.getByRole("textbox", { name: "CVC" });
    const redeem = page.getByRole("button", { name: "兑换礼品卡" });
    await expect(redeem.getBoundingClientRect().right).toBeCloseTo(cvc.closest('[data-slot="input"]')!.getBoundingClientRect().right, 0);
    await userEvent.click(page.getByText("演示卡号", { selector: "label" }));
    await expect(page.getByRole("textbox", { name: "演示卡号" })).toHaveFocus();
    await userEvent.keyboard("GIFT25");
    await userEvent.tab();
    await expect(cvc).toHaveFocus();
    await userEvent.keyboard("123{Enter}");
    await expect(page.getByRole("checkbox", { name: /礼品卡余额/ })).toBeChecked();
    await expect(page.getByText("$170.69")).toBeVisible();
    await expect(message).toHaveValue("Happy birthday!");
  },
};

export const ManageBankCards: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { initialPayment: "card" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const button = (name: string) => page.getByRole("button", { name });
    const field = (name: string) => page.getByRole("textbox", { name });
    const place = button("提交订单");
    const add = () => button("添加银行卡 +");
    const manage = () => button("编辑银行卡");
    const choose = async (name: string, option: string) => {
      await userEvent.click(page.getByRole("combobox", { name }));
      await userEvent.click(await body.findByRole("option", { name: option }));
    };
    await userEvent.click(page.getByRole("radio", { name: /Mastercard/ }));
    await expect(place).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button("取消"));
    await expect(page.getByText("Visa •••• 4242")).toBeVisible();
    await userEvent.click(manage());
    await userEvent.click(add());
    await expect(place).toHaveAttribute("aria-disabled", "true");
    await expect(field("持卡人姓名")).not.toHaveFocus();
    await userEvent.click(button("保存并继续"));
    await expect(field("演示卡号后四位")).toHaveFocus();
    await userEvent.type(field("演示卡号后四位"), "1111");
    await userEvent.type(field("持卡人姓名"), "Demo Lee");
    await choose("到期月份", "12");
    await choose("到期年份", "2031");
    await userEvent.click(page.getByRole("checkbox", { name: "使用收货地址作为账单地址" }));
    await userEvent.click(button("保存并继续"));
    await expect(field("名")).toHaveFocus();
    await userEvent.type(field("名"), "Jamie");
    await userEvent.type(field("姓"), "Lin");
    await userEvent.click(button("保存并继续"));
    await expect(field("街道地址")).toHaveFocus();
    await userEvent.type(field("街道地址"), "20 Demo St");
    await userEvent.type(field("城市"), "Irvine");
    await choose("州", "CA");
    await userEvent.type(field("邮政编码"), "92618");
    await userEvent.click(button("保存并继续"));
    await expect(manage()).toHaveFocus();
    await userEvent.click(manage());
    const selected = page.getByRole("radio", { name: /Visa.*1111.*12\/31/ });
    await expect(selected).toBeChecked();
    await expect(place).not.toHaveAttribute("aria-disabled", "true");
    const edit = button("编辑信用卡 Visa •••• 1111");
    await userEvent.click(edit);
    await expect(field("街道地址")).toHaveValue("20 Demo St");
    await userEvent.clear(field("持卡人姓名"));
    await userEvent.click(button("取消"));
    await expect(edit).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(field("持卡人姓名")).toHaveFocus();
    await expect(field("持卡人姓名")).toHaveValue("Demo Lee");
    await choose("到期月份", "01");
    await choose("到期年份", "2032");
    await userEvent.click(button("保存并继续"));
    await userEvent.click(manage());
    await expect(page.getByRole("radio", { name: /1111.*01\/32/ })).toBeChecked();
    await userEvent.click(add());
    await userEvent.click(page.getByRole("radio", { name: "支付宝" }));
    await userEvent.click(page.getByRole("radio", { name: "银行卡" }));
    await expect(await page.findByRole("radio", { name: /1111.*01\/32/ })).toBeChecked();
    await userEvent.click(button("提交订单"));
    await expect(await body.findByRole("dialog", { name: "模拟结算完成" })).toHaveTextContent("Visa •••• 1111 · $195.69");
    await userEvent.click(body.getByRole("button", { name: "完成" }));
    await waitFor(() => expect(button("提交订单")).toHaveFocus());
  },
};

export const WalletActions: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { initialPayment: "paypal", scenario: "credits", payLaterAvailable: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const later = page.getByRole("button", { name: "Pay Later" });
    await expect(page.getByRole("button", { name: "PayPal Buy now" })).toBeVisible();
    await expect(page.getByText(/starting at \$48.93/)).toBeVisible();
    await userEvent.click(page.getByRole("checkbox", { name: /Gift card balance/ }));
    await userEvent.click(page.getByRole("checkbox", { name: /600 points/ }));
    await expect(page.getByText(/starting at \$41.18/)).toBeVisible();
    const learn = page.getByRole("button", { name: /Learn more about PayPal/ });
    await userEvent.click(learn);
    const details = within(await body.findByRole("dialog", { name: "PayPal Pay in 4" }));
    await expect(details.getAllByText("$41.17")).toHaveLength(3);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(learn).toHaveFocus());
    await userEvent.click(later);
    await expect(later).toHaveAttribute("aria-busy", "true");
    await expect(await body.findByRole("dialog", { name: "Demo checkout complete" })).toHaveTextContent("PayPal · Pay Later · $164.69");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(later).toHaveFocus());
    await userEvent.click(page.getByRole("radio", { name: "Google Pay" }));
    await expect(await page.findByRole("button", { name: "Buy with Google Pay" })).toBeVisible();
    await expect(page.queryByRole("button", { name: "Pay Later" })).toBeNull();
    await userEvent.click(page.getByRole("radio", { name: "Cash App Pay" }));
    await expect(await page.findByRole("button", { name: "Continue with Cash App Pay" })).toBeVisible();
  },
};

export const BlockedPayments: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { initialPayment: "paypal", scenario: "price-change", payLaterAvailable: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    for (const name of ["PayPal 立即购买", "Pay Later"]) {
      await expect(page.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
    }
    await userEvent.click(page.getByRole("radio", { name: "Google Pay" }));
    const buy = await page.findByRole("button", { name: "使用 Google Pay 下单" });
    await expect(buy).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("button", { name: "确认新金额" }));
    await expect(buy).not.toHaveAttribute("aria-disabled", "true");
  },
};

export const PayPalWithoutInstallments: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { initialPayment: "paypal", payLaterAvailable: false, scenario: "no-address" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole("button", { name: "PayPal 立即购买" })).toHaveAttribute("aria-disabled", "true");
    await expect(page.queryByRole("button", { name: "Pay Later" })).toBeNull();
    await expect(page.queryByText(/分 4 期/)).toBeNull();
  },
};

export const AddressSearchAndSelection: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const change = page.getByRole("button", { name: "Change address" });
    await userEvent.click(change);
    const drawer = within(await body.findByRole("dialog"));
    await expect(drawer.getAllByRole("radio")).toHaveLength(4);
    await expect(drawer.getByText(/Check the city/)).toBeVisible();
    await userEvent.click(drawer.getByRole("button", { name: "Show all addresses" }));
    await expect(drawer.getAllByRole("radio")).toHaveLength(6);
    await userEvent.click(drawer.getByRole("radio", { name: /Casey Liu/ }));
    await userEvent.click(drawer.getByRole("button", { name: "Show fewer" }));
    await expect(drawer.getByRole("radio", { name: /Casey Liu/ })).toBeChecked();
    await userEvent.click(drawer.getByRole("button", { name: "Add new address" }));
    await userEvent.click(drawer.getByText("Full name", { selector: "label" }));
    await expect(drawer.getByRole("textbox", { name: "Full name" })).toHaveFocus();
    await userEvent.keyboard("Demo Li");
    await userEvent.click(drawer.getByRole("combobox", { name: "Country" }));
    await userEvent.click(await body.findByRole("option", { name: "Canada" }));
    await expect(drawer.getByRole("combobox", { name: "Dial code" })).toHaveTextContent("CA +1");
    await userEvent.click(drawer.getByText("Phone number", { selector: "label" }));
    await expect(drawer.getByRole("textbox", { name: "Phone number" })).toHaveFocus();
    await userEvent.keyboard("4165550101");
    const search = drawer.getByRole("combobox", { name: "Search addresses" });
    await userEvent.type(search, "m5v2t6");
    await expect(await body.findByRole("option", { name: /Toronto/ })).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(drawer.getByRole("textbox", { name: "Street address" })).toHaveValue("26 Birch Avenue");
    await expect(drawer.getByRole("textbox", { name: "City" })).toHaveValue("Toronto");
    await expect(drawer.getByRole("combobox", { name: "Province or territory" })).toHaveTextContent("ON");
    await expect(drawer.getByRole("textbox", { name: "Postal code" })).toHaveValue("M5V 2T6");
    await userEvent.click(drawer.getByRole("checkbox", { name: "Set as default address" }));
    await userEvent.click(drawer.getByRole("button", { name: "Save and continue" }));
    await waitFor(() => expect(change).toHaveFocus());
    await expect(page.getByText(/Toronto, ON M5V 2T6, Canada/)).toBeVisible();
    await userEvent.click(change);
    const list = within(await body.findByRole("dialog"));
    await expect(list.getByRole("radio", { name: /Demo Li.*Default address/ })).toBeChecked();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(change).toHaveFocus());
  },
};

export const NotesLimits: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const pay = page.getByRole("button", { name: "使用支付宝继续" });
    await userEvent.click(page.getByRole("button", { name: /添加送货备注/ }));
    await expect(page.getByText("剩余200个字 · 8行")).toBeVisible();
    const field = page.getByRole("textbox", { name: /送货备注/ });
    const save = page.getByRole("button", { name: "保存并继续" });
    await userEvent.click(field);
    await userEvent.paste("字".repeat(201));
    await userEvent.click(save);
    await expect(field).toHaveFocus();
    await expect(field).toHaveValue("字".repeat(201));
    await expect(page.getByText(/超出1个字/)).toBeVisible();
    await expect(pay).toHaveAttribute("aria-disabled", "true");
    await userEvent.clear(field);
    await userEvent.paste(Array(9).fill("a").join("\n"));
    await userEvent.click(save);
    await expect(page.getByText(/超出1行/)).toBeVisible();
    await userEvent.clear(field);
    const valid = "a\n".repeat(7) + "字".repeat(186);
    await userEvent.paste(valid);
    await expect(page.getByText("剩余0个字 · 0行")).toBeVisible();
    await userEvent.click(save);
    await expect(pay).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("button", { name: "编辑备注" }));
    await userEvent.clear(page.getByRole("textbox", { name: /送货备注/ }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.getByRole("button", { name: "编辑备注" }));
    await expect(page.getByRole("textbox", { name: /送货备注/ })).toHaveValue(valid);
  },
};

export const GiftsByPackage: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "multi-package" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const [first, second] = page.getAllByRole("checkbox", { name: "设为礼物" });
    const pay = page.getByRole("button", { name: "使用支付宝继续" });
    await userEvent.click(first);
    const one = within(page.getByRole("form", { name: "包裹 1 送礼信息" }));
    await expect(one.getByText("剩余179个字 · 7行")).toBeVisible();
    const save = one.getByRole("button", { name: "保存" });
    await userEvent.click(save);
    const email = one.getByRole("textbox", { name: "收礼人邮箱" });
    await expect(email).toHaveFocus();
    await userEvent.type(email, "gift@example.com");
    const sender = one.getByRole("textbox", { name: "你的名字" });
    await expect(sender).toHaveValue("Alex");
    const preview = one.getByRole("region", { name: "预览送礼邮件" });
    await expect(preview).toHaveTextContent("来自 Alex 的惊喜");
    await userEvent.clear(sender);
    await userEvent.type(sender, "Jamie");
    await expect(preview).toHaveTextContent("来自 Jamie 的惊喜");
    await expect(sender).toHaveFocus();
    await userEvent.click(second);
    const two = within(page.getByRole("form", { name: "包裹 2 送礼信息" }));
    await userEvent.click(two.getByRole("checkbox", { name: /发送邮件/ }));
    await expect(two.queryByRole("region", { name: "预览送礼邮件" })).toBeNull();
    await expect(two.queryByRole("textbox", { name: "收礼人邮箱" })).toBeNull();
    const text = two.getByRole("textbox", { name: "赠言" });
    await userEvent.clear(text);
    await userEvent.click(two.getByRole("button", { name: "保存" }));
    await expect(text).toHaveFocus();
    await userEvent.type(text, "For you");
    await userEvent.click(save);
    await expect(page.getByRole("link", { name: /包裹 2 的送礼信息/ })).toHaveAttribute("href", "#gift-2");
    await expect(pay).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(two.getByRole("button", { name: "保存" }));
    await expect(page.getByText("For you")).toBeVisible();
    await expect(pay).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getAllByRole("button", { name: "编辑送礼信息" })[0]);
    await expect(page.getByRole("textbox", { name: "你的名字" })).toHaveValue("Jamie");
    await expect(page.getByRole("textbox", { name: "收礼人邮箱" })).toHaveValue("gift@example.com");
    const edit = page.getByRole("textbox", { name: "赠言" });
    await expect(edit).not.toHaveFocus();
    await userEvent.clear(edit);
    await userEvent.keyboard("{Escape}");
    await expect(page.getByText(/开箱快乐/)).toBeVisible();
    await userEvent.click(first);
    await expect(first).not.toBeChecked();
    await expect(second).toBeChecked();
    await expect(page.getByText("For you")).toBeVisible();
  },
};

export const CouponAndCreditTotals: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "credits" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const total = canvasElement.querySelector('[data-slot="checkout-total"]')!;
    const edit = page.getByRole("button", { name: "编辑优惠券" });
    const gift = page.getByRole("checkbox", { name: /礼品卡余额/ });
    const points = page.getByRole("checkbox", { name: /600 积分/ });
    await userEvent.click(points);
    await userEvent.click(gift);
    await expect(total).toHaveTextContent("$164.69");
    await userEvent.click(edit);
    const drawer = within(await body.findByRole("dialog"));
    const code = drawer.getByRole("textbox", { name: "折扣码" });
    await expect(code).not.toHaveFocus();
    await userEvent.type(code, " demo10 {Enter}");
    await expect(drawer.getByRole("checkbox", { name: /满 \$100/ })).toBeChecked();
    await expect(drawer.getByText(/预计小计/)).toHaveTextContent("$202.86");
    await expect(total).toHaveTextContent("$164.69");
    await userEvent.click(drawer.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(total).toHaveTextContent("$202.86");
    await expect(page.getByText("-$10.00")).toBeVisible();
    await userEvent.click(edit);
    const reopened = within(await body.findByRole("dialog"));
    await userEvent.click(reopened.getByRole("checkbox", { name: /满 \$100/ }));
    await expect(reopened.getByText(/预计小计/)).toHaveTextContent("$212.86");
    await userEvent.click(reopened.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(total).toHaveTextContent("$212.86");
    await expect(page.queryByText("-$10.00")).toBeNull();
    await userEvent.click(points);
    await userEvent.click(gift);
    await expect(total).toHaveTextContent("$243.86");
    await userEvent.type(page.getByRole("textbox", { name: "折扣码" }), "DEMO20{Enter}");
    await expect(total).toHaveTextContent("$195.69");
  },
};

export const RedeemGiftCard: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "credits" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const redeem = page.getByRole("button", { name: "Redeem a gift card +" });
    const submit = page.getByRole("button", { name: "Continue with Alipay" });
    await userEvent.click(redeem);
    await expect(submit).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("button", { name: "Redeem a gift card" }));
    const code = page.getByRole("textbox", { name: "Demo number" });
    const cvc = page.getByRole("textbox", { name: "CVC" });
    await expect(code).toHaveFocus();
    await expect(page.getByText("Enter the CVC.")).toBeVisible();
    await userEvent.keyboard("gift25{Tab}000{Enter}");
    await expect(cvc).toHaveFocus();
    await expect(page.getByText("Incorrect CVC.")).toBeVisible();
    await expect(code).toHaveValue("gift25");
    await expect(page.getByText("$195.69")).toBeVisible();
    await userEvent.clear(cvc);
    await userEvent.keyboard("123{Enter}");
    await waitFor(() => expect(page.getByRole("button", { name: "Redeem a gift card +" })).toHaveFocus());
    await expect(page.getByRole("checkbox", { name: /Gift card balance \$50.00/ })).toBeChecked();
    await expect(page.getByText("$145.69")).toBeVisible();
    await expect(submit).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}GIFT25{Tab}123{Enter}");
    await expect(page.getByText("This gift card was already redeemed.")).toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "Cancel" }));
    await expect(page.getByText("$145.69")).toBeVisible();
    await userEvent.click(page.getByRole("checkbox", { name: /Gift card balance/ }));
    await expect(page.getByText("$195.69")).toBeVisible();
  },
};

export const CoveredOrder: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "high-balance", initialPayment: "paypal", payLaterAvailable: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const total = canvasElement.querySelector('[data-slot="checkout-total"]')!;
    await expect(total).toHaveTextContent("$0.00");
    await expect(page.queryByRole("button", { name: "Pay Later" })).toBeNull();
    await expect(page.getByText(/下单后余额 \$4.31/)).toBeVisible();
    await userEvent.click(page.getByRole("checkbox", { name: /19269 积分/ }));
    await expect(page.getByText("-$192.69")).toBeVisible();
    await expect(page.getByText("-$3.00")).toBeVisible();
    await expect(page.getByText("下单后剩余 731 积分")).toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "提交订单" }));
    const complete = within(await body.findByRole("dialog", { name: "模拟结算完成" }, { timeout: 3000 }));
    await expect(complete.getByText("已全额抵扣 · $0.00")).toBeVisible();
    await userEvent.click(complete.getByRole("button", { name: "完成" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await userEvent.click(page.getByRole("checkbox", { name: /礼品卡余额/ }));
    await expect(total).toHaveTextContent("$3.00");
    await expect(page.getByRole("radio", { name: "PayPal" })).toBeChecked();
    await expect(page.getByRole("button", { name: "Pay Later" })).toBeVisible();
    await expect(page.getByText(/首期 \$0.75/)).toBeVisible();
    await userEvent.type(page.getByRole("textbox", { name: "折扣码" }), "demo10{Enter}");
    await expect(page.getByRole("checkbox", { name: /20000 积分/ })).toBeChecked();
    await expect(total).toHaveTextContent("$33.86");
  },
};

export const EmptyCouponRedemption: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "no-coupons" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const edit = page.getByRole("button", { name: "Edit coupons" });
    await userEvent.type(page.getByRole("textbox", { name: "Promo code" }), "missing{Enter}");
    await expect(page.getByText(/Invalid promo code/)).toBeVisible();
    for (const action of ["Cancel", "Save"]) {
      await userEvent.click(edit);
      const drawer = within(await body.findByRole("dialog"));
      await expect(drawer.getByText("No available coupons")).toBeVisible();
      await expect(drawer.queryByRole("button", { name: "Save" })).toBeNull();
      await userEvent.type(drawer.getByRole("textbox", { name: "Promo code" }), "DEMO20{Enter}");
      await expect(drawer.getByRole("checkbox", { name: "20% off" })).toBeChecked();
      await expect(drawer.getByText(/Estimated total/)).toHaveTextContent("$195.69");
      await expect(page.getByText("$243.86")).toBeVisible();
      await userEvent.click(drawer.getByRole("button", { name: action }));
      await waitFor(() => expect(edit).toHaveFocus());
    }
    await expect(page.queryByText(/Invalid promo code/)).toBeNull();
    await expect(page.getByRole("textbox", { name: "Promo code" })).toHaveValue("");
    await expect(page.getByText("$195.69")).toBeVisible();
    await expect(page.getByText("20% off")).toBeVisible();
  },
};

export const DeliveryByAddress: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { scenario: "multi-package" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const change = page.getByRole("button", { name: "Change address" });
    const total = canvasElement.querySelector('[data-slot="checkout-total"]')!;
    const second = within(page.getByRole("radiogroup", { name: "Shipping method for package 2" }));
    const choose = async (name: RegExp, save: boolean) => {
      await userEvent.click(change);
      const drawer = within(await body.findByRole("dialog"));
      await userEvent.click(drawer.getByRole("button", { name: "Show all addresses" }));
      await userEvent.click(drawer.getByRole("radio", { name }));
      await userEvent.click(drawer.getByRole("button", { name: save ? "Save and continue" : "Cancel" }));
      await waitFor(() => expect(change).toHaveFocus());
    };
    await userEvent.click(second.getByRole("radio", { name: /Local Express/ }));
    await expect(total).toHaveTextContent("$201.68");
    await choose(/Casey Liu/, false);
    await expect(total).toHaveTextContent("$201.68");
    await choose(/Casey Liu/, true);
    await expect(total).toHaveTextContent("$207.67");
    await expect(page.getByText("$11.98")).toBeVisible();
    await expect(second.getByRole("radio", { name: /Standard Shipping.*Arrives .* – / })).toBeChecked();
    await expect(second.getByRole("radio", { name: /Local Express/ })).toBeDisabled();
    await choose(/Alex Chen/, true);
    await expect(total).toHaveTextContent("$195.69");
    await expect(second.getByRole("radio", { name: /Standard Shipping/ })).toBeChecked();
    await expect(second.getByRole("radio", { name: /Local Express/ })).toBeEnabled();
  },
};

export const InstructionsByLocation: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const button = (name: string) => page.getByRole("button", { name });
    const change = button("Change address");
    const pay = button("Continue with Alipay");
    const field = () => page.getByRole("textbox", { name: /Delivery instructions/ });
    async function choose(name: RegExp, save = true) {
      await userEvent.click(change);
      const drawer = within(await body.findByRole("dialog"));
      await userEvent.click(drawer.getByRole("radio", { name }));
      await userEvent.click(drawer.getByRole("button", { name: save ? "Save and continue" : "Cancel" }));
      await waitFor(() => expect(change).toHaveFocus());
    }
    await userEvent.click(button("Add delivery instructions +"));
    await userEvent.type(field(), "Apartment 302");
    await userEvent.click(button("Save and continue"));
    await choose(/Jamie Lin/, false);
    await expect(page.getByText("Apartment 302")).toBeVisible();
    await choose(/Jamie Lin/);
    await expect(page.queryByText("Apartment 302")).toBeNull();
    await userEvent.click(button("Add delivery instructions +"));
    await userEvent.type(field(), "At reception");
    await choose(/Alex Chen/);
    await expect(page.getByText("Apartment 302")).toBeVisible();
    await expect(pay).not.toHaveAttribute("aria-disabled", "true");
    await choose(/Jamie Lin/);
    await expect(field()).toHaveValue("At reception");
    await expect(pay).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button("Save and continue"));
    await choose(/Alex Chen/);
    await userEvent.click(button("Remove instructions"));
    await choose(/Jamie Lin/);
    await expect(page.getByText("At reception")).toBeVisible();
    await choose(/Alex Chen/);
    await expect(button("Add delivery instructions +")).toBeVisible();
  },
};

export const IndependentBilling: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "en" },
  args: { initialPayment: "card" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const edit = page.getByRole("button", { name: /Edit card Visa/ });
    const combo = (name: string) => page.getByRole("combobox", { name });
    const field = (name: string) => page.getByRole("textbox", { name });
    const type = async (name: string, value: string) => {
      await userEvent.click(page.getByText(name, { selector: "label" }));
      await expect(field(name)).toHaveFocus();
      await userEvent.keyboard(value);
    };
    await userEvent.click(edit);
    await userEvent.click(page.getByRole("checkbox", { name: "Use shipping address for billing" }));
    await type("First name", "Jamie");
    await type("Last name", "Lin");
    await type("ZIP code", "92618");
    await userEvent.click(combo("Country"));
    await userEvent.click(await body.findByRole("option", { name: "Canada" }));
    await expect(field("Postal code")).toHaveValue("");
    await userEvent.click(combo("Province or territory"));
    await userEvent.click(await body.findByRole("option", { name: "ON" }));
    await type("Street address", "26 Birch Avenue");
    await type("City", "Toronto");
    await type("Postal code", "12345");
    const save = page.getByRole("button", { name: "Save and continue" });
    await userEvent.click(save);
    await expect(field("Postal code")).toHaveFocus();
    await expect(page.getByText(/Enter a Canadian postal code/)).toBeVisible();
    await userEvent.clear(field("Postal code"));
    await userEvent.keyboard("m5v2t6");
    await userEvent.click(save);
    const manage = page.getByRole("button", { name: "Manage cards" });
    await expect(manage).toHaveFocus();
    await expect(page.getByText("$195.69")).toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "Change address" }));
    const drawer = within(await body.findByRole("dialog"));
    await userEvent.click(drawer.getByRole("radio", { name: /Morgan Lee/ }));
    await userEvent.click(drawer.getByRole("button", { name: "Save and continue" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await userEvent.click(manage);
    await userEvent.click(page.getByRole("button", { name: /Edit card Visa/ }));
    await expect(field("First name")).toHaveValue("Jamie");
    await expect(field("Last name")).toHaveValue("Lin");
    await expect(combo("Country")).toHaveTextContent("Canada");
    await expect(combo("Province or territory")).toHaveTextContent("ON");
    await expect(field("Postal code")).toHaveValue("M5V 2T6");
    await expect(field("City")).toHaveValue("Toronto");
    await userEvent.click(page.getByRole("checkbox", { name: "Use shipping address for billing" }));
    await expect(page.getByText(/Seattle, WA, 98101/)).toBeVisible();
  },
};

export const PendingCredit: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "high-balance", initialPayment: "paypal", payLaterAvailable: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const change = page.getByRole("button", { name: "更换地址" });
    const edit = page.getByRole("button", { name: "编辑地址" });
    const total = canvasElement.querySelector('[data-slot="checkout-total"]')!;
    await userEvent.click(edit);
    const editor = within(await body.findByRole("dialog"));
    const zip = editor.getByRole("textbox", { name: "邮政编码" });
    await userEvent.clear(zip);
    await userEvent.type(zip, "00000");
    await userEvent.click(editor.getByRole("button", { name: "保存并继续" }));
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(page.getByText("待确认")).toBeVisible();
    await expect(page.getByText("预估小计")).toBeVisible();
    await expect(total).toHaveTextContent("$0.00");
    await expect(page.queryAllByText(/已全额抵扣|下单后余额/)).toHaveLength(0);
    await expect(page.getByText(/预计抵扣 \$195.69/)).toBeVisible();
    await expect(page.getByRole("button", { name: "PayPal 立即购买" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("checkbox", { name: /礼品卡余额/ }));
    await expect(page.queryByRole("button", { name: "Pay Later" })).toBeNull();
    await expect(page.queryByText(/分 4 期/)).toBeNull();
    await userEvent.click(page.getByRole("checkbox", { name: /礼品卡余额/ }));
    await userEvent.click(change);
    const list = within(await body.findByRole("dialog"));
    await userEvent.click(list.getByRole("button", { name: "全部地址" }));
    await userEvent.click(list.getByRole("radio", { name: /Casey Liu/ }));
    await userEvent.click(list.getByRole("button", { name: "保存并继续" }));
    await waitFor(() => expect(change).toHaveFocus());
    await expect(total).toHaveTextContent("$1.68");
    await expect(page.getByText(/下单后余额 \$0.00/)).toBeVisible();
    await expect(page.getByRole("radio", { name: "PayPal" })).toBeChecked();
    await expect(page.getByRole("button", { name: "Pay Later" })).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(page.getByRole("checkbox", { name: /19269 积分/ }));
    await expect(page.getByText(/已全额抵扣/)).toBeVisible();
    await expect(page.getByRole("button", { name: "提交订单" })).not.toHaveAttribute("aria-disabled", "true");
  },
};

export const EditAfterFailure: Story = {
  tags: ["!dev", "!autodocs"],
  globals: { locale: "zh" },
  args: { scenario: "submit-error", initialPayment: "paypal", payLaterAvailable: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(page.getByRole("textbox", { name: "折扣码" }), "demo10{Enter}");
    const later = page.getByRole("button", { name: "Pay Later" });
    await userEvent.click(later);
    const failed = await body.findByRole("dialog", { name: "提交失败" }, { timeout: 3000 });
    await expect(failed).toHaveTextContent("PayPal · Pay Later · $233.86");
    await userEvent.click(within(failed).getByRole("button", { name: "返回修改" }));
    await waitFor(() => expect(later).toHaveFocus());
    await expect(page.getByRole("radio", { name: "PayPal" })).toBeChecked();
    await expect(page.getByText("$233.86")).toBeVisible();
    await userEvent.click(page.getByRole("radio", { name: /Standard Shipping/ }));
    await userEvent.click(page.getByRole("radio", { name: "微信支付" }));
    await userEvent.click(await page.findByRole("button", { name: "使用微信支付继续" }));
    const complete = await body.findByRole("dialog", { name: "模拟结算完成" }, { timeout: 3000 });
    await expect(complete).toHaveTextContent("微信支付 · $233.86");
    await expect(complete).toHaveTextContent("包裹 1 · Standard Shipping");
  },
};
