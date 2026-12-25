"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import type { CartCoupon } from "../CartPage/CartPage.types";
import { calculateCheckout, checkoutCoupons, initialCredits, yamiMerchandiseTotal, type Locale, type Parcel, type Scenario } from "./checkout";

export type CouponSelection = { id: string | null; saved: string[] };
export type OrderCoupons = {
  coupons: CartCoupon[];
  selection: CouponSelection;
  setSelection: (selection: CouponSelection) => void;
};

function useOrderDate() {
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    // The checkout can be reopened after midnight from the cart.
    const now = new Date();
    if (now.toDateString() !== date.toDateString()) {
      setDate(now);
      return;
    }
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = window.setTimeout(() => setDate(new Date()), midnight.getTime() - now.getTime());
    return () => window.clearTimeout(timer);
  }, [date]);
  return date;
}

export function useOrderPricing(locale: Locale, scenario: Scenario, parcels: Parcel[], shared?: OrderCoupons) {
  const orderDate = useOrderDate();
  const [credits, setCredits] = useState(() => initialCredits(scenario));
  const coupons = shared?.coupons ?? checkoutCoupons(yamiMerchandiseTotal(parcels), locale);
  const [local, setLocal] = useState<CouponSelection>(() => {
    const saved = scenario === "no-coupons" ? [] : coupons.map(item => item.id);
    return { id: saved[0] ?? null, saved };
  });
  const selection = shared?.selection ?? local;
  const setSelection = shared?.setSelection ?? setLocal;

  function quote(id: string | null) {
    return calculateCheckout(parcels, credits, coupons.find(coupon => coupon.id === id));
  }

  const amounts = quote(selection.id);
  // Do not silently spend points again if the next checkout regains eligibility.
  useLayoutEffect(() => {
    if (credits.usePoints && !amounts.pointLimit) setCredits(current => ({ ...current, usePoints: false }));
  }, [amounts.pointLimit, credits.usePoints]);
  const covered = !amounts.shippingPending && amounts.total === 0;
  return { parcels, orderDate, credits, setCredits, coupons, selection, setSelection, quote, amounts, covered };
}

export type OrderPricing = ReturnType<typeof useOrderPricing>;
