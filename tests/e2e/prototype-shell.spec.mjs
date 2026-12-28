import { expect, test } from "@playwright/test";
import { mkdir, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { bundlePreview } from "../../tooling/prototypes/preview.mjs";
import { checkOfflineLayout, previewTargets } from "../../tooling/prototypes/verify-preview.mjs";

async function openPreview(page, info, multiple) {
  const root = info.outputPath("fixture");
  const design = path.join(root, "packages/prototypes/design");
  await mkdir(design, { recursive: true });
  for (const file of ["projects.ts", "title.ts", "../node_modules", "../../design-system"]) {
    await symlink(path.resolve("packages/prototypes/design", file), path.resolve(design, file));
  }
  await writeFile(path.join(design, "test.stories.tsx"), `
    export default {
      title: "YAMI/design/Test", parameters: { project: { id: "test", pages: [
        {value:"/",label:"Home"}, {value:"/cart",label:"Cart"}
      ] } }
    };
    export const First = { render: ({path, hrefFor}) => <main style={{height:2000}}>
      <a href={hrefFor("/cart")}>View cart</a>
      <output>{path}</output>
      <div id="variants">Size and color</div>
      <footer style={{position:"fixed",bottom:0,left:0,width:"100%",height:72}}>
        <button style={{margin:14,width:44,height:44}}>Cart</button>
      </footer>
    </main> };
    ${multiple ? 'export const Second = { args: {fixedPreviewMode:"h5"}, render: () => <main>Alternative</main> };' : ""}
  `);
  // Keep repository and dependency symlinks out of uploaded Playwright artifacts.
  const { html } = await bundlePreview(root, "test.stories.tsx")
    .finally(() => rm(root, { recursive: true, force: true }));
  const file = info.outputPath("index.html");
  await writeFile(file, html);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await expect(page.locator("#screen")).toBeVisible();
  await checkOfflineLayout(page);
  const targets = await previewTargets(page);
  const all = targets.map(({ query, mobile }) => {
    const params = new URLSearchParams(query);
    return [params.get("project"), params.get("variant"), params.get("path"), mobile];
  });
  const expected = [["test", "first", "/", false], ["test", "first", "/cart", false]];
  if (multiple) expected.push(["test", "second", "/", true], ["test", "second", "/cart", true]);
  expect(all).toEqual(expected);
}

test("a single design fills the viewport and navigates through the product", async ({ page }, info) => {
  await openPreview(page, info, false);
  await expect(page.locator("#preview > nav, #preview > #preview-switch")).toHaveCount(0);
  await expect(page.getByText("Size and color")).toHaveCSS("position", "static");
  const screen = page.locator("#screen");
  const { height } = page.viewportSize();
  expect(await screen.boundingBox()).toMatchObject({ y: 0, height });
  await page.getByText("View cart").click();
  await expect(page.locator("output")).toHaveText("/cart");
  await page.goBack();
  await expect(page.locator("output")).toHaveText("/");
  await screen.evaluate(el => el.scrollTop = 400);
  expect(await screen.evaluate(el => el.scrollTop)).toBe(400);
  const footer = await page.locator("footer").boundingBox();
  expect(footer.y + footer.height).toBeCloseTo(height);
  await page.setViewportSize({ width: 360, height: 768 });
  await checkOfflineLayout(page);
  const narrow = await page.locator("footer").boundingBox();
  expect(narrow.y + narrow.height).toBeCloseTo(768);
  await page.addStyleTag({ content: "#screen { top: 59px }" });
  await expect(checkOfflineLayout(page)).rejects.toThrow(/fill the viewport/);
});

test("multiple designs use a collapsed floating switch without shifting the page", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 768 });
  await openPreview(page, info, true);
  await page.getByRole("button", { name: "Cart" }).click({ trial: true, timeout: 2000 });
  const panel = page.getByRole("navigation", { name: "设计方案", includeHidden: true });
  const toggle = page.locator("#preview-switch");
  await expect(panel).toBeHidden();
  const screen = page.locator("#screen");
  const box = await screen.boundingBox();
  expect(box.y).toBe(0);
  await toggle.press("Enter");
  await expect(panel).toBeVisible();
  await expect(checkOfflineLayout(page)).rejects.toThrow(/switcher closed/);
  expect(await screen.boundingBox()).toEqual(box);
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(panel).toBeHidden();
  await screen.evaluate(el => el.scrollTop = 640);
  await expect(screen).toHaveJSProperty("scrollTop", 640);
  await toggle.click();
  await panel.getByRole("combobox").selectOption("/cart");
  await expect(screen.locator("output")).toHaveText("/cart");
  await expect(screen).toHaveJSProperty("scrollTop", 0);
  await expect(panel).toBeHidden();
  await toggle.click();
  await panel.getByText("Second").press("Enter");
  await expect(screen).toHaveText("Alternative");
  await expect(page).toHaveURL(/path=%2Fcart/);
  await expect(panel).toBeHidden();
  await page.reload();
  await expect(screen).toHaveText("Alternative");
  await expect(panel).toBeHidden();
  await page.goBack();
  await expect(screen.getByText("View cart")).toBeVisible();
});
