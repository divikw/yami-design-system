import type { Meta, StoryObj } from "@storybook/react-vite";
import { PDPFactsPanel } from "./PDPFactsPanel";
import { factsPanelFixtures } from "./PDPFactsPanel.fixtures";

const meta = {
  title: "YAMI/Pages/Product Detail/Components/PDP Facts Panel",
  component: PDPFactsPanel,
  parameters: { layout: "padded" },
  decorators: [(Story) => <div style={{ width: 486, maxWidth: "100%" }}><Story /></div>],
} satisfies Meta<typeof PDPFactsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const USNutrition: Story = { name: "US / Nutrition", args: factsPanelFixtures.usNutrition };
export const CNNutrition: Story = { name: "CN / Nutrition", args: factsPanelFixtures.cnNutrition };
export const EUNutrition: Story = { name: "EU / Nutrition", args: factsPanelFixtures.euNutrition };
export const USSupplement: Story = { name: "US / Supplement", args: factsPanelFixtures.usSupplement };
export const USDrug: Story = { name: "US / Drug", args: factsPanelFixtures.usDrug };
export const CANutrition: Story = { name: "CA / Nutrition", args: factsPanelFixtures.caNutrition };
export const NutritionFallback: Story = { name: "Nutrition / Fallback", args: factsPanelFixtures.nutritionFallback };
