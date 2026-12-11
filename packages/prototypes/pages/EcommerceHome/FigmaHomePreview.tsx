import { useEffect, useMemo, useRef } from "react";
import { MobileHomePreview } from "./MobileHomePreview";
import { createEcommerceHomeFixture, type EcommerceHomeLocale } from "./fixtures";
import { prepareFigmaSvgImages } from "./prepareFigmaSvgImages";
import styles from "./FigmaHomePreview.module.css";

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

/** Freeze only the Storybook export. Keep the source modules and page content. */
export function FigmaHomePreview({ locale }: { locale: EcommerceHomeLocale }) {
  const root = useRef<HTMLDivElement>(null);
  const home = useMemo(() => {
    const fixture = createEcommerceHomeFixture(locale);
    fixture.hero.autoAdvance = false;
    fixture.hero.imageLoadingStrategy = "native";
    fixture.shortcutRail.imageLoadingStrategy = "native";
    for (const section of fixture.sections) {
      if (section.kind !== "billboard") section.props.imageLoadingStrategy = "native";
      if (section.kind === "social") {
        section.props.cards = section.props.cards.map((card) => ({
          ...card,
          // The fixture CDN serves these posters without CORS headers. Figma
          // needs the same image bytes on the Storybook origin to import them.
          posterSrc: typeof card.posterSrc === "string" && card.posterSrc.startsWith("https://cdn.yamibuy.net/vod/")
            ? new URL(`./assets/social-posters/${new URL(card.posterSrc).pathname.split("/").pop()}`, import.meta.url).href
            : card.posterSrc,
          videoSrc: undefined,
          images: undefined,
        }));
      }
    }
    return fixture;
  }, [locale]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    element.dataset.figmaExport = "loading";
    delete element.dataset.exportError;
    async function prepare(container: HTMLElement) {
      await new Promise(requestAnimationFrame);
      if (!active) return;
      const sections = container.querySelectorAll<HTMLElement>('[data-slot="ecommerce-home-section"]');
      if (sections.length !== home.sections.length || home.sections.some((section, index) => {
        const node = sections[index];
        return node.dataset.kind !== section.kind || !node.offsetHeight || getComputedStyle(node).opacity === "0";
      })) throw new Error("Rendered homepage sections do not match the source fixture.");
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
      const page = container.querySelector<HTMLElement>('[data-slot="ecommerce-home"]');
      if (page) page.style.setProperty("--export-atmosphere", getComputedStyle(page, "::before").backgroundImage);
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
  }, [home]);

  return <div ref={root} className={styles.page} data-figma-export="loading">
    <MobileHomePreview platform="H5" locale={locale} home={home} />
  </div>;
}
