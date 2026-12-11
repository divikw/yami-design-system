// These bundled H5 illustrations contain geometry, not embedded bitmaps.
// Copy only drawing elements and presentation attributes into the live document.
const geometry = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon"]);
const attribute = /^(viewBox|d|fill|fill-rule|clip-rule|fill-opacity|opacity|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-opacity|transform|points|x|y|width|height|rx|ry|cx|cy|r|x1|x2|y1|y2)$/;

export async function prepareFigmaSvgImages(container: HTMLElement) {
  const cache = new Map<string, Promise<SVGSVGElement>>();
  async function load(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Cannot load the H5 SVG asset.");
    const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
    const root = doc.documentElement;
    if (root.localName !== "svg") throw new Error("Invalid H5 SVG asset.");
    for (const node of [root, ...root.querySelectorAll("*")]) {
      if (!geometry.has(node.localName)) throw new Error(`Unsupported H5 SVG geometry: ${node.localName}`);
      for (const attr of node.getAttributeNames()) {
        if (!attribute.test(attr) || /url\s*\(/i.test(node.getAttribute(attr) ?? "")) node.removeAttribute(attr);
      }
    }
    return document.importNode(root, true) as unknown as SVGSVGElement;
  }
  await Promise.all(Array.from(container.querySelectorAll("img"), async (img) => {
    const source = new URL(img.currentSrc || img.src, location.href);
    if (!(source.href.startsWith("data:image/svg+xml,") ||
      (source.origin === location.origin && source.pathname.endsWith(".svg")))) return;
    const rect = img.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!cache.has(source.href)) cache.set(source.href, load(source.href));
    const svg = (await cache.get(source.href))!.cloneNode(true) as SVGSVGElement;
    svg.setAttribute("class", img.className);
    svg.style.cssText = img.style.cssText;
    svg.style.width = `${rect.width}px`;
    svg.style.height = `${rect.height}px`;
    if (img.alt) svg.setAttribute("aria-label", img.alt);
    else svg.setAttribute("aria-hidden", "true");
    img.replaceWith(svg);
  }));
}
