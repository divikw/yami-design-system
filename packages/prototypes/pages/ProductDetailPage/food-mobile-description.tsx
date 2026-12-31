import { CalendarIcon, GlobeIcon, NoAddedSugarIcon, NoArtificialFlavorsIcon } from "./components/PDPDescription/mobile/icons";
import type { PDPMobileDescriptionData } from "./components/PDPDescription/mobile/PDPMobileDescription.types";
import { createDisclaimerLegal } from "./disclaimer-legal";
import type { ProductDetailPageLocale } from "./fixtures";
import type { ProductDetailPageProps } from "./ProductDetailPage.types";

/**
 * Mobile "About This Item" for TSUJIRI Uji matcha powder, 40g.
 * Nutrition, ingredients, allergens and storage come from the US back label;
 * directions and notes are translated from the Japanese back label.
 */
export function createFoodMobileDescription(
  locale: ProductDetailPageLocale,
  page: Pick<ProductDetailPageProps, "bestBefore" | "highlights" | "specifications" | "copy">,
): PDPMobileDescriptionData {
  const zh = locale === "zh";
  const site = `https://www.yami.com/us/${locale}`;
  const tag = (en: string, cn: string) => ({
    label: zh ? cn : en,
    href: `${site}/search?q=${encodeURIComponent(zh ? cn : en)}`,
  });

  return {
    title: zh ? "商品详情" : "About This Item",
    keyInfo: {
      title: zh ? "关键信息" : "Key Info",
      items: [
        { icon: <CalendarIcon />, caption: zh ? "有效期至" : "Best before", value: page.bestBefore },
        { icon: <GlobeIcon />, caption: zh ? "品牌属地" : "Brand origin", value: zh ? "日本" : "Japan", showArrow: true },
        { icon: <NoAddedSugarIcon />, value: zh ? "无添加糖" : "No added sugar" },
        { icon: <NoArtificialFlavorsIcon />, value: zh ? "无人工香料" : "No artificial flavors" },
      ],
      attributes: [{ label: zh ? "口味" : "Flavor", value: zh ? "原味" : "Original Flavor" }],
    },
    highlights: { title: zh ? page.copy.productHighlights : "Product Highlights", items: page.highlights },
    labelInfo: {
      title: zh ? "标签信息" : "Label Info",
      allergens: {
        title: zh ? "过敏原" : "Allergens",
        body: zh ? "不含主要过敏原。" : "Contains no major allergens.",
      },
      nutrition: {
        title: zh ? "营养成分" : "Nutrition info",
        basis: zh ? "每份（1包，40克）" : "Per serving (1 package, 40g)",
        summary: [
          { value: "91", label: zh ? "热量" : "Calories" },
          { value: "26g", label: zh ? "碳水化合物" : "Total Carb." },
          { value: "26g", label: zh ? "膳食纤维" : "Fiber" },
          { value: "0g", label: zh ? "总糖" : "Sugars" },
          { value: "0mg", label: zh ? "钠" : "Sodium" },
        ],
        facts: {
          variant: "us-nutrition",
          servingsPerContainer: "1 serving per container",
          servingSize: { value: "1 Package (40g)" },
          calories: { value: "91" },
          nutrients: [
            { label: "Total Fat", amount: "0g", dailyValue: "0%", emphasize: true },
            { label: "Saturated Fat", amount: "0g", dailyValue: "0%", indent: 1 },
            { label: "Trans Fat", amount: "0g", indent: 1 },
            { label: "Cholesterol", amount: "0mg", dailyValue: "0%", emphasize: true },
            { label: "Sodium", amount: "0mg", dailyValue: "0%", emphasize: true },
            { label: "Total Carbohydrate", amount: "26g", dailyValue: "9%", emphasize: true },
            { label: "Dietary Fiber", amount: "26g", dailyValue: "93%", indent: 1 },
            { label: "Total Sugars", amount: "0g", indent: 1 },
            { label: "Includes 0g Added Sugars", dailyValue: "0%", indent: 2 },
            { label: "Protein", amount: "0g", emphasize: true },
          ],
          micronutrients: [
            { label: "Vitamin D", dailyValue: "0%" },
            { label: "Calcium", dailyValue: "0%" },
            { label: "Iron", dailyValue: "0%" },
            { label: "Potassium", dailyValue: "0%" },
          ],
          footnote: "* The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.",
        },
        note: zh
          ? "* 营养信息依据商品包装整理，包装及标签内容可能有所变动，请以实际商品标签为准。"
          : "* Nutrition information is based on the product packaging. Packaging and label details may vary. Please refer to the actual product label.",
        // The last gallery image is the Nutrition Facts label (see food-fixtures images).
        originalLabel: { label: zh ? "查看原始标签" : "View Original Label", imageId: "tsujiri-9" },
      },
      ingredients: {
        title: zh ? "配料" : "Ingredients",
        body: zh ? "抹茶（日本产）、膳食纤维。" : "Matcha, dietary fiber.",
      },
    },
    specifications: { title: page.copy.specifications, rows: page.specifications },
    usageCare: {
      title: zh ? "食用与存储" : "Usage & Care",
      directions: {
        title: zh ? "使用方法" : "Instructions",
        steps: [
          { description: zh ? "取 1 满茶匙（3 克）抹茶粉放入杯中。" : "Add 1 heaped teaspoon (3g) of matcha to a glass." },
          { description: zh ? "倒入冷水：浓郁口感约 140 毫升，清淡口感约 350 毫升。" : "Pour in cold water: about 140ml for a strong taste, or 350ml for a lighter one." },
          { description: zh ? "充分搅拌。粉末易溶不结块，无需刷打。" : "Stir well. The powder dissolves without clumping, so no whisking is needed." },
        ],
      },
      storage: {
        title: zh ? "保存方式" : "How to Store",
        body: zh
          ? "请存放于阴凉干燥处，避免高温潮湿。开封前也建议冷藏保存；开封后请封紧拉链袋并冷藏，尽早食用。"
          : "Store in a cool, dry place away from heat and humidity. Refrigeration is recommended even before opening. After opening, seal the zipper tightly, refrigerate, and use soon.",
      },
      notices: {
        title: zh ? "注意事项" : "Notes",
        items: zh
          ? ["抹茶在高温下容易变色、风味变淡。", "使用热水时请小心烫伤。", "浓淡可依个人口味调整。"]
          : ["High temperatures can change the color and flavor of matcha.", "Take care when using hot water.", "Adjust the strength to your taste."],
      },
    },
    collections: {
      title: zh ? "更多相关商品" : "Shop Related Collections",
      tags: [
        tag("Sugar Free", "无糖"),
        tag("Diet Drinks", "轻卡饮品"),
        tag("For Matcha Lovers", "抹茶爱好者"),
        tag("DIY Snow Skin Mooncakes", "自制冰皮月饼"),
        tag("Low-GI Beverages", "低GI饮品"),
        tag("Pure Bases", "纯粉原料"),
        tag("Sugar-Free Lite Drinks", "无糖轻饮"),
        tag("Caffeine", "含咖啡因"),
      ],
      showMoreLabel: zh ? "查看更多" : "View More",
      showLessLabel: zh ? "收起" : "View Less",
    },
    legal: [
      {
        // Wording follows the Yami source page Prop 65 drawer.
        id: "warning",
        label: zh ? "警告：加州 65 号提案" : "WARNING: California Proposition 65",
        title: zh ? "警告" : "WARNING",
        tone: "warning",
        body: (
          <p>
            {zh
              ? "本产品含有加利福尼亚州已知会导致癌症、出生缺陷或其他生殖危害的化学物质。更多信息请访问 "
              : "This product contains chemicals known to the State of California to cause cancer and birth defects or other reproductive harm. For more information go to "}
            <a href="https://www.P65Warnings.ca.gov" target="_blank" rel="noreferrer">www.P65Warnings.ca.gov</a>
            {zh ? "。" : "."}
          </p>
        ),
      },
      createDisclaimerLegal(locale, page.copy.disclaimer),
    ],
    viewMoreLabel: zh ? "查看更多" : "View More",
    viewLessLabel: zh ? "收起" : "View Less",
    closeLabel: (title) => (zh ? `关闭${title}` : `Close ${title}`),
  };
}
