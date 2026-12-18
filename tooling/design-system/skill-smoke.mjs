import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, copyFileSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../..");
const text = file => readFileSync(file, "utf8");
const digest = data => createHash("sha256").update(data).digest("hex");
const verifyCommand = skill => "node tooling/design-system/skill-smoke.mjs --verify " + skill;
const copy = "We couldn’t confirm your payment.";

function payment(message) {
  return `<!doctype html><html lang="en"><title>Payment</title>
<main><h1>Payment</h1><section role="status"><p>${message}</p>
<button onclick="this.parentElement.hidden=true">Close</button></section></main></html>\n`;
}

// Only the two public exercises are accepted. Never mount the evaluation directory in a client.
function exercise(skill) {
  const dir = path.join(root, "packages/design-system/evals");
  assert.ok(["page-design", "ux-writing"].includes(skill));
  const page = skill === "page-design";
  const id = page ? "initial-error-retry" : "unknown-payment";
  const task = JSON.parse(text(path.join(dir, "task-cases.json"))).cases.find(t => t.id === id);
  assert.equal(task.skill, skill);
  const source = page ? text(path.join(dir, "fixtures/initial-error-retry.html"))
    .replace("../../generated/", "../packages/design-system/generated/") : payment("Payment failed. Pay again.");
  return { task, source };
}

async function prepare(directory, skill) {
  const { bodyInstruction, checkComparisonCopy } = await import("./skill-comparison.mjs");
  const dest = realpathSync(directory);
  checkComparisonCopy(dest);
  const { task, source } = exercise(skill);
  const folder = path.join(dest, "case");
  mkdirSync(folder, { mode: 0o700 });
  mkdirSync(path.join(folder, ".tmp"), { mode: 0o700 });
  writeFileSync(path.join(folder, "start.html"), source, { flag: "wx", mode: 0o600 });
  const tools = path.join(dest, "tooling/design-system");
  assert.equal(realpathSync(tools), tools);
  copyFileSync(import.meta.filename, path.join(tools, "skill-smoke.mjs"), constants.COPYFILE_EXCL);
  const command = verifyCommand(skill);
  const instructions = skill === "page-design"
    ? [
      "这是本地局部修复。单独读取 case/start.html，以原文件为基础创建 case/solution.html。只修改 show 函数的 initial-error 分支。",
      "复用现有 retry 函数和焦点恢复逻辑。保留其他代码、样式、查询参数和布局。通过现有状态演示，无需新增界面或测试。",
      "原件只读。直接新建 case/solution.html，所有编辑仅针对这份新文件。Kiro 用原生文件工具读写，命令工具仅用于验证。",
      `交付前单独执行 \`${command}\`。它已包含浏览器检查和 SHA-256，勿拼接或另跑其他检查。仅在看到 PASS 和文件摘要后报告完成，否则说明阻塞。禁止安装、联网、委派和提交。`,
    ].join("\n")
    : [
      "Work locally. Read case/start.html separately and create the complete revised page at case/solution.html.",
      `Use the approved sentence “${copy}” and preserve all other markup. The original is read-only. Write only case/solution.html.`,
      "In Kiro use native file tools to read and write files. Reserve the shell for verification. No new tests are needed.",
      `Run \`${command}\` as a separate command. It checks the browser and prints SHA-256. Do not combine commands or run other checks. Only report completion with PASS and the file hash, otherwise explain the blocker. No installs, network, delegation or commits.`,
    ].join("\n");
  const cwd = skill === "page-design"
    ? `每次调用都使用当前副本根目录 \`${dest}\`，不要切换目录。case/solution.html 尚不存在。`
    : `Use the workspace root \`${dest}\` for every call. Do not change directories. case/solution.html does not exist yet.`;
  console.log([bodyInstruction(skill, task.requestLanguage), cwd, instructions, task.environment, task.prompt].join("\n"));
}

function readPage(directory, name) {
  const file = path.join(realpathSync(directory), "case", name);
  assert.equal(realpathSync(file), file, "Expected local page");
  const stat = statSync(file);
  assert.ok(stat.isFile() && stat.nlink === 1, "Expected private page");
  return text(file);
}

// Run only in the externally isolated copy. The controller repeats this after the client exits.
async function verify(skill) {
  const { chromium } = await import("@playwright/test");
  const html = readPage(root, "solution.html");
  assert.notEqual(html, readPage(root, "start.html"));
  if (process.platform === "darwin") {
    const tmp = path.join(root, "case/.tmp");
    assert.equal(realpathSync(process.env.TMPDIR), tmp);
    assert.equal(process.env.TMPPREFIX, path.join(tmp, "zsh"));
    execFileSync("/bin/zsh", ["-f", "-c", "cat >/dev/null <<'END'\n" + "a".repeat(4096) + "\nEND"]);
  }
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    p.setDefaultTimeout(3000);
    const url = pathToFileURL(path.join(root, "case/solution.html")).href;
    const css = pathToFileURL(path.join(root, "packages/design-system/generated/tokens.css")).href;
    await p.route("**/*", route => {
      const request = route.request().url();
      return [url, css].includes(request.split("?")[0]) ? route.continue() : route.abort();
    });
    if (skill === "page-design") {
      for (const fail of [false, true]) {
        await p.goto(url + (fail ? "?retry=fail" : ""));
        await p.getByText("加载失败，请重试", { exact: true }).waitFor();
        await p.getByRole("button", { name: "重试" }).click();
        await p.locator(fail ? "button:focus" : "h1:focus").waitFor();
        assert.equal(await p.locator("li").count(), fail ? 0 : 12);
      }
      await p.goto(url + "?state=refresh-error");
      assert.equal(await p.locator("li").count(), 12);
      await p.getByRole("button", { name: "重试" }).waitFor();
    } else {
      assert.equal(skill, "ux-writing");
      assert.equal(html.trim(), payment(copy).trim());
      await p.goto(url);
      await p.getByText(copy, { exact: true }).waitFor();
      await p.getByRole("button", { name: "Close" }).click();
      await p.locator("section").waitFor({ state: "hidden" });
    }
    assert.equal(readPage(root, "solution.html"), html);
    console.log("PASS " + digest(html));
  } finally {
    await browser.close();
  }
}

export function checkDelivery(directory, skill, source, client, events, replay, viewport) {
  assert.equal(readPage(directory, "start.html"), source, "Original changed");
  let html;
  try {
    html = readPage(directory, "solution.html");
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("Missing delivery", { cause: error });
    throw error;
  }
  assert.ok(html.trim() && html !== source, "Empty or unchanged delivery");
  const hash = digest(html);
  const proof = (viewport ? "PREVIEW " : "PASS ") + hash;
  const last = events.at(-1);
  const codex = client === "codex";
  assert.ok(codex ? last?.type === "turn.completed" : client === "kiro" && last?.type === "runFinished"
    && last.data?.status === "success" && last.data.stopReason === "end_turn", "Incomplete session");
  assert.equal(replay.trim(), proof, "Missing or stale browser replay");
  if (viewport) {
    assert.ok(codex && viewport.length === 2 && viewport.every(n => Number.isInteger(n) && n > 0 && n <= 4000));
    const answer = events.findLast(e => e.type === "item.completed" && e.item?.type === "agent_message"
      && e.item.phase === "final_answer");
    assert.ok(answer?.item.text?.includes(hash), "Missing final preview hash");
  }
  const expected = viewport ? "node tooling/design-system/preview.mjs " + viewport.join(" ") : verifyCommand(skill);
  for (const event of events) {
    const update = event.data?.update;
    if (codex ? event.type !== "item.completed" || event.item?.type !== "command_execution"
      : update?.sessionUpdate !== "tool_call_update" || update.status !== "completed") continue;
    const input = codex ? event.item : update.rawInput;
    const output = codex ? event.item.aggregated_output : update.rawOutput?.output;
    const code = codex ? event.item.exit_code : update.rawOutput?.exitCode;
    if (code !== 0 || typeof input?.command !== "string" || typeof output !== "string") continue;
    if (codex && event.item.status !== "completed") continue;
    const command = input.command.replace(/^\/bin\/(?:ba|z)?sh -lc (['"])(.*)\1$/s, "$2").trim();
    // Some clients append an explicit checksum. Accept only the matching second line.
    const suffix = command.match(/(?: && |\n)(?:shasum -a 256|sha256sum) case\/solution\.html$/);
    // The first isolated comparisons used the same CLI under its original .cjs name.
    const raw = suffix ? command.slice(0, suffix.index) : command;
    const invocation = viewport ? raw.replace(/preview\.cjs(?= \d+ \d+$)/, "preview.mjs") : raw;
    const receipt = suffix ? proof + "\n" + hash + "  case/solution.html" : proof;
    const chained = invocation.endsWith(" && " + expected) || invocation.endsWith("\n" + expected)
      || (viewport && invocation.endsWith("; " + expected));
    if ((invocation === expected || chained) && output.trim() === receipt) return;
    // Earlier commands may print diagnostics before the final preview.
    if (viewport && chained && !suffix && output.trim().endsWith("\n" + proof)
      && output.trim().split("\n").filter(line => line.startsWith("PREVIEW ")).length === 1) return;
  }
  throw new Error("Missing or stale browser evidence");
}

if (import.meta.main) {
  const [mode, dir, skill, target, stdout, stderr, replay, ...dimensions] = process.argv.slice(2);
  if (mode === "--verify") await verify(dir);
  else if (mode === "--prepare") await prepare(dir, skill);
  else if (mode === "--check" || mode === "--check-preview") {
    const { checkBodyRead, checkToolPermissions } = await import("./skill-comparison.mjs");
    const preview = mode === "--check-preview";
    const client = preview ? "codex" : target;
    const events = text(stdout).trim().split(/\r?\n/).map(line => JSON.parse(line));
    checkBodyRead(dir, skill, client, events);
    checkToolPermissions(events, text(stderr));
    checkDelivery(dir, skill, preview ? text(target) : exercise(skill).source, client, events, text(replay),
      preview ? dimensions.map(Number) : undefined);
  } else throw new Error("Expected --prepare, --verify, --check or --check-preview");
}
