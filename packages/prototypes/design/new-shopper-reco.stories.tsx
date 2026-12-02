import { useSyncExternalStore } from "react";
import { StickyStorefrontHeader } from "@yami/design-system";
import { createEcommerceHomeFixture } from "../pages/EcommerceHome";
import { StorefrontMenu } from "../../design-system/storybook/StorefrontMenu";
import { H5HomeDraftHeader } from "../../design-system/storybook/H5HeaderDrafts";
import { MobileHomePreview } from "../pages/EcommerceHome/MobileHomePreview";
import { CategoryResultsPreview } from "./global-navigation-preview";
import type { DesignPreviewProps } from "./projects";

function subscribeToHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

function NewShopperRecoPreview({ path, home, hrefFor }: DesignPreviewProps) {
  const storyPath = useSyncExternalStore(subscribeToHash, () => window.location.hash.slice(1), () => "/");
  const isReco = (path ?? storyPath) === "/reco";
  if (!hrefFor && storyPath.startsWith("/categories/all?from=")) {
    return <CategoryResultsPreview locale="en" backHref={storyPath === "/categories/all?from=reco" ? "#/reco" : "#/"} />;
  }
  const categoryHref = hrefFor?.("/categories/all") ?? `#/categories/all?from=${isReco ? "reco" : "home"}`;
  return <MobileHomePreview platform="H5" locale="en" home={home} hrefFor={hrefFor}
    recoTab={isReco ? "reco" : "home"}
    headerContent={isReco ? <StickyStorefrontHeader {...(home ?? createEcommerceHomeFixture("en")).header}
      data-phone-preview-extend-status="" style={{ backgroundColor: "var(--surface-primary)" }}
      mobileVariant="h5-menu" homeHref={hrefFor?.("/") ?? "#/"}
      mobileMenuTrigger={<StorefrontMenu locale="en" categoryHref={categoryHref} />}
      mobileSearchHref={hrefFor?.("/search/all") ?? "./iframe.html?id=yami-pages-search--mobile-discovery&viewMode=story&globals=locale:en"} />
      : <H5HomeDraftHeader version="v1" locale="en" categoryHref={categoryHref} />} />;
}

export default {
  title: "YAMI/design/New Shopper Reco",
  component: NewShopperRecoPreview,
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
  name: "H5 · Reco Tab",
  parameters: { __id: "yami-design-new-shopper-reco--h5" },
  args: { id: "h5", fixedPreviewMode: "h5", maxPreviewWidth: 767 } as const,
};
