import type { ComponentProps, ReactNode } from "react";
import type { PDPMobileDescriptionData } from "./components/PDPDescription/mobile/PDPMobileDescription.types";

import type {
  FooterProps,
  HeaderProps,
  ProductListItem,
  ProductMediaGalleryItem,
  ProductReviewSectionProps,
} from "@yami/design-system";
import type { PDPPromotionProps } from "./components/PDPPromotion";
import type {
  GiftCardPriceProps,
  VVIPPriceProps,
} from "./components/ProductPricing";

export interface ProductDetailBreadcrumbItem {
  label: string;
  href?: string;
}

export interface ProductDetailOption {
  label: string;
  value: string;
  unavailable?: boolean;
}

export interface ProductDetailOptionGroup {
  id: string;
  label: string;
  value: string;
  options: readonly ProductDetailOption[];
}

export interface ProductDetailSpecification {
  label: string;
  value: string;
}

export interface ProductDetailNutrition {
  title: string;
  servingSize: string;
  servingSizeLabel: string;
  servingsPerContainer: string;
  amountPerServingLabel: string;
  calories: { label: string; value: string };
  dailyValueLabel: string;
  rows: readonly { label: string; amount?: string; dailyValue?: string; indented?: boolean; groupStart?: boolean }[];
  dailyValueNote: string;
  note: string;
  sourceHref: string;
  sourceLabel: string;
}

export interface ProductDetailIngredients {
  title: string;
  body: string;
  allergenLabel: string;
  allergens: string;
  sourceHref: string;
  sourceLabel: string;
}

export interface ProductDetailRegion {
  label: string;
  value: string;
  iconSrc: string;
}

export interface ProductDetailBrandSection {
  title: string;
  /** Language of the brand name when it differs from the page language. */
  titleLang?: string;
  /** Optional decorative brand mark shown in the center of the section heading. */
  logo?: {
    src: string;
    width: number;
    height: number;
  };
  aboutLabel: string;
  description: string;
  products: ProductListItem[];
  viewAllHref?: string;
  viewAllLabel: string;
  previousLabel: string;
  nextLabel: string;
}

export interface ProductDetailPageCopy {
  galleryLabel: string;
  thumbnailsLabel: string;
  previousImage: string;
  nextImage: string;
  openImagePreview: string;
  closeImagePreview: string;
  ratingLabel: string;
  writeReview: string;
  bestBefore: string;
  productHighlights: string;
  specifications: string;
  disclaimer: string;
  disclaimerBody: string;
  addToFavorites: string;
  share: string;
  shareWeibo: string;
  shareFacebook: string;
  shareEmail: string;
  shareWechat: string;
  getAffiliateLink: string;
  quantity: string;
  decreaseQuantity: string;
  increaseQuantity: string;
  addToCart: string;
  buyNow: string;
  optionSoldOut?: string;
  optionOtherCombination?: string;
  seller: string;
  shipTo: string;
  deliveryEstimate: string;
  serviceGuarantees: readonly string[];
  viewDetails: string;
  tags: string;
  showAllTags: string;
  showFewerTags: string;
  recommendations: string;
  recentlyViewed: string;
  viewAll: string;
}

export interface ProductDetailPageProps
  extends Omit<ComponentProps<"div">, "children"> {
  contentMaxWidth?: number | string;
  header: HeaderProps;
  headerContent?: ReactNode;
  footer?: FooterProps;
  breadcrumb: readonly ProductDetailBreadcrumbItem[];
  images: readonly ProductMediaGalleryItem[];
  brand: string;
  brandHref?: string;
  title: string;
  ranking: string;
  rating: number;
  ratingCount: string;
  soldCount: string;
  priceCurrent: string;
  priceOriginal: string;
  discountLabel: string;
  giftCardPrice?: Pick<GiftCardPriceProps, "label" | "price" | "detailsLabel" | "description">;
  vvipPrice?: Pick<VVIPPriceProps, "label" | "price" | "endsTodayLabel" | "actionLabel">;
  promotions?: Pick<PDPPromotionProps, "coupon" | "discountCode" | "gifts" | "divided">;
  optionGroups: readonly ProductDetailOptionGroup[];
  onAddToCart?: (quantity: number, options: Record<string, string>) => void;
  onBuyNow?: (quantity: number, options: Record<string, string>) => void;
  /** "beauty": PC 描边步进器（可直接输入数字）+ Mobile 下拉选择；默认沿用原步进器。 */
  quantityPicker?: "stepper" | "beauty";
  /** 显示「立即购买 / Buy Now」按钮；默认不显示。 */
  showBuyNow?: boolean;
  /** PC 分享操作（Affiliate / 分享 / 收藏）的位置："utility" 面包屑行右侧（默认），"brand" 品牌行右侧。 */
  shareActionsPlacement?: "utility" | "brand";
  /** 数量选择器下方的库存提示，仅 quantityPicker="beauty" 时显示。 */
  stockNotice?: string;
  /** Complete SKU inventory; omitted combinations are unavailable. Overrides option.unavailable. */
  skus?: readonly {
    options: Readonly<Record<string, string>>;
    available: boolean;
  }[];
  bestBefore: string;
  /** PC 端隐藏的内容；Mobile 不受影响。 */
  desktopHidden?: {
    bestBefore?: boolean;
    /** 购买框中的 Tags 与 Region。 */
    purchaseMetadata?: boolean;
    detailSections?: readonly ("highlights" | "specifications" | "nutrition" | "ingredients" | "disclaimer")[];
  };
  highlights: readonly string[];
  specifications: readonly ProductDetailSpecification[];
  nutrition?: ProductDetailNutrition;
  /** Existing label translations available to the Mobile nutrition sheet. */
  nutritionTranslations?: Partial<Record<"en" | "zh", ProductDetailNutrition>>;
  ingredients?: ProductDetailIngredients;
  /** "About This Item" module. On Mobile it replaces the detail disclosures. */
  mobileDescription?: PDPMobileDescriptionData;
  /** Where "About This Item" is shown. Default `["mobile"]`. */
  mobileDescriptionPlatforms?: readonly ("desktop" | "mobile")[];
  serviceDetailsHref?: string;
  purchaseTags?: readonly string[];
  region?: ProductDetailRegion;
  recommendations: ProductListItem[];
  frequentlyBoughtTogetherCount?: 2 | 3 | 4;
  onAddFrequentlyBoughtTogether?: (productIds: string[]) => void;
  recentlyViewed?: ProductListItem[];
  reviewSection?: ProductReviewSectionProps;
  brandSection?: ProductDetailBrandSection;
  copy: ProductDetailPageCopy;
}
