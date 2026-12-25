import { addressLengthError, addressTextLimit, streetErrors, type PostalAddress, type StreetAddress } from "./addresses";
import type { Locale, Payment } from "./checkout";

const imageRoot = "https://cdn.yamibuy.net/statics/prd-k8s/ec-website-nb/trade/nb/images";
export const cardNetworks = [
  ["Mastercard", "Mastercard"], ["Visa", "VISA"], ["American Express", "AmericanExpress"],
  ["Diners Club", "DinersClub"], ["Discover", "Discover"], ["JCB", "JCB"], ["UnionPay", "Unionpay"],
].map(([name, file]) => ({ value: name, label: name, logo: `${imageRoot}/${file}.png` }));

export function paymentIcon(method: Payment) {
  const file = { card: "card", google: "google", paypal: "paypal", wechat: "wechat", alipay: "alipay", cash: "cashapp" };
  return `${imageRoot}/payment_${file[method]}.png`;
}

export type BillingAddress = PostalAddress & { firstName: string; lastName: string };

export type DemoCard = {
  brand: string;
  last4: string;
  holder: string;
  expiry: string;
  // null follows the current shipping address, including subsequent changes.
  billing: BillingAddress | null;
};

// The card fixture uses December 2026 as its reference month.
const referenceYear = 2026;
export const expiryMonths = Array.from({ length: 12 }, (_, i) => {
  const value = String(i + 1).padStart(2, "0");
  return { value, label: value };
});
export const expiryYears = Array.from({ length: 21 }, (_, i) => {
  const label = String(referenceYear + i);
  return { value: label.slice(-2), label };
});

export const savedCards: DemoCard[] = [
  { brand: "Visa", last4: "4242", holder: "Alex Chen", expiry: "12/30", billing: null },
  { brand: "Mastercard", last4: "4444", holder: "Alex Chen", expiry: "04/31", billing: null },
];

export function cardLabel(card: DemoCard) {
  return `${card.brand} •••• ${card.last4}`;
}

export function cardErrors(card: DemoCard, cards: DemoCard[], locale: Locale) {
  const zh = locale === "zh";
  const errors: Partial<Record<keyof DemoCard | keyof StreetAddress | "firstName" | "lastName", string>> = {};
  if (!/^\d{4}$/.test(card.last4)) errors.last4 = zh ? "请输入 4 位数字" : "Enter four digits.";
  else if (cards.some(other => cardLabel(other) === cardLabel(card))) {
    errors.last4 = zh ? "这张演示卡已添加" : "This demo card is already saved.";
  }
  if (!card.holder.trim()) errors.holder = zh ? "请输入持卡人姓名" : "Enter the name on the card.";
  const [month, year] = card.expiry.split("/").map(Number);
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) {
    errors.expiry = zh ? "请选择到期月份和年份" : "Choose the expiration month and year.";
  } else if (year + 2000 < referenceYear || (year + 2000 === referenceYear && month < 12)) {
    errors.expiry = zh ? "银行卡已过期" : "This card has expired.";
  }
  if (!card.billing) return errors;
  if (!card.billing.firstName.trim()) errors.firstName = zh ? "请输入名" : "Enter a first name.";
  else if (card.billing.firstName.length > addressTextLimit) errors.firstName = addressLengthError(locale);
  if (!card.billing.lastName.trim()) errors.lastName = zh ? "请输入姓" : "Enter a last name.";
  else if (card.billing.lastName.length > addressTextLimit) errors.lastName = addressLengthError(locale);
  return { ...errors, ...streetErrors(card.billing, locale) };
}

// Distribute the leftover cents starting with the first installment.
export function payInFour(total: number) {
  return Array.from({ length: 4 }, (_, i) => Math.floor(total / 4) + (i < total % 4 ? 1 : 0));
}
