// Measure the current state before click() can scroll the target into view.
export async function expectInView(expect, ...targets) {
  for (const target of targets) {
    await expect(target).toBeInViewport({ ratio: 1 });
    await expect.poll(() => target.evaluate(element => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return element.contains(hit);
    })).toBe(true);
  }
}
