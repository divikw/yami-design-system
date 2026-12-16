import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { digest } from "./delivery.mjs";
import { teamLinks } from "./team-preview.mjs";

test("Multica links require one matching comment, approved URLs and verified remote bytes", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "yami-remote-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const workspace = randomUUID();
  const issue = { id: randomUUID(), identifier: "UX-1", workspace_id: workspace };
  const report = { id: issue.identifier, run: randomUUID(), status: "passed",
    outputs: { "UX-1.html": digest("html"), "UX-1-source.zip": digest("zip") } };
  const comment = { id: randomUUID(), issue_id: issue.id, content: report.run };
  const files = Object.keys(report.outputs).map(filename => {
    const id = randomUUID();
    return { id, filename, workspace_id: workspace, issue_id: issue.id, comment_id: comment.id,
      markdown_url: "https://multica.yamibuy.net/api/attachments/" + id + "/download" };
  });
  let data = "zip";
  const check = (changes = {}) => teamLinks(dir, report, workspace, comment.id, args => {
    assert.deepEqual(args.slice(0, 2), ["--workspace-id", workspace]);
    if (args[3] === "get") return JSON.stringify(issue);
    if (args[4] === "list") return JSON.stringify([{ ...comment, attachments: files, ...changes }]);
    assert.equal(args[3], "download");
    const file = files.find(f => f.id === args[4]);
    writeFileSync(path.join(args.at(-1), file.filename), file.filename.endsWith(".zip") ? data : "html");
  });
  assert.deepEqual(Object.values(await check()), files.map(f => f.markdown_url));
  await assert.rejects(check({ content: randomUUID() }), /does not match/);
  await assert.rejects(check({ issue_id: randomUUID() }), /does not match/);
  for (const change of [{ workspace_id: randomUUID() }, { comment_id: randomUUID() },
    { markdown_url: "https://example.com/object?secret=1" }]) {
    await assert.rejects(check({ attachments: [{ ...files[0], ...change }, files[1]] }), /unexpected/);
  }
  await assert.rejects(check({ attachments: files.slice(0, 1) }), /unexpected/);
  await assert.rejects(check({ attachments: [...files, files[0]] }), /unexpected/);
  data = "stale";
  await assert.rejects(check(), /differs from QA/);
  assert.deepEqual(await readdir(dir), []);
});
