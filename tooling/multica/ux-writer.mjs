import assert from "node:assert/strict";
import fs from "node:fs";
import { equal, spec } from "./skills.mjs";
import { stamp } from "./runtime.mjs";

// The first migration must not adopt arbitrary edits made since the reviewed Rev 26 pairing.
const legacyDigest = "857eb30240b2d4bddbb1467408531fe72c08eef80c011460403d3ac334fbd212";
const titles = { standard: "YAMI 产品文案规范（draft）", catalog: "YAMI 多语言界面文案库" };
const template = fs.readFileSync(new URL("./ux-writer.md", import.meta.url), "utf8").trim();
export const writerSource = { description: spec.writerDescription, instructions: template };

export function resolveWriter(cli, workspace) {
  const ids = { workspace };
  for (const [key, title] of Object.entries(titles)) {
    const matches = cli("doc", "search", title).docs.filter(d => d.workspace_id === workspace && d.title === title);
    assert.equal(matches.length, 1, "知识库文档缺失或重名 " + title);
    ids[key] = matches[0].id;
  }
  for (const id of Object.values(ids)) assert(/^[a-f0-9-]{36}$/.test(id), "知识库标识无效");
  const instructions = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    assert(Object.hasOwn(ids, key), "未知的文档参数 " + key);
    return ids[key];
  });
  return { description: spec.writerDescription, instructions };
}

export function writerDefinition(agent, id) {
  assert(agent?.id === id && agent.name === spec.skills["ux-writing"], "UX Writer 绑定已变化");
  const { description, instructions } = agent;
  assert(typeof description === "string" && typeof instructions === "string", "缺失 UX Writer 定义");
  return { description, instructions };
}

export function syncWriter(cli, id, before, after, checkpoint) {
  if (equal(before, after)) return;
  const get = () => writerDefinition(cli("agent", "get", id), id);
  assert(equal(get(), before), "UX Writer 写入前已变化");
  cli("agent", "update", id, "--description", after.description, "--instructions", after.instructions);
  assert(equal(get(), after), "UX Writer 写入后回读异常");
  checkpoint("writer", after);
}

// Preserve historical files verbatim. The migration creates a separate, recoverable baseline.
export function writerBaseline(base, writer, digest = legacyDigest) {
  if (base.live.writer) {
    assert.equal(stamp(base.live.writer), base.record.writer, "本机 UX Writer 快照与记录不符");
    return base;
  }
  assert(!base.record.writer && stamp(writer) === digest, "未登记的 UX Writer 已变化，停止自动接入");
  return { ...base, live: { ...base.live, writer }, record: { ...base.record, writer: digest } };
}
