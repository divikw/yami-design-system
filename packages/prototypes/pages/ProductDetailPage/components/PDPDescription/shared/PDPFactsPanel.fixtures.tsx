import type { PDPFactsPanelData } from "./PDPFactsPanel.types";

/** Sample data for the five facts panel variants. */
export const factsPanelFixtures = {
  usNutrition: {
    variant: "us-nutrition",
    servingsPerContainer: "About 3 servings per container",
    servingSize: { value: "1 oz (30g)" },
    calories: { value: "120" },
    nutrients: [
      { label: "Total Fat", amount: "3g", dailyValue: "4%", emphasize: true },
      { label: "Saturated Fat", amount: "0.5g", dailyValue: "3%", indent: 1 },
      { label: "Trans Fat", amount: "0g", indent: 1 },
      { label: "Cholesterol", amount: "0mg", dailyValue: "0%", emphasize: true },
      { label: "Sodium", amount: "60mg", dailyValue: "3%", emphasize: true },
      { label: "Total Carbohydrate", amount: "20g", dailyValue: "7%", emphasize: true },
      { label: "Dietary Fiber", amount: "2g", dailyValue: "7%", indent: 1 },
      { label: "Total Sugars", amount: "6g", indent: 1 },
      { label: "Includes 5g Added Sugars", dailyValue: "10%", indent: 2 },
      { label: "Protein", amount: "3g", emphasize: true },
    ],
    micronutrients: [
      { label: "Vitamin D", amount: "0mcg", dailyValue: "0%" },
      { label: "Calcium", amount: "20mg", dailyValue: "2%" },
      { label: "Iron", amount: "1mg", dailyValue: "6%" },
      { label: "Potassium", amount: "90mg", dailyValue: "2%" },
    ],
    footnote: "* The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.",
  },
  cnNutrition: {
    variant: "cn-nutrition",
    subtitle: "食用份量与营养数据以核准包装为准",
    rows: [
      { label: "能量", amount: "840kJ", nrv: "10%" },
      { label: "蛋白质", amount: "6.0g", nrv: "10%" },
      { label: "脂肪", amount: "4.0g", nrv: "7%" },
      { label: "饱和脂肪", amount: "1.0g", nrv: "5%" },
      { label: "碳水化合物", amount: "34.0g", nrv: "11%" },
      { label: "糖", amount: "12.0g", nrv: "—" },
      { label: "钠", amount: "120mg", nrv: "6%" },
    ],
    footnote: "儿童青少年应避免过量摄入盐油糖。",
  },
  euNutrition: {
    variant: "eu-nutrition",
    subtitle: "Typical values",
    rows: [
      { label: "Energy", value: <>840kJ /<br />200kcal</> },
      { label: "Fat", value: "4.0g" },
      { label: "of which saturates", value: "1.0g" },
      { label: "Carbohydrate", value: "34.0g" },
      { label: "of which sugars", value: "12.0g" },
      { label: "Protein", value: "6.0g" },
      { label: "Salt", value: "0.30g" },
    ],
  },
  usSupplement: {
    variant: "us-supplement",
    servingSize: "Serving Size 1 Capsule",
    servingsPerContainer: "Servings Per Container 60",
    rows: [
      { label: "Vitamin C", amount: "90mg", dailyValue: "100%" },
      { label: "Zinc", amount: "11mg", dailyValue: "100%" },
      { label: "Botanical blend", amount: "100mg", dailyValue: "†" },
    ],
    footnote: "† Daily Value not established.",
  },
  usDrug: {
    variant: "us-drug",
    sections: [
      { title: "Active ingredient (in each gram)", body: ["Hydrocortisone 1%"] },
      { title: "Purpose", body: ["Anti-itch"] },
      { title: "Uses", body: ["For temporary relief of itching associated with minor skin irritation."], thickRuleAfter: true },
      {
        title: "Warnings",
        body: [
          "For external use only.",
          "Do not use in the eyes or for diaper rash.",
          "Ask a doctor before use if you are using another hydrocortisone product.",
          "Stop use and ask a doctor if symptoms worsen or last more than 7 days.",
          "Keep out of reach of children. If swallowed, get medical help right away.",
        ],
      },
      { title: "Directions", body: ["Adults and children 2 years and older: apply to affected area not more than 3 to 4 times daily.", "Children under 2 years: ask a doctor."] },
      { title: "Other information", body: ["Store at controlled room temperature."] },
      { title: "Inactive ingredients", body: ["Insert the complete, approved list."] },
      { title: "Questions?", body: ["Insert the manufacturer’s contact details."] },
    ],
  },
  caNutrition: {
    variant: "ca-nutrition",
    serving: ["Per 1/3 cup (30 g)", "pour 1/3 tasse (30 g)"],
    calories: { value: "120" },
    nutrients: [
      [
        { lines: [{ label: "Fat / Lipides", amount: "3 g", emphasize: true }], dailyValue: "4 %" },
        { lines: [{ label: "Saturated / saturés", amount: "0.5 g" }, { label: "+ Trans / trans", amount: "0 g" }], dailyValue: "3 %", indent: true },
      ],
      [
        { lines: [{ label: "Carbohydrate / Glucides", amount: "20 g", emphasize: true }] },
        { lines: [{ label: "Fibre / Fibres", amount: "2 g" }], dailyValue: "7 %", indent: true },
        { lines: [{ label: "Sugars / Sucres", amount: "6 g" }], dailyValue: "6 %", indent: true },
      ],
      [{ lines: [{ label: "Protein / Protéines", amount: "3 g", emphasize: true }] }],
      [{ lines: [{ label: "Cholesterol / Cholestérol", amount: "0 mg", emphasize: true }] }],
      [{ lines: [{ label: "Sodium", amount: "60 mg", emphasize: true }], dailyValue: "3 %" }],
    ],
    micronutrients: [
      { lines: [{ label: "Potassium", amount: "90 mg" }], dailyValue: "3 %" },
      { lines: [{ label: "Calcium", amount: "20 mg" }], dailyValue: "2 %" },
      { lines: [{ label: "Iron / Fer", amount: "1 mg" }], dailyValue: "6 %" },
    ],
    footnote: [
      <>* 5 % or less is <strong>a little,</strong> 15 % or more is <strong>a lot</strong></>,
      <>* 5 % ou moins c’est <strong>peu,</strong> 15 % ou plus c’est <strong>beaucoup</strong></>,
    ],
  },
  nutritionFallback: {
    variant: "nutrition-fallback",
    serving: "Per serving (44 g)",
    rows: [
      { label: "Calories", amount: "60" },
      { label: "Total Fat", amount: "0 g", reference: "0%" },
      { label: "Sodium", amount: "0 mg", reference: "0%" },
      { label: "Total Carbohydrate", amount: "15 g", reference: "5%" },
      { label: "Total Sugars", amount: "15 g" },
      { label: "Added Sugars", amount: "15 g", reference: "30%" },
      { label: "Protein", amount: "0 g" },
    ],
  },
} satisfies Record<string, PDPFactsPanelData>;
