"use client";

import { Activity, useLayoutEffect, useState, type MouseEventHandler } from "react";
import { Alert, Button, Divider, Skeleton } from "@yami/design-system";
import { text } from "../CartPage/CartPage.copy";
import { ShippingAddress } from "./ShippingAddress";
import { useDeliveryNotes } from "./MessageField";
import { PackageDetails } from "./PackageDetails";
import { GiftCardAndPoints, PaymentMethod } from "./PaymentMethod";
import { usePayment } from "./usePayment";
import { OrderSummary } from "./OrderSummary";
import { shippingQuote, updateDestination } from "./delivery";
import { useOrderPricing, type OrderCoupons } from "./useOrderPricing";
import {
  addressBook, addressIssue, createPackages, money, type Locale, type Parcel, type Payment, type Scenario, type Shipping,
} from "./checkout";
import styles from "./CheckoutPage.module.css";

const logos = {
  zh: new URL("../../../design-system/assets/logos/yami-ui-cn-pc-fill.svg", import.meta.url).href,
  en: new URL("../../../design-system/assets/logos/yami-ui-en-pc-fill.svg", import.meta.url).href,
};

export function CheckoutHeader({ locale, cartHref, onReturn, showExpress = true }: {
  locale: Locale; cartHref: string; onReturn?: MouseEventHandler<HTMLAnchorElement>; showExpress?: boolean;
}) {
  return <header className={styles.header} data-checkout-header="">
    <div className={styles.headerContent}>
      <img src={logos[locale]} height={48} alt={locale === "zh" ? "YAMI 亚米" : "Yami"} />
      {showExpress && <span><i className={styles.truck} aria-hidden="true" />{locale === "zh" ? "极速配送" : "Fast delivery"}</span>}
      <a href={cartHref} target="_top" onClick={onReturn}>{text[locale].back}</a>
    </div>
  </header>;
}

export type CheckoutPageProps = {
  locale: Locale;
  scenario: Scenario;
  initialPayment: Payment;
  payLaterAvailable?: boolean;
  cartHref: string;
  order?: OrderCoupons & { parcels: Parcel[]; selectionEmpty?: boolean; onReturn: MouseEventHandler<HTMLAnchorElement> };
};

function parcelKey(parcel: Parcel) {
  return `${parcel.id}:${parcel.revision ?? 0}`;
}

export function CheckoutPage({ locale, scenario, initialPayment, payLaterAvailable = false, cartHref, order }: CheckoutPageProps) {
  const zh = locale === "zh";
  const [addresses, setAddresses] = useState(() => addressBook(scenario));
  const [methods, setMethods] = useState<Record<string, Shipping | null>>({});
  const parcels = updateDestination((order?.parcels ?? createPackages(scenario)).map(parcel =>
    ({ ...parcel, shipping: methods[parcelKey(parcel)] ?? parcel.shipping })), addresses[0]);
  const notes = useDeliveryNotes(addresses[0]);
  const [editingGifts, setEditingGifts] = useState<Record<string, boolean>>(() =>
    scenario === "gift" && parcels[0] ? { [parcelKey(parcels[0])]: true } : {});
  const giftNumber = parcels.findIndex(parcel => editingGifts[parcelKey(parcel)]) + 1;
  const payment = usePayment(initialPayment, scenario);
  const editingCard = payment.editing !== null || payment.changedCard;
  const pricing = useOrderPricing(locale, scenario, parcels, order);
  const [redeeming, setRedeeming] = useState(false);
  const orderParcels = order?.parcels;
  const selectionEmpty = order?.selectionEmpty;
  useLayoutEffect(() => {
    if (!orderParcels) return;
    // Empty checkout suspends drafts, but it must not carry a paid upgrade forward.
    if (selectionEmpty) {
      setMethods({});
      return;
    }
    // Removed packages can return with their original ID and revision.
    const active = new Set(orderParcels.map(parcelKey));
    setMethods(current => Object.fromEntries(Object.entries(current).filter(([key]) => active.has(key))));
    setEditingGifts(current => Object.fromEntries(Object.entries(current).filter(([key, editing]) => editing && active.has(key))));
  }, [orderParcels, selectionEmpty]);
  const [failed, setFailed] = useState(scenario === "error");
  const [reviewPrice, setReviewPrice] = useState(scenario === "price-change");
  const changed = reviewPrice ? parcels.flatMap(parcel => parcel.items).find(item => item.previousPrice !== undefined) : undefined;
  const previousPrice = changed?.previousPrice ? money(pricing.amounts.subtotal - (changed.price - changed.previousPrice) * changed.quantity) : "";
  const currentPrice = reviewPrice ? money(pricing.amounts.subtotal) : "";
  const priceIssue = zh ? "请确认更新后的商品金额" : "Review the updated item total.";
  const deliveryIssue = addressIssue(addresses[0], locale);
  const blocked = deliveryIssue ? { message: deliveryIssue, href: parcels[0]?.area === "invalid" ? "#edit-shipping-address" : "#shipping-address" }
    : notes.draft !== undefined ? { message: zh ? "请先保存或取消送货备注" : "Save or cancel your delivery instructions.", href: "#delivery-note" }
    : changed ? { message: priceIssue, href: "#order-details" }
    : giftNumber ? { message: zh ? `请先保存或取消包裹 ${giftNumber} 的送礼信息` : `Save or cancel gift details for package ${giftNumber}.`, href: `#gift-${giftNumber}` }
    : redeeming ? { message: zh ? "请先兑换礼品卡或取消" : "Redeem your gift card or cancel.", href: "#gift-card" }
    : undefined;
  const hasOrder = !failed && scenario !== "loading" && scenario !== "empty" && parcels.length > 0;
  const empty = scenario === "empty" || selectionEmpty || parcels.length === 0;
  const ready = hasOrder && !empty;
  return <div lang={locale} className={styles.page}>
    <h1 className={styles.srOnly}>{zh ? "提交订单" : "Checkout"}</h1>
    {ready && <nav className={styles.skip} aria-label={zh ? "跳至" : "Skip to"}>
      <a href="#shipping-address">{zh ? "配送信息" : "Shipping address"}</a>
      <a href="#order-details">{zh ? "订单详情" : "Order details"}</a>
      <a href="#payment-method">{zh ? "支付方式" : "Payment"}</a>
      <a href="#order-summary">{text[locale].summary}</a>
    </nav>}
    <CheckoutHeader locale={locale} cartHref={cartHref} onReturn={order?.onReturn} showExpress={!empty && parcels.some(parcel => shippingQuote(parcel, "express"))} />
    <main className={styles.layout}>
      {failed ? <div className={styles.state}>
        <Alert variant="destructive">{zh ? "订单加载失败，请重试" : "Couldn’t load your order. Try again."}</Alert>
        <Button onClick={() => setFailed(false)}>{text[locale].retry}</Button>
      </div> : empty ? <div className={styles.state}>
        <h2>{zh ? "暂无可结算的商品" : "No items to check out"}</h2>
        <a href={cartHref} target="_top" onClick={order?.onReturn}>{text[locale].back}</a>
      </div> : scenario === "loading" ? <>
        <div className={styles.column} aria-busy="true">
          <span role="status" className={styles.srOnly}>{zh ? "正在加载订单" : "Loading your order"}</span>
          {[232, 350, 440].map(height => <Skeleton key={height} style={{ height }} />)}
        </div>
        <Skeleton style={{ height: 480 }} />
      </> : null}
      {hasOrder && <Activity mode={empty ? "hidden" : "visible"}>
        <div className={styles.column}>
          <ShippingAddress locale={locale} addresses={addresses} notes={notes} focusOnMount={scenario === "error"} onSave={next => {
            setAddresses(next);
            setMethods(Object.fromEntries(updateDestination(parcels, next[0]).map(parcel => [parcelKey(parcel), parcel.shipping])));
          }} />
          <section className={styles.card} id="order-details" aria-labelledby="order-heading">
            <h2 id="order-heading">2. {zh ? "订单详情" : "Order details"}</h2>
            {parcels[0].area === "canada" && <Alert role="status">
              {zh ? "加拿大地址仅支持标准配送，演示运费按包裹计算，金额以美元显示。" : "Standard shipping only to Canada. Demo shipping fees are per package. All amounts are in USD."}
            </Alert>}
            {changed?.previousPrice && <div className={styles.priceReview}>
              <Alert>{zh
                ? `${changed.brand.zh}白膜（${changed.quantity} 件）单价由 ${money(changed.previousPrice)} 调整为 ${money(changed.price)}，商品金额由 ${previousPrice} 调整为 ${currentPrice}。`
                : `${changed.brand.en} masks (×${changed.quantity}) changed from ${money(changed.previousPrice)} to ${money(changed.price)} each. Your item total went from ${previousPrice} to ${currentPrice}.`}</Alert>
              <Button variant="secondary" onClick={event => {
                setReviewPrice(false);
                event.currentTarget.closest("section")?.querySelector<HTMLButtonElement>("article button")?.focus();
              }}>{zh ? "确认新金额" : "Accept new total"}</Button>
            </div>}
            {parcels.map((parcel, index) => <PackageDetails key={parcelKey(parcel)} locale={locale} parcel={parcel} number={index + 1} count={parcels.length}
              orderDate={pricing.orderDate}
              initiallyEditingGift={editingGifts[parcelKey(parcel)]}
              onGiftEditingChange={editing => setEditingGifts(current => ({ ...current, [parcelKey(parcel)]: editing }))}
              onChange={shipping => setMethods(current => ({ ...current, [parcelKey(parcel)]: shipping }))} />)}
          </section>
          <section className={styles.card} id="payment-method" aria-labelledby="payment-heading">
            <h2 id="payment-heading">3. {zh ? "支付方式" : "Payment method"}</h2>
            {pricing.covered && !editingCard
              ? <p>{zh ? "已全额抵扣，无需选择其他支付方式。" : "Your order is fully covered. No other payment method is needed."}</p>
              : <PaymentMethod locale={locale} payment={payment} shipping={addresses[0]} />}
            <Divider />
            <GiftCardAndPoints locale={locale} pricing={pricing} editingCard={editingCard} onRedeemingChange={setRedeeming} />
          </section>
        </div>
        <OrderSummary locale={locale} scenario={scenario} pricing={pricing} payment={payment} payLaterAvailable={payLaterAvailable} blocked={blocked} />
      </Activity>}
    </main>
    <footer className={styles.copyright}>© Copyright 2012–2026 Yami.com</footer>
  </div>;
}
