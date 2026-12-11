import { useCallback, useMemo } from "react";
import { MobileHomePreview } from "./MobileHomePreview";
import { createEcommerceHomeFixture, type EcommerceHomeLocale } from "./fixtures";
import { FigmaPagePreview } from "../../src/preview/figma/FigmaPagePreview";
import styles from "./FigmaHomePreview.module.css";

/** Freeze only the Storybook export. Keep the source modules and page content. */
export function FigmaHomePreview({ locale }: { locale: EcommerceHomeLocale }) {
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

  const preparePage = useCallback((container: HTMLElement) => {
    const sections = container.querySelectorAll<HTMLElement>('[data-slot="ecommerce-home-section"]');
    if (sections.length !== home.sections.length || home.sections.some((section, index) => {
      const node = sections[index];
      return node.dataset.kind !== section.kind || !node.offsetHeight || getComputedStyle(node).opacity === "0";
    })) throw new Error("Rendered homepage sections do not match the source fixture.");
    const page = container.querySelector<HTMLElement>('[data-slot="ecommerce-home"]');
    if (page) page.style.setProperty("--export-atmosphere", getComputedStyle(page, "::before").backgroundImage);
  }, [home]);

  return <FigmaPagePreview className={styles.page} preparePage={preparePage}>
    <MobileHomePreview platform="H5" locale={locale} home={home} />
  </FigmaPagePreview>;
}
