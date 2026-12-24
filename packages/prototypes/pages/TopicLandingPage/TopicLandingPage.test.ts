/* @vitest-environment happy-dom */

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getTopicLandingActivationLine,
  resolveTopicLandingScrollRoot,
  TopicLandingPage,
} from "./TopicLandingPage";
import { createCollectionHeroGallery } from "./CollectionHeroGallery";
import { createRelatedCollectionSections } from "../CollectionPage/relatedCollections.fixture";
import { withAnuaAvailability } from "../CollectionPage/collectionProducts.fixture";
import { createTopicLandingPageFixture } from "./fixtures";

describe("TopicLandingPage scroll root", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("uses the nearest nested scroll container and falls back to window", () => {
    const scrollContainer = document.createElement("div");
    scrollContainer.style.overflowY = "auto";
    const page = document.createElement("div");
    const tabs = document.createElement("div");
    page.append(tabs);
    scrollContainer.append(page);
    document.body.append(scrollContainer);

    expect(resolveTopicLandingScrollRoot(tabs)).toBe(scrollContainer);

    scrollContainer.style.overflowY = "visible";
    expect(resolveTopicLandingScrollRoot(tabs)).toBe(window);
  });

  it("includes a nested scroll container border in the activation line", () => {
    const scrollContainer = document.createElement("div");
    Object.defineProperty(scrollContainer, "clientTop", { value: 1 });
    scrollContainer.getBoundingClientRect = () =>
      ({ top: 116 }) as DOMRect;

    expect(getTopicLandingActivationLine(scrollContainer, 56)).toBe(174);
    expect(getTopicLandingActivationLine(window, 56)).toBe(57);
  });
});

describe("collection Hero selection", () => {
  it("requires twelve distinct featured products with a main image", () => {
    const sample = createTopicLandingPageFixture("en").waterfall.products[0];
    const eligible = Array.from({ length: 11 }, (_, i) => ({ ...sample, id: String(i) }));
    const catalog = [
      ...eligible,
      eligible[0],
      { ...sample, id: "missing-image", image: " " },
      { ...sample, id: "sold-out", availability: "sold-out" as const },
    ];
    expect(createCollectionHeroGallery(catalog)).toBeNull();
    expect(createCollectionHeroGallery([...catalog, { ...sample, id: "twelfth" }])).not.toBeNull();
  });
});

describe("TopicLandingPage collection sections and pagination", () => {
  let container: HTMLDivElement;
  let root: Root;
  const fixture = createTopicLandingPageFixture("en");
  const products = (count: number) => Array.from({ length: count }, (_, index) => ({
    ...fixture.waterfall.products[0]!,
    id: `product-${index}`,
    title: `Product ${index}`,
  }));
  const visibleCount = () => container.querySelectorAll(
    '[data-page-slot="topic-landing-waterfall"] [data-slot="product-card"]',
  ).length;
  const loadMore = () => container.querySelector<HTMLButtonElement>(
    '[data-page-slot="topic-landing-waterfall"] [data-slot="product-list-load-more"] button',
  );

  async function renderProducts(count: number) {
    const items = products(count);
    await act(async () => root.render(createElement(TopicLandingPage, {
      ...fixture,
      showChrome: false,
      hiddenModules: ["hero", "shortcuts", "start-here", "popular-picks", "reviews"],
      waterfall: {
        ...fixture.waterfall,
        products: items,
        productsByTab: { all: items, category: products(63) },
        tabs: [{ value: "all", label: "All" }, { value: "category", label: "Category" }],
      },
    })));
  }

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    window.history.replaceState(null, "", "/");
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it("omits coupon and related collection sections when they have no items", async () => {
    await act(async () => root.render(createElement(TopicLandingPage, {
      ...fixture,
      showChrome: false,
      couponSection: { title: "Empty coupons", cards: [] },
      relatedCollections: { title: "Empty collections", previousLabel: "Previous", nextLabel: "Next", items: [] },
    })));
    expect(container.textContent).not.toContain("Empty coupons");
    expect(container.textContent).not.toContain("Empty collections");
  });

  it("fills the ANUA preview from its in-stock catalog when featured products are unavailable", () => {
    const { relatedCollections } = createRelatedCollectionSections(
      "yami-pages-landing-page-collection-page-k-beauty", "en", "pc", ["brand"],
    );
    const availableImages = fixture.waterfall.products.map(withAnuaAvailability)
      .filter(product => product.availability !== "sold-out")
      .map(product => product.image);
    const images = relatedCollections.items[0].products.map(product => product.src);
    expect(images).toHaveLength(4);
    expect(new Set(images).size).toBe(4);
    expect(availableImages).toEqual(expect.arrayContaining(images));
  });

  it.each([
    { counts: [4, 3, 3, 4, 4, 4], kept: [0, 3, 4, 5], images: 4 },
    { counts: [4, 3, 5, 4], kept: [0, 2, 3], images: 3 },
    { counts: [3, 4, 2, 4], kept: [1, 3], images: 3 },
    { counts: [1, 3, 4, 0], kept: [2], images: 3 },
    { counts: [3, 2, 4], kept: [0, 2], images: 3 },
    { counts: [3, 3, 3, 3], kept: [], images: 0 },
  ])("filters related collections once, then uses one layout for $counts", async ({ counts, kept, images }) => {
    const items = counts.map((count, index) => ({
      id: String(index),
      title: `Collection ${index}`,
      href: `/collections/${index}`,
      products: Array.from({ length: count }, (_, i) => ({ src: `/${index}-${i}.jpg`, alt: "" })),
    }));
    await act(async () => root.render(createElement(TopicLandingPage, {
      ...fixture,
      showChrome: false,
      relatedCollections: { title: "Related Collections", previousLabel: "Previous", nextLabel: "Next", items },
    })));
    const section = Array.from(container.querySelectorAll("h2"))
      .find(heading => heading.textContent === "Related Collections")?.closest("section");
    const cards = Array.from(section?.querySelectorAll("a") ?? []);
    expect(Boolean(section)).toBe(kept.length > 0);
    expect(cards.map(card => card.getAttribute("href"))).toEqual(kept.map(index => items[index].href));
    for (const card of cards) {
      expect(card.dataset.productLayout).toBe(images === 4 ? "grid" : "strip");
      expect(card.querySelectorAll('[data-slot="hero-banner-product"]')).toHaveLength(images);
    }
  });

  it("initially shows at most 60 products and offers remaining products", async () => {
    await renderProducts(61);
    expect(visibleCount()).toBe(60);
    expect(loadMore()).not.toBeNull();
  });

  it.each([0, 55, 60])("shows all %i products without a redundant Load more button", async (count) => {
    await renderProducts(count);
    expect(visibleCount()).toBe(count);
    expect(loadMore()).toBeNull();
  });

  it("adds 60 products at a time and removes Load more after the last batch", async () => {
    await renderProducts(121);
    expect(visibleCount()).toBe(60);

    await act(async () => loadMore()!.click());
    expect(visibleCount()).toBe(120);
    expect(loadMore()).not.toBeNull();

    await act(async () => loadMore()!.click());
    expect(visibleCount()).toBe(121);
    expect(loadMore()).toBeNull();
    const titles = Array.from(container.querySelectorAll(
      '[data-page-slot="topic-landing-waterfall"] [data-slot="product-card-summary"] p a',
    )).map((title) => title.textContent);
    expect(titles).toEqual(products(121).map(({ title }) => title));
  });

  it("keeps each category's pagination independent when switching tabs", async () => {
    await renderProducts(121);
    await act(async () => loadMore()!.click());

    const selectTab = async (label: string) => {
      const trigger = Array.from(container.querySelectorAll<HTMLButtonElement>(
        '[data-page-slot="topic-landing-waterfall"] [role="tab"]',
      )).find((tab) => tab.textContent === label)!;
      await act(async () => trigger.click());
    };

    await selectTab("Category");
    expect(visibleCount()).toBe(60);
    expect(loadMore()).not.toBeNull();
    await act(async () => loadMore()!.click());
    expect(visibleCount()).toBe(63);
    expect(loadMore()).toBeNull();

    await selectTab("All");
    expect(visibleCount()).toBe(120);
    expect(loadMore()).not.toBeNull();
  });
});
