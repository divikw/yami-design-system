"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Alert, Button, ButtonGroup, Checkbox, Drawer, Input, RadioGroup, RadioGroupItem, Spinner } from "@yami/design-system";
import { cardNetworks, paymentIcon } from "./payments";
import { demoGiftCard, minimumPoints, money, paymentMethods, paymentName, type Address, type Locale, type Payment } from "./checkout";
import { BankCards, type CardEditor } from "./BankCards";
import type { PaymentState } from "./usePayment";
import { DiscardChanges } from "./FormDraft";
import type { OrderPricing } from "./useOrderPricing";
import { useInlineEditor } from "./useInlineEditor";
import styles from "./CheckoutPage.module.css";

export function PaymentMethod({ locale, payment, shipping }: { locale: Locale; payment: PaymentState; shipping?: Address }) {
  const zh = locale === "zh";
  const editor = useRef<CardEditor>(null);
  const selected = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState<Payment | null>(null);
  const destination = pending && paymentName(pending, locale);
  return <>
    <RadioGroup<Payment> className={styles.payments} aria-label={zh ? "支付方式选项" : "Payment methods"}
      value={payment.method} onValueChange={(next, details) => {
        if (!next || next === payment.method) return;
        if (editor.current?.dirty || payment.changedCard) {
          details.cancel();
          setPending(next);
        } else payment.chooseMethod(next);
      }}>
      {paymentMethods.map(method => <div key={method}>
        <label className={styles.choice}>
          <RadioGroupItem ref={method === payment.method ? selected : undefined} value={method} disabled={method === payment.unavailable} />
          <img className={styles.paymentLogo} width={48} height={32} alt="" src={paymentIcon(method)} />
          {method === "card" ? <span className={styles.bank}>
            {paymentName(method, locale)}
            <span className={styles.networks} aria-hidden="true">{cardNetworks.map(mark =>
              <img key={mark.value} src={mark.logo} alt="" width={30} height={20} />
            )}</span>
          </span> : paymentName(method, locale)}
          {method === payment.unavailable && <span className={styles.hint}>{zh ? "暂不可用" : "Temporarily unavailable"}</span>}
          {method === payment.method && payment.status === "switching" && <Spinner />}
        </label>
        {method === payment.method && payment.status === "failed" && <div id="payment-error" className={styles.cardManager}>
          <Alert variant="destructive">
            <div className={styles.row}>
              <span>{zh ? `暂时无法使用${paymentName(method, locale)}，请重试或更换支付方式。`
                : `${paymentName(method, locale)} couldn’t load. Try again or choose another payment method.`}</span>
              <Button className={styles.link} size="sm" variant="tertiary" onClick={() => {
                selected.current?.focus({ preventScroll: true });
                payment.retry();
              }}>{zh ? "重试" : "Retry"}</Button>
            </div>
          </Alert>
        </div>}
        {method === "card" && payment.method === "card" && payment.status === "ready" &&
          <BankCards locale={locale} payment={payment} shipping={shipping} editorRef={editor} />}
      </div>)}
    </RadioGroup>
    <DiscardChanges locale={locale} open={!!pending} onClose={() => setPending(null)}
      description={payment.changedCard && payment.editing === null
        ? (zh ? `改用「${destination}」后，本次银行卡选择将丢失。` : `Switching to ${destination} will discard your card selection.`)
        : (zh ? `改用「${destination}」后，银行卡和账单地址的修改将丢失。`
          : `Switching to ${destination} will discard your changes to the card and billing address.`)}
      action={zh ? "放弃并切换" : "Discard and switch"}
      onDiscard={() => { if (pending) payment.chooseMethod(pending); }}
      finalFocus={() => editor.current?.focusTarget() ?? payment.cardRadio.current ?? selected.current} />
  </>;
}

type CreditsProps = {
  locale: Locale;
  pricing: OrderPricing;
  onRedeemingChange?: (editing: boolean) => void;
  editingCard?: boolean;
};

function GiftCard({ locale, pricing, onRedeemingChange, editingCard }: CreditsProps) {
  const zh = locale === "zh";
  const { credits, setCredits, amounts } = pricing;
  const editor = useInlineEditor();
  const [errors, setErrors] = useState<{ code?: string; pin?: string }>({});
  const { redeemed } = credits;
  const redeem = zh ? "兑换礼品卡" : "Redeem a gift card";
  const balanceAfter = money(credits.giftBalance - amounts.gift);
  const balance = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editingCard);
  // The card trigger unmounts if the balance covers the order while the editor is open.
  useLayoutEffect(() => {
    if (pricing.covered && wasEditing.current && !editingCard) balance.current?.focus();
    wasEditing.current = editingCard;
  }, [pricing.covered, editingCard]);

  function close() {
    setErrors({});
    onRedeemingChange?.(false);
    editor.close();
  }
  return <>
    <label className={styles.choice}>
      <Checkbox ref={balance} checked={credits.useGift} disabled={!credits.giftBalance} onCheckedChange={useGift => setCredits({ ...credits, useGift })} />
      {zh ? "礼品卡余额" : "Gift card balance"} {money(credits.giftBalance)}
    </label>
    <div className={styles.creditDetails} role="status">
      {redeemed && !editor.isOpen && <span>{zh ? `已成功兑换 ${money(demoGiftCard.value)}` : `${money(demoGiftCard.value)} redeemed`}</span>}
      {amounts.gift > 0 && <span>{amounts.shippingPending
        ? (zh ? `运费待确认。预计抵扣 ${money(amounts.gift)}，预计剩余 ${balanceAfter}。`
          : `Shipping pending. Estimated credit ${money(amounts.gift)} · Estimated balance ${balanceAfter}.`)
        : (zh ? `本单抵扣 ${money(amounts.gift)}，下单后余额 ${balanceAfter}`
          : `${money(amounts.gift)} applied · ${balanceAfter} left after this order`)}</span>}
    </div>
    {editor.isOpen ? <form {...editor.formProps} id="gift-card" className={styles.stack} autoComplete="off" noValidate
      aria-label={redeem} onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing) close(); }}
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const code = String(data.get("code")).trim().toUpperCase();
        const pin = String(data.get("pin")).trim();
        const next: typeof errors = {};
        if (!code) next.code = zh ? "请输入演示卡号" : "Enter the demo number.";
        else if (code !== demoGiftCard.code) next.code = zh ? "演示卡号无效" : "Invalid demo number.";
        else if (redeemed) next.code = zh ? "这张礼品卡已兑换" : "This gift card was already redeemed.";
        if (!pin) next.pin = zh ? "请输入 CVC" : "Enter the CVC.";
        else if (pin !== demoGiftCard.pin) next.pin = zh ? "CVC 不正确" : "Incorrect CVC.";
        if (next.code || next.pin) {
          setErrors(next);
          event.currentTarget.querySelector<HTMLInputElement>(next.code ? '[name="code"]' : '[name="pin"]')?.focus();
          return;
        }
        setCredits(current => current.redeemed ? current : {
          ...current, redeemed: true, giftBalance: current.giftBalance + demoGiftCard.value, useGift: true,
        });
        close();
      }}>
      <p className={styles.hint}>{zh ? `仅供演示，请使用卡号 ${demoGiftCard.code} 和 CVC ${demoGiftCard.pin}。`
        : `Demo only. Use ${demoGiftCard.code} and CVC ${demoGiftCard.pin}.`}</p>
      <div className={styles.fields}>
        <Input fullWidth required autoFocus={editor.autoFocus} name="code" label={zh ? "演示卡号" : "Demo number"}
          onChange={() => setErrors({ ...errors, code: undefined })} error={errors.code} />
        <Input fullWidth required name="pin" label="CVC" inputMode="numeric"
          onChange={() => setErrors({ ...errors, pin: undefined })} error={errors.pin} />
      </div>
      <ButtonGroup className={styles.formActions} aria-label={zh ? "礼品卡兑换操作" : "Gift card redemption actions"}>
        <Button variant="secondary" onClick={close}>{zh ? "取消" : "Cancel"}</Button>
        <Button htmlType="submit">{redeem}</Button>
      </ButtonGroup>
    </form> : <Button ref={editor.triggerProps.ref} variant="tertiary" size="sm" className={styles.link} onClick={event => {
      onRedeemingChange?.(true);
      editor.triggerProps.onClick(event);
    }}>{redeem} +</Button>}
  </>;
}

export function GiftCardAndPoints(props: CreditsProps) {
  const { locale, pricing: { parcels, credits, setCredits, amounts, covered } } = props;
  const zh = locale === "zh";
  const [help, setHelp] = useState(false);
  const section = useRef<HTMLDivElement>(null);
  // Restoring the payment list above the credits can move the focused checkbox off screen.
  useLayoutEffect(() => {
    const element = section.current;
    if (element?.contains(element.ownerDocument.activeElement)) element.scrollIntoView({ block: "nearest" });
  }, [covered]);
  const limit = amounts.pointLimit;
  const hasYami = parcels.some(parcel => !parcel.seller);
  const mixed = hasYami && parcels.some(parcel => parcel.seller);
  const pointsLabel = limit > 0
    ? (zh ? `使用 ${limit} 积分抵扣 ${money(limit)}` : `Use ${limit} points for ${money(limit)} off`)
    : !hasYami ? (zh ? "本单没有亚米发货的商品，无法使用积分" : "No items shipped by Yami. Points can’t be applied.")
    : !amounts.pointBase ? (zh ? "亚米发货的商品已全额优惠，无法使用积分" : "Discounts already cover all items shipped by Yami.")
    : (zh ? `不足${minimumPoints}积分，暂时无法抵扣（共${credits.points}积分）` : `${minimumPoints} points required. You have ${credits.points} points.`);
  return <div ref={section} className={styles.credits}>
    <GiftCard {...props} />
    <div className={styles.points}>
      <label className={styles.choice}>
        <Checkbox checked={amounts.points > 0} disabled={!limit} onCheckedChange={usePoints => setCredits({ ...credits, usePoints })} />
        {pointsLabel}
      </label>
      <Button variant="tertiary" size="sm" form="icon" aria-label={zh ? "查看积分帮助" : "About points"} aria-haspopup="dialog" onClick={() => setHelp(true)}>
        <span aria-hidden="true" className={styles.infoIcon} />
      </Button>
    </div>
    {mixed && amounts.pointBase > 0 && <p className={styles.creditDetails}>{zh
      ? `积分仅适用于亚米发货的商品，优惠后金额为 ${money(amounts.pointBase)}。`
      : `Points apply only to items shipped by Yami (${money(amounts.pointBase)} after discounts).`}</p>}
    {amounts.points > 0 && <p className={styles.creditDetails}>{amounts.shippingPending
      ? (zh ? `预计剩余 ${credits.points - amounts.points} 积分` : `Estimated balance of ${credits.points - amounts.points} points`)
      : (zh ? `下单后剩余 ${credits.points - amounts.points} 积分` : `${credits.points - amounts.points} points left after this order`)}</p>}
    <Drawer lang={locale} open={help} title={zh ? "积分规则说明" : "Using points"} closeLabel={zh ? "关闭" : "Close"} onClose={() => setHelp(false)}>
      <div className={styles.stack}>
        <ul className={styles.pointRules}>
          <li>{zh ? "积分仅可用于亚米发货的商品。" : "Points apply only to items shipped by Yami."}</li>
          <li>{zh ? "不同会员等级的积分使用规则有所不同。请在「我的积分」中查看规则说明。" : "Rules vary by membership level. Check My Points for the rules that apply to you."}</li>
        </ul>
        <div className={styles.creditExample}>
          <strong>{zh ? "本单积分抵扣（演示）" : "Points for this order (demo)"}</strong>
          <p>{zh ? `满 ${minimumPoints} 积分可用，每 100 积分抵扣 $1。积分最多抵扣亚米发货商品的优惠后金额，不含运费和税费。`
            : `You need ${minimumPoints} points to redeem. Every 100 points takes $1 off items shipped by Yami after coupons. Points don’t cover shipping or tax.`}</p>
          {mixed && <p>{zh ? "整单优惠按商品金额比例分摊，亚米自营券仅抵扣自营商品。"
            : "Order discounts are split by item value. Yami-only coupons apply only to Yami items."}</p>}
          <div className={styles.row}><span>{zh ? "当前积分" : "Points balance"}</span><strong>{credits.points}</strong></div>
          <div className={styles.row}><span>{zh ? "亚米发货商品优惠后金额" : "Yami-shipped items after discounts"}</span><strong>{money(amounts.pointBase)}</strong></div>
          <div className={styles.row}><span>{zh ? "本单最多可抵扣" : "Maximum discount"}</span><strong>{money(limit)}</strong></div>
        </div>
      </div>
    </Drawer>
  </div>;
}
