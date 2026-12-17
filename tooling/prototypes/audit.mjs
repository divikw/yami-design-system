import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";

export async function scanAccessibility(page, selector, stage) {
  const { passes, violations, incomplete } = await new AxeBuilder({ page }).include(selector).analyze();
  const blocking = violations.filter(v => v.impact === "critical" || v.impact === "serious");
  if (blocking.length) throw new Error("Accessibility (" + stage + "): " +
    blocking.map(v => v.id + " " + v.nodes[0].target.join(" ") + " " + v.help).join("\n"));
  if (!passes.length) throw new Error("No accessibility checks executed");
  const summarize = v => ({ rule: v.id, count: v.nodes.length, target: v.nodes[0].target.join(" ") });
  return { passes: passes.length, warnings: violations.map(summarize), manual: incomplete.map(summarize) };
}

// Compare the common visible portion of both prototypes, excluding each host's toolbar.
export async function compareViews(canvas, offline) {
  const width = Math.min(canvas.bounds.width, offline.bounds.width);
  const height = Math.min(canvas.bounds.height, offline.bounds.height);
  if (width < 1 || height < 1) throw new Error("Prototype outside the viewport");
  // A broken url() can turn a small icon into a solid square below the pixel threshold.
  if (offline.inlineMasks < canvas.inlineMasks)
    throw new Error(`Lost inline image masks: Canvas ${canvas.inlineMasks}, offline ${offline.inlineMasks}`);
  const [a, b] = await Promise.all([canvas, offline].map(({ image, bounds }) =>
    sharp(image).extract({ ...bounds, width, height }).removeAlpha().toColourspace("srgb").raw().toBuffer()));
  let different = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 32)
      different++;
  }
  // Small rasterization differences are expected. A reviewer decides whether a larger drift is intentional.
  const review = different > width * height * 0.02 || canvas.bounds.width !== offline.bounds.width;
  if (review) console.warn("Review visual differences:", { width, height, different });
  return { width, height, different, review };
}

export async function captureView(page, root, screenshot) {
  const { bounds, inlineMasks } = await root.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const top = Math.max(0, Math.round(rect.top));
    const left = Math.max(0, Math.round(rect.left));
    const bounds = { top, left, width: Math.min(innerWidth, Math.round(rect.right)) - left,
      height: Math.min(innerHeight, Math.round(rect.bottom)) - top };
    const inlineMasks = [...element.querySelectorAll("[style]")].filter(el =>
      el.style.maskImage?.includes("url(") && el.getClientRects().length && getComputedStyle(el).maskImage !== "none").length;
    return { bounds, inlineMasks };
  });
  const image = await page.screenshot({ path: screenshot, animations: "disabled", scale: "css" });
  return { bounds, image, inlineMasks };
}
