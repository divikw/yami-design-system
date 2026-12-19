import { posix } from "node:path";
import { isDeepStrictEqual } from "node:util";

export const sites = {
  "yds-prototype": "apps/canvas",
  "yds-storybook": "apps/storybook",
  "yds-docsite": "apps/docsite",
};

// Follow pnpm workspace links and the exact dependency snapshots used by a site.
// A lockfile update in an unrelated app must not fan out to all three builds.
function dependencies(lock, root) {
  const workspaces = new Map();
  const snapshots = new Map();
  function visit(dir) {
    if (workspaces.has(dir)) return;
    const importer = lock.importers[dir];
    if (!importer) throw new Error(`Missing lockfile importer for ${dir}`);
    workspaces.set(dir, importer);
    for (const group of [importer.dependencies, importer.devDependencies, importer.optionalDependencies]) {
      for (const [name, { version }] of Object.entries(group ?? {})) {
        if (version.startsWith("link:")) visit(posix.join(dir, version.slice(5)));
        else resolve(name, version);
      }
    }
  }
  function resolve(name, version) {
    const key = `${name}@${version}`;
    if (snapshots.has(key)) return;
    const snapshot = lock.snapshots[key];
    snapshots.set(key, [snapshot, lock.packages[key.split("(")[0]]]);
    for (const [child, ref] of Object.entries({ ...snapshot?.dependencies, ...snapshot?.optionalDependencies })) {
      resolve(child, ref);
    }
  }
  visit(root);
  return { workspaces, snapshots };
}

export function affected(site, files, before, after) {
  if (files.some((file) => [".npmrc", "package.json", "pnpm-workspace.yaml", "tsconfig.base.json"].includes(file))) return true;
  const current = dependencies(after, sites[site]);
  if (files.includes("pnpm-lock.yaml") && !isDeepStrictEqual(dependencies(before, sites[site]), current)) return true;

  return files.some((file) => {
    if (![...current.workspaces.keys()].some((dir) => file.startsWith(dir + "/"))) return false;
    if (/\/(tests|__tests__|evals)\/|\.(test|spec)\.[^/]+$|\/(vitest|playwright)(\.[\w-]+)?\.config\./.test(file)) return false;
    if (/\/(AGENTS|CLAUDE|README|CHANGELOG|design-qa)\.md$/.test(file)) return false;
    if (file.includes(".stories.") && !file.startsWith("packages/prototypes/design/")) return site === "yds-storybook";
    return true;
  });
}
