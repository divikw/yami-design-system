import type { Locale, Parcel, Shipping } from "./checkout";
import { savedAddressError, type Address } from "./addresses";

// Demo windows in calendar days from checkout, independent of daylight saving changes.
const standardDays = { local: [3, 6], domestic: [4, 7], canada: [7, 11] } as const;
const englishDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

export function arrivalLabel(days: readonly number[], orderDate: Date, locale: Locale) {
  const dates = days.map(offset => {
    const date = new Date(orderDate.getFullYear(), orderDate.getMonth(), orderDate.getDate() + offset, 12);
    return locale === "zh" ? `${date.getMonth() + 1}月${date.getDate()}日 周${"日一二三四五六"[date.getDay()]}` : englishDate.format(date);
  }).join(" – ");
  return locale === "zh" ? `预计 ${dates} 送达` : `Arrives ${dates}`;
}

// Instructions belong to the physical location, even if the contact or list order changes.
export function deliveryLocationKey(address: Address) {
  const { country, state, city, street, unit, zip } = address;
  return JSON.stringify([country, state, city, street, unit, zip.replace(/\s/g, "")]
    .map(part => part.trim().replace(/\s+/g, " ").toLowerCase()));
}

export function deliveryArea(address?: Address): keyof typeof standardDays | "missing" | "invalid" | "blocked" {
  if (!address) return "missing";
  if (savedAddressError(address)) return "invalid";
  if (address.country === "CA") return "canada";
  const zip = address.zip.trim().split("-")[0];
  if (zip === "00000") return "blocked";
  return address.state === "CA" && ["92618", "91101", "92821"].includes(zip) ? "local" : "domestic";
}

export function canQuote(area: ReturnType<typeof deliveryArea>): area is keyof typeof standardDays {
  return area in standardDays;
}

export function shippingQuote(parcel: Parcel, method = parcel.shipping) {
  const { area } = parcel;
  if (!method || !canQuote(area)) return null;
  if (method === "express") {
    return area === "local" && !parcel.seller ? { name: "Local Express", fee: parcel.expressFee, days: [1] } : null;
  }
  return {
    name: "Standard Shipping",
    fee: area === "canada" && !parcel.seller ? 599 : parcel.standardFee ?? 0,
    days: standardDays[area],
  };
}

export function updateDestination(parcels: Parcel[], address?: Address): Parcel[] {
  const area = deliveryArea(address);
  return parcels.map(parcel => {
    if (parcel.area === area) return parcel;
    const next = { ...parcel, area };
    if (shippingQuote(next)) return next;
    const shipping: Shipping | null = shippingQuote(next, "express")?.fee === 0 ? "express"
      : shippingQuote(next, "standard") ? "standard" : null;
    return { ...next, shipping };
  });
}
