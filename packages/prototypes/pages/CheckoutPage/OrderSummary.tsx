"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, ButtonGroup, Divider, Drawer } from "@yami/design-system";
import { CartCoupons, CartProtectionDetails, CouponCodeForm } from "../CartPage/CartPage.components";
import { cartGuarantees } from "../CartPage/fixtures";
import { text } from "../CartPage/CartPage.copy";
import { couponApplies } from "../CartPage/cart-totals";
import cart from "../CartPage/CartPage.module.css";
import { money, type Locale, type Scenario } from "./checkout";
import { shippingQuote } from "./delivery";
import { SubmitOrder, type SubmitProps } from "./SubmitOrder";
import styles from "./CheckoutPage.module.css";

type SummaryProps = SubmitProps & { scenario: Scenario };

function Protection({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const t = text[locale];
  return <section className={styles.protection}>
    <h2>{t.protection}</h2>
    <p>{locale === "zh" ? cartGuarantees[0].zhBody : cartGuarantees[0].enBody}</p>
    {cartGuarantees.map(guarantee =>
      <Button key={guarantee.en} className={styles.benefit} variant="tertiary" size="sm" aria-haspopup="dialog" onClick={() => setOpen(true)}
        leftIcon={<img src={`https://cdn.yamibuy.net/mkt/${guarantee.image}_0x0.png`} alt="" width={20} height={20} />}>
        {guarantee[locale]}
      </Button>
    )}
    <Button className={styles.link} variant="tertiary" size="sm" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t.learn}</Button>
    <Drawer className={`${cart.cartDrawer} ${cart.protectionDrawer}`} lang={locale} open={open} title={t.protection} closeLabel={t.close} onClose={() => setOpen(false)}>
      <CartProtectionDetails locale={locale} />
    </Drawer>
  </section>;
}

function CheckoutCoupons({ locale, pricing }: Pick<SummaryProps, "locale" | "pricing">) {
  const zh = locale === "zh";
  const t = text[locale];
  const { amounts, coupons, selection, setSelection, quote } = pricing;
  const [draft, setDraft] = useState<typeof selection | null>(null);
  // Leaving the preview via browser history dismisses the coupon drawer too.
  useLayoutEffect(() => () => setDraft(null), []);
  const [savedVersion, setSavedVersion] = useState(0);
  const current = draft ?? selection;
  const applicable = coupons.filter(item => amounts.quantity && couponApplies(item, amounts.subtotal));
  const available = applicable.filter(item => current.saved.includes(item.id));
  const applied = applicable.find(item => item.id === selection.id);
  const count = applicable.filter(item => selection.saved.includes(item.id)).length;
  const preview = draft ? quote(draft.id) : amounts;
  const cancel = () => setDraft(null);

  function save() {
    if (!draft) return;
    setSelection(draft);
    // A saved drawer selection supersedes the sidebar code, including any error.
    setSavedVersion(version => version + 1);
    setDraft(null);
  }
  function redeem(code: string) {
    const match = coupons.find(item => item.code === code.toUpperCase());
    if (!match) return t.couponInvalid;
    if (!applicable.includes(match)) return t.condition;
    const saved = current.saved.includes(match.id) ? current.saved : [...current.saved, match.id];
    const next = { id: match.id, saved };
    if (draft) setDraft(next);
    else setSelection(next);
    return "";
  }

  return <section className={styles.coupons}>
    <h2>{t.coupons}</h2>
    <CouponCodeForm key={savedVersion} locale={locale} onRedeem={redeem} appliedCode={applied?.code} applicableCoupons={applicable} />
    <div className={styles.row}>
      <span role="status">{applied ? (zh ? "已添加 1 张优惠券" : "1 coupon applied")
        : count === 0 ? t.noCoupons : zh ? `${count} 张可用优惠券` : `${count} ${count === 1 ? "coupon" : "coupons"} available`}
        {applied && <span className={styles.couponName}>{applied.title}</span>}
      </span>
      <Button className={styles.link} variant="tertiary" size="sm" aria-label={zh ? "编辑优惠券" : "Edit coupons"} aria-haspopup="dialog"
        onClick={() => setDraft(selection)}>{t.edit}</Button>
    </div>
    <Drawer className={`${cart.cartDrawer} ${cart.couponDrawer} ${styles.couponPanel}`} open={!!draft} title={t.coupons} closeLabel={t.close}
      lang={locale} onClose={cancel} footer={<div className={styles.couponFooter}>
        {available.length > 0 && <div className={`${styles.row} ${styles.couponPreview}`} role="status" aria-atomic="true">
          <span>{zh ? "优惠" : "Discount"} {money(preview.discount)}</span>
          <strong>{zh ? "预计小计" : "Estimated total"} {money(preview.total)}</strong>
        </div>}
        <ButtonGroup className={styles.couponActions} aria-label={zh ? "优惠券操作" : "Coupon actions"}>
          {available.length > 0 && <Button variant="emphasis" size="lg" form="full" onClick={save}>{t.saveCoupon}</Button>}
          <Button className={styles.link} variant="tertiary" size="sm" onClick={cancel}>{zh ? "取消" : "Cancel"}</Button>
        </ButtonGroup>
      </div>}>
      <CartCoupons locale={locale} coupons={available} couponId={current.id} subtotalCents={amounts.subtotal} quantity={amounts.quantity}
        onRedeem={redeem} onSelect={id => setDraft({ ...current, id })} />
    </Drawer>
  </section>;
}

export function OrderSummary({ locale, scenario, pricing, payment, payLaterAvailable, blocked }: SummaryProps) {
  const zh = locale === "zh";
  const t = text[locale];
  const { amounts, parcels } = pricing;
  const parcelCount = parcels.length;
  const { shippingPending } = amounts;
  const shippingLabel = shippingPending ? (zh ? "待确认" : "Pending")
    : amounts.shipping ? money(amounts.shipping) : (zh ? "免运费" : "Free");
  const summary = useRef<HTMLElement>(null);

  // On short screens let the entire sidebar scroll into view before it sticks.
  useEffect(() => {
    const element = summary.current!;
    const observer = new ResizeObserver(() => element.style.setProperty("--summary-height", `${element.offsetHeight}px`));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const article = `https://www.yami.com/us/${locale}/article/`;
  return <aside ref={summary} className={styles.summary} id="order-summary" aria-label={t.summary}>
    <CheckoutCoupons locale={locale} pricing={pricing} />
    <Divider />
    <section className={styles.bill}>
      <h2>{zh ? "订单明细" : "Order summary"}</h2>
      <dl>
        <div><dt>{zh ? "商品金额" : "Items"}<small>{zh ? `${parcelCount} 个包裹，${amounts.quantity} 件商品`
          : `${parcelCount} ${parcelCount === 1 ? "package" : "packages"}, ${amounts.quantity} ${amounts.quantity === 1 ? "item" : "items"}`}</small></dt><dd>{money(amounts.subtotal)}</dd></div>
        {amounts.discount > 0 && <div><dt>{t.discount}</dt><dd>-{money(amounts.discount)}</dd></div>}
        <div><dt>{zh ? "运费" : "Shipping"}
          {!shippingPending && parcelCount > 1 && parcels.map((parcel, index) =>
            <small key={index}>{zh ? "包裹" : "Package"} {index + 1} · {shippingQuote(parcel)?.name}</small>)}
        </dt><dd>{shippingLabel}</dd></div>
        <div><dt>{zh ? "税" : "Tax"}</dt><dd>{money(amounts.tax)}</dd></div>
        {amounts.points > 0 && <div><dt>{zh ? "积分抵扣" : "Points"}</dt><dd>-{money(amounts.points)}</dd></div>}
        {amounts.gift > 0 && <div><dt>{shippingPending ? (zh ? "礼品卡（预估）" : "Gift card (estimated)") : (zh ? "礼品卡" : "Gift card")}</dt><dd>-{money(amounts.gift)}</dd></div>}
      </dl>
      <Divider strength="emphasis" />
      <div className={styles.row} aria-live="polite" aria-atomic="true">
        <strong>{shippingPending ? (zh ? "预估小计" : "Estimated total") : (zh ? "小计" : "Total")}</strong>
        <strong className={styles.total} data-slot="checkout-total">{money(amounts.total)}</strong>
      </div>
      <SubmitOrder locale={locale} payment={payment} payLaterAvailable={payLaterAvailable} failOnce={scenario === "submit-error"} blocked={blocked} pricing={pricing} />
      <p className={styles.terms}>
        {zh ? "下单即表示您同意亚米" : "By placing your order, you agree to Yami’s "}
        <a href={article + "474101"} target="_blank" rel="noreferrer">{zh ? "服务条款" : "Terms of Service"}</a>
        {zh ? "和" : " and "}
        <a href={article + "474103"} target="_blank" rel="noreferrer">{zh ? "隐私条款" : "Privacy Policy"}</a>{zh ? "。" : "."}
      </p>
    </section>
    <Divider />
    <Protection locale={locale} />
  </aside>;
}
