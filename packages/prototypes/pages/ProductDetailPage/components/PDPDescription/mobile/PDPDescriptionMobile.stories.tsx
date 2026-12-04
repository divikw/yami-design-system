import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { PDPSectionTitle } from ".";
import { pdpDescriptionExamples, PDPDescriptionVariants, type PDPDescriptionExample } from "./PDPDescriptionMobile.examples";

// The docs page embeds each story in an iframe that sizes to the content.
const inDocsFrame = () => typeof window !== "undefined" && window.frameElement?.hasAttribute("data-pdp-docs-frame") === true;

const meta = {
  title: "YAMI/Pages/Product Detail/Components/PDP Description Mobile",
  // Mobile-only components: lock the canvas to the 375 × 812 mobile viewport.
  globals: { viewport: { value: "yamiMobile", isRotated: false } },
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => (
    <div style={{ minHeight: inDocsFrame() ? undefined : "100vh", boxSizing: "border-box", padding: "var(--space-250)", background: "var(--surface-primary)" }}>
      <Story />
    </div>
  )],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function story(id: string, name?: string): Story {
  const example = pdpDescriptionExamples.find((entry) => entry.id === id) as PDPDescriptionExample;
  return {
    name: name ?? (example.kind === "atom" ? `Atom / ${example.title.en}` : example.title.en),
    render: (_args, { globals }) => <PDPDescriptionVariants example={example} locale={globals.locale === "zh" ? "zh" : "en"} />,
  };
}

export const SectionTitle: Story = story("section-title");
export const SectionTitleInteractive: Story = {
  name: "Title / Interactive",
  render: function Render() {
    const [expanded, setExpanded] = useState(false);
    return <PDPSectionTitle title="Specifications" expanded={expanded} onToggle={() => setExpanded((v) => !v)} />;
  },
};
export const KeyValueTable: Story = story("key-value-table");
export const KeyValueText: Story = story("key-value-text");
export const IconText: Story = story("icon-text");
export const KeyNumbers: Story = story("key-numbers");
export const RichMedia: Story = story("rich-media");
export const StepByStep: Story = story("step-by-step");
export const SafetyNotice: Story = story("safety-notice");
export const Tags: Story = story("tags");

export const AtomAttributeRow: Story = story("attribute-row");
export const AtomTextBlock: Story = story("text-block");
export const AtomBulletList: Story = story("bullet-list");
export const AtomIconHighlight: Story = story("icon-highlight");
export const AtomMetricCard: Story = story("metric-card");
export const AtomStep: Story = story("step");
