import { expect, it } from "vitest";
import { validateDesign } from "../principles";
import { findJsxElements } from "../principles/validators/_shared";

const buttons = '<Button variant="emphasis"/><ButtonLink variant="emphasis" href="/shop"/>';
const sizes = ["caption-sm", "body-md", "heading-md", "heading-xl", "heading-2xl"]
  .map(size => `var(--font-size-${size})`).join(" ");

it.each(["packages/prototypes/design/Shop.stories.tsx", "C:\\work\\packages\\prototypes\\design\\ab\\Shop.stories.tsx"])(
  "checks page rules inside %s", filename => {
    const result = validateDesign(buttons + sizes, { filename });
    expect(result.violations.map(v => v.ruleId)).toEqual(expect.arrayContaining(["emphasis-limit", "type-hierarchy"]));
  },
);

it("keeps component showcase variants exempt from page limits", () => {
  const result = validateDesign(buttons + sizes, { filename: "packages/design-system/components/Button/Button.stories.tsx" });
  expect(result.violations.map(v => v.ruleId)).not.toContain("emphasis-limit");
  expect(result.violations.map(v => v.ruleId)).not.toContain("type-hierarchy");
});

it("counts literal emphasis variants after inline arrow handlers and inside JSX expressions", () => {
  const code = '<Button onClick={() => save()} variant="emphasis"/><Button variant={"emphasis"}/>';
  expect(findJsxElements(code, /Button/)[0]?.propsRaw).toBe(' onClick={() => save()} variant="emphasis"');
  const result = validateDesign(code, { filename: "packages/prototypes/design/Shop.stories.tsx" });
  expect(result.violations.map(v => v.ruleId)).toContain("emphasis-limit");
});
