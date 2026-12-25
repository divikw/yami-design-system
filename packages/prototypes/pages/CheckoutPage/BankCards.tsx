"use client";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent, type Ref } from "react";
import { Button, ButtonGroup, Checkbox, Input, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@yami/design-system";
import { AddressSearch, CountrySelect, StreetAddressFields, useCountryDrafts } from "./ShippingAddress";
import { editorTarget, fieldsChanged, focusField } from "./FormDraft";
import { addressTextLimit, addressWarning, countryDefaults, normalizeAddress, savedAddressError, type Address } from "./addresses";
import type { Locale } from "./checkout";
import { cardErrors, cardLabel, cardNetworks, expiryMonths, expiryYears, type DemoCard } from "./payments";
import type { PaymentState } from "./usePayment";
import styles from "./CheckoutPage.module.css";

const blankCard: DemoCard = { brand: "Visa", last4: "", holder: "", expiry: "", billing: null };
export type CardEditor = { dirty: boolean; focusTarget: () => HTMLElement | null };
type CardProps = { locale: Locale; payment: PaymentState; shipping?: Address; editorRef: Ref<CardEditor> };

function CardForm({ locale, payment, shipping, keyboard, editorRef }: CardProps & { keyboard: boolean }) {
  const zh = locale === "zh";
  const original = payment.editing === null ? undefined : payment.cards[payment.editing];
  const [card, setCard] = useState(original ?? blankCard);
  const [billingDraft, setBilling] = useState(original?.billing ?? null);
  const initialBilling = original?.billing ?? { firstName: "", lastName: "", ...countryDefaults(shipping?.country ?? "US") };
  const billing = billingDraft ?? initialBilling;
  const countryDrafts = useCountryDrafts(billing);
  const [month, year] = card.expiry.split("/");
  const expiryHint = useId();
  const initiallyLinked = !original?.billing;
  const [useShipping, setUseShipping] = useState(initiallyLinked);
  const billingHint = useId();
  const linkedAddressIssue = useShipping && (!shipping || !!savedAddressError(shipping, locale));
  const [errors, setErrors] = useState<ReturnType<typeof cardErrors>>({});
  const form = useRef<HTMLFormElement>(null);
  const lastField = useRef<HTMLElement>(null);
  // Linking hides the separate address without discarding its drafts.
  const dirty = fieldsChanged(card, original ?? blankCard) || useShipping !== initiallyLinked
    || fieldsChanged(billing, initialBilling) || countryDrafts.hasOtherChanges;
  useImperativeHandle(editorRef, () => ({
    dirty,
    focusTarget: () => form.current && editorTarget(form.current, lastField.current),
  }), [dirty]);
  const title = original ? (zh ? "编辑信用卡" : "Edit card") : (zh ? "添加银行卡" : "Add card");
  useLayoutEffect(() => {
    const target = keyboard ? form.current?.querySelector<HTMLElement>('[role="combobox"], input[name="holder"]') : form.current;
    target?.focus({ preventScroll: !keyboard });
  }, [keyboard]);

  function update(key: keyof Omit<DemoCard, "billing">, value: string) {
    setCard({ ...card, [key]: value });
    setErrors({ ...errors, [key === "brand" ? "last4" : key]: undefined });
  }
  function cancel() {
    payment.editCard(null);
  }

  return <form ref={form} id="card-editor" tabIndex={keyboard ? undefined : -1} className={styles.stack} aria-label={title} autoComplete="off" noValidate
    onFocusCapture={event => {
      if (event.target.matches('input:not([type="hidden"]), [role="combobox"], [role="checkbox"]')) lastField.current = event.target;
    }}
    onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) cancel(); }}
    onSubmit={event => {
      event.preventDefault();
      const next = { ...card, holder: card.holder.trim(), billing: useShipping ? null : {
        ...normalizeAddress(billing), firstName: billing.firstName.trim(), lastName: billing.lastName.trim(),
      } };
      const issues = cardErrors(next, payment.cards.filter(saved => saved !== original), locale);
      setErrors(issues);
      const invalid = Object.keys(issues)[0];
      if (invalid === "expiry") focusField(event.currentTarget.querySelector(month && !year ? "[data-year]" : "[data-month]"));
      else if (invalid) focusField(event.currentTarget.querySelector(`[name="${invalid}"]`));
      else if (linkedAddressIssue) focusField(event.currentTarget.querySelector('[role="checkbox"]'));
      else payment.saveCard(next);
    }}>
    <div className={styles.bank}>
      <strong>{title}{original && ` · ${cardLabel(original)}`}</strong>
      <p className={styles.hint}>{zh ? "仅供演示，请使用虚构信息。" : "Demo only. Use fictional details."}</p>
    </div>
    {!original && <div className={styles.fields}>
      <Select items={cardNetworks} value={card.brand} onValueChange={value => { if (value) update("brand", value); }}>
        <SelectTrigger density="default" label={zh ? "卡组织" : "Card network"}><SelectValue /></SelectTrigger>
        <SelectContent>{cardNetworks.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
      </Select>
      <Input fullWidth label={zh ? "演示卡号后四位" : "Last 4 demo digits"} name="last4" inputMode="numeric" required maxLength={4}
        value={card.last4} error={errors.last4} onChange={event => update("last4", event.target.value)} />
    </div>}
    <Input fullWidth label={zh ? "持卡人姓名" : "Name on card"} name="holder" required value={card.holder} error={errors.holder}
      onChange={event => update("holder", event.target.value)} />
    <div className={styles.bank}>
      <div className={styles.fields}>
        <Select items={expiryMonths} value={month || null} onValueChange={value => { if (value) update("expiry", `${value}/${year ?? ""}`); }}>
          <SelectTrigger density="default" data-month="" label={zh ? "到期月份" : "Expiration month"} aria-required="true"
            aria-invalid={!!errors.expiry && (!month || !!year)} aria-describedby={errors.expiry ? expiryHint : undefined}>
            <SelectValue placeholder="MM" />
          </SelectTrigger>
          <SelectContent>{expiryMonths.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select items={expiryYears} value={year || null} onValueChange={value => { if (value) update("expiry", `${month}/${value}`); }}>
          <SelectTrigger density="default" data-year="" label={zh ? "到期年份" : "Expiration year"} aria-required="true"
            aria-invalid={!!errors.expiry && (!year || !!month)} aria-describedby={errors.expiry ? expiryHint : undefined}>
            <SelectValue placeholder="YYYY" />
          </SelectTrigger>
          <SelectContent>{expiryYears.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {errors.expiry && <span className={styles.required} id={expiryHint} role="alert">{errors.expiry}</span>}
    </div>
    <div className={styles.bank}>
      <strong>{zh ? "账单地址" : "Billing address"}</strong>
      <label className={styles.choice}>
        <Checkbox checked={useShipping} onCheckedChange={setUseShipping} aria-invalid={!!linkedAddressIssue}
          aria-describedby={linkedAddressIssue ? billingHint : undefined} />
        {zh ? "使用收货地址作为账单地址" : "Use shipping address for billing"}
      </label>
      {useShipping && shipping && <p className={styles.hint}>
        {[shipping.name, shipping.street, shipping.unit, shipping.city, shipping.state, shipping.zip, shipping.country === "CA" ? "Canada" : "United States"].filter(Boolean).join(", ")}
      </p>}
      {linkedAddressIssue && <p id={billingHint} className={styles.required} role="alert">
        {shipping ? (zh ? "请先修正配送地址，或单独填写账单地址。" : "Correct your shipping address or enter a separate billing address.")
          : (zh ? "请先添加配送地址，或单独填写账单地址。" : "Add a shipping address or enter a separate billing address.")}
      </p>}
    </div>
    {!useShipping && <>
      <div className={styles.fields}>
        {(["firstName", "lastName"] as const).map(key => <Input key={key} name={key} fullWidth required maxLength={addressTextLimit}
          label={key === "firstName" ? (zh ? "名" : "First name") : (zh ? "姓" : "Last name")}
          value={billing[key]} error={errors[key]} onChange={event => {
            setBilling({ ...billing, [key]: event.target.value });
            setErrors({ ...errors, [key]: undefined });
          }} />)}
      </div>
      <CountrySelect locale={locale} country={billing.country} onChange={country => {
        setBilling({ ...billing, ...countryDrafts.switchTo(country) });
        setErrors({ ...errors, street: undefined, unit: undefined, city: undefined, state: undefined, zip: undefined });
      }} />
      <AddressSearch key={billing.country} locale={locale} country={billing.country} onChoose={item => {
        setBilling({ ...billing, ...item, unit: billing.street === item.street ? billing.unit : "" });
        setErrors({ ...errors, street: undefined, unit: undefined, city: undefined, state: undefined, zip: undefined });
      }} />
      <StreetAddressFields locale={locale} draft={billing} errors={errors} onChange={(key, value) => {
        setBilling({ ...billing, [key]: value });
        const next = { ...errors, [key]: undefined };
        if ((key === "city" || key === "state") && errors.zip === addressWarning(billing, locale)) delete next.zip;
        setErrors(next);
      }} />
    </>}
    <ButtonGroup className={styles.formActions} aria-label={zh ? "银行卡操作" : "Card actions"}>
      <Button variant="secondary" onClick={cancel}>{zh ? "取消" : "Cancel"}</Button>
      <Button htmlType="submit">{zh ? "保存并继续" : "Save and continue"}</Button>
    </ButtonGroup>
  </form>;
}

function CardInfo({ card, locale }: { card: DemoCard; locale: Locale }) {
  return <>
    <img width={36} height={24} alt="" src={cardNetworks.find(item => item.value === card.brand)?.logo} />
    <span className={styles.cardInfo}>
      <strong>{cardLabel(card)}</strong>
      <span className={styles.hint}>{locale === "zh" ? "有效期" : "Expires"} {card.expiry}</span>
    </span>
  </>;
}

export function BankCards({ locale, payment, shipping, editorRef }: CardProps) {
  const zh = locale === "zh";
  const { cards, selected, candidate, cardRadio, selectCard, confirmCard, editing, editCard } = payment;
  const trigger = useRef<HTMLButtonElement>(null);
  const manage = useRef<HTMLButtonElement>(null);
  const focusSelection = useRef(false);
  const [keyboard, setKeyboard] = useState(false);
  function open(event: MouseEvent<HTMLButtonElement>, index: number) {
    trigger.current = event.currentTarget;
    setKeyboard(event.detail === 0);
    editCard(index);
  }
  const choosing = candidate !== null;
  useLayoutEffect(() => {
    if (editing !== null) return;
    if (!choosing) manage.current?.focus();
    else if (focusSelection.current) cardRadio.current?.focus();
    else trigger.current?.focus();
    focusSelection.current = false;
    trigger.current = null;
  }, [editing, choosing, cardRadio]);

  if (!choosing) return <div className={`${styles.cardManager} ${styles.cardSummary} ${styles.row}`}>
    <div className={styles.choice}><CardInfo card={cards[selected]} locale={locale} /></div>
    <Button ref={manage} className={styles.link} variant="tertiary" size="sm" aria-label={zh ? "编辑银行卡" : "Manage cards"}
      onClick={event => {
        focusSelection.current = event.detail === 0;
        selectCard(selected);
      }}>{zh ? "编辑" : "Edit"}</Button>
  </div>;

  return <div className={styles.cardManager}>
    <div id="card-selection" className={styles.cardPicker} hidden={editing !== null} onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented) selectCard(null);
    }}>
      <RadioGroup className={styles.savedCards} aria-label={zh ? "已保存的银行卡" : "Saved cards"}
        value={String(candidate)} onValueChange={value => { if (value !== null) selectCard(Number(value)); }}>
        {cards.map((card, index) => <div key={cardLabel(card)} className={styles.row}>
          <label className={styles.choice}>
            <RadioGroupItem ref={candidate === index ? cardRadio : undefined} value={String(index)} />
            <CardInfo card={card} locale={locale} />
          </label>
          <Button className={styles.link} size="sm" variant="tertiary" onClick={event => open(event, index)}
            aria-label={`${zh ? "编辑信用卡" : "Edit card"} ${cardLabel(card)}`}>{zh ? "编辑" : "Edit"}</Button>
        </div>)}
      </RadioGroup>
      <Button className={styles.link} size="sm" variant="tertiary" onClick={event => open(event, cards.length)}>
        {zh ? "添加银行卡 +" : "Add card +"}
      </Button>
      <ButtonGroup className={styles.formActions} aria-label={zh ? "银行卡选择操作" : "Card selection actions"}>
        <Button variant="secondary" onClick={() => selectCard(null)}>{zh ? "取消" : "Cancel"}</Button>
        <Button onClick={() => confirmCard(candidate)}>{zh ? "保存并继续" : "Save and continue"}</Button>
      </ButtonGroup>
    </div>
    {editing !== null && <CardForm locale={locale} payment={payment} shipping={shipping} keyboard={keyboard} editorRef={editorRef} />}
  </div>;
}
