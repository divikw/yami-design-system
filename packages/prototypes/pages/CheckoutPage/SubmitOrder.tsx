"use client";

import { useEffect, useLayoutEffect, useState, type MouseEvent } from "react";
import { Button, ButtonGroup, Dialog, Spinner } from "@yami/design-system";
import { text } from "../CartPage/CartPage.copy";
import type { PaymentState } from "./usePayment";
import { editorTarget } from "./FormDraft";
import { money, paymentName, type Locale } from "./checkout";
import { arrivalLabel, shippingQuote } from "./delivery";
import { PaymentActions } from "./PaymentActions";
import { cardLabel } from "./payments";
import type { OrderPricing } from "./useOrderPricing";
import styles from "./CheckoutPage.module.css";

export type SubmitProps = {
  locale: Locale;
  payment: PaymentState;
  pricing: OrderPricing;
  blocked?: { message: string; href: string };
  payLaterAvailable?: boolean;
};

function focusIssue(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.currentTarget;
  const section = link.ownerDocument.getElementById(link.hash.slice(1));
  const editor = section?.closest("form");
  const control = section instanceof HTMLButtonElement ? section : editor ? editorTarget(editor) : section?.id === "card-selection"
    ? section.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') : section?.querySelector("button");
  if (!control) return;
  event.preventDefault();
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: "center" });
}

export function SubmitOrder({ locale, payment, pricing, payLaterAvailable = false, failOnce, blocked }: SubmitProps & { failOnce: boolean }) {
  const zh = locale === "zh";
  const { parcels, covered, amounts: { total, quantity, shippingPending } } = pricing;
  const [submittedDate, setSubmittedDate] = useState<Date | null>(null);
  const open = submittedDate !== null;
  const [status, setStatus] = useState<"pending" | "failed" | "complete">("pending");
  const [shouldFail, setShouldFail] = useState(failOnce);
  const [action, setAction] = useState<"now" | "later">("now");
  const method = covered ? (zh ? "已全额抵扣" : "Fully covered")
    : payment.method === "card" ? cardLabel(payment.cards[payment.selected])
    : payment.method === "paypal" && action === "later" ? "PayPal · Pay Later" : paymentName(payment.method, locale);
  const paymentReady = covered || payment.status === "ready";
  const issue = blocked ?? (!covered && payment.status === "failed" ? {
    href: "#payment-error", message: zh ? "请重试或更换支付方式" : "Retry or choose another payment method.",
  } : payment.editing !== null ? {
    href: "#card-editor", message: zh ? "请先保存或取消银行卡编辑" : "Save or cancel your card changes first.",
  } : payment.changedCard ? {
    href: "#card-selection", message: zh ? "请先保存或取消银行卡选择" : "Save or cancel your card selection first.",
  } : undefined);
  const pending = open && status === "pending";
  // Browser Back can hide the checkout Activity while a result or a request is open.
  // Never resume a submission against the next basket.
  useLayoutEffect(() => () => setSubmittedDate(null), []);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setStatus(shouldFail ? "failed" : "complete");
      setShouldFail(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pending, shouldFail]);

  const title = status === "pending" ? (zh ? "正在提交演示订单" : "Submitting demo order")
    : status === "failed" ? (zh ? "提交失败" : "Couldn’t submit order")
    : (zh ? "模拟结算完成" : "Demo checkout complete");
  const close = () => { if (!pending) setSubmittedDate(null); };

  return <>
    {issue && <a href={issue.href} className={styles.issue} onClick={focusIssue}>{issue.message}</a>}
    {paymentReady ? <PaymentActions locale={locale} method={payment.method} amount={shippingPending ? null : total} payLaterAvailable={payLaterAvailable}
      disabled={!!issue || shippingPending} pending={pending ? action : null} onSubmit={next => {
        if (open || issue || shippingPending || !paymentReady) return;
        setAction(next);
        setStatus("pending");
        setSubmittedDate(pricing.orderDate);
      }} /> : <div role="status" aria-atomic="true">
        <Button form="full" size="lg" disabled>
          {payment.status === "switching" ? <span className={styles.brandAction}>
            <Spinner />{zh ? `正在切换至 ${paymentName(payment.method, locale)}` : `Switching to ${paymentName(payment.method, locale)}`}
          </span> : (zh ? "支付方式暂不可用" : "Payment method unavailable")}
        </Button>
      </div>}
    <Dialog lang={locale} open={open} title={title} closeLabel={text[locale].close} onClose={close}
      showCloseButton={!pending} footer={pending ? undefined : status === "failed"
        ? <ButtonGroup className={styles.retryActions} aria-label={zh ? "提交失败操作" : "Submission options"}>
          <Button autoFocus variant="secondary" onClick={close}>{zh ? "返回修改" : "Back to checkout"}</Button>
          <Button onClick={event => {
            // Retry removes the footer until a result is available.
            event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus();
            setStatus("pending");
          }}>{text[locale].retry}</Button>
        </ButtonGroup>
        : <Button autoFocus form="full" onClick={close}>{text[locale].done}</Button>}>
      <div className={styles.stack}>
        <div className={styles.row}>
          <strong>{method} · {money(total)}</strong>
          <span className={styles.hint}>{zh ? `${quantity} 件商品` : `${quantity} ${quantity === 1 ? "item" : "items"}`}</span>
        </div>
        <div className={styles.shipmentSummary}>
          {parcels.map((parcel, index) => {
            const option = shippingQuote(parcel);
            if (!option) return null;
            return <div key={index}>
              <div className={styles.row}>
                <span>{zh ? "包裹" : "Package"} {index + 1} · {option.name}</span>
                <span>{option.fee ? money(option.fee) : zh ? "免运费" : "Free"}</span>
              </div>
              <p className={styles.hint}>{arrivalLabel(option.days, submittedDate ?? pricing.orderDate, locale)}</p>
            </div>;
          })}
        </div>
        <div role="status" className={styles.submissionStatus}>
          {pending && <Spinner />}
          {pending ? (zh ? "正在处理，请勿重复提交。" : "Please wait while we process your demo order.")
            : status === "failed" ? (zh ? "已保留你的选择，可重试或返回修改。未创建真实订单。" : "Your selections are saved. Retry or make changes. No real order was placed.")
            : (zh ? "仅供演示，不会下单或扣款。" : "Demo only. No order or payment will be processed.")}
        </div>
      </div>
    </Dialog>
  </>;
}
