import type { HTMLAttributes, ReactNode } from "react";

type BaseProps = Omit<HTMLAttributes<HTMLElement>, "title">;

/** US Nutrition Facts row. `indent` 0–2 matches the label's nesting level. */
export interface PDPUSNutritionRow {
  label: ReactNode;
  amount?: ReactNode;
  dailyValue?: ReactNode;
  /** Bold nutrient name (Total Fat, Sodium …). */
  emphasize?: boolean;
  indent?: 0 | 1 | 2;
}

export interface PDPUSNutritionPanel {
  variant: "us-nutrition";
  title?: ReactNode;
  servingsPerContainer: ReactNode;
  servingSize: { label?: ReactNode; value: ReactNode };
  amountPerServingLabel?: ReactNode;
  calories: { label?: ReactNode; value: ReactNode };
  dailyValueLabel?: ReactNode;
  nutrients: readonly PDPUSNutritionRow[];
  /** Vitamins and minerals below the thick bar. */
  micronutrients: readonly PDPUSNutritionRow[];
  footnote?: ReactNode;
}

export interface PDPCNNutritionPanel {
  variant: "cn-nutrition";
  title?: ReactNode;
  subtitle?: ReactNode;
  columns?: readonly [ReactNode, ReactNode, ReactNode];
  rows: readonly { label: ReactNode; amount: ReactNode; nrv: ReactNode }[];
  footnote?: ReactNode;
}

export interface PDPEUNutritionPanel {
  variant: "eu-nutrition";
  title?: ReactNode;
  subtitle?: ReactNode;
  column?: ReactNode;
  rows: readonly { label: ReactNode; value: ReactNode }[];
  footnote?: ReactNode;
}

export interface PDPUSSupplementPanel {
  variant: "us-supplement";
  title?: ReactNode;
  servingSize: ReactNode;
  servingsPerContainer: ReactNode;
  columns?: readonly [ReactNode, ReactNode];
  rows: readonly { label: ReactNode; amount: ReactNode; dailyValue: ReactNode }[];
  footnote?: ReactNode;
}

export interface PDPUSDrugSection {
  title: ReactNode;
  /** One entry per paragraph. */
  body: readonly ReactNode[];
  /** Thick rule after the section (after Uses on the standard label). */
  thickRuleAfter?: boolean;
}

export interface PDPUSDrugPanel {
  variant: "us-drug";
  title?: ReactNode;
  sections: readonly PDPUSDrugSection[];
}

export type PDPFactsPanelData =
  | PDPUSNutritionPanel
  | PDPCNNutritionPanel
  | PDPEUNutritionPanel
  | PDPUSSupplementPanel
  | PDPUSDrugPanel;

export type PDPFactsPanelVariant = PDPFactsPanelData["variant"];

export type PDPFactsPanelProps = BaseProps & PDPFactsPanelData;
