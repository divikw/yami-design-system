import { useEffect, useRef, type ReactNode } from "react";
import { prepareFigmaSvgImages } from "./prepareFigmaSvgImages";

// CSS mask icons have no image layer in the import. These Storybook icons
// use bundled, monochrome SVGs; keep their paths and resolved theme color.
function prepareIcons(container: HTMLElement) {
  for (const icon of container.querySelectorAll<HTMLElement>("span:empty, i:empty")) {
    const style = getComputedStyle(icon);
    const match = /^url\("(data:image\/svg\+xml[^,]*),([^"]+)"\)$/.exec(style.maskImage);
    if (!match || !icon.getBoundingClientRect().width) continue;
    const source = match[1].includes(";base64") ? atob(match[2]) : decodeURIComponent(match[2]);
    const svg = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
    if (svg.localName !== "svg") continue;
    const color = style.backgroundColor;
    for (const node of [svg, ...svg.querySelectorAll("[fill], [stroke]")]) {
      for (const attr of ["fill", "stroke"]) {
        if (node.hasAttribute(attr) && node.getAttribute(attr) !== "none") node.setAttribute(attr, color);
      }
    }
    if (!svg.hasAttribute("fill")) svg.setAttribute("fill", color);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("style", "display:block");
    icon.style.maskImage = "none";
    icon.style.backgroundColor = "transparent";
    icon.append(document.importNode(svg, true));
  }
}

// A normal preview only prepares the page. The MCP-provided hash starts a
// single capture after readiness, using the official Figma upload endpoint.
function startRequestedCapture() {
  const params = new URLSearchParams(location.hash.slice(1));
  const id = params.get("figmacapture");
  if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return;
  const endpoint = URL.parse(params.get("figmaendpoint") ?? "");
  if (endpoint?.origin !== "https://mcp.figma.com" || endpoint.pathname !== `/mcp/capture/${id}/submit`) return;
  const src = "https://mcp.figma.com/mcp/html-to-design/capture.js";
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.src = src;
  document.head.appendChild(script);
}

export function FigmaPagePreview({ children, className, preparePage }: {
  children: ReactNode;
  className?: string;
  preparePage?: (container: HTMLElement) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    element.dataset.figmaExport = "loading";
    delete element.dataset.exportError;
    async function prepare(container: HTMLElement) {
      await new Promise(requestAnimationFrame);
      if (!active) return;
      const globals = new URLSearchParams(location.search).get("globals")?.split(";") ?? [];
      for (const name of ["locale", "theme"]) {
        const requested = globals.find((entry) => entry.startsWith(`${name}:`))?.split(":")[1];
        const actual = document.documentElement.dataset[name];
        if (requested && requested !== actual) throw new Error(`Story uses ${name}=${actual}, requested ${requested}.`);
      }
      prepareIcons(container);
      await prepareFigmaSvgImages(container);
      if (!active) return;
      const images = Array.from(container.querySelectorAll("img")).filter((image) => {
        const rect = image.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < innerWidth;
      });
      await Promise.all(images.map(async (image) => {
        image.loading = "eager";
        try { await image.decode(); } catch {
          throw new Error(`Image unavailable: ${image.alt || image.currentSrc}`);
        }
      }));
      await document.fonts.ready;
      preparePage?.(container);
      await new Promise(requestAnimationFrame);
    }
    prepare(element).then(() => {
      if (!active) return;
      element.dataset.figmaExport = "ready";
      startRequestedCapture();
    }).catch((error: Error) => {
      if (active) {
        element.dataset.exportError = error.message;
        element.dataset.figmaExport = "error";
      }
    });
    return () => { active = false; };
  }, [preparePage, children]);

  return <div ref={root} className={className} data-figma-export="loading">{children}</div>;
}
