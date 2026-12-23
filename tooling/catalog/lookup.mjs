import { readFile } from "node:fs/promises";
import { searchComponents } from "../mcp/lookup.mjs";
import { loadSnapshot } from "../mcp/snapshot.mjs";
import path from "node:path";

const [query, count = "3", directory, expectedVersion] = process.argv.slice(2);
if (!query?.trim() || !/^([1-9]|10)$/.test(count)) throw new Error("Expected query and limit (1-10)");
if (directory) {
  const { identity, index } = await loadSnapshot({
    manifestFile: path.join(directory, "candidate-manifest.json"),
    indexFile: path.join(directory, "knowledge/yami-design-system/index.json"),
    expectedVersion,
  });
  console.log(JSON.stringify({ snapshot: identity, ...searchComponents(index.components, query, Number(count)) }));
} else {
  const { components } = JSON.parse(await readFile(new URL("../../packages/design-system/generated/components.json", import.meta.url)));
  console.log(JSON.stringify({ scope: "workspace", ...searchComponents(components, query, Number(count)) }));
}
