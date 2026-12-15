import { page } from "vitest/browser";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";

import "@yami/design-system/styles/fonts.css";
import "@yami/design-system/tokens.css";
import "@yami/design-system/styles/base.css";
import { TopicLandingPage, createTopicLandingPageFixture } from "@yami/prototypes/topic-landing-page";
import { createCollectionHeroGallery } from "../../../packages/prototypes/pages/TopicLandingPage/CollectionHeroGallery";

const imageSrc = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="white"/></svg>');

for (const width of [1280, 390]) {
  test(`first viewport slides and fades together while the Hero image is pending at ${width}px`, async () => {
    const originalViewport = { width: innerWidth, height: innerHeight };
    await page.viewport(width, 900);
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const fixture = createTopicLandingPageFixture("en");
    try {
      flushSync(() => root.render(<TopicLandingPage {...fixture} hero={{ ...fixture.hero, image: { ...fixture.hero.image, src: imageSrc + encodeURIComponent(`<!--pending-${width}-->`) }, backgroundImageSrc: imageSrc }} />));
      const heroImage = container.querySelector<HTMLImageElement>('[data-slot="theme-hero-media"] img')!;
      const tabs = container.querySelector<HTMLElement>('[data-slot="topic-landing-tabs"]')!;
      const tabsTop = tabs.getBoundingClientRect().top;
      expect(heroImage.dataset.imageState).toBe("pending");
      expect(heroImage.loading).toBe("eager");
      expect(heroImage.fetchPriority).toBe("high");
      expect(getComputedStyle(tabs).opacity).toBe("1");
      const scrim = container.querySelector<HTMLElement>('[data-adaptive-image-scrim]')!;
      // The scrim must sample the Hero image outside the copy container, even
      // while its sibling text animates. No ancestor may retain an opacity animation.
      for (let ancestor = scrim.parentElement; ancestor; ancestor = ancestor.parentElement) {
        expect(getComputedStyle(ancestor).animationName).toBe("none");
        expect(getComputedStyle(ancestor).opacity).toBe("1");
      }
      expect(getComputedStyle(scrim).backdropFilter).toBe("blur(16px)");
      const targets = [...container.querySelectorAll<HTMLElement>('[data-initial-fade="true"]')];
      expect(targets.some(target => target.dataset.slot === "topic-landing-tabs-container")).toBe(true);
      const animations = targets.map(target => {
        expect(getComputedStyle(target).animationDuration).toBe("0.35s");
        expect(new DOMMatrixReadOnly(getComputedStyle(target).transform).m42).toBe(24);
        expect(getComputedStyle(target).opacity).toBe("0");
        return target.getAnimations()[0];
      });
      // All content shares the same first paint, including navigation text.
      expect(new Set(animations.map(animation => animation.currentTime)).size).toBe(1);
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = 175;
      }
      const halfwayPositions = targets.map(target => new DOMMatrixReadOnly(getComputedStyle(target).transform).m42);
      expect(halfwayPositions.every(value => value > 0 && value < 24)).toBe(true);
      expect(new Set(halfwayPositions).size).toBe(1);
      expect(tabs.getBoundingClientRect().top).toBeCloseTo(tabsTop, 0);
      for (const animation of animations) animation.finish();
      for (const target of targets) {
        expect(getComputedStyle(target).opacity).toBe("1");
        expect(target.getAnimations()).toHaveLength(0);
        expect(new DOMMatrixReadOnly(getComputedStyle(target).transform).m42).toBe(0);
      }
      const shortcuts = container.querySelector<HTMLElement>('[data-slot="topic-landing-shortcut-rail"]')!;
      expect(shortcuts.dataset.motionInitial).toBe("true");
      expect(container.querySelector('[data-slot="topic-landing-review-list"]')?.getAttribute("data-motion-initial")).toBeNull();
      // Image decoding completes independently of the readable first paint.
      await expect.poll(() => heroImage.dataset.imageState).toBe("loaded");
      expect(tabs.getBoundingClientRect().top).toBeCloseTo(tabsTop, 0);
    } finally {
      root.unmount();
      container.remove();
      await page.viewport(originalViewport.width, originalViewport.height);
    }
  });
}

test("a cached first-screen image has no additional fade", async () => {
  const cached = new Image();
  cached.src = imageSrc;
  await cached.decode();
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const fixture = createTopicLandingPageFixture("en");
  try {
    flushSync(() => root.render(<TopicLandingPage {...fixture} hero={{ ...fixture.hero, image: { ...fixture.hero.image, src: imageSrc }, backgroundImageSrc: imageSrc }} />));
    const image = container.querySelector<HTMLImageElement>('[data-slot="theme-hero-media"] img')!;
    expect(image.dataset.initialImage).toBe("cached");
    expect(getComputedStyle(image).transitionProperty).not.toContain("opacity");
    await expect.poll(() => image.dataset.imageState).toBe("loaded");
  } finally {
    root.unmount();
    container.remove();
  }
});

test("brand collection modules enter once, including inside a scrolling preview", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "height: 400px; overflow-y: auto";
  const root = createRoot(host);
  const fixture = createTopicLandingPageFixture("en");
  try {
    flushSync(() => root.render(
      <TopicLandingPage {...fixture} showChrome={false} waterfall={{ ...fixture.waterfall, catalogFilters: "brand" }} />
    ));
    const main = host.querySelector("main")!;
    const entrances = () => main.getAnimations({ subtree: true }).filter(animation => animation.id === "collection-entrance");
    const initial = entrances();
    expect(initial.length).toBeGreaterThan(0);
    expect(initial.every(animation => animation.effect?.getTiming().duration === 240)).toBe(true);
    const last = main.lastElementChild!;
    const content = last.querySelector<HTMLElement>('[data-collection-entered="pending"]')!;
    const title = content.querySelector<HTMLElement>("[data-section-heading-title]")!;
    const nextPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    // Let nearby content-visibility sections lay out before measuring the title.
    host.scrollTop += last.getBoundingClientRect().top - host.getBoundingClientRect().bottom - 250;
    await nextPaint();
    // A strip of visible padding or a partly visible title must not consume the entrance.
    host.scrollTop += title.getBoundingClientRect().top - host.getBoundingClientRect().bottom + 4;
    await nextPaint();
    expect(content.dataset.collectionEntered).toBe("pending");
    host.scrollTop += title.getBoundingClientRect().height + 16;
    await expect.poll(() => content.dataset.collectionEntered).toBe("true");
    entrances().forEach(animation => animation.finish());
    host.scrollTop = 0;
    await nextPaint();
    last.scrollIntoView({ block: "start" });
    await nextPaint();
    expect(last.getAnimations({ subtree: true }).filter(animation => animation.id === "collection-entrance")).toHaveLength(0);
  } finally {
    root.unmount();
    host.remove();
  }
});

test("the mobile collection gallery only scrolls while visible and keeps its stagger", async () => {
  const viewport = { width: innerWidth, height: innerHeight };
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "height: 300px; overflow-y: auto";
  const root = createRoot(host);
  try {
    await page.viewport(390, 812);
    const { waterfall } = createTopicLandingPageFixture("zh");
    flushSync(() => root.render(<div style={{ height: 900 }}>{createCollectionHeroGallery(waterfall.products)}</div>));
    const tracks = host.getAnimations({ subtree: true });
    expect(tracks.map(track => track.effect?.getTiming().duration)).toEqual([42000, 42000]);
    expect(tracks.map(track => track.effect?.getTiming().delay)).toEqual([0, -3500]);
    const states = () => tracks.map(track => track.playState);
    await expect.poll(states).toEqual(["running", "running"]);
    host.scrollTop = 500;
    await expect.poll(states).toEqual(["paused", "paused"]);
    host.scrollTop = 0;
    await expect.poll(states).toEqual(["running", "running"]);
  } finally {
    root.unmount();
    host.remove();
    await page.viewport(viewport.width, viewport.height);
  }
});

test.each([375, 833, 1280])("collection loading uses the product grid's own placeholders at %ipx", async width => {
  const viewport = { width: innerWidth, height: innerHeight };
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const fixture = createTopicLandingPageFixture("zh");
  const render = (loading: boolean) => flushSync(() => root.render(
    <TopicLandingPage {...fixture}
      collectionLoading={loading}
      showChrome={false}
      hero={{ ...fixture.hero, image: undefined }}
      primaryTabs={{ ...fixture.primaryTabs, items: [] }}
      hiddenModules={["shortcuts", "start-here", "popular-picks"]}
      waterfall={{ ...fixture.waterfall, catalogFilters: "brand", initialRows: 3 }}
    />
  ));
  try {
    await page.viewport(width, 812);
    render(true);
    expect(host.querySelector('main[aria-busy="true"]')).not.toBeNull();
    const skeletons = host.querySelectorAll('[data-slot="product-list-skeleton-item"]');
    expect(skeletons.length).toBeGreaterThan(0);
    expect(host.querySelector('[data-slot="product-card"]')).toBeNull();
    expect(host.querySelector('[data-slot="collection-gallery-hero"] img')).toBeNull();

    render(false);
    expect(host.querySelector('main[aria-busy="true"], [data-slot="product-list-skeleton-item"]')).toBeNull();
    expect(host.querySelectorAll('[data-slot="product-card"]')).toHaveLength(skeletons.length);
    expect(host.querySelector('[data-slot="collection-gallery-hero"] img')).not.toBeNull();
  } finally {
    root.unmount();
    host.remove();
    await page.viewport(viewport.width, viewport.height);
  }
});
