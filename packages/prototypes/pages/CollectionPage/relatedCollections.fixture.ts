import { createExploreMoreProducts } from "../TopicLandingPage/exploreMore.fixture";
import type { TopicLandingPageLocale } from "../TopicLandingPage/fixtures";
import type { TopicLandingPageProps } from "../TopicLandingPage/TopicLandingPage.types";
import { keywordGroups, withAnuaAvailability } from "./collectionProducts.fixture";
import catalog from "./k-beauty.products.json";
import { beautyProductsById, localizedBeautyProduct } from "./localizedBeautyProduct";

interface Collection {
  id: "k-beauty" | "brand" | keyof typeof keywordGroups;
  en: string;
  zh: string;
  relatedIds?: string[];
  featuredIds: string[];
}

const collections: Collection[] = [
  { id: "k-beauty", en: "K-Beauty", zh: "K-Beauty", featuredIds: [] },
  { id: "brand", en: "ANUA", zh: "ANUA", featuredIds: ["1022281871", "1022500901", "1022446461"] },
  { id: "skin1004", en: "SKIN1004", zh: "SKIN1004", featuredIds: ["1022190081", "1022190061", "1022738691", "1022190131"] },
  { id: "romand", en: "rom&nd", zh: "rom&nd", featuredIds: ["1194269971", "1023244621", "1194270051", "1194270391"] },
  { id: "toners", en: "Toners", zh: "爽肤水", featuredIds: ["1022281871", "1022138761", "1030425321", "1022215801"] },
  { id: "sun-serums", en: "Sun Serums", zh: "防晒精华", featuredIds: ["1022431511", "1022685961", "5196078061", "1180045951"] },
  { id: "lip-tints", en: "Lip Tints", zh: "唇釉", relatedIds: ["k-beauty", "brand", "romand"], featuredIds: ["1194269971", "1194337511", "1194226491", "1023140441"] },
];

function collectionProducts(id: Collection["id"], locale: TopicLandingPageLocale) {
  if (id === "brand") return createExploreMoreProducts(locale).products.map(withAnuaAvailability);
  if (id === "k-beauty") return catalog.map(product => localizedBeautyProduct(product, locale));
  return keywordGroups[id].flatMap(group => group.ids.map(productId => {
    const product = beautyProductsById.get(productId);
    if (!product) throw new Error(`Missing beauty product ${productId} in ${id}`);
    return localizedBeautyProduct(product, locale);
  }));
}

function previewProducts(collection: Collection, locale: TopicLandingPageLocale) {
  const products = collectionProducts(collection.id, locale);
  const byId = new Map(products.map(product => [product.id, product]));
  // Prefer the curated order, then fill missing slots from the same collection.
  const candidates = new Set([...collection.featuredIds, ...byId.keys()]);
  const previews = [];
  for (const id of candidates) {
    const product = byId.get(id);
    if (!product || (product.availability ?? "available") !== "available") continue;
    const src = typeof product.image === "string" ? product.image : product.image?.src;
    if (!src?.trim()) continue;
    previews.push({ src, alt: product.imageAlt ?? "" });
    if (previews.length === 4) break;
  }
  return previews;
}

type Device = "pc" | "mobile";

const storyId = (id: string) => `yami-pages-landing-page-collection-page-${id}`;

export function createRelatedCollectionSections(
  currentComponentId: string,
  locale: TopicLandingPageLocale,
  device: Device,
  relatedCollectionIds?: string[],
) {
  const current = collections.find(collection => storyId(collection.id) === currentComponentId);
  const relatedIds = relatedCollectionIds ?? current?.relatedIds;
  const related = collections.filter(collection =>
    collection !== current && (relatedIds?.includes(collection.id) ?? true),
  );
  const items = related.map(collection => ({
    id: collection.id,
    title: collection[locale],
    href: `./?path=/story/${storyId(collection.id)}--${device}&globals=locale:${locale};viewport.value:${device === "pc" ? "yamiDesktopMd" : "yamiMobile"}`,
    target: "_top" as const,
    products: previewProducts(collection, locale),
  }));
  return {
    relatedCollections: {
      title: locale === "zh" ? "相关专辑" : "Related Collections",
      previousLabel: locale === "zh" ? "上一组专辑" : "Previous collections",
      nextLabel: locale === "zh" ? "下一组专辑" : "Next collections",
      items,
    },
    relatedKeywords: {
      title: locale === "zh" ? "探索更多" : "Explore More",
      items: items.map(({ title, href, target }) => ({ label: title, href, target })),
    },
  } satisfies Pick<TopicLandingPageProps, "relatedCollections" | "relatedKeywords">;
}
