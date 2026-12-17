import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const uuid = z.uuid();
const multica = args => execFileSync("multica", args, { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });

// Only return authenticated Multica routes. Never forward object storage or signed URLs.
export async function teamLinks(dir, report, workspace, commentId, run = multica) {
  const { id, outputs } = report;
  if (!uuid.safeParse(workspace).success || !uuid.safeParse(commentId).success ||
      !uuid.safeParse(report.run).success || !/^[A-Z]+-\d+$/.test(id) || report.status !== "passed")
    throw new Error("Check the workspace, comment and QA run");
  const call = (...args) => run(["--workspace-id", workspace, ...args]);
  const issue = JSON.parse(call("issue", "get", id, "--output", "json"));
  const comments = JSON.parse(call("issue", "comment", "list", id, "--thread", commentId, "--full", "--output", "json"));
  const comment = comments.find(c => c.id === commentId);
  if (issue.workspace_id !== workspace || issue.identifier !== id || !uuid.safeParse(issue.id).success ||
      comment?.issue_id !== issue.id || !comment.content.includes(report.run))
    throw new Error("The Multica comment does not match this issue and QA run");
  const stage = await mkdtemp(path.join(dir, ".download-"));
  const links = {};
  try {
    for (const name of [id + ".html", id + "-source.zip"]) {
      const matches = comment.attachments.filter(a => a.filename === name);
      const [file] = matches;
      if (matches.length !== 1 || file.workspace_id !== workspace || file.comment_id !== commentId ||
          file.issue_id !== issue.id || !uuid.safeParse(file.id).success ||
          file.markdown_url !== "https://multica.yamibuy.net/api/attachments/" + file.id + "/download")
        throw new Error("Missing or unexpected team attachment: " + name);
      call("attachment", "download", file.id, "-o", stage);
      const bytes = await readFile(path.join(stage, name));
      if (createHash("sha256").update(bytes).digest("hex") !== outputs[name])
        throw new Error("Team attachment differs from QA: " + name);
      links[name] = file.markdown_url;
    }
    return links;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
