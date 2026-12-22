import { expect, test } from "vitest";
import glossary from "../../../packages/design-system/copy/glossary.md?raw";
import writing from "../../../.agents/skills/ux-writing/workflows/writing.md?raw";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/fonts.css";
import "@yami/design-system/styles/base.css";

test("measure both US shipping lines at 240px with the actual YAMI font", async () => {
  const row = glossary.split("\n").find(line => line.startsWith("| English ") && line.includes("%{threshold}"));
  if (!row) throw new Error("Missing English shipping templates");
  const [, , rule, progress] = row.split("|").map(cell => cell.trim());
  // The narrow variant relies on a visible heading that already states shipping scope.
  const compact = [...writing.matchAll(/“([^”\n]*%\{(?:threshold|remaining)\}[^”\n]*)”/g)].map(match => match[1]);
  expect(compact).toHaveLength(2);
  const container = document.createElement("div");
  container.lang = "en";
  container.style.cssText = "width:240px;font-size:14px;line-height:20px;font-weight:400";
  document.body.append(container);
  try {
    const fonts = await document.fonts.load('400 14px "GT Walsheim"');
    expect(fonts.length).toBeGreaterThan(0);
    expect(getComputedStyle(container).fontFamily.split(",")[0]).toContain("GT Walsheim");
    const measure = (template: string, threshold: string, remaining: string, gap = progress) => {
      const lines = [
        template.replace("%{threshold}", threshold),
        gap.replace("%{remaining}", remaining),
      ];
      container.replaceChildren(...lines.map((text, i) => {
        const line = document.createElement("div");
        line.textContent = text;
        expect(text).not.toContain("%{");
        expect(text.match(/\$[\d,.]+/g)).toEqual(["$" + (i === 0 ? threshold : remaining)]);
        return line;
      }));
      expect(container.scrollWidth).toBeLessThanOrEqual(240);
      return container.offsetHeight;
    };
    expect(measure(rule, "48", "9")).toBe(40);
    // Keep the known wrapping example stable if the published wording changes.
    expect(measure("Spend $%{threshold} or more for free shipping", "1,248.00", "109.50")).toBeGreaterThan(40);
    expect(measure("Free shipping on $%{threshold}+ in eligible items", "1,248.00", "109.50")).toBeGreaterThan(40);
    expect(measure(compact[0], "1,248.00", "109.50")).toBe(40);
    expect(measure(compact[0], "48", "9", compact[1])).toBe(40);
    expect(measure(compact[0], "1,248.00", "109.50", compact[1])).toBe(40);
  } finally {
    container.remove();
  }
});
