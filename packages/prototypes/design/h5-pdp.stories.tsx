import type { PointerEvent } from "react";
import { useDesktopViewport } from "@yami/design-system";
import { H5V1Header } from "../../design-system/storybook/H5HeaderDrafts";
import { createProductDetailPageFixture, ProductDetailPage } from "../pages/ProductDetailPage";
import { CategoryResultsPreview, useCategoryNavigation } from "./global-navigation-preview";
import type { DesignPreviewProps } from "./projects";
import styles from "./h5-pdp.module.css";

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

function followSelectedThumbnail(page: HTMLDivElement | null) {
  const gallery = page?.querySelector('[data-slot="product-media-gallery"]');
  if (!gallery) return;
  const list = page?.classList.contains(styles.thumbnails)
    ? gallery.querySelector<HTMLElement>('[data-slot="product-media-gallery-thumbnail-scroller"]') : null;
  let preview: HTMLElement | null = null;

  const updateFades = () => {
    if (!list) return;
    const remaining = list.scrollHeight - list.clientHeight;
    list.toggleAttribute("data-fade-top", remaining > 0 && list.scrollTop > 0.5);
    list.toggleAttribute("data-fade-bottom", remaining > 0 && list.scrollTop < remaining - 0.5);
  };

  list?.addEventListener("scroll", updateFades, { passive: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const resize = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target === list) {
        centerThumbnail(list, "y", "instant");
        updateFades();
      } else if (target === preview) {
        centerThumbnail(preview, "x", "instant");
      }
    }
  });
  if (list) resize.observe(list);
  const selection = new MutationObserver((records) => {
    // The preview mounts on demand. Its first resize notification aligns it before paint.
    if (records.some(({ type }) => type === "childList")) {
      if (preview) resize.unobserve(preview);
      preview = gallery.querySelector<HTMLElement>('[data-slot="product-media-preview-thumbnails"]');
      if (preview) resize.observe(preview);
    }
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
    resize.disconnect();
  };
}

function H5ProductDetail({ locale, id, hrefFor, onAddToCart }: DesignPreviewProps & { id: "v1" | "v2" }) {
  const desktop = useDesktopViewport();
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
        <div className={styles.navigation} data-slot="sticky-storefront-header">
          <H5V1Header
            layout="standard"
            locale={locale}
            categoryHref={categoryHref}
            searchHref={hrefFor?.("/search/all") ?? product.header.mobileSearchHref}
            cartHref={hrefFor?.("/cart") ?? `./iframe.html?id=yami-pages-cart--mobile&viewMode=story&globals=locale:${locale}`}
          />
        </div>
      )}
      className={id === "v1" ? styles.peek : styles.thumbnails}
      ref={desktop ? undefined : followSelectedThumbnail}
      images={images}
      onAddToCart={onAddToCart}
      onPointerOverCapture={id === "v2" ? preventThumbnailHover : undefined}
      onPointerOutCapture={id === "v2" ? preventThumbnailHover : undefined}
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
  name: "V1 · Swipe Gallery",
  parameters: { __id: "yami-design-h5-pdp--v1" },
  args: { id: "v1", description: "Swipe to browse photos or tap to view them full screen." } as const,
};

export const V2 = {
  name: "V2 · Side Thumbnails",
  parameters: { __id: "yami-design-h5-pdp--v2" },
  args: { id: "v2", description: "Select a thumbnail to change the main photo." } as const,
};
