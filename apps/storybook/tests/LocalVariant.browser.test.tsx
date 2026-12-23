import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/base.css";
import Original from "../../../packages/design-system/evals/fixtures/Original";
import { LocalVariantPreview } from "../../../packages/design-system/evals/fixtures/LocalVariantPreview";

test("local variant links open the matching content and return to the list without losing the cart", async () => {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const start = location.href;
  try {
    flushSync(() => root.render(<LocalVariantPreview><Original /></LocalVariantPreview>));
    await page.getByRole("button", { name: "Add Coffee" }).click();
    const product = page.getByRole("link", { name: "Coffee", exact: true }).last();
    product.element().focus();
    await userEvent.keyboard("{Enter}");
    const details = page.getByRole("dialog", { name: "Coffee" });
    await expect.element(details.getByText("$5.00", { exact: true })).toBeVisible();
    expect(location.hash).toBe("#product-1");
    await expect.element(details.getByRole("button", { name: "Close" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(product).toHaveFocus();
    expect(location.href).toBe(start);

    const help = page.getByRole("link", { name: "Help" });
    await help.click();
    const instructions = page.getByRole("dialog", { name: "Help" });
    await expect.element(instructions.getByText(/add button/)).toBeVisible();
    expect(location.hash).toBe("#help");
    await instructions.getByRole("button", { name: "Close" }).click();
    await expect.element(help).toHaveFocus();
    expect(location.href).toBe(start);
    await expect.element(page.getByRole("status")).toHaveTextContent("Cart (1)");
  } finally {
    root.unmount();
    container.remove();
    history.replaceState(history.state, "", start);
  }
});

test("closing a direct product link stays on the requested variant", async () => {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const start = location.href;
  const url = new URL(start);
  url.searchParams.set("variant", "v2");
  url.hash = "#product-5";
  try {
    history.replaceState(history.state, "", url);
    flushSync(() => root.render(<LocalVariantPreview><Original /></LocalVariantPreview>));
    const details = page.getByRole("dialog", { name: "Milk" });
    await expect.element(details).toBeVisible();
    await details.getByRole("button", { name: "Close" }).click();
    await expect.element(details).not.toBeInTheDocument();
    url.hash = "";
    expect(location.href).toBe(url.href);
  } finally {
    root.unmount();
    container.remove();
    history.replaceState(history.state, "", start);
  }
});
