import { CalendarIcon, GlobeIcon } from "./components/PDPDescription/mobile/icons";
import type { PDPMobileDescriptionData } from "./components/PDPDescription/mobile/PDPMobileDescription.types";
import { createDisclaimerLegal } from "./disclaimer-legal";
import type { ProductDetailPageLocale } from "./fixtures";
import type { ProductDetailPageProps } from "./ProductDetailPage.types";

/**
 * "About This Item" for BINGGRAE banana flavored milk, 200ml × 6.
 * Uses only data already on the Beverage page (linked packaging label, highlights,
 * specifications, tags); nothing is added beyond the source label.
 */
export function createBeverageMobileDescription(
  locale: ProductDetailPageLocale,
  page: Pick<ProductDetailPageProps, "bestBefore" | "highlights" | "specifications" | "copy" | "nutrition" | "ingredients" | "images" | "purchaseTags">,
): PDPMobileDescriptionData {
  const zh = locale === "zh";
  const site = `https://www.yami.com/us/${locale}`;
  const tag = (label: string) => ({ label, href: `${site}/search?q=${encodeURIComponent(label)}` });
  const labelImageId = page.images[page.images.length - 1]?.id;
  const n = page.nutrition;

  return {
    title: zh ? "商品详情" : "About This Item",
    keyInfo: {
      title: zh ? "关键信息" : "Key Info",
      items: [
        { icon: <CalendarIcon />, caption: zh ? "有效期至" : "Best before", value: page.bestBefore },
        { icon: <GlobeIcon />, caption: zh ? "品牌属地" : "Brand origin", value: zh ? "韩国" : "Korea", showArrow: true },
      ],
      attributes: [{ label: zh ? "口味" : "Flavor", value: zh ? "香蕉味" : "Banana" }],
    },
    highlights: { title: zh ? page.copy.productHighlights : "Product Highlights", items: page.highlights },
    labelInfo: {
      title: zh ? "标签信息" : "Label Info",
      allergens: page.ingredients
        ? { title: zh ? "过敏原" : "Allergens", body: page.ingredients.allergens }
        : undefined,
      nutrition: n
        ? {
            title: zh ? "营养成分" : "Nutrition info",
            basis: zh ? "每份（1盒，200毫升）" : "Per serving (1 carton, 200ml)",
            summary: [
              { value: n.calories.value, label: zh ? "热量" : "Calories" },
              { value: "22g", label: zh ? "碳水化合物" : "Total Carb." },
              { value: "21g", label: zh ? "糖" : "Sugars" },
              { value: "5.2g", label: zh ? "蛋白质" : "Protein" },
              { value: "85mg", label: zh ? "钠" : "Sodium" },
            ],
            // Values follow the linked packaging label (same as the Beverage nutrition table).
            facts: {
              variant: "us-nutrition",
              servingsPerContainer: "6 servings per container",
              servingSize: { value: "1 carton (200ml)" },
              calories: { value: "160" },
              nutrients: [
                { label: "Total Fat", amount: "5.5g", dailyValue: "8%", emphasize: true },
                { label: "Saturated Fat", amount: "2.7g", dailyValue: "14%", indent: 1 },
                { label: "Trans Fat", amount: "0g", indent: 1 },
                { label: "Cholesterol", amount: "20mg", dailyValue: "6%", emphasize: true },
                { label: "Sodium", amount: "85mg", dailyValue: "4%", emphasize: true },
                { label: "Total Carbohydrate", amount: "22g", dailyValue: "7%", emphasize: true },
                { label: "Dietary Fiber", amount: "0g", dailyValue: "0%", indent: 1 },
                { label: "Sugars", amount: "21g", indent: 1 },
                { label: "Protein", amount: "5.2g", emphasize: true },
              ],
              micronutrients: [
                { label: "Vitamin A", dailyValue: "2%" },
                { label: "Vitamin C", dailyValue: "4%" },
                { label: "Calcium", dailyValue: "18%" },
                { label: "Iron", dailyValue: "1%" },
              ],
              footnote: "* Daily Values follow the source label and are based on a 2,000-calorie diet.",
            },
            note: n.note,
            originalLabel: labelImageId ? { label: zh ? "查看原始标签" : "View Original Label", imageId: labelImageId } : undefined,
          }
        : undefined,
      ingredients: page.ingredients ? { title: page.ingredients.title, body: page.ingredients.body } : undefined,
    },
    specifications: { title: page.copy.specifications, rows: page.specifications },
    usageCare: {
      title: zh ? "食用与存储" : "Usage & Care",
      storage: {
        title: zh ? "保存方式" : "How to Store",
        body: zh ? "冰镇后饮用更佳，开封后请冷藏。" : "Best served chilled. Refrigerate after opening.",
      },
    },
    collections: page.purchaseTags?.length
      ? {
          title: zh ? "更多相关商品" : "Shop Related Collections",
          tags: page.purchaseTags.map(tag),
          showMoreLabel: zh ? "查看更多" : "View More",
          showLessLabel: zh ? "收起" : "View Less",
        }
      : undefined,
    legal: [createDisclaimerLegal(locale, page.copy.disclaimer)],
    viewMoreLabel: zh ? "查看更多" : "View More",
    viewLessLabel: zh ? "收起" : "View Less",
    closeLabel: (title) => (zh ? `关闭${title}` : `Close ${title}`),
  };
}
