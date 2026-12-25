import type { FooterProps, HeaderProps } from "@yami/design-system";

export type CartLocale = "zh" | "en";
export interface CartItemData {
  id: string;
  merchantId: string;
  title: string;
  href: string;
  image: string;
  attributes: string[];
  priceCents: number;
  originalPriceCents?: number;
  quantity: number;
  maxQuantity: number;
  selected: boolean;
  availability: "available" | "sold-out" | "delisted";
  lowStock?: boolean;
  notifyAvailable?: boolean;
}
export interface CartReorderItem extends CartItemData {
  category: string;
  purchaseCount: number;
}
export interface CartMerchant {
  id: string;
  title: string;
  origin: string;
  href: string;
  shippingCents: number;
  freeShippingCents: number;
}
export interface CartCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  minSubtotalCents: number;
  /** For seller-specific offers, only this part of the basket counts toward the minimum. */
  qualifyingSubtotalCents?: number;
  discountCents: number;
  /** Localized display date supplied by the fixture or host. */
  validUntil?: string;
}
export interface CartPageProps {
  locale: CartLocale;
  header: HeaderProps;
  footer: FooterProps;
  merchants: CartMerchant[];
  initialItems: CartItemData[];
  initialSavedItems: CartItemData[];
  /** Reports the demonstration basket to a host that persists it across pages. */
  onCartChange?: (items: CartItemData[], savedItems: CartItemData[]) => void;
  /** Desktop hosts can continue to checkout and share the committed coupon. */
  onCheckout?: () => void;
  couponSelection?: { id: string | null; saved: string[]; onChange: (id: string | null, saved: string[]) => void };
  recommendations: CartItemData[];
  history: CartItemData[];
  favorites: CartItemData[];
  /** Local example purchase history; independent of browsing history. */
  reorderItems?: CartReorderItem[];
  frequentlyBoughtItems?: CartReorderItem[];
  coupons: CartCoupon[];
  /** Account state supplied by the host; previewing it does not authenticate a user. */
  signedIn?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  initialPageTab?: "cart" | "reorder";
  initialCollection?: "recommended" | "saved" | "history" | "favorites";
  initialDrawer?: "coupons" | "unavailable" | "protection" | "summary" | null;
}
