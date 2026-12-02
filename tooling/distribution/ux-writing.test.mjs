import assert from "node:assert/strict";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "../..");
const design = path.join(root, "packages/design-system");
const skill = path.join(root, ".agents/skills/ux-writing");
const references = path.join(skill, "references");
const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));
const library = json(path.join(design, "copy/copy-library.meta.json"));

test("the installable skill contains current guides and catalogs and resolves its local links", () => {
  const guides = json(path.join(design, "content/content.meta.json")).files;
  const catalogs = readdirSync(path.join(design, "copy/ui")).filter((name) => name.endsWith(".i18n.json"));
  const expected = [
    ...guides.map(({ path: name }) => path.join("content", name)),
    path.join("copy", library.glossary),
    ...catalogs.map((name) => path.join("copy/ui", name)),
  ];
  const entries = readdirSync(references, { recursive: true, withFileTypes: true });
  assert.ok(entries.every((entry) => entry.isDirectory() || entry.isFile()), "skill references must be portable files");
  const files = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => path.relative(references, path.join(entry.parentPath, entry.name)));
  assert.deepEqual(files.sort(), expected.sort());
  for (const file of files) {
    assert.equal(read(path.join(references, file)), read(path.join(design, file)), file + " is stale; run pnpm pack:ux-writing");
  }
  const guidesInSkill = files.filter((file) => file.endsWith(".md")).map((file) => path.join(references, file));
  for (const file of [path.join(skill, "SKILL.md"), ...guidesInSkill]) {
    for (const [, target] of read(file).matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      if (/^https?:\/\//.test(target) || target.startsWith("#")) continue;
      const resolved = realpathSync(path.resolve(path.dirname(file), target.split("#")[0]));
      assert.ok(resolved.startsWith(realpathSync(skill) + path.sep), file + " links outside the installation: " + target);
    }
  }
});

test("checkout, tracking and offer references have usable labels in all supported languages", () => {
  const catalog = (name) => json(path.join(references, "copy/ui", name + ".i18n.json"));
  const buttons = catalog("buttons");
  const required = {
    checkout: buttons.checkout,
    placeOrder: buttons.placeOrder,
    trackOrder: buttons.trackOrder,
    freeShipping: catalog("labels").meta.freeShipping,
    minOrderNotMet: catalog("errors").minOrderNotMet,
  };
  for (const locale of library.locales) {
    for (const [key, entry] of Object.entries(required)) {
      assert.ok(entry?.[locale]?.trim(), key + " is missing for " + locale);
    }
    assert.notEqual(buttons.checkout[locale], buttons.placeOrder[locale]);
  }
});

test("all free-shipping examples show the threshold in the rule and the gap in the progress message", () => {
  const glossary = read(path.join(references, "copy", library.glossary));
  const rows = glossary.split("\n").filter((line) => line.startsWith("|") && line.includes("%{threshold}"));
  const render = (message) => message.replaceAll("%{threshold}", "48").replaceAll("%{remaining}", "9");
  assert.equal(rows.length, library.locales.length);
  for (const locale of library.locales) {
    const row = rows.find((line) => line.split("|")[1].includes("`" + locale + "`"));
    assert.ok(row, "missing offer templates for " + locale);
    const [, , rule, progress] = row.split("|");
    assert.deepEqual(render(rule).match(/\$\d+/g), ["$48"], locale + " threshold");
    assert.deepEqual(render(progress).match(/\$\d+/g), ["$9"], locale + " remaining");
  }
});
