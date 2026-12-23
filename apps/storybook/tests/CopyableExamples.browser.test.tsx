import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { FilterChipExample } from "../../../packages/design-system/components/FilterChip/examples";
import { ProductRailExample, ProductWaterfallExample } from "../../../packages/design-system/components/ProductList/examples";
import "@yami/design-system/tokens.css";

test.each([375, 1280])("category draft only updates the result on Apply at %ipx", async width => {
  const viewport = [innerWidth, innerHeight] as const;
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    await page.viewport(width, 812);
    flushSync(() => root.render(<FilterChipExample />));
    const trigger = page.getByRole("button", { name: "Category", exact: true });
    trigger.element().focus();
    await userEvent.keyboard("{Enter}");
    await page.getByRole("checkbox", { name: "Tea" }).click();
    const apply = page.getByRole("button", { name: "Apply" });
    await apply.click();
    const output = host.querySelector("output")!;
    await expect.element(output).toHaveTextContent("Any stock · Tea");
    await expect.element(trigger).toHaveFocus();
    await trigger.click();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect.element(page.getByRole("checkbox", { name: "Tea" })).not.toBeChecked();
    expect(output.textContent).toBe("Any stock · Tea");
    await userEvent.keyboard("{Escape}");
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByRole("checkbox", { name: "Tea" })).toBeChecked();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await apply.click();
    await expect.element(output).toHaveTextContent("Any stock · All categories");
  } finally {
    root.unmount();
    host.remove();
    await page.viewport(...viewport);
  }
});

test.each([ProductRailExample, ProductWaterfallExample])("%s separates cart, filter and product navigation", async Example => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<Example />));
    const original = location.href;
    await page.getByRole("button", { name: "Add Soothing Cream" }).click();
    await expect.element(host.querySelector("output")!).toHaveTextContent("Cart (1) Soothing Cream");
    expect(location.href).toBe(original);
    await page.getByRole("tab", { name: "Masks" }).click();
    await expect.poll(() => host.querySelector('a[href="#cream"]')).toBeNull();
    expect(host.querySelector('a[href="#mask"]')).toBeTruthy();
    expect(host.querySelector("output")?.textContent).toContain("Cart (1)");
  } finally {
    root.unmount();
    host.remove();
  }
});
