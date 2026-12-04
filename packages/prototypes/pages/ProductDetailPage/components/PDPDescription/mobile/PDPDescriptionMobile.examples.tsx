import type { ReactNode } from "react";
import {
  PDPAttributeRow,
  PDPBulletList,
  PDPIconHighlight,
  PDPIconText,
  PDPKeyNumbers,
  PDPKeyValueTable,
  PDPKeyValueText,
  PDPMetricCard,
  PDPRichMedia,
  PDPSafetyNotice,
  PDPSectionTitle,
  PDPStep,
  PDPStepByStep,
  PDPTags,
  PDPTextBlock,
} from ".";

/** Shared demo data for the Mobile stories and the Docs page. */

type Text = { zh: string; en: string };

export interface PDPDescriptionVariant {
  /** State name shown above the preview when a component has several variants. */
  state?: Text;
  preview: ReactNode;
  code: string;
}

export interface PDPDescriptionExample {
  id: string;
  kind: "module" | "atom";
  title: Text;
  description: Text;
  /** Usage note shown under the docs example. */
  note: Text;
  variants: PDPDescriptionVariant[];
}

// Placeholder until the description SVG icons are added to ./assets/icons.
export const placeholderIcon = (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="16" cy="16" r="14.5" />
  </svg>
);

const richMediaImage = "https://cdn.yamibuy.net/item/755cfdfd19ac6e4680897f44ff6312dc_757x757.webp";

const kvRows = [
  ["Brand", "NONGSHIM"], ["Brand origin", "Korea"], ["Made in", "Korea"], ["Flavor", "With beef bone broth"],
  ["Net content", "520g / 510g"], ["Packaging", "Bag"], ["Pack size", "4 Packs"], ["Organic", "Not organic"],
].map(([label, value]) => ({ label, value }));

const iconItems = [
  { icon: placeholderIcon, caption: "Best before", value: "Sep 9, 2026" },
  { icon: placeholderIcon, caption: "Brand origin", value: "Korea", showArrow: true },
  { icon: placeholderIcon, value: "Caffeine free" },
  { icon: placeholderIcon, value: "No artificial flavours" },
  { icon: placeholderIcon, value: "Nut free" },
  { icon: placeholderIcon, value: "Sugar free" },
];

const keyNumbers = [
  { value: "3g", label: "Fat" }, { value: "60mg", label: "Sodium" }, { value: "2g", label: "Dietary Fiber" },
  { value: "6g", label: "Sugars" }, { value: "3g", label: "Protein" },
];

const steps = [
  { description: "In a pot, add 550ml of water and heat until boiling. Then, add the noodles and vegetable pack." },
  { description: "Add the seasoning packet and any personal favorite ingredients, and cook for 5 minutes." },
  { description: "After turning off the heat, add the special bone broth seasoning powder and stir well before serving." },
];

const gelatin = "Contains gelatin; not suitable for vegetarians. If you have allergies, check the complete ingredient and allergen list on the package.";
const choking = "Not suitable for children under 3 years. Chew thoroughly and keep out of reach of young children.";
const safety = {
  neutral: [
    { title: "Check before eating", body: gelatin },
    { title: "Keep out of reach of children", body: "Small pieces may present a choking hazard. Not suitable for children under 3 years." },
  ],
  caution: [{ title: "Check before eating", body: gelatin }, { title: "Choking hazard", body: choking }],
  warning: [
    { title: "Contains gelatin", body: "Not suitable for vegetarians. Check the package for allergen information before use." },
    { title: "Choking hazard", body: choking },
  ],
};

export const pdpDescriptionImports = 'import { PDPKeyValueTable, PDPAttributeRow /* … */ } from "./PDPDescription/mobile";';

export const pdpDescriptionExamples: PDPDescriptionExample[] = [
  {
    id: "section-title", note: { zh: "每个描述模块的标题；默认收起，点击展开查看内容", en: "Heading for each description module; collapsed by default, tap to expand" }, kind: "module",
    title: { zh: "标题", en: "Title" },
    description: { zh: "共用模块标题，点击切换展开 / 收起。", en: "Shared module title. Tap to expand or collapse." },
    variants: [
      { state: { zh: "收起态", en: "Collapsed" }, preview: <PDPSectionTitle title="Specifications" expanded={false} />, code: '<PDPSectionTitle title="Specifications" expanded={false} onToggle={toggle} />' },
      { state: { zh: "展开态", en: "Expanded" }, preview: <PDPSectionTitle title="Specifications" expanded />, code: '<PDPSectionTitle title="Specifications" expanded onToggle={toggle} />' },
    ],
  },
  {
    id: "key-value-table", note: { zh: "规格字段多；对齐便于扫读", en: "Many specification fields; aligned for easy scanning" }, kind: "module",
    title: { zh: "Key-Value Table", en: "Key-Value Table" },
    description: { zh: "客观属性，纵向增长的两列表格，由 Attribute row 组成。", en: "Objective attributes in a two-column table that grows vertically. Built from Attribute rows." },
    variants: [{ preview: <PDPKeyValueTable rows={kvRows} />, code: '<PDPKeyValueTable rows={[\n  { label: "Brand", value: "NONGSHIM" },\n  { label: "Brand origin", value: "Korea" },\n  // …\n]} />' }],
  },
  {
    id: "key-value-text", note: { zh: "Key Info 中除图标类以外的属性；名称和值写在同一行", en: "Key Info attributes without an icon; name and value on one line" }, kind: "module",
    title: { zh: "Key-Value Text", en: "Key-Value Text" },
    description: { zh: "单行键值对文本。", en: "A single key-value line of text." },
    variants: [{ preview: <PDPKeyValueText label="Package Quantity" value="1z" />, code: '<PDPKeyValueText label="Package Quantity" value="1z" />' }],
  },
  {
    id: "icon-text", note: { zh: "饮食、配方或特性信息；使用真实图标并配文字", en: "Diet, formula or feature info; use a real icon with text" }, kind: "module",
    title: { zh: "Icon + Text", en: "Icon + Text" },
    description: { zh: "两列 Icon Highlight，长英文完整换行，不挤压图标。", en: "Two columns of Icon Highlights. Long text wraps without squeezing the icon." },
    variants: [{ preview: <PDPIconText items={iconItems} />, code: '<PDPIconText items={[\n  { icon: calendarIcon, caption: "Best before", value: "Sep 9, 2026" },\n  { icon: originIcon, caption: "Brand origin", value: "Korea", showArrow: true },\n  { icon: caffeineIcon, value: "Caffeine free" },\n  // …\n]} />' }],
  },
  {
    id: "key-numbers", note: { zh: "仅用于 Label Info 的营养摘要，标明每份基准；不在 Key Info 中使用", en: "Only for nutrition summaries in Label Info, per serving; not used in Key Info" }, kind: "module",
    title: { zh: "Key Numbers", en: "Key Numbers" },
    description: { zh: "数值摘要，单位与数值不拆分，由 Metric Card 组成。", en: "Numeric summary; value and unit never split. Built from Metric Cards." },
    variants: [{ preview: <PDPKeyNumbers items={keyNumbers} />, code: '<PDPKeyNumbers items={[\n  { value: "3g", label: "Fat" },\n  { value: "60mg", label: "Sodium" },\n  // …\n]} />' }],
  },
  {
    id: "rich-media", note: { zh: "图片 + 标题 + 说明：用于品牌故事、体验和商品特点", en: "Image + title + description for brand stories, experience and product features" }, kind: "module",
    title: { zh: "Rich Media", en: "Rich Media" },
    description: { zh: "富媒体图文，完整段落不做省略，正文为 Text Block。", en: "Image with a Text Block; paragraphs are never truncated." },
    variants: [{ preview: <PDPRichMedia image={richMediaImage} title="Smooth happiness" body="Classic Cheng Kang soy milk with natural color and rich authentic aroma." />, code: '<PDPRichMedia\n  image={src}\n  title="Smooth happiness"\n  body="Classic Cheng Kang soy milk with natural color and rich authentic aroma."\n/>' }],
  },
  {
    id: "step-by-step", note: { zh: "按步骤说明开启、使用、食用或保存方法；只有一个步骤时不显示序号", en: "How to open, use, eat or store, step by step; no number when there is only one step" }, kind: "module",
    title: { zh: "Step-by-Step", en: "Step-by-Step" },
    description: { zh: "烹饪 / 护肤 / 安装步骤，由 Step 组成。", en: "Cooking, skincare or setup instructions. Built from Steps." },
    variants: [{ preview: <PDPStepByStep title="Instructions" steps={steps} />, code: '<PDPStepByStep title="Instructions" steps={[\n  { description: "In a pot, add 550ml of water…" },\n  // …\n]} />' }],
  },
  {
    id: "safety-notice", note: { zh: "默认使用 Text Block；仅在有特殊要求时使用，如法规要求醒目展示", en: "Use Text Block by default; only use this when required, e.g. regulations require prominent display" }, kind: "module",
    title: { zh: "Safety Notice", en: "Safety Notice" },
    description: { zh: "安全提示，信息保持展开，由 Text Block 组成。", en: "Safety information, always expanded. Built from Text Blocks." },
    variants: (["neutral", "caution", "warning"] as const).map((variant) => ({
      state: { neutral: { zh: "中性 Neutral", en: "Neutral" }, caution: { zh: "注意 Caution", en: "Caution" }, warning: { zh: "警告 Warning", en: "Warning" } }[variant],
      preview: <PDPSafetyNotice variant={variant} items={safety[variant]} />,
      code: `<PDPSafetyNotice variant="${variant}" items={[\n  { title: "${safety[variant][0].title}", body: "…" },\n  { title: "${safety[variant][1].title}", body: "…" },\n]} />`,
    })),
  },
  {
    id: "tags", note: { zh: "用于指定的多值字段，不可点击；规格里需要突出多个值时也可以用，比如适用肤质", en: "For specified multi-value fields, not clickable; also for highlighting several spec values, e.g. skin type" }, kind: "module",
    title: { zh: "Tags", en: "Tags" },
    description: { zh: "标签组，自动换行。", en: "Tag group that wraps." },
    variants: [{ preview: <PDPTags tags={["Dry Skin", "Hydrating", "Vegan", "Sensitive Skin", "Fragrance Free"]} />, code: '<PDPTags tags={["Dry Skin", "Hydrating", "Vegan", "Sensitive Skin", "Fragrance Free"]} />' }],
  },
  {
    id: "attribute-row", note: { zh: "Key-Value Table 的单行", en: "A single row of Key-Value Table" }, kind: "atom",
    title: { zh: "Attribute row", en: "Attribute row" },
    description: { zh: "属性行：Label / Value 独立编辑，双方均可换行。", en: "Label and value are edited separately and both can wrap." },
    variants: [{ preview: <PDPAttributeRow label="Brand" value="FUJIYA" />, code: '<PDPAttributeRow label="Brand" value="FUJIYA" />' }],
  },
  {
    id: "text-block", note: { zh: "完整成分、描述、说明", en: "Full ingredients, descriptions and instructions" }, kind: "atom",
    title: { zh: "Text Block", en: "Text Block" },
    description: { zh: "文本段落：标题与正文属性。", en: "Paragraph with title and body." },
    variants: [{ preview: <PDPTextBlock title="Contains gelatin" body="Not suitable for vegetarians. Check the package for allergen information before use." />, code: '<PDPTextBlock title="Contains gelatin" body="Not suitable for vegetarians…" />' }],
  },
  {
    id: "bullet-list", note: { zh: "用于指定的短句列表字段，比如卖点、功效列表", en: "For specified short-phrase list fields, e.g. selling points or benefits" }, kind: "atom",
    title: { zh: "Bullet List", en: "Bullet List" },
    description: { zh: "项目符号列表：按需增删。", en: "Bulleted list; add or remove items as needed." },
    variants: [{ preview: <PDPBulletList items={["Based upon Nongshim's Shin Ramyun Original with an addition of premium beef bone broth."]} />, code: '<PDPBulletList items={["Based upon Nongshim\'s Shin Ramyun Original…"]} />' }],
  },
  {
    id: "icon-highlight", note: { zh: "Icon + Text 的单项；可点击时显示箭头", en: "A single item of Icon + Text; shows an arrow when tappable" }, kind: "atom",
    title: { zh: "Icon Highlight", en: "Icon Highlight" },
    description: { zh: "图标亮点：可带说明文字和箭头。", en: "Icon highlight with optional caption and arrow." },
    variants: [
      { state: { zh: "带说明 + 箭头", en: "Caption + arrow" }, preview: <PDPIconHighlight icon={placeholderIcon} caption="Gluten free" value="Gluten free" showArrow />, code: '<PDPIconHighlight icon={glutenIcon} caption="Gluten free" value="Gluten free" showArrow />' },
      { state: { zh: "仅文字", en: "Text only" }, preview: <PDPIconHighlight icon={placeholderIcon} value="Gluten free" />, code: '<PDPIconHighlight icon={glutenIcon} value="Gluten free" />' },
    ],
  },
  {
    id: "metric-card", note: { zh: "Key Numbers 的单项，也可单独展示一个数值", en: "A single item of Key Numbers, or one standalone value" }, kind: "atom",
    title: { zh: "Metric Card", en: "Metric Card" },
    description: { zh: "数值卡：解释文本自动增高。", en: "Metric card; the label grows in height as needed." },
    variants: [{ preview: <PDPMetricCard value="90mg" label="Energy per serving" />, code: '<PDPMetricCard value="90mg" label="Energy per serving" />' }],
  },
  {
    id: "step", note: { zh: "Step-by-Step 的单项", en: "A single item of Step-by-Step" }, kind: "atom",
    title: { zh: "Step", en: "Step" },
    description: { zh: "步骤条目：序号、标题、说明独立；按需增删。", en: "Step with separate index, title and description." },
    variants: [{ preview: <ol style={{ margin: 0, padding: 0, listStyle: "none" }}><PDPStep index={1} description="Tear along the notch and open carefully." /></ol>, code: '<ol>\n  <PDPStep index={1} description="Tear along the notch and open carefully." />\n</ol>' }],
  },
];

const stateLabelStyle = {
  margin: "0 0 var(--space-100)",
  color: "var(--text-secondary)",
  fontFamily: "var(--font-family-ios)",
  fontSize: "var(--font-size-caption-sm)",
  lineHeight: "var(--line-height-caption-sm)",
} as const;

/** Renders an example's variants; state names are shown when there are several. */
export function PDPDescriptionVariants({ example, locale = "en" }: { example: PDPDescriptionExample; locale?: "zh" | "en" }) {
  const labelled = example.variants.length > 1;
  return (
    <div style={{ display: "grid", gap: "var(--space-300)" }}>
      {example.variants.map((variant, i) => (
        <div key={i}>
          {labelled && variant.state ? <div style={stateLabelStyle}>{variant.state[locale]}</div> : null}
          {variant.preview}
        </div>
      ))}
    </div>
  );
}
