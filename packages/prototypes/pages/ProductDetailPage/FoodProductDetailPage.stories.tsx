import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ProductDetailPage } from "./ProductDetailPage";
import { createFoodProductDetailPageFixture, foodProductSource } from "./food-fixtures";

const meta = {
  id: "yami-pages-product-detail-food",
  title: "YAMI/Pages/Product Detail/Draft/Food",
  tags: ["!autodocs", "draft"],
  component: ProductDetailPage,
  parameters: {
    layout: "fullscreen",
    controls: { disable: true },
    docs: {
      description: {
        component: `**Draft · 草稿**：尚未定稿或完成 review。\n\n食品类 PDP · TSUJIRI 辻利无糖宇治抹茶粉 40g。复用 ProductDetailPage，支持中英文及 PC / Mobile。\n\n[官网商品来源](${foodProductSource.url}) · 采集日期：${foodProductSource.capturedAt}。价格、销量、评分与赏味期限均为该日期的展示快照，并非实时库存或履约承诺。官网只有单一 40g 规格，因此不显示多规格选择器。9 张商品图与 8 款食品推荐使用官网 CDN；需要网络连接。\n\n评价区域显示官网评分分布与 4 条真实评价的摘要／翻译，明确标注并链接回来源，不使用护肤评价、买家照片或个人浏览历史。官网文字未提供的配料、营养及过敏原数据不补造。购物车与评价提交沿用现有原型的演示边界，不执行真实交易。\n\nFood PDP using the shared layout. Prices, ratings and best-before date are a dated snapshot, not live data. Single 40g size; no variant selector. Review summaries are labeled paraphrases. Unverified ingredients, nutrition and allergen data are omitted. Cart and review actions are prototype-only.`,
      },
      story: { inline: false, height: "1800px" },
      // args 含 About This Item 的 JSX 内容，动态源码生成会序列化失败（Invalid string length）
      source: { type: "code" },
    },
  },
  globals: { theme: "light" },
  args: createFoodProductDetailPageFixture(),
  render: (_args, { globals }) => (
    <ProductDetailPage {...createFoodProductDetailPageFixture(globals.locale === "zh" ? "zh" : "en")} />
  ),
} satisfies Meta<typeof ProductDetailPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PC: Story = {
  parameters: { viewport: { defaultViewport: "yamiDesktopLg" } },
  globals: { ...(import.meta.env.MODE === "test" ? { viewport: { value: "yamiDesktopLg", isRotated: false } } : {}) },
};

export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "yamiMobile" } },
  globals: { ...(import.meta.env.MODE === "test" ? { viewport: { value: "yamiMobile", isRotated: false } } : {}) },
};

const verifyFoodPage: Story["play"] = async ({ canvasElement, globals }) => {
  const locale = globals.locale === "zh" ? "zh" : "en";
  const mobile = canvasElement.ownerDocument.defaultView!.matchMedia("(max-width: 1023.98px)").matches;
  const fixture = createFoodProductDetailPageFixture(locale);
  const canvas = within(canvasElement);
  await expect(canvas.getByRole("heading", { level: 1, name: fixture.title })).toBeVisible();
  await expect(canvas.getByText(locale === "zh" ? "89折" : "11% off", { exact: true })).toBeVisible();
  await expect(canvasElement.querySelector('[data-slot="product-detail-best-before"]')).toHaveTextContent(fixture.bestBefore);
  await expect(canvasElement.querySelector('[data-slot="product-detail-options"] fieldset')).toBeNull();
  await expect(canvasElement.querySelector('[data-pdp-info-module="options"]')).toBeNull();
  const bestBefore = canvasElement.querySelector<HTMLElement>('[data-slot="product-detail-best-before"]')!;
  await expect(canvasElement.querySelectorAll('[data-slot="product-detail-best-before"]')).toHaveLength(1);
  await expect(bestBefore.parentElement).toBe(canvasElement.querySelector('[data-slot="product-detail-summary"]'));
  await expect(bestBefore.previousElementSibling).toBe(canvasElement.querySelector('[data-slot="product-detail-price"]'));
  if (mobile) {
    await expect(getComputedStyle(bestBefore).borderTopWidth).toBe("1px");
    await expect(getComputedStyle(bestBefore).borderTopStyle).toBe("solid");
    await expect(bestBefore.getBoundingClientRect().top).toBeGreaterThanOrEqual(bestBefore.previousElementSibling!.getBoundingClientRect().bottom);
  } else {
    // PC Food 页不展示保质期
    await expect(getComputedStyle(bestBefore).display).toBe("none");
  }
  await expect(canvasElement.querySelector('[data-pdp-add-to-cart]')).toBeEnabled();
  const thumbnails = canvasElement.querySelectorAll<HTMLButtonElement>('[data-slot="product-media-gallery-thumbnail"]');
  await expect(thumbnails).toHaveLength(fixture.images.length);
  await expect(canvasElement.querySelector('[data-slot="product-media-gallery-more-thumbnail"]')).toBeNull();
  if (!mobile) {
    const scroller = canvasElement.querySelector<HTMLElement>('[data-slot="product-media-gallery-thumbnail-scroller"]')!;
    await expect(getComputedStyle(scroller).overflowX).toBe("auto");
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  }
  const affiliateLink = canvasElement.querySelector<HTMLButtonElement>('[data-pdp-affiliate-link="true"]')!;
  await expect(affiliateLink).toHaveAttribute("data-pdp-affiliate-link", "true");
  await expect(affiliateLink).toHaveTextContent(fixture.copy.getAffiliateLink);
  if (!mobile) {
    await expect(affiliateLink).toBeVisible();
    await expect(affiliateLink.getBoundingClientRect().height).toBe(32);
  } else {
    await expect(affiliateLink).not.toBeVisible();
  }
  await expect(canvasElement.querySelector('[data-pdp-module="brand-products"]')).toBeNull();
  await expect(canvasElement.querySelector('[data-pdp-module="recently-viewed"]')).toBeNull();

  const pricing = canvasElement.querySelector<HTMLElement>('[data-slot="product-detail-price"]')!;
  const regularPrice = pricing.querySelector<HTMLElement>('[data-slot="product-pricing-regular"]')!;
  const giftCardPrice = pricing.querySelector<HTMLElement>('[data-slot="product-pricing-gift-card"]')!;
  const vvipPrice = pricing.querySelector<HTMLElement>('[data-slot="product-pricing-vvip"]')!;
  const promotions = pricing.querySelector<HTMLElement>('[data-slot="product-pricing-promotions"]')!;
  await expect(regularPrice).toHaveTextContent(fixture.priceCurrent);
  await expect(giftCardPrice).toHaveTextContent(fixture.giftCardPrice!.price);
  await expect(vvipPrice).toHaveTextContent(fixture.vvipPrice!.price);
  await expect(vvipPrice).toHaveTextContent(fixture.vvipPrice!.endsTodayLabel);
  await expect(promotions).toHaveTextContent(fixture.promotions!.coupon!.offers![0]!);
  await expect(promotions).toHaveTextContent(fixture.promotions!.discountCode!.code);
  await expect(pricing.querySelector('[data-slot="product-promotion-gifts"]')).not.toBeNull();
  await expect(regularPrice.nextElementSibling).toBe(vvipPrice);
  await expect(vvipPrice.nextElementSibling).toBe(promotions);
  await expect(giftCardPrice.parentElement).toBe(promotions);

  const increase = canvas.getByRole("button", { name: fixture.copy.increaseQuantity, exact: true });
  const decrease = canvas.getByRole("button", { name: fixture.copy.decreaseQuantity, exact: true });
  await userEvent.click(increase);
  await expect(canvasElement.querySelector("output")).toHaveTextContent("2");
  await userEvent.click(decrease);
  await expect(canvasElement.querySelector("output")).toHaveTextContent("1");

  if (!mobile) {
    await userEvent.click(thumbnails[1]!);
    await expect(thumbnails[1]).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(thumbnails[0]!);
    await expect(thumbnails[0]).toHaveAttribute("aria-pressed", "true");
  }

  const nutritionThumbnail = thumbnails[thumbnails.length - 1]!;
  await expect(nutritionThumbnail).not.toHaveAttribute("aria-haspopup");
  await expect(nutritionThumbnail).toHaveAttribute("data-pinned", "true");
  if (mobile) {
    await expect(nutritionThumbnail).not.toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: fixture.copy.openImagePreview, exact: true }));
  } else {
    await expect(within(nutritionThumbnail).getByText("Nutrition Facts", { exact: true })).toBeVisible();
    const thumbnailRail = canvasElement.querySelector<HTMLElement>('[data-slot="product-media-gallery-thumbnails"]')!;
    const nutritionRect = nutritionThumbnail.getBoundingClientRect();
    const thumbnailRailRect = thumbnailRail.getBoundingClientRect();
    await expect(nutritionRect.width).toBeGreaterThanOrEqual(64);
    await expect(nutritionRect.width).toBeLessThanOrEqual(80);
    await expect(nutritionRect.height).toBe(nutritionRect.width);
    await expect(Math.abs(nutritionRect.right - thumbnailRailRect.right)).toBeLessThanOrEqual(1);
    await userEvent.hover(nutritionThumbnail);
    await expect(nutritionThumbnail).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("img", { name: fixture.images.at(-1)!.alt })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: fixture.copy.openImagePreview, exact: true }));
  }
  const preview = canvas.getByRole("dialog", { name: fixture.copy.galleryLabel });
  await expect(preview).toBeVisible();
  if (mobile) {
    await userEvent.click(within(preview).getByRole("button", {
      name: `${fixture.images.length} / ${fixture.images.length}: ${fixture.images.at(-1)!.alt}`,
      exact: true,
    }));
  }
  await expect(within(preview).getByRole("img")).toHaveAttribute(
    "alt",
    fixture.images[fixture.images.length - 1]!.alt,
  );
  await userEvent.keyboard("{Escape}");
  await expect(canvas.queryByRole("dialog")).toBeNull();

  if (mobile) {
    const mobileDescription = canvasElement.querySelector<HTMLElement>('[data-slot="pdp-mobile-description"]')!;
    await expect(within(mobileDescription).getByRole("heading", { name: fixture.mobileDescription!.title })).toBeVisible();
    const disclosure = within(mobileDescription).getByRole("button", { name: fixture.copy.specifications, exact: true });
    await expect(disclosure).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(disclosure);
    await expect(disclosure).toHaveAttribute("aria-expanded", "true");
  } else {
    const desktopDetails = canvasElement.querySelector<HTMLElement>('[data-slot="product-detail-details"]')!;
    for (const label of [fixture.copy.productHighlights, fixture.copy.specifications, fixture.copy.disclaimer]) {
      await expect(within(desktopDetails).queryByRole("button", { name: label, exact: true })).toBeNull();
    }
  }

  const document = canvasElement.ownerDocument;
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth + 1);
};

export const DesktopEnglishRegression: Story = {
  ...PC,
  tags: ["!dev", "!autodocs"],
  globals: { ...PC.globals, locale: "en" },
  play: verifyFoodPage,
};

export const DesktopChineseRegression: Story = {
  ...PC,
  tags: ["!dev", "!autodocs"],
  globals: { ...PC.globals, locale: "zh" },
  play: verifyFoodPage,
};

export const MobileEnglishRegression: Story = {
  ...Mobile,
  tags: ["!dev", "!autodocs"],
  globals: { ...Mobile.globals, locale: "en" },
  play: verifyFoodPage,
};

export const MobileChineseRegression: Story = {
  ...Mobile,
  tags: ["!dev", "!autodocs"],
  globals: { ...Mobile.globals, locale: "zh" },
  play: verifyFoodPage,
};
