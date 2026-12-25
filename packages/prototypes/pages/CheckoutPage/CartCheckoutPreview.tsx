"use client";

import { Activity, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CartPage, createCartPageFixture, type CartPageProps } from "../CartPage";
import { couponApplies } from "../CartPage/cart-totals";
import { cartOrder, checkoutItems } from "./cart-order";
import { checkoutCoupons, createPackages, merchandiseTotal, yamiMerchandiseTotal, type Parcel } from "./checkout";
import { CheckoutPage, type CheckoutPageProps } from "./CheckoutPage";
import type { CouponSelection } from "./useOrderPricing";

type Page = "cart" | "checkout";
type Props = { cart?: CartPageProps; checkout: CheckoutPageProps };

// A merchant can reuse the same package slot for entirely different products.
// Keep gifts and shipping choices through quantity changes and partial edits only.
function reviewPackages(previous: Parcel[], next: Parcel[]) {
  return next.map(parcel => {
    const prior = previous.find(p => p.id === parcel.id);
    if (!prior) return parcel;
    const products = new Set(prior.items.map(item => item.id));
    const continues = parcel.items.some(item => products.has(item.id));
    return { ...parcel, revision: (prior.revision ?? 0) + (continues ? 0 : 1) };
  });
}

// Both Storybook entry points use one in-memory basket. Only navigation is put in history.
export function CartCheckoutPreview({ cart, checkout }: Props) {
  const { locale, scenario } = checkout;
  const entry = cart ? "cart" : "checkout";
  const mixed = scenario === "mixed-merchants";
  const [fixture] = useState(() => {
    if (cart) return cart;
    const source = createCartPageFixture(locale);
    const initialItems = mixed ? source.initialItems.filter(item => item.availability === "available").map(item => ({ ...item, selected: true }))
      : scenario === "empty" ? [] : checkoutItems(createPackages(scenario), locale);
    return { ...source, initialItems };
  });
  const [items, setItems] = useState(fixture.initialItems);
  const { parcels, yamiSubtotal } = useMemo(() => cartOrder(items, fixture.merchants, scenario), [items, fixture, scenario]);
  const coupons = cart || mixed ? fixture.coupons : checkoutCoupons(yamiSubtotal, locale);
  const [selection, setSelection] = useState<CouponSelection>(() => {
    const saved = scenario === "no-coupons" ? [] : coupons.map(coupon => coupon.id);
    return { id: cart ? null : saved[0] ?? null, saved };
  });
  const [{ page, visited, order }, setPreview] = useState({ page: entry as Page, visited: false, order: parcels });
  const flow = useId();
  const root = useRef<HTMLDivElement>(null);
  const cartScroll = useRef(0);

  // History can revisit checkout with nothing selected. Keep the last order
  // suspended until the cart has a new, non-empty selection to review.
  const show = useCallback((next: Page) => {
    setPreview(current => ({
      page: next, visited: true,
      order: next === "checkout" && parcels.length ? reviewPackages(current.order, parcels) : current.order,
    }));
  }, [parcels]);

  function navigate(next: Page) {
    // Also tag the current entry, which might be an in-page link such as #cart-main.
    window.history.replaceState({ ...window.history.state, flow, page }, "");
    window.history.pushState({ flow, page: next }, "", `#${next}`);
    show(next);
  }
  useEffect(() => {
    function restore(event: PopStateEvent) {
      if (event.state?.flow === flow) show(event.state.page);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [flow, show]);

  useLayoutEffect(() => {
    if (!visited) return;
    const target = page === "cart" ? '[data-slot="cart-checkout-bar"] > button:last-child' : "[data-checkout-header] a";
    root.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    window.scrollTo({ top: page === "cart" ? cartScroll.current : 0, behavior: "instant" });
  }, [page, visited]);

  // Revalidate the checkout input against its reviewed order, never a transient cart selection.
  const orderCoupons = cart || mixed ? fixture.coupons : checkoutCoupons(yamiMerchandiseTotal(order), locale);
  const orderSubtotal = merchandiseTotal(order);
  const eligible = orderCoupons.some(coupon => coupon.id === selection.id && couponApplies(coupon, orderSubtotal));
  return <div ref={root}>
    {(visited || page === "cart") && <Activity mode={page === "cart" ? "visible" : "hidden"}>
      <CartPage {...fixture} error={cart?.error} loading={cart?.loading}
        coupons={coupons}
        couponSelection={{ ...selection, onChange: (id, saved) => setSelection({ id, saved }) }}
        onCartChange={setItems} onCheckout={() => {
          cartScroll.current = window.scrollY;
          navigate("checkout");
        }} />
    </Activity>}
    {(visited || page === "checkout") && <Activity mode={page === "checkout" ? "visible" : "hidden"}>
      <CheckoutPage {...checkout} scenario={visited && (scenario === "empty" || scenario === "loading") ? "default" : scenario}
        order={{ parcels: order, selectionEmpty: parcels.length === 0, coupons: orderCoupons,
          selection: eligible ? selection : { ...selection, id: null }, setSelection,
          onReturn: event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            navigate("cart");
          } }} />
    </Activity>}
  </div>;
}
