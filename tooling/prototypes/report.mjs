import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { compareDirections } from "./shopping-review.mjs";
import { matchers, previewViewports } from "./verify-preview.mjs";

const text = z.string().min(1);
const hashes = z.record(text, z.string().regex(/^[a-f0-9]{64}$/));
const findings = z.array(z.strictObject({ rule: text, count: z.int().positive(), target: text }));
const scan = z.strictObject({ passes: z.int().positive(), warnings: findings, manual: findings });
const visual = z.strictObject({
  width: z.int().positive(), height: z.int().positive(), different: z.int().nonnegative(), review: z.boolean(),
}).refine(v => v.different <= v.width * v.height);
const count = z.int().nonnegative();
const shopping = z.strictObject({
  products: z.array(text.nullable()), prices: z.array(text.nullable()), duplicates: z.array(text),
  headings: count, sections: count, tabs: count, firstRowCount: count,
  firstRowCategories: z.array(text), priceSpread: count.nullable(), ready: count.nullable(),
  bundles: z.strictObject({ total: z.int().positive(), ready: count }).refine(b => b.ready <= b.total).nullable(),
  warnings: z.array(text),
}).refine(s => s.prices.length === s.products.length && (s.ready === null || s.ready <= s.products.length) &&
  (s.products.length ? s.firstRowCount > 0 && s.firstRowCount <= s.products.length : s.firstRowCount === 0 && s.bundles !== null));
const host = z.strictObject({
  shopping: shopping.nullable(),
  accessibility: z.strictObject({ initial: scan, final: scan.optional() }),
  screenshot: text,
  fonts: z.record(text, z.array(text).min(1)),
  outcomes: z.array(z.strictObject({
    name: text, matcher: z.enum(matchers), expected: z.union([text, z.int().nonnegative()]),
  })),
});
const schema = z.strictObject({
  schema: z.literal(4), status: z.literal("passed"), run: z.uuid(), id: text, story: text, commit: text,
  started: z.iso.datetime(), finished: z.iso.datetime(), inputs: hashes, tools: hashes, outputs: hashes,
  staticChecks: z.strictObject({
    sources: z.array(text).min(1), warnings: z.array(z.strictObject({ filename: text, rule: text, message: text })),
  }),
  components: z.strictObject({
    source: z.union([
      z.strictObject({ provider: z.literal("yami-design-source"), method: z.literal("list_source_components"), commit: text }),
      z.strictObject({ provider: z.literal("packages/design-system/generated/catalog.json"), fallback: text, commit: text }),
    ]),
    used: z.array(z.strictObject({ id: text, status: text, imports: z.array(text).min(1) })),
  }),
  interaction: z.strictObject({ file: text, outcomes: z.array(text).min(1) }).nullable(),
  directions: z.array(z.strictObject({ page: text, width: z.int(), variants: z.tuple([text, text]),
    sameProducts: z.boolean().nullable(), samePrices: z.boolean().nullable(), similar: z.boolean() })),
  targets: z.array(z.strictObject({ query: text, mobile: z.boolean() })).min(1),
  checks: z.array(z.strictObject({ query: text, width: z.int(), height: z.int(), visual, canvas: host, offline: host })).min(1),
});

export function validateReport(report, story, id, commit) {
  const fail = reason => { throw new Error("No successful current QA for " + id + ". Rebuild preview. " + reason); };
  const parsed = schema.safeParse(report);
  if (!parsed.success) fail(parsed.error.issues[0].path.join("."));
  const { inputs, tools, outputs, checks, targets, interaction } = report;
  const src = "packages/prototypes/design/" + story;
  const qa = src.replace(/\.stories\.tsx?$/, ".qa.mjs");
  if (report.id !== id || report.story !== story || report.commit !== commit ||
      report.components.source.commit !== commit || !inputs[src] || !inputs["pnpm-lock.yaml"] ||
      !tools["tooling/prototypes/preview.mjs"] || !tools["tooling/prototypes/audit.mjs"] || !report.staticChecks.sources.includes(src) ||
      report.staticChecks.sources.some(file => !inputs[file]) ||
      (interaction ? interaction.file !== qa || !inputs[qa] : Boolean(inputs[qa]))) fail("Source mismatch");
  if (new Set(targets.map(t => t.query)).size !== targets.length)
    fail("Incomplete target coverage");
  if (!tools["tooling/prototypes/shopping-review.mjs"] || !isDeepStrictEqual(report.directions, compareDirections(checks)))
    fail("Incomplete shopping review");
  const names = [...(interaction?.outcomes ?? [])].sort();
  if (new Set(names).size !== names.length) fail("Repeated outcome");
  const files = [id + ".html", id + "-source.zip"];
  let index = 0;
  for (const [i, target] of targets.entries()) {
    for (const [width, height] of previewViewports(target.mobile)) {
      const check = checks[index++];
      if (check?.query !== target.query || check.width !== width || check.height !== height) fail("Wrong target or viewport");
      for (const key of ["canvas", "offline"]) {
        const evidence = check[key];
        if (Boolean(interaction) !== Boolean(evidence.accessibility.final)) fail("Missing interaction scan");
        if (evidence.screenshot !== i + "-" + key + "-" + width + ".png") fail("Wrong screenshot");
        if (!isDeepStrictEqual(evidence.outcomes.map(o => o.name).sort(), names)) fail("Missing outcome");
        files.push("review/" + evidence.screenshot);
      }
      if (!isDeepStrictEqual(check.canvas.shopping?.products, check.offline.shopping?.products) ||
          !isDeepStrictEqual(check.canvas.shopping?.prices, check.offline.shopping?.prices))
        fail("Product mismatch");
      if (!isDeepStrictEqual(check.canvas.fonts, check.offline.fonts) ||
          !isDeepStrictEqual(check.canvas.outcomes, check.offline.outcomes)) fail("Host mismatch");
    }
  }
  if (index !== checks.length) fail("Unexpected viewport");
  if (!isDeepStrictEqual(Object.keys(outputs).sort(), files.sort())) fail("Incomplete artifacts");
}
