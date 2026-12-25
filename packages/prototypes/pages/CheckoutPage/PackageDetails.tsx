"use client";

import { useState } from "react";
import { Button, Divider, Drawer, RadioGroup, RadioGroupItem } from "@yami/design-system";
import { merchandiseTotal, money, type Locale, type Parcel, type Shipping } from "./checkout";
import { arrivalLabel, shippingQuote } from "./delivery";
import { GiftOptions } from "./GiftOptions";
import styles from "./CheckoutPage.module.css";

type ShippingProps = {
  locale: Locale;
  orderDate: Date;
  parcel: Parcel;
  number: number;
  onChange: (shipping: Shipping) => void;
};

export function ShippingMethod({ locale, orderDate, parcel, number, onChange }: ShippingProps) {
  const zh = locale === "zh";
  if (parcel.area === "invalid") return <p className={styles.shippingNotice} role="status">
    {zh ? "修正配送地址后可查看配送方式和预计送达日期。" : "Correct your shipping address to see delivery options and arrival dates."}
  </p>;
  if (parcel.area === "missing" || parcel.area === "blocked") {
    return <p className={styles.shippingNotice} role="status">{parcel.area === "missing"
      ? (zh ? "添加配送地址后可查看配送方式和预计送达日期。" : "Add an address to see delivery options and arrival dates.")
      : (zh ? "当前地址无法配送此包裹，请更换地址。" : "Choose another address for this package.")}</p>;
  }
  return <RadioGroup<Shipping> aria-label={zh ? `包裹 ${number} 配送方式` : `Shipping method for package ${number}`}
    className={styles.options} value={parcel.shipping} onValueChange={value => {
      if (value && shippingQuote(parcel, value)) onChange(value);
    }}>
    {(["standard", "express"] as const).map(method => {
      if (method === "express" && parcel.seller) return null;
      const option = shippingQuote(parcel, method);
      return <label className={styles.choice} key={method}>
        <RadioGroupItem value={method} disabled={!option} />
        {option ? <span>
          <strong>{option.fee ? money(option.fee) : zh ? "免运费" : "Free"} - {option.name}</strong>{" "}
          <span className={styles.eta}>{zh ? "（" : "("}{arrivalLabel(option.days, orderDate, locale)}{zh ? "）" : ")"}</span>
        </span> : <span>Local Express {zh ? "（该地址暂不支持极速配送）" : "(Unavailable for this address)"}</span>}
      </label>;
    })}
  </RadioGroup>;
}

function ItemDetails({ item, locale }: { item: Parcel["items"][number]; locale: Locale }) {
  const zh = locale === "zh";
  return <li>
    <img width={96} height={96} src={item.image} alt="" />
    <div className={styles.itemDetails}>
      {item.brand[locale] && <div className={styles.itemBrand}>{item.brand[locale]}</div>}
      <span>{item[locale]}</span>
      <div className={styles.itemSpecs}>{item.specs[locale].map(spec => <span key={spec}>{spec}</span>)}</div>
      <div className={styles.row}>
        <div className={styles.itemPrices}>
          {item.original && <del><span className={styles.srOnly}>{zh ? "原价" : "List price "}</span>{money(item.original)}</del>}
          <span>{money(item.price)}{zh ? "/件" : " each"}</span>
        </div>
        <strong>×{item.quantity}</strong>
      </div>
      <strong className={item.original ? styles.sale : undefined}>
        <span className={styles.srOnly}>{zh ? "行金额" : "Line total "}</span>{money(item.price * item.quantity)}
      </strong>
      {item.previousPrice && <span className={styles.priceChange}>{zh
        ? `价格已更新，原单价 ${money(item.previousPrice)}`
        : `Price updated from ${money(item.previousPrice)} each`}</span>}
    </div>
  </li>;
}

export function PackageDetails({ locale, orderDate, parcel, number, count, onChange, onGiftEditingChange, initiallyEditingGift, initialOpen = false }: ShippingProps & {
  count: number; initialOpen?: boolean; initiallyEditingGift?: boolean; onGiftEditingChange?: (editing: boolean) => void;
}) {
  const [open, setOpen] = useState(initialOpen);
  const zh = locale === "zh";
  const origin = parcel.seller ?? (zh ? "由亚米从美国发货" : "Shipped by Yami from the US");
  const heading = zh ? `包裹 ${number}/${count} · ${origin}` : `Package ${number} of ${count} · ${origin}`;
  const itemCount = zh ? `${parcel.quantity} 件商品` : `${parcel.quantity} ${parcel.quantity === 1 ? "item" : "items"}`;
  return <article className={styles.parcel}>
    <h3>{heading}</h3>
    <div className={styles.contents}>
      <Button variant="tertiary" form="full" aria-haspopup="dialog" className={styles.parcelTrigger} onClick={() => setOpen(true)}
        aria-label={zh ? `包裹 ${number}，查看${itemCount}` : `Package ${number}, view ${itemCount}`}>
        <span className={styles.row}>
          <span className={styles.thumbnails}>{parcel.items.slice(0, 5).map(item =>
            <img key={item.id} src={item.image} alt={item[locale]} width={56} height={56} />
          )}</span>
          <span className={styles.itemLink}>{itemCount}</span>
        </span>
      </Button>
      <GiftOptions locale={locale} number={number} initiallyEditing={initiallyEditingGift} onEditingChange={onGiftEditingChange} />
    </div>
    <Divider />
    <ShippingMethod locale={locale} orderDate={orderDate} parcel={parcel} number={number} onChange={onChange} />
    <Drawer lang={locale} open={open} title={zh ? "商品清单" : "Items in package"} closeLabel={zh ? "关闭" : "Close"} onClose={() => setOpen(false)}
      footer={<div className={`${styles.row} ${styles.packageTotal}`}>
        <span>{zh ? "包裹商品金额" : "Package subtotal"} · {itemCount}</span>
        <strong>{money(merchandiseTotal([parcel]))}</strong>
      </div>}>
      <strong>{heading}</strong>
      <ul className={styles.items}>{parcel.items.map(item => <ItemDetails key={item.id} item={item} locale={locale} />)}</ul>
    </Drawer>
  </article>;
}
