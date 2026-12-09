import { useContext } from "react";
import { DocsContext } from "@storybook/addon-docs/blocks";
import { ComponentDocsTemplate, DocsExampleCard, type DocsLocale } from "./component-docs-template";
import { noteStyle, StoryFrame } from "./pdp-description-mobile-docs";

type Text = { zh: string; en: string };

const imports = 'import { PDPFactsPanel } from "./PDPDescription/shared";';

/** One docs section per variant; previews embed the real standalone story. */
const sections: { storySuffix: string; title: Text; description: Text; note: Text; code: string }[] = [
  {
    storySuffix: "us-nutrition",
    title: { zh: "US / Nutrition", en: "US / Nutrition" },
    description: { zh: "美国 FDA 营养成分表：份量、热量、每日参考值与维生素矿物质。", en: "US FDA Nutrition Facts: servings, calories, % Daily Value and vitamins & minerals." },
    note: { zh: "美国市场食品；数值以核准包装为准", en: "Food sold in the US; values follow the approved package" },
    code: `<PDPFactsPanel
  variant="us-nutrition"
  servingsPerContainer="About 3 servings per container"
  servingSize={{ value: "1 oz (30g)" }}
  calories={{ value: "120" }}
  nutrients={[
    { label: "Total Fat", amount: "3g", dailyValue: "4%", emphasize: true },
    { label: "Saturated Fat", amount: "0.5g", dailyValue: "3%", indent: 1 },
    // …
  ]}
  micronutrients={[{ label: "Vitamin D", amount: "0mcg", dailyValue: "0%" }, /* … */]}
  footnote="* The % Daily Value (DV) tells you how much a nutrient…"
/>`,
  },
  {
    storySuffix: "cn-nutrition",
    title: { zh: "CN / Nutrition", en: "CN / Nutrition" },
    description: { zh: "中国营养成分表：项目、每 100 克含量与 NRV%。", en: "China nutrition table: item, amount per 100 g and NRV%." },
    note: { zh: "中国市场食品；能量与核心营养素必须标注", en: "Food sold in China; energy and core nutrients are required" },
    code: `<PDPFactsPanel
  variant="cn-nutrition"
  subtitle="食用份量与营养数据以核准包装为准"
  rows={[
    { label: "能量", amount: "840kJ", nrv: "10%" },
    // …
  ]}
  footnote="儿童青少年应避免过量摄入盐油糖。"
/>`,
  },
  {
    storySuffix: "eu-nutrition",
    title: { zh: "EU / Nutrition", en: "EU / Nutrition" },
    description: { zh: "欧盟营养声明：每 100g 典型值。", en: "EU nutrition declaration: typical values per 100g." },
    note: { zh: "欧盟 / 英国市场食品；能量同时标注 kJ 与 kcal", en: "Food sold in the EU / UK; energy shows both kJ and kcal" },
    code: `<PDPFactsPanel
  variant="eu-nutrition"
  subtitle="Typical values"
  rows={[
    { label: "Energy", value: <>840kJ /<br />200kcal</> },
    { label: "Fat", value: "4.0g" },
    // …
  ]}
/>`,
  },
  {
    storySuffix: "us-supplement",
    title: { zh: "US / Supplement", en: "US / Supplement" },
    description: { zh: "美国膳食补充剂成分表：每份含量与 % DV。", en: "US Supplement Facts: amount per serving and % DV." },
    note: { zh: "保健品 / 膳食补充剂；未建立每日值的成分用 † 标注", en: "Dietary supplements; mark ingredients without a Daily Value with †" },
    code: `<PDPFactsPanel
  variant="us-supplement"
  servingSize="Serving Size 1 Capsule"
  servingsPerContainer="Servings Per Container 60"
  rows={[
    { label: "Vitamin C", amount: "90mg", dailyValue: "100%" },
    // …
  ]}
  footnote="† Daily Value not established."
/>`,
  },
  {
    storySuffix: "us-drug",
    title: { zh: "US / Drug", en: "US / Drug" },
    description: { zh: "美国非处方药 Drug Facts：活性成分、用途、警告与用法。", en: "US OTC Drug Facts: active ingredient, uses, warnings and directions." },
    note: { zh: "非处方药；Uses 之后使用粗分割线，内容按核准标签完整展示", en: "OTC drugs; thick rule after Uses, show the approved label in full" },
    code: `<PDPFactsPanel
  variant="us-drug"
  sections={[
    { title: "Active ingredient (in each gram)", body: ["Hydrocortisone 1%"] },
    { title: "Purpose", body: ["Anti-itch"] },
    { title: "Uses", body: ["For temporary relief of itching…"], thickRuleAfter: true },
    { title: "Warnings", body: ["For external use only.", /* … */] },
    // …
  ]}
/>`,
  },
  {
    storySuffix: "ca-nutrition",
    title: { zh: "CA / Nutrition", en: "CA / Nutrition" },
    description: { zh: "加拿大英法双语营养成分表：Nutrition Facts / Valeur nutritive。", en: "Canadian bilingual Nutrition Facts / Valeur nutritive." },
    note: { zh: "加拿大市场食品；英法双语并列，共享同一 % 每日值", en: "Food sold in Canada; English and French side by side, sharing one % Daily Value" },
    code: `<PDPFactsPanel
  variant="ca-nutrition"
  serving={["Per 1/3 cup (30 g)", "pour 1/3 tasse (30 g)"]}
  calories={{ value: "120" }}
  nutrients={[
    [
      { lines: [{ label: "Fat / Lipides", amount: "3 g", emphasize: true }], dailyValue: "4 %" },
      { lines: [{ label: "Saturated / saturés", amount: "0.5 g" }, { label: "+ Trans / trans", amount: "0 g" }], dailyValue: "3 %", indent: true },
    ],
    // …
  ]}
  micronutrients={[{ lines: [{ label: "Potassium", amount: "90 mg" }], dailyValue: "3 %" }, /* … */]}
  footnote={[/* EN line */, /* FR line */]}
/>`,
  },
  {
    storySuffix: "nutrition-fallback",
    title: { zh: "Nutrition / Fallback", en: "Nutrition / Fallback" },
    description: { zh: "通用营养表：无法匹配地区标准格式时使用。", en: "Generic nutrition table, used when no regional format applies." },
    note: { zh: "标签格式未知或数据不完整时使用；只展示已获取的数值", en: "Use when the label format is unknown or data is incomplete; show only the values available" },
    code: `<PDPFactsPanel
  variant="nutrition-fallback"
  serving="Per serving (44 g)"
  rows={[
    { label: "Calories", amount: "60" },
    { label: "Total Fat", amount: "0 g", reference: "0%" },
    // …
  ]}
/>`,
  },
];

export function PDPFactsPanelDocsPage({ locale }: { locale: DocsLocale }) {
  const context = useContext(DocsContext);
  const stories = context.componentStories();
  const zh = locale === "zh";
  const name = zh ? "PDP 标准化信息" : "PDP Facts Panel";
  const intro = zh
    ? "PDP 标准化信息表，PC 与 Mobile 通用，宽度随容器自适应。7 个变体：US / Nutrition、CN / Nutrition、EU / Nutrition、CA / Nutrition、Nutrition / Fallback、US / Supplement、US / Drug。"
    : "Standardized PDP facts panels shared by PC and Mobile; width follows the container. Seven variants: US / Nutrition, CN / Nutrition, EU / Nutrition, CA / Nutrition, Nutrition / Fallback, US / Supplement and US / Drug.";
  const codeFor = (code: string) => `${imports}\n\n${code}`;
  return (
    <ComponentDocsTemplate name={name} slug="pdpfactspanel" intro={intro} locale={locale}>
      <section>
        <h2 id="pdp-facts-variants">{zh ? "变体" : "Variants"}</h2>
        {sections.map((section) => {
          const storyId = stories.find((story) => story.id.endsWith(`--${section.storySuffix}`))?.id;
          return (
            <section key={section.storySuffix}>
              <h3 id={`pdp-facts-${section.storySuffix}`}>{section.title[locale]}</h3>
              <p>{section.description[locale]}</p>
              <DocsExampleCard name={section.storySuffix} locale={locale} code={codeFor(section.code)}>
                {storyId ? <StoryFrame storyId={storyId} locale={locale} title={section.title[locale]} width={518} /> : null}
              </DocsExampleCard>
              <p style={noteStyle}>{section.note[locale]}</p>
            </section>
          );
        })}
      </section>
    </ComponentDocsTemplate>
  );
}
