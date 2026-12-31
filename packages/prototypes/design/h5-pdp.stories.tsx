import { useEffect, useState, type PointerEvent } from "react";
import { Button, ButtonLink, useDesktopViewport } from "@yami/design-system";
import { H5V1Header } from "../../design-system/storybook/H5HeaderDrafts";
import { createProductDetailPageFixture, ProductDetailPage } from "../pages/ProductDetailPage";
import { CategoryResultsPreview, useCategoryNavigation } from "./global-navigation-preview";
import type { DesignPreviewProps } from "./projects";
import styles from "./h5-pdp.module.css";

const appIcon = new URL("./assets/yami-app.svg", import.meta.url).href;
const welcomeOffer = new URL("./assets/welcome-offer@3x.png", import.meta.url).href;

// Remaining photos after the six shared Beauty PDP images, in Yami SKU 1127059081 order.
const packagingPhotos = [
  ["b2cc550187ca209b286f373e761d9de5", "外盒背面标签", "Back label of the box"],
  ["b5649180b2ba5e0111443a9697d88e79", "外盒蓝色侧面", "Blue side of the box"],
  ["77d5c1072f09d59b4e5d3d7e929c8c79", "外盒白色侧面", "White side of the box"],
  ["83322817b4f6f46739c70304fc66d966", "独立包装正面斜视图", "Angled view of the mask packet"],
  ["a958e290350f4499bb6a40f6d822c898", "独立包装背面说明", "Back of the mask packet"],
  ["6adc62571a6c02dcc40a6508a1769095", "包装侧面图示", "Illustrations on the side panel"],
  ["0de3490247c30b3e9d49393f788090a2", "扇形展开的 10 片面膜", "Ten mask packets arranged in a fan"],
  ["83659bf229d12288a7047b0ee10c9bab", "浅蓝色外盒斜视图", "Angled view of the light blue box"],
  ["b62740bc6291c03aaf02facfccd1dcb6", "浅蓝色外盒正面", "Front of the light blue box"],
  ["b60017822e8a1b88902207348679cf9e", "浅蓝色外盒背面", "Back of the light blue box"],
  ["4a0b85019965278ac87ec159b90e1ff1", "浅蓝色外盒侧面图示", "Illustrated side of the light blue box"],
  ["532d3714977d5f0e0500e40887e92f78", "外盒深蓝色侧面", "Dark blue side of the box"],
  ["d1daa560b2bf17111f1ca9c1f3bddf9e", "单片面膜袋正面", "Front of the individual sachet"],
  ["0761d45f227472a658c29bb816628c87", "单片面膜袋背面", "Back of the individual sachet"],
] as const;

// In a phone preview, hovering should not undo a selection when the dialog closes.
// React synthesizes pointerenter from both pointerover and pointerout.
function preventThumbnailHover(event: PointerEvent<HTMLDivElement>) {
  const target = event.type === "pointerout" ? event.relatedTarget : event.target;
  if (target instanceof Element && target.closest('[data-slot="product-media-gallery-thumbnail"]')) {
    event.stopPropagation();
  }
}

// Scroll only the thumbnail strip. The browser clamps the first and last items to its edges.
function centerThumbnail(list: HTMLElement, axis: "x" | "y", behavior: ScrollBehavior) {
  const selected = list.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!selected) return;
  const item = selected.getBoundingClientRect();
  const viewport = list.getBoundingClientRect();
  if (axis === "x" && list.scrollWidth > list.clientWidth) {
    const offset = item.left - viewport.left + (item.width - viewport.width) / 2;
    list.scrollTo({ left: list.scrollLeft + offset, behavior });
  } else if (axis === "y" && list.scrollHeight > list.clientHeight) {
    const offset = item.top - viewport.top + (item.height - viewport.height) / 2;
    list.scrollTo({ top: list.scrollTop + offset, behavior });
  }
}

// Limit native touch snapping to the starting photo and its two neighbors.
function limitSwipeDistance(gallery: Element, rail: HTMLElement) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  const clear = () => rail.querySelector("[data-swipe-start]")?.removeAttribute("data-swipe-start");
  let startLeft = 0;
  rail.addEventListener("touchstart", (event) => {
    clear();
    if (event.touches.length === 1) {
      startLeft = rail.scrollLeft;
      rail.querySelector('[data-active="true"]')?.setAttribute("data-swipe-start", "");
    }
  }, options);
  rail.addEventListener("touchend", () => {
    // Taps and vertical page scrolling never fire scrollend on this rail.
    if (rail.scrollLeft === startLeft) clear();
  }, options);
  rail.addEventListener("scrollend", clear, options);
  rail.addEventListener("touchcancel", clear, options);
  gallery.addEventListener("keydown", clear, options);
  return () => {
    controller.abort();
    clear();
  };
}

function followGallerySelection(page: HTMLDivElement | null) {
  const gallery = page?.querySelector('[data-slot="product-media-gallery"]');
  if (!gallery) return;
  const list = page?.classList.contains(styles.thumbnails)
    ? gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-thumbnail-scroller"]') : null;
  const rail = page?.classList.contains(styles.peek)
    ? gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-rail"]') : null;
  const releaseSwipe = rail ? limitSwipeDistance(gallery, rail) : undefined;
  let preview: HTMLElement | null = null;

  // Keep the full-width row aligned as the last photos share the viewport.
  const updateEndOffset = () => {
    if (!rail) return;
    const width = rail.clientWidth;
    const remaining = rail.scrollWidth - width - rail.scrollLeft;
    // Only the last viewport needs a changing offset.
    rail.parentElement?.style.setProperty("--pdp-remaining", `${Math.min(width, Math.max(0, remaining))}px`);
  };

  const updateFades = () => {
    if (!list) return;
    const remaining = list.scrollHeight - list.clientHeight;
    list.toggleAttribute("data-fade-top", remaining > 0 && list.scrollTop > 0.5);
    list.toggleAttribute("data-fade-bottom", remaining > 0 && list.scrollTop < remaining - 0.5);
  };

  rail?.addEventListener("scroll", updateEndOffset, { passive: true });
  list?.addEventListener("scroll", updateFades, { passive: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const resize = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target === rail) {
        updateEndOffset();
      } else if (target === list) {
        centerThumbnail(list, "y", "instant");
        updateFades();
      } else if (target === preview) {
        centerThumbnail(preview, "x", "instant");
      }
    }
  });
  if (rail) resize.observe(rail);
  if (list) resize.observe(list);
  const selection = new MutationObserver((records) => {
    // The preview mounts on demand. Its first resize notification aligns it before paint.
    if (records.some(({ type }) => type === "childList")) {
      if (preview) resize.unobserve(preview);
      preview = gallery.querySelector<HTMLElement>('[data-slot="product-media-preview-thumbnails"]');
      if (preview) resize.observe(preview);
    }
    if (!preview) updateEndOffset();
    if (records.some(({ type }) => type === "attributes")) {
      const behavior = reducedMotion.matches ? "instant" : "smooth";
      if (list) centerThumbnail(list, "y", behavior);
      if (preview) centerThumbnail(preview, "x", behavior);
    }
  });
  selection.observe(gallery, { attributeFilter: ["data-active-index"], childList: true });
  return () => {
    list?.removeEventListener("scroll", updateFades);
    selection.disconnect();
    releaseSwipe?.();
    rail?.removeEventListener("scroll", updateEndOffset);
    rail?.parentElement?.style.removeProperty("--pdp-remaining");
    resize.disconnect();
  };
}

function FloatingActions({ locale }: Pick<DesignPreviewProps, "locale">) {
  const zh = locale === "zh";
  const [showApp, setShowApp] = useState(false);

  useEffect(() => {
    // Ignore elastic overscroll at both ends and scrolling inside the gallery.
    const scrollPosition = () => Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    let previous = scrollPosition();
    let travel = 0;
    const onScroll = () => {
      const current = scrollPosition();
      const delta = current - previous;
      if (delta === 0) return;
      previous = current;

      // Count only uninterrupted travel in one direction, including the first reveal.
      if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
      travel += delta;
      if (current === 0 || travel <= -24) setShowApp(false);
      else if (travel >= 64) setShowApp(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={styles.floatingActions} data-slot="pdp-floating-actions">
      <Button
        disabled
        className={styles.shopInApp}
        variant="secondary"
        size="lg"
        inert={!showApp}
        leftIcon={<img className={styles.appIcon} src={appIcon} width={32} height={32} alt="" />}
      >
        {zh ? "在 App 内购物" : "Shop in the App"}
      </Button>
      <ButtonLink
        className={styles.offerButton}
        size="lg"
        variant="secondary"
        form="icon"
        href="https://m.yami.com/us/en/story/pgZ6Y3m82?type=story"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={zh ? "查看新人优惠" : "View welcome offer"}
      >
        <img src={welcomeOffer} width={64} height={48} alt="" />
      </ButtonLink>
    </div>
  );
}

function H5ProductDetail({ locale, id, hrefFor, onAddToCart }: DesignPreviewProps & { id: "v1" | "v2" }) {
  const desktop = useDesktopViewport();
  const sideThumbnails = id === "v1";
  const { categoriesOpen, categoryHref } = useCategoryNavigation(hrefFor);
  if (categoriesOpen) return <CategoryResultsPreview locale={locale} backHref="#/" />;

  const product = createProductDetailPageFixture(locale);
  const images = [
    ...product.images.map(({ id, src, alt }) => ({ id, src, alt })),
    ...packagingPhotos.map(([hash, zh, en]) => ({
      id: hash,
      src: `https://cdn.yamibuy.net/item/${hash}_757x757.webp`,
      alt: locale === "zh" ? `Torriden 面膜${zh}` : `Torriden Dive In Mask — ${en}`,
    })),
  ];

  return (
    <ProductDetailPage
      {...product}
      headerContent={desktop ? undefined : (
        <>
          <div className={styles.navigation} data-slot="sticky-storefront-header">
            <H5V1Header
              layout="standard"
              locale={locale}
              categoryHref={categoryHref}
              searchHref={hrefFor?.("/search/all") ?? product.header.mobileSearchHref}
              cartHref={hrefFor?.("/cart") ?? `./iframe.html?id=yami-pages-cart--mobile&viewMode=story&globals=locale:${locale}`}
            />
          </div>
          <FloatingActions locale={locale} />
        </>
      )}
      className={sideThumbnails ? styles.thumbnails : styles.peek}
      ref={desktop ? undefined : followGallerySelection}
      images={images}
      // Keep the H5 prototype on its compact purchase controls. The Beauty PC
      // fixture now opts into the Beauty quantity picker and brand-row actions.
      quantityPicker={undefined}
      showBuyNow={false}
      shareActionsPlacement={undefined}
      stockNotice={undefined}
      onAddToCart={onAddToCart}
      onPointerOverCapture={sideThumbnails ? preventThumbnailHover : undefined}
      onPointerOutCapture={sideThumbnails ? preventThumbnailHover : undefined}
    />
  );
}

export default {
  id: "yami-design-h5-pdp",
  title: "YAMI/design/H5 PDP Optimization",
  component: H5ProductDetail,
  args: { fixedPreviewMode: "h5", maxPreviewWidth: 767 } as const,
  tags: ["!autodocs", "!test", "preserve-story-name"],
  parameters: {
    layout: "fullscreen",
    controls: { disable: true },
    viewport: { defaultViewport: "yamiMobile" },
    project: {
      id: "h5-pdp",
      description: "Product gallery layouts for the beauty product detail page.",
      pages: [{ value: "/", label: "Product Detail · Beauty" }],
    },
  },
};

export const V1 = {
  name: "V1 · Side Thumbnails",
  parameters: { __id: "yami-design-h5-pdp--v1" },
  args: { id: "v1", description: "Select a thumbnail to change the main photo." } as const,
};

export const V2 = {
  name: "V2 · Swipe Gallery",
  parameters: { __id: "yami-design-h5-pdp--v2" },
  args: { id: "v2", description: "Swipe to browse photos or tap to view them full screen." } as const,
};
