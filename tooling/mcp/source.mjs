import { execFileSync } from "node:child_process";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

// Pin each session to one committed revision. Never expose arbitrary workspace files.
const git = (...args) => execFileSync("git", args, { cwd: process.argv[2] ?? process.cwd(), encoding: "utf8", maxBuffer: 8388608 });
const sourceCommit = git("rev-parse", process.argv[3] ?? "HEAD").trim();
const read = file => git("show", `${sourceCommit}:packages/design-system/${file}`);
const { components } = JSON.parse(read("generated/catalog.json"));
const policy = JSON.parse(read("distribution.json"));
const entries = new Set([...policy.entries, ...policy.previewEntries]);
const catalog = components.map(({ id, meta }) => ({
  name: id, category: meta.category, status: meta.status, packageEntry: entries.has(id),
}));
const guides = {
  design: "DESIGN.md", compact: "DESIGN.compact.md", skill: "SKILL.md",
  "product-copy": "content/product-copy.md", tokens: "generated/tokens.css",
};
const parts = { contract: "meta.json", usage: "usage.md", examples: "examples.tsx" };
const pagination = { startLine: z.number().int().positive().default(1), lines: z.number().int().min(1).max(150).default(60) };
function page(file, { startLine, lines }) {
  const rows = read(file).split("\n");
  if (startLine > rows.length) throw new Error("Line outside document");
  const end = startLine - 1 + lines;
  return { file, startLine, text: rows.slice(startLine - 1, end).join("\n"), nextLine: end < rows.length ? end + 1 : null };
}

// Keep delivery guidance separate from the text of the pinned checkout.
const serverTypography = "Use GT Walsheim for Latin text, digits and prices, including mixed strings. Figma uses Noto Sans SC for Simplified Chinese. Apple devices use PingFang SC and Android uses the system Chinese font. Web keeps GT Walsheim, PingFang SC, Microsoft YaHei, system-ui, sans-serif. Compare wrapping and clipping at matching widths.";
const server = new McpServer({ name: "yami-design-source", version: "1.1.0" }, {
  instructions: "Read-only YAMI repository reference. packageEntry describes the source distribution policy only. Verify installed imports with yami-design-system list_components. Check sourceCommit against your checkout. " + serverTypography,
});
function tool(name, description, shape, handler) {
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  server.registerTool(name, { description, inputSchema: z.object(shape).strict(), annotations }, async args => {
    const result = { sourceCommit, ...handler(args) };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
}

tool("list_source_components", "List all YAMI repository components by maturity and candidate package eligibility. Not an installed import list.", {},
  () => ({ components: catalog }));
tool("read_source_component", "Read a repository component contract, usage or source example. Follow nextLine for more.", {
  component: z.enum(catalog.map(c => c.name)), part: z.enum(Object.keys(parts)).default("contract"), ...pagination,
}, args => ({
  ...catalog.find(c => c.name === args.component),
  ...page(`components/${args.component}/${parts[args.part]}`, args),
}));
tool("read_source_guide", "Read YAMI design rules, tokens, Skill or current product copy. Follow nextLine for more.", {
  guide: z.enum(Object.keys(guides)), ...pagination,
}, args => ({ ...page(guides[args.guide], args), serverTypography }));

await serveStdio(() => server);
