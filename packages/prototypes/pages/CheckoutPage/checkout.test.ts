import { describe, expect, it } from "vitest";
import { calculateCartTotals } from "../CartPage/cart-totals";
import type { CartMerchant } from "../CartPage/CartPage.types";
import { cartOrder, checkoutItems } from "./cart-order";
import { arrivalLabel, deliveryLocationKey, shippingQuote, updateDestination } from "./delivery";
import { giftErrors, initialGift, messageLimits } from "./messages";
import { cardErrors, payInFour, savedCards } from "./payments";
import {
  addressBook, addressErrors, addressIssue, addressWarning, postalCode, blankAddress, calculateCheckout, checkoutCoupons,
  createPackages, initialCredits, merchandiseTotal, removeAddress,
} from "./checkout";

describe("PC checkout", () => {
  const packages = createPackages("default");
  const credits = initialCredits("default");
  const [percent, flat] = checkoutCoupons(merchandiseTotal(packages), "zh");

  const merchants: CartMerchant[] = [
    { id: "yami", title: "Yami", origin: "US", href: "", shippingCents: 599, freeShippingCents: 4900 },
    { id: "direct", title: "Direct", origin: "Japan", href: "", shippingCents: 1999, freeShippingCents: 9900 },
  ];

  it("reconciles only selected, available units and seller shipping with the cart", () => {
    const [first, second, third, last] = checkoutItems(packages, "en");
    const items = [first, { ...second, merchantId: "direct" }, { ...third, selected: false },
      { ...last, availability: "sold-out" as const }];
    const orderCoupon = { ...flat, qualifyingSubtotalCents: undefined };
    const cart = calculateCartTotals(items, merchants, orderCoupon);
    const { parcels } = cartOrder(items, merchants, "default");
    expect(parcels.map(parcel => parcel.items.map(item => item.id))).toEqual([[first.id], [second.id]]);
    expect(shippingQuote(parcels[1], "express")).toBeNull();
    expect(shippingQuote(parcels[1])?.fee).toBe(1999);
    expect(calculateCheckout(parcels, credits, orderCoupon)).toMatchObject({
      quantity: cart.quantity, subtotal: cart.subtotalCents, discount: cart.discountCents,
      shipping: cart.shippingCents, total: cart.totalCents + 300,
    });
    expect(cartOrder([{ ...first, selected: false }], merchants, "default").parcels).toEqual([]);
  });

  it("retains split parcels, quantities, discounts and price updates on the way back", () => {
    for (const scenario of ["default", "multi-package", "price-change", "canada"] as const) {
      const source = createPackages(scenario);
      const items = checkoutItems(source, "zh");
      const { parcels, subtotal } = cartOrder(items, merchants, scenario);
      expect(parcels.map(p => p.quantity)).toEqual(source.map(p => p.quantity));
      expect(parcels.flatMap(p => p.items)).toEqual(source.flatMap(p => p.items));
      const [offer] = checkoutCoupons(subtotal, "zh");
      expect(calculateCheckout(parcels, credits, offer)).toEqual(calculateCheckout(source, credits, offer));
    }
  });

  it("recalculates shipping and coupons when quantities fall below both thresholds", () => {
    const [first] = checkoutItems(packages, "en");
    const { parcels, subtotal } = cartOrder([{ ...first, quantity: 1 }], merchants, "default");
    expect(calculateCheckout(parcels, credits, flat)).toMatchObject({ subtotal: 3299, shipping: 599, discount: 0 });
    expect(calculateCheckout(parcels, credits, checkoutCoupons(subtotal, "en")[0]).discount).toBe(660);
  });

  it("reconciles all 11 units and rounds the percentage once, in cents", () => {
    expect(calculateCheckout(packages, credits, percent)).toEqual({
      quantity: 11, subtotal: 24086, discount: 4817, shipping: 0, shippingPending: false, tax: 300,
      pointBase: 19269, pointLimit: 0, points: 0, gift: 0, total: 19569,
    });
    expect(calculateCheckout(packages, credits, flat).total).toBe(23386);
    expect(calculateCheckout(packages, credits).total).toBe(24386);
  });

  it("matches quantity, unit price and line total for each of the five items", () => {
    const rows = packages[0].items.map(({ quantity, price }) => [quantity, price, quantity * price]);
    expect(rows).toEqual([[3, 3299, 9897], [3, 2798, 8394], [2, 969, 1938], [1, 1429, 1429], [2, 1214, 2428]]);
    expect(createPackages("multi-package").map(parcel => merchandiseTotal([parcel]))).toEqual([20229, 3857]);
  });

  it("keeps the same item total and charges only the upgraded parcel", () => {
    const [first, second] = createPackages("multi-package");
    expect([first.quantity, second.quantity]).toEqual([8, 3]);
    expect(calculateCheckout([first, second], credits, percent).total).toBe(19569);
    expect(calculateCheckout([first, { ...second, shipping: "express" }], credits, percent))
      .toMatchObject({ quantity: 11, shipping: 599, total: 20168 });
  });

  it("offers express in Brea only for Yami packages with a matching state and ZIP", () => {
    const [sample] = addressBook("default");
    for (const zip of ["92821", "92821-1234"]) {
      const brea = { ...sample, city: "Brea", zip };
      const [local] = updateDestination(createPackages("no-address"), brea);
      expect(local.shipping).toBe("express");
      expect(shippingQuote(local)).toMatchObject({ name: "Local Express", fee: 0 });
      expect(shippingQuote({ ...local, seller: "Direct" }, "express")).toBeNull();
      const [outside] = updateDestination([local], { ...brea, state: "WA" });
      expect(outside.shipping).toBeNull();
      expect(shippingQuote(outside, "express")).toBeNull();
    }
  });

  it("rolls delivery windows with the local calendar through midnight, new year and leap day", () => {
    const [parcel] = packages;
    const express = shippingQuote(parcel, "express")!.days;
    const standard = shippingQuote(parcel, "standard")!.days;
    const before = new Date(2026, 11, 24, 23, 59);
    const after = new Date(2026, 11, 25);
    expect(arrivalLabel(express, before, "zh")).toBe("预计 12月25日 周五 送达");
    expect(arrivalLabel(standard, before, "zh")).toBe("预计 12月27日 周日 – 12月30日 周三 送达");
    expect(arrivalLabel(express, after, "zh")).toBe("预计 12月26日 周六 送达");
    expect(arrivalLabel(standard, after, "zh")).toBe("预计 12月28日 周一 – 12月31日 周四 送达");
    const [seattle] = updateDestination(packages, addressBook("default")[2]);
    expect(arrivalLabel(shippingQuote(seattle)!.days, after, "en")).toBe("Arrives Tue, Dec 29 – Fri, Jan 1");
    const [canada] = createPackages("canada");
    expect(arrivalLabel(shippingQuote(canada)!.days, before, "en")).toBe("Arrives Thu, Dec 31 – Mon, Jan 4");
    expect(arrivalLabel(express, new Date(2028, 1, 28), "en")).toBe("Arrives Tue, Feb 29");
  });

  it("keeps valid choices and drops ineligible express fees when the destination changes", () => {
    const [alex, jamie, morgan] = addressBook("default");
    const orders = createPackages("multi-package").map(parcel => ({ ...parcel, shipping: "express" as const }));
    expect(updateDestination(orders, jamie)).toEqual(orders);
    const standard = updateDestination(orders, morgan);
    expect(standard.map(parcel => parcel.shipping)).toEqual(["standard", "standard"]);
    expect(shippingQuote(standard[0], "express")).toBeNull();
    expect(calculateCheckout(standard, credits, percent).shipping).toBe(0);
    const back = updateDestination(standard, alex);
    expect(back[1].shipping).toBe("standard");
    expect(shippingQuote(back[1], "express")?.fee).toBe(599);
    const international = updateDestination(orders, addressBook("canada")[0]);
    expect(calculateCheckout(international, credits, percent)).toMatchObject({ shipping: 1198, total: 20767 });
    expect(calculateCheckout(international, initialCredits("high-balance"), percent).total).toBe(767);
  });

  it("does not promise a shipping method without a deliverable address", () => {
    for (const scenario of ["no-address", "undeliverable"] as const) {
      const parcels = createPackages(scenario);
      expect(shippingQuote(parcels[0])).toBeNull();
      expect(shippingQuote(parcels[0], "express")).toBeNull();
      const ready = updateDestination(parcels, addressBook("default")[0]);
      expect(shippingQuote(ready[0])?.name).toBe("Local Express");
    }
    expect(calculateCheckout(createPackages("canada"), credits, percent)).toMatchObject({ shipping: 599, total: 20168 });
  });

  it("keeps a zero estimate provisional until all packages have shipping quotes", () => {
    const balance = initialCredits("high-balance");
    for (const scenario of ["no-address", "undeliverable"] as const) {
      const pending = createPackages(scenario);
      expect(calculateCheckout(pending, balance, percent)).toMatchObject({ shippingPending: true, total: 0, gift: 19569 });
      const canada = updateDestination(pending, addressBook("canada")[0]);
      expect(calculateCheckout(canada, balance, percent)).toMatchObject({ shippingPending: false, total: 168, gift: 20000 });
      const local = updateDestination(canada, addressBook("default")[0]);
      expect(calculateCheckout(local, balance, percent)).toMatchObject({ shippingPending: false, total: 0, gift: 19569 });
    }
    const [first, second] = createPackages("multi-package");
    expect(calculateCheckout([first, { ...second, shipping: null }], balance, percent).shippingPending).toBe(true);
  });

  it("recomputes a percentage after a price change", () => {
    const changed = createPackages("price-change");
    const [updated] = checkoutCoupons(merchandiseTotal(changed), "en");
    expect(calculateCheckout(changed, credits, updated)).toMatchObject({ subtotal: 24486, discount: 4897, total: 19889 });
  });

  it("requires eligibility and opt-in, then caps gift card spending at the amount due", () => {
    expect(calculateCheckout(packages, { ...credits, usePoints: true }, percent).points).toBe(0);
    const available = initialCredits("credits");
    expect(calculateCheckout(packages, available, percent).total).toBe(19569);
    const applied = { ...available, useGift: true, usePoints: true };
    expect(calculateCheckout(packages, applied, percent)).toMatchObject({ points: 600, gift: 2500, total: 16469 });
    expect(calculateCheckout(packages, { ...applied, giftBalance: 50000 }, percent)).toMatchObject({ gift: 18969, total: 0 });
    expect(calculateCheckout([], applied, flat).total).toBe(0);
  });

  it("uses the point balance threshold and never deducts points from tax or shipping", () => {
    for (const points of [199, 200, 201]) {
      const limit = points < 200 ? 0 : points;
      expect(calculateCheckout(packages, { ...credits, points, usePoints: true }, percent))
        .toMatchObject({ pointLimit: limit, points: limit, total: 19569 - limit });
    }
    const [first, second] = createPackages("multi-package");
    const applied = { ...initialCredits("high-balance"), usePoints: true };
    expect(calculateCheckout([first, { ...second, shipping: "express" }], applied, percent))
      .toMatchObject({ pointLimit: 19269, points: 19269, shipping: 599, tax: 300, gift: 899, total: 0 });
    expect(calculateCheckout(packages, applied, flat))
      .toMatchObject({ discount: 1000, points: 20000, gift: 3386, total: 0 });
    expect(calculateCheckout(packages, { ...applied, useGift: false }, percent).total).toBe(300);
  });

  it("excludes a seller-only order from points while keeping gift credit available", () => {
    const [sample] = checkoutItems(packages, "en");
    const direct = { ...sample, merchantId: "direct", quantity: 1, priceCents: 2199 };
    const { parcels } = cartOrder([direct], [merchants[0], { ...merchants[1], shippingCents: 2590 }], "default");
    const use = { ...initialCredits("credits"), usePoints: true };
    expect(calculateCheckout(parcels, use)).toMatchObject({ pointLimit: 0, points: 0, total: 5089 });
    expect(calculateCheckout(parcels, { ...use, useGift: true })).toMatchObject({ gift: 2500, total: 2589 });
  });

  it("allocates only the Yami share of a mixed order discount before capping points", () => {
    const [first, second] = checkoutItems(packages, "en");
    const { parcels, yamiSubtotal } = cartOrder([first, { ...second, merchantId: "direct" }], merchants, "default");
    const use = { ...initialCredits("high-balance"), useGift: false, usePoints: true };
    const [yamiOnly, threshold] = checkoutCoupons(yamiSubtotal, "en");
    expect(calculateCheckout(parcels, use)).toMatchObject({ points: 9897, total: 10693 });
    expect(calculateCheckout(parcels, use, threshold)).toMatchObject({ discount: 0, points: 9897 });
    expect(calculateCheckout(parcels, use, yamiOnly)).toMatchObject({ discount: 1979, points: 7918, total: 10693 });
    const orderWide = { ...flat, qualifyingSubtotalCents: undefined };
    expect(calculateCheckout(parcels, use, orderWide)).toMatchObject({ discount: 1000, points: 9356, total: 10234 });
    expect(calculateCheckout(parcels, use, { ...yamiOnly, discountCents: yamiSubtotal }))
      .toMatchObject({ pointLimit: 0, points: 0, total: 10693 });
  });

  it("excludes shipping and tax from a coupon threshold and reconciles each credit combination", () => {
    const [first] = packages;
    const small = [{ ...first, quantity: 3, items: [first.items[0]] }];
    expect(calculateCheckout(small, credits, flat)).toMatchObject({ subtotal: 9897, discount: 0, total: 10197 });
    for (const coupon of [undefined, percent, flat]) {
      for (const useGift of [true, false]) {
        for (const usePoints of [true, false]) {
          const amounts = calculateCheckout(packages, { ...initialCredits("high-balance"), useGift, usePoints }, coupon);
          const { subtotal, shipping, tax, discount, points, gift, total } = amounts;
          expect(subtotal + shipping + tax).toBe(discount + points + gift + total);
          expect(total).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("keeps the order destination independent from the address book default on removal", () => {
    const [first, second, third] = addressBook("default");
    const entries = [first, second, third];
    expect(removeAddress(entries, second, third)).toEqual({ addresses: [first, third], preferred: third });
    expect(removeAddress(entries, first, third)).toEqual({ addresses: [third, second], preferred: third });
    expect(removeAddress(entries, third, third)).toEqual({ addresses: [first, second], preferred: first });
    expect(removeAddress(entries, first, first)).toEqual({ addresses: [second, third], preferred: second });
    expect(removeAddress([first], first, first)).toEqual({ addresses: [], preferred: undefined });
  });

  it("keeps delivery eligibility distinct from missing and malformed address fields", () => {
    expect(Object.keys(addressErrors(blankAddress, "zh"))).toEqual(["name", "phone", "street", "city", "state", "zip"]);
    const [sample] = addressBook("default");
    expect(addressErrors(sample, "en")).toEqual({});
    expect(addressErrors({ ...sample, phone: "abc", zip: "123" }, "en")).toHaveProperty("phone");
    expect(addressIssue(undefined, "en")).toMatch(/Add/);
    expect(addressIssue(addressBook("undeliverable")[0], "zh")).toMatch(/不支持配送/);
    expect(addressIssue(sample, "en")).toBe("");
  });
});

describe("checkout payment previews", () => {
  it("reconciles four installments to the current total without rounding up every payment", () => {
    expect(payInFour(19569)).toEqual([4893, 4892, 4892, 4892]);
    expect(payInFour(20168)).toEqual([5042, 5042, 5042, 5042]);
    for (const total of [16469, 19569, 19889, 20168, 23386, 24386]) {
      expect(payInFour(total).reduce((a, b) => a + b, 0)).toBe(total);
    }
  });

  it("validates the masked card draft and checks only a separate billing address", () => {
    const [visa] = savedCards;
    expect(cardErrors(visa, [], "zh")).toEqual({});
    expect(cardErrors(visa, savedCards, "zh")).toHaveProperty("last4");
    expect(cardErrors({ ...visa, expiry: "11/26" }, [], "en")).toEqual({ expiry: "This card has expired." });
    expect(cardErrors({ ...visa, expiry: "12/26" }, [], "en")).toEqual({});
    const invalid = { ...visa, last4: "42x", holder: "  ", expiry: "13/30", billing: { ...blankAddress, firstName: "", lastName: " " } };
    expect(Object.keys(cardErrors(invalid, [], "en"))).toEqual(["last4", "holder", "expiry", "firstName", "lastName", "street", "city", "state", "zip"]);
    expect(cardErrors({ ...visa, billing: { ...addressBook("default")[1], firstName: "Demo", lastName: "Li" } }, [], "en")).toEqual({});
  });

  it("validates independent billing by the card's own country", () => {
    const [us, , , , , canada] = addressBook("default");
    const validate = (address: typeof us) => cardErrors({ ...savedCards[0], billing: { ...address, firstName: "Demo", lastName: "Li" } }, [], "en");
    expect(validate({ ...canada, zip: "v6b1a1" })).toEqual({});
    expect(validate({ ...canada, zip: us.zip }).zip).toMatch(/Canadian/);
    expect(validate({ ...us, zip: canada.zip }).zip).toMatch(/ZIP code/);
  });
});

describe("checkout delivery and gifts", () => {
  it("pauses all quotes for a conflicting saved destination even with full gift coverage", () => {
    const [home, , , portland] = addressBook("default");
    const pending = updateDestination(createPackages("multi-package"), portland);
    expect(addressIssue(portland, "zh")).toContain("修正配送地址");
    expect(pending.every(parcel => !shippingQuote(parcel) && !shippingQuote(parcel, "express"))).toBe(true);
    const balance = initialCredits("high-balance");
    expect(calculateCheckout(pending, balance).shippingPending).toBe(true);
    const fixed = updateDestination(pending, { ...portland, state: "OR" });
    expect(fixed.map(parcel => parcel.shipping)).toEqual(["standard", "standard"]);
    expect(calculateCheckout(fixed, balance).shippingPending).toBe(false);
    expect(updateDestination(pending, home)[0].shipping).toBe("express");
  });

  it("validates the ten local phone digits separately from the optional +1 prefix", () => {
    const [us, , , , , ca] = addressBook("default");
    for (const home of [us, ca]) {
      for (const phone of ["+1 714 555 014", "1714555014", "+7145550146", "714+5550146", "171455501466"]) {
        expect(addressErrors({ ...home, phone }, "en"), phone).toHaveProperty("phone");
        expect(addressIssue({ ...home, phone }, "en"), phone).toContain("Correct your shipping address");
      }
      for (const phone of ["+17145550146", "17145550146", "(714) 555-0146", "714.555.0146"]) {
        expect(addressErrors({ ...home, phone }, "en"), phone).toEqual({});
      }
    }
  });

  it("checks address lengths and country-specific regions for shipping and separate billing", () => {
    const [home, , , , , canada] = addressBook("default");
    const long = "a".repeat(61);
    for (const key of ["street", "unit", "city", "name"] as const) {
      expect(addressErrors({ ...home, [key]: long }, "zh")[key]).toContain("60");
    }
    expect(addressErrors({ ...home, unit: long.slice(1) }, "en")).toEqual({});
    expect(addressErrors({ ...home, phone: "1 (714) 555-0146" }, "en").phone).toContain("14");
    expect(addressErrors({ ...home, state: "", zip: "99999" }, "en").state).toMatch(/state/);
    expect(addressErrors({ ...canada, state: "CA", zip: "K1A 0B1" }, "en").state).toMatch(/province/);
    expect(addressErrors({ ...home, city: "Seattle", zip: "98102" }, "en").zip).toContain("Seattle, WA");
    const billing = { ...canada, firstName: long, lastName: long, state: "", unit: long };
    const errors = cardErrors({ ...savedCards[0], billing }, [], "zh");
    expect(Object.keys(errors)).toEqual(["firstName", "lastName", "unit", "state"]);
  });

  it("distinguishes delivery locations including units, ignoring contact and formatting edits", () => {
    const [original, other] = addressBook("default");
    const key = deliveryLocationKey(original);
    expect(deliveryLocationKey({ ...original, name: "A", phone: "555", street: " 128 MAPLE  GROVE Drive " })).toBe(key);
    expect(deliveryLocationKey({ ...original, unit: "Apt 303" })).not.toBe(key);
    expect(deliveryLocationKey(other)).not.toBe(key);
    const [ca] = addressBook("canada");
    expect(deliveryLocationKey({ ...ca, zip: "v6b1a1" })).toBe(deliveryLocationKey(ca));
  });

  it("uses the shipping country for postal formats and flags only known mismatches", () => {
    const [us, , , mismatched, , canada] = addressBook("default");
    expect(addressWarning(us, "en")).toBe("");
    expect(addressWarning(mismatched, "en")).toContain("Portland, OR");
    expect(addressWarning({ ...mismatched, state: "OR" }, "en")).toBe("");
    expect(addressWarning({ ...us, zip: "99999" }, "en")).toBe("");
    expect(postalCode(" m5v2t6 ", "CA")).toBe("M5V 2T6");
    expect(addressErrors({ ...canada, zip: "v6b1a1" }, "zh")).toEqual({});
    expect(addressErrors({ ...canada, zip: us.zip }, "zh")).toHaveProperty("zip");
    expect(addressErrors({ ...us, zip: canada.zip }, "en")).toHaveProperty("zip");
    expect(addressErrors({ ...us, zip: "92618-1234", phone: "+1 7145550146" }, "en")).toEqual({});
    expect(addressErrors({ ...canada, phone: "123" }, "en")).toHaveProperty("phone");
  });

  it("rejects known postal conflicts in shipping and billing without rejecting unknown ZIPs", () => {
    const [us, , , , , canada] = addressBook("default");
    const conflict = { ...us, city: canada.city, street: canada.street, zip: "10001-1234" };
    expect(addressErrors(conflict, "zh").zip).toContain("New York, NY");
    const billing = { ...conflict, firstName: "Jamie", lastName: "Lin" };
    expect(cardErrors({ ...savedCards[0], billing }, [], "en").zip).toContain("New York, NY");
    expect(addressErrors({ ...conflict, state: "NY", city: " New York " }, "en")).toEqual({});
    expect(addressErrors({ ...us, zip: "99999" }, "en")).toEqual({});
    expect(addressErrors({ ...canada, zip: "m5v2t6" }, "en").zip).toContain("Toronto, ON");
    expect(addressErrors({ ...us, zip: "00000" }, "zh")).toEqual({});
  });

  it("checks recipient mailbox and domain labels only for emailed gifts", () => {
    const gift = initialGift("en");
    for (const email of ["friend@example..com", "a.b@-host.com", "a@host-.com", "a@.example.com", "a@host.com.",
      ".a@host.com", "ab..c@host.com", "a.@host.com", "a@bad_host.com", "a@localhost", "a b@host.com", "a,b@host.com"]) {
      expect(giftErrors({ ...gift, email }, "en"), email).toHaveProperty("email");
      expect(giftErrors({ ...gift, email, notify: false }, "zh")).toEqual({});
    }
    expect(giftErrors({ ...gift, email: "  jane.doe+gift@sub-domain.example.com " }, "zh")).toEqual({});
  });

  it("counts explicit lines and Unicode characters, including pasted line breaks", () => {
    expect(messageLimits("")).toEqual({ characters: 200, lines: 8, exceeded: false });
    expect(messageLimits("中".repeat(199) + "𠮷").exceeded).toBe(false);
    expect(messageLimits("字".repeat(201)).exceeded).toBe(true);
    const full = Array(8).fill("a").join("\r\n");
    expect(messageLimits(full)).toEqual({ characters: 185, lines: 0, exceeded: false });
    expect(messageLimits(full + "\n").exceeded).toBe(true);
    expect(messageLimits(initialGift("zh").message)).toEqual({ characters: 179, lines: 7, exceeded: false });
  });

  it("checks the gift message regardless of email opt-in, and ignores hidden email fields", () => {
    const gift = initialGift("en");
    expect(gift.sender).toBe("Alex");
    expect(Object.keys(giftErrors(gift, "en"))).toEqual(["email"]);
    expect(Object.keys(giftErrors({ ...gift, sender: "  " }, "en"))).toEqual(["email", "sender"]);
    expect(giftErrors({ ...gift, email: "bad@", sender: "Demo" }, "zh")).toHaveProperty("email");
    expect(giftErrors({ ...gift, email: "demo@example.com", sender: "Lee" }, "zh")).toEqual({});
    expect(giftErrors({ ...gift, email: "bad@", notify: false }, "zh")).toEqual({});
    for (const message of ["  ", "a".repeat(201), "line\n".repeat(8)]) {
      expect(giftErrors({ ...gift, notify: false, message }, "en")).toHaveProperty("message");
    }
  });
});
