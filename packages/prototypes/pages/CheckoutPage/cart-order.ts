import { calculateCartTotals, merchantShipping } from "../CartPage/cart-totals";
import type { CartItemData, CartMerchant } from "../CartPage/CartPage.types";
import { addressBook, createPackages, type Locale, type Parcel, type Scenario } from "./checkout";
import { canQuote, deliveryArea } from "./delivery";

// A checkout opened directly starts with its own review products, including any price update.
export function checkoutItems(source: Parcel[], locale: Locale): CartItemData[] {
  return source.flatMap(parcel => parcel.items.map(item => ({
    id: item.id, merchantId: "yami", title: item[locale], image: item.image, href: "",
    attributes: item.specs[locale], priceCents: item.price, originalPriceCents: item.original,
    quantity: item.quantity, maxQuantity: 25, selected: true, availability: "available" as const,
  })));
}

function orderItem(item: CartItemData, original?: Parcel["items"][number]): Parcel["items"][number] {
  return {
    id: item.id, image: item.image, price: item.priceCents, original: item.originalPriceCents,
    quantity: item.quantity, previousPrice: original?.previousPrice,
    brand: original?.brand ?? { zh: "", en: "" },
    zh: original?.zh ?? item.title, en: original?.en ?? item.title,
    specs: original?.specs ?? { zh: item.attributes, en: item.attributes },
  };
}

export function cartOrder(items: CartItemData[], merchants: CartMerchant[], scenario: Scenario) {
  const totals = calculateCartTotals(items, merchants);
  const selected = items.filter(item => item.selected && item.availability === "available");
  const area = deliveryArea(addressBook(scenario)[0]);
  const templates = createPackages(scenario);
  const originals = new Map(templates.flatMap(parcel => parcel.items.map(item => [item.id, item] as const)));
  const parcels: Parcel[] = [];
  for (const merchant of merchants) {
    const rows = selected.filter(item => item.merchantId === merchant.id);
    if (!rows.length) continue;
    const yami = merchant.id === "yami";
    const fee = merchantShipping(merchant, totals.merchantSubtotals[merchant.id]);
    // Preserve the split-shipment scenario when quantities change. New items join its first parcel.
    const second = yami && templates[1];
    const groups = second ? [false, true].map(later =>
      rows.filter(row => second.items.some(item => item.id === row.id) === later)) : [rows];
    let standardFee = fee;
    groups.forEach((group, index) => {
      if (!group.length) return;
      const expressFee = index === 0 ? standardFee : templates[index].expressFee;
      parcels.push({
        id: `${merchant.id}-${index}`, area, standardFee, expressFee,
        seller: yami ? undefined : `${merchant.title} · ${merchant.origin}`,
        items: group.map(row => orderItem(row, originals.get(row.id))),
        quantity: group.reduce((sum, row) => sum + row.quantity, 0),
        shipping: !canQuote(area) ? null : yami && area === "local" && !index ? "express" : "standard",
      });
      standardFee = 0;
    });
  }
  return { parcels, subtotal: totals.subtotalCents, yamiSubtotal: totals.merchantSubtotals.yami ?? 0 };
}
