import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { HeaderSearch } from "@yami/design-system";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/base.css";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  host.style.width = "280px";
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  root.unmount();
  host.remove();
});

const search = { variant: "mobile", searchLabel: "Search", placeholder: "Search products" } as const;

for (const appearance of ["emphasis", "standard"] as const) {
  test(`${appearance} preserves the query and submits by keyboard and button`, async () => {
    const submit = vi.fn();
    flushSync(() => root.render(<HeaderSearch {...search} appearance={appearance} onSubmit={submit} />));
    const field = page.getByRole("searchbox");
    const action = page.getByRole("button", { name: "Search" });
    const bar = page.getByRole("search").element();
    expect(bar.getBoundingClientRect().height).toBe(36);
    expect(getComputedStyle(field.element()).fontSize).toBe("14px");
    const fieldBox = field.element().getBoundingClientRect();
    const buttonBox = action.element().getBoundingClientRect();
    if (appearance === "standard") {
      expect(buttonBox.right).toBeLessThanOrEqual(fieldBox.left);
    } else {
      expect(buttonBox.left).toBeGreaterThanOrEqual(fieldBox.right);
      expect([buttonBox.width, buttonBox.height]).toEqual([48, 28]);
    }
    await field.fill("matcha");
    await userEvent.keyboard("{Enter}");
    await action.click();
    expect(submit.mock.calls).toEqual([["matcha"], ["matcha"]]);
  });

  test(`${appearance} link keeps long queries, keyboard focus and camera actions separate`, async () => {
    const scan = vi.fn();
    const query = "抹茶巧克力 Matcha chocolate ".repeat(4).trim();
    flushSync(() => root.render(<HeaderSearch {...search} appearance={appearance} value={query}
      openHref="#search" scanLabel="Search by photo" onScan={scan} />));
    const bar = page.getByRole("search").element();
    const link = page.getByRole("link", { name: `Search: ${query}`, exact: true });
    const camera = page.getByRole("button", { name: "Search by photo" });
    expect(bar.scrollWidth).toBe(bar.clientWidth);
    expect(bar.querySelector("input")).toBeNull();
    await expect.element(link).toHaveAttribute("href", "#search");
    await userEvent.tab();
    if (appearance === "emphasis") await userEvent.tab();
    await expect.element(link).toHaveFocus();
    expect(getComputedStyle(bar).outlineWidth).toBe("2px");
    await camera.click();
    expect(scan).toHaveBeenCalledOnce();
    expect(window.location.hash).not.toBe("#search");
  });
}

test("the default mobile appearance is emphasis and desktop stays 40px", () => {
  flushSync(() => root.render(<HeaderSearch {...search} />));
  const bar = page.getByRole("search").element();
  expect(bar.getAttribute("data-appearance")).toBe("emphasis");
  expect(getComputedStyle(bar).borderWidth).toBe("2px");
  flushSync(() => root.render(<HeaderSearch {...search} variant="pc" appearance="standard" />));
  expect(bar.getBoundingClientRect().height).toBe(40);
  expect(bar.hasAttribute("data-appearance")).toBe(false);
});
