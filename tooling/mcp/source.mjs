import { searchComponents } from "./lookup.mjs";
import { execFileSync } from "node:child_process";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

// Pin each session to one committed revision. Never expose arbitrary workspace files.
const git = (...args) => execFileSync("git", args, { cwd: process.argv[2] ?? process.cwd(), encoding: "utf8", maxBuffer: 8388608 });
const sourceCommit = git("rev-parse", "--verify", "--end-of-options", `${process.argv[3] ?? "HEAD"}^{commit}`).trim();
const read = file => git("show", `${sourceCommit}:packages/design-system/${file}`);
const hasIndex = git("ls-tree", "--full-tree", "--name-only", sourceCommit, "packages/design-system/generated/components.json").trim();
const { components } = JSON.parse(read(hasIndex ? "generated/components.json" : "generated/catalog.json"));
const policy = JSON.parse(read("distribution.json"));
const entries = new Set([...policy.entries, ...policy.previewEntries]);
// Older revisions have no intent index. Keep their own contracts and names.
const inventory = hasIndex ? components : components.map(({ id, meta, source }) => ({
  name: id, category: meta.category, status: meta.status, exports: meta.exports,
  contract: source + "/meta.json", usage: source + "/usage.md",
}));
const catalog = inventory.map(({ name, category, status }) => ({ name, category, status, packageEntry: entries.has(name) }));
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

tool("list_source_components", "List all YAMI repository components by maturity and candidate package eligibility. Optional query searches this revision only.", {
  query: z.string().trim().min(1).max(120).optional(), limit: z.number().int().min(1).max(10).default(3),
}, ({ query, limit }) => {
  if (!query) return { components: catalog };
  const { component, ...details } = searchComponents(inventory, query, limit);
  return { components: component.map(item => ({ ...item, packageEntry: entries.has(item.name) })), ...details };
});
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
