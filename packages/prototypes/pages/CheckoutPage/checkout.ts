import type { CartCoupon } from "../CartPage/CartPage.types";
import { couponApplies } from "../CartPage/cart-totals";
import { addressBook, type Address } from "./addresses";
import { canQuote, deliveryArea, shippingQuote } from "./delivery";
export { addressBook, addressErrors, addressWarning, blankAddress, countryDefaults, countries, locations,
  normalizeAddress, postalCode, regions, removeAddress, streetErrors, type Address, type Country, type PostalAddress, type StreetAddress } from "./addresses";
export { formatCartMoney as money } from "../CartPage/cart-totals";

export type Locale = "zh" | "en";
export const scenarios = [
  "default", "multi-package", "no-address", "single-address", "undeliverable", "long-address", "canada", "credits", "high-balance",
  "mixed-merchants", "gift", "payment-error", "payment-unavailable", "no-coupons", "price-change", "submit-error", "loading", "empty", "error",
] as const;
export type Scenario = typeof scenarios[number];
export const paymentMethods = ["card", "google", "paypal", "wechat", "alipay", "cash"] as const;
export type Payment = typeof paymentMethods[number];
export type Shipping = "standard" | "express";

export function addressIssue(address: Address | undefined, locale: Locale) {
  if (!address) return locale === "zh" ? "请先添加配送地址" : "Add a shipping address to continue.";
  const area = deliveryArea(address);
  if (area === "invalid") return locale === "zh" ? "请先修正配送地址" : "Correct your shipping address to continue.";
  if (area === "blocked") return locale === "zh" ? "该地址暂不支持配送，请更换地址" : "We can’t deliver to this address. Choose another address.";
  return "";
}

const maskId = "090012ed3cd043cc3ee4ed514a5d56a9";
const products = [
  {
    id: "6400b84dacddba6b0807a48b12ffa7cc",
    brand: { zh: "丸久小山园", en: "Marukyu Koyamaen" },
    zh: "日本丸久小山园 青岚石磨抹茶粉 40g 点茶、冲饮及烘焙用",
    en: "Aoarashi Stone-Ground Matcha for Tea and Baking, 40 g",
    specs: { zh: ["包装类型 · 罐装", "种类 · 青岚 40g"], en: ["Packaging · Tin", "Variety · Aoarashi, 40 g"] },
    price: 3299, original: 3999, quantity: 3,
  },
  {
    id: "6ea95d573b690d42209a2aeb0e6bb96e",
    brand: { zh: "AOZEN", en: "AOZEN" },
    zh: "纯抹茶粉 40g + 川岛屋日本立茶筅 日式抹茶点茶套组",
    en: "Japanese Matcha Set with Pure Matcha Powder, 40 g, and Bamboo Whisk",
    specs: { zh: ["规格 · 1 份", "类型 · 抹茶粉 + 茶筅套组"], en: ["Size · 1 set", "Type · Matcha and whisk"] },
    price: 2798, quantity: 3,
  },
  {
    id: "d7f9ad27c8d4fe23943523d914312a5d",
    brand: { zh: "辻利茶舖", en: "Tsujiri" },
    zh: "京都宇治抹茶粉 30g", en: "Kyoto Uji Matcha Powder, 30 g",
    specs: { zh: ["规格 · 30g"], en: ["Size · 30 g"] },
    price: 969, quantity: 2,
  },
  {
    id: "57fea5744e5ca5f7c50aeba0514a898d",
    brand: { zh: "均衡大师", en: "Balance Master" },
    zh: "BALANCE MASTER 五十铃有机抹茶粉 30g 茶道级薄茶",
    en: "Isuzu Organic Matcha Powder for Usucha, 30 g",
    specs: { zh: ["口味 · 五十铃"], en: ["Flavor · Isuzu"] },
    price: 1429, original: 1499, quantity: 1,
  },
  {
    id: maskId,
    brand: { zh: "敷尔佳", en: "Voolga" },
    zh: "VOOLGA 白膜 医用透明质酸钠修复贴 5片装",
    en: "Sodium Hyaluronate Repair Masks, 5 Sheets",
    specs: { zh: ["片数 · 5 片", "款式 · 白膜"], en: ["Count · 5 sheets", "Style · White mask"] },
    price: 1214, original: 2099, quantity: 2,
  },
];

export function createPackages(scenario: Scenario) {
  const area = deliveryArea(addressBook(scenario)[0]);
  const items = products.map(product => {
    const changed = scenario === "price-change" && product.id === maskId;
    return {
      ...product, image: `https://cdn.yamibuy.net/item/${product.id}_208x208.webp`,
      previousPrice: changed ? product.price : undefined,
      price: changed ? product.price + 200 : product.price,
    };
  });
  const groups = scenario === "multi-package" ? [items.slice(0, 3), items.slice(3)] : [items];
  return groups.map((items, index) => ({
    id: `yami-${index}`, items, quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    area, expressFee: index === 0 ? 0 : 599,
    shipping: !canQuote(area) ? null : index === 0 && area === "local" ? "express" as const : "standard" as const,
  }));
}
export type Parcel = ReturnType<typeof createPackages>[number] & {
  seller?: string;
  standardFee?: number;
  revision?: number;
};

export function checkoutCoupons(subtotal: number, locale: Locale): CartCoupon[] {
  const zh = locale === "zh";
  return [
    {
      id: "save20", code: "DEMO20", title: zh ? "立享 20% OFF" : "20% off",
      description: zh ? "亚米自营商品通用，特殊商品除外" : "Applies to items sold by Yami. Some items are excluded.",
      validUntil: zh ? "01/01/2028 16:00" : "Jan 1, 2028, 4:00 PM",
      minSubtotalCents: 0, qualifyingSubtotalCents: subtotal, discountCents: Math.round(subtotal / 5),
    },
    {
      id: "save10", code: "DEMO10", title: zh ? "满 $100 减 $10" : "$10 off $100",
      description: zh ? "亚米自营商品满 $100 可用，运费和税费不计入门槛" : "Spend $100 on items sold by Yami, before shipping and tax.",
      validUntil: zh ? "12/31/2026 23:59" : "Dec 31, 2026, 11:59 PM",
      minSubtotalCents: 10000, qualifyingSubtotalCents: subtotal, discountCents: 1000,
    },
  ];
}

export function merchandiseTotal(parcels: Parcel[]) {
  return parcels.reduce((sum, parcel) => sum + parcel.items.reduce((amount, item) => amount + item.price * item.quantity, 0), 0);
}

export function yamiMerchandiseTotal(parcels: Parcel[]) {
  return merchandiseTotal(parcels.filter(parcel => !parcel.seller));
}

export type Credits = { giftBalance: number; points: number; useGift: boolean; usePoints: boolean; redeemed?: boolean };
export function initialCredits(scenario: Scenario): Credits {
  if (scenario === "high-balance") return { giftBalance: 20000, points: 20000, useGift: true, usePoints: false };
  if (scenario === "mixed-merchants") return { giftBalance: 2500, points: 20000, useGift: false, usePoints: false };
  const enabled = scenario === "credits";
  return { giftBalance: enabled ? 2500 : 0, points: enabled ? 600 : 11, useGift: false, usePoints: false };
}

export const minimumPoints = 200;
export const demoGiftCard = { code: "GIFT25", pin: "123", value: 2500 };

// One demo point covers one cent of Yami-shipped merchandise after coupons.
// Only gift credit can also cover other sellers, shipping and tax.
export function calculateCheckout(parcels: Parcel[], credits: Credits, coupon?: CartCoupon) {
  const subtotal = merchandiseTotal(parcels);
  const quantity = parcels.reduce((sum, parcel) => sum + parcel.quantity, 0);
  const quotes = parcels.map(parcel => shippingQuote(parcel));
  const shippingPending = quotes.some(quote => !quote);
  const shipping = quotes.reduce((sum, quote) => sum + (quote?.fee ?? 0), 0);
  const yamiSubtotal = yamiMerchandiseTotal(parcels);
  // Checkout coupons specify a Yami subtotal. Cart-wide offers split proportionally,
  // rounding the Yami share once and leaving the remaining cents to other sellers.
  const yamiOnly = coupon?.qualifyingSubtotalCents !== undefined;
  const discountBase = yamiOnly ? yamiSubtotal : subtotal;
  const discount = coupon && couponApplies(coupon, discountBase) ? Math.min(discountBase, coupon.discountCents) : 0;
  const yamiDiscount = yamiOnly || !subtotal ? discount : Math.round(discount * yamiSubtotal / subtotal);
  const pointBase = yamiSubtotal - yamiDiscount;
  const pointLimit = credits.points >= minimumPoints ? Math.min(credits.points, pointBase) : 0;
  const points = credits.usePoints ? pointLimit : 0;
  const tax = quantity ? 300 : 0;
  const due = subtotal - discount - points + shipping + tax;
  const gift = credits.useGift ? Math.min(credits.giftBalance, due) : 0;
  return { quantity, subtotal, discount, shipping, shippingPending, tax, gift, pointBase, pointLimit, points, total: due - gift };
}

export function paymentName(method: Payment, locale: Locale) {
  const zh = locale === "zh";
  return { card: zh ? "银行卡" : "Credit or debit card", google: "Google Pay", paypal: "PayPal",
    wechat: zh ? "微信支付" : "WeChat Pay", alipay: zh ? "支付宝" : "Alipay", cash: "Cash App Pay" }[method];
}
