// These bundled illustrations contain geometry, not embedded bitmaps.
// Copy only drawing elements and presentation attributes into the live document.
const geometry = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "defs", "clipPath"]);
const attribute = /^(viewBox|preserveAspectRatio|d|fill|fill-rule|clip-rule|fill-opacity|opacity|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-opacity|transform|points|x|y|width|height|rx|ry|cx|cy|r|x1|x2|y1|y2)$/;

export async function prepareFigmaSvgImages(container: HTMLElement) {
  const cache = new Map<string, Promise<SVGSVGElement>>();
  async function load(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Cannot load the SVG asset.");
    const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
    const root = doc.documentElement;
    if (root.localName !== "svg") throw new Error("Invalid SVG asset.");
    for (const node of [root, ...root.querySelectorAll("*")]) {
      if (!geometry.has(node.localName)) throw new Error(`Unsupported SVG geometry: ${node.localName}`);
      for (const attr of node.getAttributeNames()) {
        if (attr === "id" && node.localName === "clipPath") continue;
        if (attr === "clip-path" && /^url\(#[\w.-]+\)$/.test(node.getAttribute(attr) ?? "")) continue;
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
    // Fragment references share a document namespace once assets are inlined.
    for (const clip of svg.querySelectorAll("clipPath[id]")) {
      const ref = `url(#${clip.id})`;
      clip.id = `figma-clip-${crypto.randomUUID()}`;
      for (const node of [svg, ...svg.querySelectorAll("[clip-path]")]) {
        if (node.getAttribute("clip-path") === ref) node.setAttribute("clip-path", `url(#${clip.id})`);
      }
    }
    svg.setAttribute("class", img.className);
    svg.style.cssText = img.style.cssText;
    svg.style.width = `${rect.width}px`;
    svg.style.height = `${rect.height}px`;
    if (img.alt) svg.setAttribute("aria-label", img.alt);
    else svg.setAttribute("aria-hidden", "true");
    img.replaceWith(svg);
  }));
}
