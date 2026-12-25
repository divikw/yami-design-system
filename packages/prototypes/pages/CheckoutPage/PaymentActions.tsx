"use client";

import { useId, useState } from "react";
import { Button, ButtonGroup, Dialog } from "@yami/design-system";
import { cartPaymentMarks } from "../CartPage/fixtures";
import { money, paymentName, type Locale, type Payment } from "./checkout";
import { payInFour, paymentIcon } from "./payments";
import styles from "./CheckoutPage.module.css";

const googleIcon = new URL("../../../design-system/assets/icons/social/google.svg", import.meta.url).href;
const paypalLogo = cartPaymentMarks.find(mark => mark.name === "PayPal")!.src;

// The Yami CDN marks have blue artwork on white. Remove the tile on branded buttons.
function PayPalMark({ icon = false }: { icon?: boolean }) {
  const id = useId();
  const [failed, setFailed] = useState(false);
  if (failed) return icon ? null : <>PayPal</>;
  return <>
    <svg aria-hidden="true" width="0" height="0" className={styles.srOnly}>
      <filter id={id} colorInterpolationFilters="sRGB">
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1.25 0 0 1 0" />
      </filter>
    </svg>
    <img className={icon ? styles.paypalIcon : styles.paypalLogo} style={{ filter: `url(#${id})${icon ? " brightness(0) invert(1)" : ""}` }}
      src={icon ? paymentIcon("paypal") : paypalLogo} alt={icon ? "" : "PayPal"} onError={() => setFailed(true)} />
  </>;
}

type Action = "now" | "later";
type Props = {
  locale: Locale;
  method: Payment;
  amount: number | null;
  payLaterAvailable: boolean;
  disabled: boolean;
  pending: Action | null;
  onSubmit: (action: Action) => void;
};

function Installments({ locale, amount }: { locale: Locale; amount: number }) {
  const [open, setOpen] = useState(false);
  const zh = locale === "zh";
  const payments = payInFour(amount);
  return <div className={styles.installments}>
    <p>{zh ? `分 4 期免息支付，首期 ${money(payments[0])}` : `Pay in 4 interest-free payments starting at ${money(payments[0])}.`}</p>
    <Button className={styles.link} variant="tertiary" size="sm" aria-haspopup="dialog" onClick={() => setOpen(true)}
      aria-label={zh ? "了解更多 PayPal 分期信息" : "Learn more about PayPal Pay in 4"}>{zh ? "了解更多" : "Learn more"}</Button>
    <Dialog lang={locale} open={open} onClose={() => setOpen(false)} closeLabel={zh ? "关闭" : "Close"}
      title={zh ? "PayPal 分期付款" : "PayPal Pay in 4"}>
      <div className={styles.stack}>
        <strong>{zh ? "订单小计" : "Order total"} · {money(amount)}</strong>
        {payments.map((part, index) => <div className={styles.row} key={index}>
          <span>{zh ? `第 ${index + 1} 期` : `Payment ${index + 1}`}</span><span>{money(part)}</span>
        </div>)}
        <p className={styles.hint}>{zh ? "以上为演示金额，实际分期资格和付款计划以 PayPal 为准。" : "Demo amounts only. PayPal determines eligibility and the actual schedule."}</p>
      </div>
    </Dialog>
  </div>;
}

export function PaymentActions({ locale, method, amount, payLaterAvailable, disabled, pending, onSubmit }: Props) {
  const zh = locale === "zh";
  const name = paymentName(method, locale);
  const common = { size: "lg", form: "full", "aria-haspopup": "dialog", disabled: disabled || !!pending } as const;
  const now = { ...common, loading: pending === "now", onClick: () => onSubmit("now") };

  if (amount === 0) return <Button {...now} variant="emphasis">{zh ? "提交订单" : "Place order"}</Button>;
  if (method === "paypal") {
    // Each demo installment must be at least one cent. Eligibility comes from the story.
    const eligible = payLaterAvailable && amount !== null && amount >= 4;
    return <>
      {eligible && <Installments locale={locale} amount={amount} />}
      <ButtonGroup className={styles.paypalActions} aria-label={zh ? "PayPal 付款选项" : "PayPal payment options"}>
        <Button {...now} className={styles.paypalBuy} variant="secondary" aria-label={zh ? "PayPal 立即购买" : "PayPal Buy now"}>
          <span className={styles.brandAction}>
            {disabled ? "PayPal" : <PayPalMark />}
            {zh ? "立即购买" : "Buy now"}
          </span>
        </Button>
        {eligible && <Button {...common} loading={pending === "later"} onClick={() => onSubmit("later")}>
          <span className={styles.brandAction}>{!disabled && <PayPalMark icon />}Pay Later</span>
        </Button>}
      </ButtonGroup>
    </>;
  }
  if (method === "google") {
    return <Button {...now} className={styles.googleBuy} aria-label={zh ? "使用 Google Pay 下单" : "Buy with Google Pay"}>
      <span className={styles.brandAction}>{zh ? "使用" : "Buy with"}
        <span className={styles.googleMark}><img width={28} height={28} src={googleIcon} alt="Google" />Pay</span>
        {zh && "下单"}
      </span>
    </Button>;
  }
  const submit = method === "card" ? (zh ? "提交订单" : "Place order")
    : zh ? `使用${/[A-Za-z]/.test(name) ? ` ${name} ` : name}继续` : `Continue with ${name}`;
  return <Button {...now} variant="emphasis">{submit}</Button>;
}
