import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const store = path.join(homedir(), ".local/share/multica/yami-previews");
const port = 4818;
const origin = "http://127.0.0.1:" + port;
const label = "net.yami.prototype-preview";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

// Read-only loopback service. Do not expose checkout paths, QA modules or directory listings.
export function previewServer(root) {
  return createServer(async (req, res) => {
    const reject = () => { res.writeHead(404); res.end(); };
    if (req.headers.host !== "127.0.0.1:" + req.socket.localPort || !["HEAD", "GET"].includes(req.method)) return reject();
    if (req.url === "/health") return res.end(label);
    const route = /^\/([A-Z]+-\d+)\/(?:([a-f0-9-]{36})\/)?(source\.zip)?$/.exec(req.url.split("?")[0]);
    if (!route) return reject();
    const [, id, version, zip] = route;
    try {
      const dir = path.join(root, id);
      const run = version ?? await readFile(path.join(dir, "latest"), "utf8");
      if (!/^[a-f0-9-]{36}$/.test(run)) return reject();
      const bytes = await readFile(path.join(dir, run, zip || "index.html"));
      res.writeHead(200, {
        "Content-Type": zip ? "application/zip" : "text/html; charset=utf-8",
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        "Content-Length": bytes.length,
      });
      res.end(bytes);
    } catch { reject(); }
  });
}

async function running() {
  const response = await fetch(origin + "/health", { signal: AbortSignal.timeout(900), redirect: "manual" }).catch(() => null);
  if (!response) return false;
  if (await response.text() !== label) throw new Error("Port 4818 is in use by another service");
  return true;
}

async function ensureServer() {
  if (await running()) return;
  if (process.platform !== "darwin") throw new Error("Run pnpm serve:prototypes in a separate terminal first");
  const file = path.join(store, "local-preview.mjs");
  await copyFile(new URL(import.meta.url), file);
  execFileSync("launchctl", ["submit", "-l", label, "--", process.execPath, file]);
  for (let i = 0; i < 40; i++) {
    await delay(125);
    if (await running()) return;
  }
  throw new Error("Local preview service did not start");
}

export async function publishLocal(dir, report) {
  const { id, run, outputs } = report;
  if (report.status !== "passed" || !/^[A-Z]+-\d+$/.test(id) || !/^[a-f0-9-]{36}$/.test(run))
    throw new Error("Missing local QA");
  const target = path.join(store, id, run);
  await mkdir(target, { recursive: true, mode: 0o700 });
  await ensureServer();
  const url = origin + "/" + id + "/" + run + "/";
  for (const [name, route] of [[id + ".html", ""], [id + "-source.zip", "source.zip"]]) {
    const bytes = await readFile(path.join(dir, name));
    if (sha(bytes) !== outputs[name]) throw new Error("Changed before preview: " + name);
    await writeFile(path.join(target, route || "index.html"), bytes, { mode: 0o600 });
    const result = await fetch(url + route, { redirect: "error", signal: AbortSignal.timeout(5000) });
    if (!result.ok || sha(Buffer.from(await result.arrayBuffer())) !== outputs[name]) throw new Error("Local preview mismatch");
  }
  const pointer = path.join(target, "..", "." + run);
  await writeFile(pointer, run);
  await rename(pointer, path.join(target, "..", "latest"));
  return url;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  previewServer(store).listen(port, "127.0.0.1", () => console.log(origin));
}
