import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { compareViews } from "./audit.mjs";

test("compare common prototype pixels independently of the two toolbars", async () => {
  const view = async (top, background) => ({
    image: await sharp({ create: { width: 100, height: 100, channels: 3, background } })
      .extend({ top, background: "black" }).png().toBuffer(),
    bounds: { top, left: 0, width: 100, height: 100 },
  });
  const canvas = await view(58, "white");
  const offline = await view(22, "white");
  await assert.rejects(compareViews({ ...canvas, inlineMasks: 4 }, { ...offline, inlineMasks: 3 }),
    /Lost inline image masks.*4.*3/);
  assert.equal((await compareViews({ ...canvas, inlineMasks: 4 }, { ...offline, inlineMasks: 4 })).different, 0);
  assert.equal((await compareViews(canvas, await view(22, "white"))).different, 0);
  assert.equal((await compareViews(canvas, await view(22, "#fefefe"))).review, false);
  assert.equal((await compareViews(canvas, await view(22, "red"))).review, true);
  await assert.rejects(compareViews(canvas, { bounds: { width: 0, height: 0 } }), /outside the viewport/);
});
