import { useLayoutEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import { HeaderSearch, ProductList, Toaster, toast, type HeaderProps, type ProductListItem } from "@yami/design-system";
import { createEcommerceHomeFixture } from "../pages/EcommerceHome";
import { MobileLogo, StorefrontMenu } from "../../design-system/storybook/StorefrontMenu";
import { H5HomeDraftHeader } from "../../design-system/storybook/H5HeaderDrafts";
import { MobileHomePreview } from "../pages/EcommerceHome/MobileHomePreview";
import { CategoryResultsPreview } from "./global-navigation-preview";
import { defaultPicks, historyPicks } from "./new-shopper-reco.fixture";
import styles from "./new-shopper-reco.module.css";
import type { DesignPreviewProps } from "./projects";

const locationIcon = new URL("../../design-system/storybook/header-h5-v1/assets/zipcode.svg", import.meta.url).href;
const recoZipcode = "91789";

function RecoHeader({ header, categoryHref, homeHref }: {
  header: HeaderProps;
  categoryHref: string;
  homeHref: string;
}) {
  const { locale, zipcode, searchLabel, searchPlaceholder, mobileSearchHref } = header;
  const flag = locale.flag.src;
  return (
    <header className={styles.header} lang="en" aria-label={header.ariaLabel}
      data-slot="sticky-storefront-header" data-phone-preview-extend-status="">
      <div className={styles.bar} data-slot="header-mobile-bar">
        <StorefrontMenu locale="en" categoryHref={categoryHref} />
        <a className={styles.brand} data-slot="header-mobile-brand" href={homeHref} target="_self">
          <MobileLogo />
        </a>
        {zipcode && (
          <a className={styles.location} data-slot="header-mobile-zipcode" href={zipcode.href}
            aria-label={`${zipcode.label} ${recoZipcode}`}>
            <img className={styles.icon} src={locationIcon} alt="" width={24} height={24} />
            {recoZipcode}
          </a>
        )}
        <span className={styles.language} data-slot="header-mobile-locale">
          <img src={typeof flag === "string" ? flag : flag.src} alt={locale.flag.alt} width={24} height={24} />
          {locale.label}
        </span>
      </div>
      <div data-slot="header-mobile-search-row">
        <HeaderSearch
          variant="mobile"
          appearance="standard"
          placeholder={searchPlaceholder ?? "Search"}
          searchLabel={searchLabel ?? "Search"}
          openHref={mobileSearchHref}
        />
      </div>
    </header>
  );
}

function subscribeToHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

// Collection pages aren't part of this preview. Keep card links from changing
// Storybook's hash route or taking the shopper out of the current rail.
function handlePreviewLink(event: MouseEvent<HTMLElement>) {
  if (event.target instanceof Element && event.target.closest("a")) {
    event.preventDefault();
    toast.add({ description: "This page isn't included in the preview." });
  }
}

function NewShopperRecoPreview({ id, path, home, hrefFor, onAddToCart }: DesignPreviewProps & { id?: string }) {
  const storyPath = useSyncExternalStore(subscribeToHash, () => window.location.hash.slice(1), () => "/");
  const [storyCartCount, setStoryCartCount] = useState(0);
  const isReco = (path ?? storyPath) === "/reco";
  // Storybook swaps pages inside one scrollable iframe. Canvas remounts it.
  useLayoutEffect(() => {
    if (path === undefined) window.scrollTo({ top: 0, behavior: "instant" });
  }, [path, storyPath]);

  if (!hrefFor && storyPath.startsWith("/categories/all?from=")) {
    return <CategoryResultsPreview locale="en" backHref={storyPath === "/categories/all?from=reco" ? "#/reco" : "#/"} />;
  }
  const categoryHref = hrefFor?.("/categories/all") ?? `#/categories/all?from=${isReco ? "reco" : "home"}`;
  const fixture = home ?? createEcommerceHomeFixture("en");
  const header = home?.header ?? {
    ...fixture.header,
    cart: { ...fixture.header.cart, count: storyCartCount },
  };
  const picks = id === "h5-history" ? historyPicks : defaultPicks;

  function addProduct(product: ProductListItem) {
    if (onAddToCart) {
      onAddToCart(1, {}, product);
    } else {
      setStoryCartCount((count) => count + 1);
      toast.add({ description: "Added to demo cart" });
    }
  }

  return (
    <MobileHomePreview
      platform="H5"
      locale="en"
      home={{ ...fixture, header }}
      hrefFor={hrefFor}
      recoTab={isReco ? "reco" : "home"}
      headerContent={isReco ? (
        <RecoHeader header={header} categoryHref={categoryHref} homeHref={hrefFor?.("/") ?? "#/"} />
      ) : <H5HomeDraftHeader version="v1" locale="en" categoryHref={categoryHref} />}
    >
      {isReco && (
        <Toaster position="top-center" timeout={2000}>
          {picks.map(({ title, products }) => (
            <ProductList
              key={title}
              title={title}
              products={products}
              appearance="standard"
              layout="rail"
              mobileSurface="card"
              imageLoadingStrategy="windowed"
              viewAllHref="#/reco"
              viewAllLabel={`View all ${title}`}
              onClick={handlePreviewLink}
              onAddToCart={(productId) => {
                const product = products.find((item) => item.id === productId);
                if (product) addProduct(product);
              }}
            />
          ))}
        </Toaster>
      )}
    </MobileHomePreview>
  );
}

export default {
  title: "YAMI/design/New Shopper Reco",
  component: NewShopperRecoPreview,
  args: { fixedPreviewMode: "h5", maxPreviewWidth: 767 } as const,
  tags: ["!autodocs", "!test", "preserve-story-name"],
  globals: { locale: "en" as const },
  parameters: {
    layout: "fullscreen",
    controls: { disable: true },
    viewport: { defaultViewport: "yamiMobileLg" },
    project: {
      id: "new-shopper-reco",
      pages: [{ value: "/", label: "Ecommerce Home" }, { value: "/reco", label: "New Shopper Reco" }],
    },
  },
};

export const H5 = {
  name: "H5 · 默认",
  parameters: { __id: "yami-design-new-shopper-reco--h5" },
  args: { id: "h5" },
};

export const H5History = {
  name: "H5 · 有用户历史行为",
  parameters: { __id: "yami-design-new-shopper-reco--h5-history" },
  args: { id: "h5-history" },
};
