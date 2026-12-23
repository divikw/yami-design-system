import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "../..");
const design = path.join(root, "packages/design-system");
const skill = path.join(root, ".agents/skills/ux-writing");
const references = path.join(skill, "references");
const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));
const library = json(path.join(design, "copy/copy-library.meta.json"));
const workflows = ["writing", "review", "localization"].map((name) => "workflows/" + name + ".md");
const checker = "scripts/check_copy.py";

function checkCopy(dir, data, status = 0) {
  const run = spawnSync("python3", [path.join(dir, checker)], { input: JSON.stringify(data), encoding: "utf8" });
  assert.equal(run.status, status, run.stderr || run.stdout);
  const result = JSON.parse(run.stdout);
  assert.equal(result.ok, status === 0);
  return result;
}

test("the standalone ZIP includes the three workflows linked from the skill", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "yami-ux-writing-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const packer = "tooling/distribution/pack-ux-writing.py";
  for (const file of [packer, ".agents/skills/ux-writing", "packages/design-system/content", "packages/design-system/copy"]) {
    cpSync(path.join(root, file), path.join(dir, file), { recursive: true });
  }
  execFileSync("python3", [packer], { cwd: dir });
  execFileSync("python3", ["-m", "zipfile", "-e", "dist/ux-writing.zip", "installed"], { cwd: dir });
  const installed = path.join(dir, "installed/ux-writing");
  const entry = read(path.join(installed, "SKILL.md"));
  for (const file of workflows) {
    assert.ok(entry.includes("](" + file + ")"), "Missing workflow link: " + file);
    assert.equal(read(path.join(installed, file)), read(path.join(skill, file)));
  }
  assert.equal(read(path.join(installed, checker)), read(path.join(skill, checker)));
  assert.deepEqual(readdirSync(path.join(installed, "scripts")), ["check_copy.py"]);
  const counted = checkCopy(installed, { mode: "count", texts: { label: " Add  to\u00a0Cart " } });
  assert.deepEqual(counted.results.label[0].whitespace,
    [[0, "U+0020"], [4, "U+0020"], [5, "U+0020"], [8, "U+00A0"], [13, "U+0020"]]);
  const result = checkCopy(installed, {
    source: "再买 $%{remaining} 可免运费",
    texts: { "zh-Hant": "再買 $%{remaining} 即可免運費", ja: "送料無料まであと$%{remaining}" },
    samples: [{ remaining: "9.00" }, { remaining: "109.50" }],
  });
  assert.deepEqual(result.results["zh-Hant"].map((r) => [r.characters, r.spaces]), [[14, 2], [16, 2]]);
  assert.deepEqual(result.results.ja.map((r) => [r.characters, r.spaces]), [[13, 0], [15, 0]]);
});

test("copy checks allow reordered variables and count real spaces separately from other whitespace", () => {
  const { results } = checkCopy(skill, {
    source: "%{fee} 每件，最多 %{count} 件",
    texts: { en: "Up to %{count} · %{fee}\u00a0each" },
    samples: [{ fee: "$2.00", count: 1 }, { fee: "$2.00", count: 3 }],
  });
  assert.equal(results.en[0].text, "Up to 1 · $2.00\u00a0each");
  assert.equal(results.en[1].spaces, 4);
  assert.equal(results.en[1].other_whitespace, 1);
  assert.deepEqual(results.en[1].currency, { $: 1 });
  assert.equal(checkCopy(skill, { source: "完成", texts: { en: "Done ✅" } }).results.en[0].characters, 6);
});

test("copy comparisons preserve repeated spaces and nonbreaking spaces", () => {
  const texts = { a: "Get $12.50 off  orders of $79 or more", b: "Get $12.50 off\u00a0orders of $79 or more" };
  const { results } = checkCopy(skill, { source: texts.a, texts });
  for (const [key, counts] of [["a", [37, 8, 0]], ["b", [36, 6, 1]]]) {
    const [row] = results[key];
    assert.equal(row.text, texts[key]);
    assert.deepEqual([row.characters, row.spaces, row.other_whitespace], counts);
  }
});

test("literal counts preserve templates, empty strings and whitespace without validating or substituting", () => {
  const en = "Spend $%{remaining} more";
  const texts = { en, empty: "", blanks: " \t\u00a0 ", other: "{count} ✅" };
  const counted = checkCopy(skill, { mode: "count", texts });
  assert.equal(counted.mode, "count");
  for (const [key, text] of Object.entries(texts)) {
    const [row] = counted.results[key];
    assert.equal(row.text, text);
    assert.equal(row.characters, [...text].length);
  }
  assert.deepEqual([counted.results.blanks[0].spaces, counted.results.blanks[0].other_whitespace], [2, 2]);
  const data = { source: en, texts: { en } };
  checkCopy(skill, data, 1);
  const samples = [{ remaining: "8.00" }];
  const [rendered] = checkCopy(skill, { ...data, samples }).results.en;
  assert.equal(rendered.text, "Spend $8.00 more");
  assert.equal(rendered.characters, 16);
  assert.equal(counted.results.en[0].characters, 24);
  for (const bad of [{ samples }, { source: en }, { texts: { en: null } }, { mode: "unknown" }]) {
    checkCopy(skill, { mode: "count", texts, ...bad }, 1);
  }
});

test("count mode exposes whitespace code points even when character counts match", () => {
  const texts = { mixed: "🛒\u00a0X  Y\t", plain: "🛒 X  Y\t", narrow: "a\u202fb" };
  const { results } = checkCopy(skill, { mode: "count", texts });
  assert.deepEqual(results.mixed[0].whitespace, [[1, "U+00A0"], [3, "U+0020"], [4, "U+0020"], [6, "U+0009"]]);
  assert.equal(results.plain[0].characters, results.mixed[0].characters);
  assert.deepEqual(results.plain[0].whitespace[0], [1, "U+0020"]);
  assert.deepEqual(results.narrow[0].whitespace, [[1, "U+202F"]]);
});

test("validation never reports unsupported brace placeholders as verified", () => {
  for (const source of ["Use {count} coupons", "Use {{count}} coupons", "Use ${count} coupons"]) {
    checkCopy(skill, { source, texts: { en: "Use {n} coupons" } }, 1);
    checkCopy(skill, { source: "Coupons", texts: { en: source } }, 1);
  }
});

test("a corrected shipping gap uses the verified offer as its currency baseline", () => {
  const original = "You’ve unlocked free shipping!";
  const en = "Spend $8 more on eligible items for free standard shipping.";
  checkCopy(skill, { source: original, texts: { en } }, 1);
  const source = `再买 $${49 - 41} 自营商品可享标准免邮`;
  const { results } = checkCopy(skill, { source, texts: { en } });
  assert.deepEqual(results.en[0].currency, { $: 1 });
  checkCopy(skill, { source, texts: { en: en.replace("$", "") } }, 1);
});

test("copy checks reject missing, renamed, extra or broken variables and currency changes", () => {
  const data = { source: "$%{amount}", samples: [{ amount: "10.00" }] };
  for (const en of ["$10", "$%{fee}", "$%{amount} %{amount}", "$%{amount", "%{amount}", "€%{amount}", "$$%{amount}"]) {
    assert.ok(checkCopy(skill, { ...data, texts: { en } }, 1).errors.length, en);
  }
  for (const samples of [[], [{}], [{ amount: "$10.00" }]]) {
    assert.ok(checkCopy(skill, { ...data, texts: { en: "$%{amount}" }, samples }, 1).errors.length);
  }
  const repeated = "%{value} / %{value}";
  checkCopy(skill, { source: repeated, texts: { en: "%{value}" }, samples: [{ value: 0 }] }, 1);
});

test("currency symbols follow the correct variable when translators reorder copy", () => {
  const data = {
    source: "每件 $%{amount}，限 %{count} 件",
    samples: [{ amount: "9.00", count: 3 }],
  };
  checkCopy(skill, { ...data, texts: { en: "Limit %{count} at $%{amount} each", ko: "%{count}개 한정, 개당 %{amount} $" } });
  for (const en of ["Limit $%{count} at %{amount} each", "Limit %{count} at $%{amount}} each"]) {
    checkCopy(skill, { ...data, texts: { en } }, 1);
  }
  checkCopy(skill, {
    source: "应付 $%{amount}", texts: { en: "Total $%{amount}" }, samples: [{ amount: "€10" }],
  }, 1);
});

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
  const instructions = ["SKILL.md", ...workflows].map((name) => path.join(skill, name));
  for (const file of [...instructions, ...guidesInSkill]) {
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

test("format checks enforce the sentence budget on the complete reply, keeping decimals intact", () => {
  const reply = (text, limit, status = 0) =>
    checkCopy(skill, { mode: "format", texts: { reply: text }, max_sentences: limit }, status);
  assert.equal(reply("It costs $1,249.50.", 1).results.reply[0].sentences, 1);
  assert.equal(reply("We can’t confirm the status yet. Check back later.", 1, 1).results.reply[0].sentences, 2);
  assert.equal(reply("无法确认。缺少字重。请在目标布局试排", 2, 1).results.reply[0].sentences, 3);
  reply("尚未实测，可能折行。请等字体加载后试排。", 2);
  reply("Enter a valid ZIP Code.", 0, 1);
  reply("", 1, 1);
  checkCopy(skill, { mode: "format", texts: { reply: "A\nB\nExtra" }, max_lines: 2 }, 1);
  checkCopy(skill, { mode: "format", texts: { reply: "A\nB" }, max_lines: 2 });
  checkCopy(skill, { mode: "format", texts: { reply: "A" }, source: "A", max_lines: 1 }, 1);
});

test("locale sentence limits apply after substitution without bypassing currency or variable checks", () => {
  const data = { source: "申请金额 %{total}", samples: [{ total: "$9.90" }], max_sentences: 1 };
  const texts = { en: "Request received for %{total}.", ja: "申請を受け付けました。金額は%{total}です。", ko: "신청했습니다. 금액은 %{total}입니다." };
  const rejected = checkCopy(skill, { ...data, texts }, 1);
  assert.deepEqual(rejected.errors.map(e => e.split(" ")[0]), ["ja", "ko"]);
  const fixed = { ...texts, ja: "%{total}の申請を受け付けました。", ko: "%{total} 신청을 접수했습니다." };
  const result = checkCopy(skill, { ...data, texts: fixed });
  for (const rows of Object.values(result.results)) assert.equal(rows[0].sentences, 1);
  checkCopy(skill, { ...data, texts: { en: "Request received for $%{total}." } }, 1);
  checkCopy(skill, { ...data, texts: { en: "Request received." } }, 1);
});
