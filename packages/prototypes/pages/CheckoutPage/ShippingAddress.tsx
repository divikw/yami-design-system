"use client";

import { useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type MouseEvent } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@yami/design-system";
import { Alert, Button, Checkbox, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Drawer, Input, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@yami/design-system";
import { addressIssue, type Locale } from "./checkout";
import { addressErrors, addressTextLimit, addressWarning, blankAddress, countries, countryDefaults, localPhone, locations, normalizeAddress, phoneInput, phoneLimit, regions, removeAddress, savedAddressError, type Address, type Country, type PostalAddress, type StreetAddress } from "./addresses";
import { deliveryLocationKey } from "./delivery";
import { DeliveryNotes, type DeliveryNoteState } from "./MessageField";
import { DiscardChanges, fieldsChanged, focusField } from "./FormDraft";
import styles from "./CheckoutPage.module.css";

function AddressText({ address, locale }: { address: Address; locale: Locale }) {
  const warning = savedAddressError(address, locale);
  const prefix = address.phoneRegion === "CA" && !/^\+?1/.test(address.phone) ? "+1 " : "";
  return <span className={styles.addressText}>
    <strong>{address.name}</strong>
    <span>{[address.street, address.unit, address.city, `${address.state} ${address.zip}`, address.country === "CA" ? "Canada" : "United States"].filter(Boolean).join(", ")}</span>
    <span>{prefix}{address.phone}</span>
    {warning && <span className={styles.addressWarning}>{warning}</span>}
  </span>;
}

const collapsedCount = 4;
const phoneRegions = countries.map(({ value }) => ({ value, label: `${value} +1` }));

export function AddressSearch({ country, locale, onChoose }: {
  country: Country; locale: Locale; onChoose: (value: StreetAddress) => void;
}) {
  const zh = locale === "zh";
  const [query, setQuery] = useState("");
  const label = (item: StreetAddress) => `${item.street}, ${item.city}, ${item.state} ${item.zip}`;
  const normalize = (value: string) => value.toLowerCase().replace(/[ ,.-]/g, "");
  return <Combobox<StreetAddress> items={locations[country]} value={null} inputValue={query} autoHighlight
    itemToStringLabel={label} itemToStringValue={label} filter={(item, search) => normalize(label(item)).includes(normalize(search))}
    onInputValueChange={(value, details) => setQuery(details.reason === "item-press" ? "" : value)}
    onValueChange={item => {
      if (item) {
        onChoose(item);
        setQuery("");
      }
    }}>
    <ComboboxInput density="default" label={zh ? "搜索地址" : "Search addresses"}
      placeholder={zh ? "输入邮编、街道或城市" : "Postal code, street or city"}
      onKeyDown={event => {
        // Enter belongs to the suggestion list, never to the address form.
        if (event.key === "Enter" && !event.currentTarget.hasAttribute("aria-activedescendant")) event.preventDefault();
      }}
      triggerLabel={zh ? "查看示例地址" : "Show sample addresses"} showClear clearLabel={zh ? "清除搜索" : "Clear search"}>
      <i aria-hidden="true" className={styles.searchIcon} />
    </ComboboxInput>
    <ComboboxContent lang={locale}>
      <ComboboxEmpty className={styles.noAddressMatch}>{zh ? "未找到匹配的示例地址，请手动填写。" : "No sample matches. Enter the address manually."}</ComboboxEmpty>
      <ComboboxList>{(item: StreetAddress) => <ComboboxItem key={item.zip} value={item}>{label(item)}</ComboboxItem>}</ComboboxList>
    </ComboboxContent>
  </Combobox>;
}

// Keep only location fields between switches. Contact and card details belong to the editor.
export function useCountryDrafts(address: PostalAddress) {
  const [drafts, setDrafts] = useState<Partial<Record<Country, PostalAddress>>>({});
  function switchTo(next: Country) {
    const { country, street, unit, city, state, zip } = address;
    setDrafts(current => ({ ...current, [country]: { country, street, unit, city, state, zip } }));
    return drafts[next] ?? countryDefaults(next);
  }
  const hasOtherChanges = Object.values(drafts).some(draft =>
    draft.country !== address.country && fieldsChanged(draft, countryDefaults(draft.country)));
  return { switchTo, hasOtherChanges, reset: () => setDrafts({}) };
}

export function CountrySelect({ locale, country, onChange }: {
  locale: Locale; country: Country; onChange: (country: Country) => void;
}) {
  return <Select items={countries} value={country} onValueChange={value => {
    if ((value === "CA" || value === "US") && value !== country) onChange(value);
  }}>
    <SelectTrigger density="default" label={locale === "zh" ? "国家" : "Country"}><SelectValue /></SelectTrigger>
    <SelectContent>{countries.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
  </Select>;
}

export function StreetAddressFields({ locale, draft, errors, onChange }: {
  locale: Locale;
  draft: PostalAddress;
  errors: Partial<Record<keyof StreetAddress, string>>;
  onChange: (key: keyof StreetAddress, value: string) => void;
}) {
  const zh = locale === "zh";
  const canada = draft.country === "CA";
  const stateHint = useId();
  const region = canada ? (zh ? "省或地区" : "Province or territory") : (zh ? "州" : "State");
  const warning = !errors.zip && addressWarning(draft, locale);
  const stateOptions = regions[draft.country].split(" ").map(value => ({ value, label: value }));
  function field(key: keyof StreetAddress, label: string) {
    return <Input fullWidth label={label} name={key} value={draft[key]} autoComplete="off" required={key !== "unit"}
      maxLength={key === "zip" ? (canada ? 7 : 10) : addressTextLimit}
      error={errors[key]} onChange={event => onChange(key, event.target.value)} />;
  }
  return <>
    {field("street", zh ? "街道地址" : "Street address")}
    {field("unit", zh ? "公寓、套房等（选填）" : "Apt, suite, etc. (optional)")}
    {field("city", zh ? "城市" : "City")}
    <div className={styles.fields}>
      <div className={styles.regionField} data-region-field="">
        <Select items={stateOptions} value={draft.state || null} onValueChange={value => { if (value) onChange("state", value); }}>
          <SelectTrigger density="default" name="state" aria-required="true" aria-invalid={!!errors.state}
            aria-describedby={errors.state ? stateHint : undefined}
            label={<>{region}<span className={styles.required} aria-hidden="true"> *</span></>}>
            <SelectValue placeholder={zh ? "请选择" : "Select"} />
          </SelectTrigger>
          <SelectContent>{stateOptions.map(state => <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>)}</SelectContent>
        </Select>
        {errors.state && <span id={stateHint} role="alert" className={styles.required}>{errors.state}</span>}
      </div>
      {field("zip", zh ? "邮政编码" : canada ? "Postal code" : "ZIP code")}
    </div>
    {warning && <div role="status" className={styles.addressWarning}>{warning}</div>}
  </>;
}

type AddressProps = {
  locale: Locale;
  addresses: Address[];
  onSave: (addresses: Address[]) => void;
  initialOpen?: boolean;
  focusOnMount?: boolean;
  notes: DeliveryNoteState;
};

export function ShippingAddress({ locale, addresses, onSave, notes, initialOpen = false, focusOnMount = false }: AddressProps) {
  const zh = locale === "zh";
  const [current] = addresses;
  const [open, setOpen] = useState(initialOpen);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(0);
  const [editing, setEditing] = useState<number | null>(current ? null : 0);
  const [fromList, setFromList] = useState(false);
  const [leaving, setLeaving] = useState<"close" | "back" | null>(null);
  const [draft, setDraft] = useState(blankAddress);
  const countryDrafts = useCountryDrafts(draft);
  const [errors, setErrors] = useState<ReturnType<typeof addressErrors>>({});
  const [makeDefault, setMakeDefault] = useState(false);
  const [preferred, setPreferred] = useState<Address | undefined>(current);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const editEntry = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const issue = addressIssue(current, locale);
  const newAddress: Address = current ? {
    ...blankAddress, country: current.country, phoneRegion: current.country, zip: issue ? "" : current.zip,
  } : blankAddress;
  const listId = useId();
  const choosing = editing === null;
  const original = choosing ? undefined : addresses[editing];
  const lockedDefault = !current || original === preferred;
  const removal = deleting && removeAddress(addresses, deleting, preferred);
  const add = zh ? "添加新地址" : "Add new address";
  const edit = zh ? "编辑地址" : "Edit address";
  const choose = zh ? "更换地址" : "Change address";
  const title = choosing ? choose : addresses[editing] ? edit : add;
  const listButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const nameInput = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<"name" | number | null>(null);

  // Wait for the new view's controls to mount before moving focus within the drawer.
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    const control = target === "name" ? nameInput.current : listButtons.current[target];
    control?.focus();
  }, [editing]);

  function startEdit(index: number, listEvent?: MouseEvent<HTMLButtonElement>) {
    pendingFocus.current = listEvent?.detail === 0 ? "name" : null;
    setEditing(index);
    setFromList(Boolean(listEvent));
    countryDrafts.reset();
    setDraft(addresses[index] ?? newAddress);
    setMakeDefault(Boolean(addresses[index] && addresses[index] === preferred));
    setErrors({});
    setOpen(true);
  }
  function cancel() {
    if (!choosing && fromList) {
      pendingFocus.current = editing;
      setEditing(null);
    } else setOpen(false);
  }
  function requestExit(target: "close" | "back") {
    const wasDefault = !!original && original === preferred;
    if (!choosing && (fieldsChanged(draft, original ?? newAddress) || makeDefault !== wasDefault || countryDrafts.hasOtherChanges)) {
      setLeaving(target);
    } else if (target === "back") cancel();
    else setOpen(false);
  }
  function confirmDeletion() {
    if (!deleting || !removal) return;
    const remaining = removal.addresses;
    if (!remaining.some(address => deliveryLocationKey(address) === deliveryLocationKey(deleting))) notes.forget(deleting);
    setPreferred(removal.preferred);
    onSave(remaining);
    if (fromList && remaining.length) {
      const next = Math.max(0, remaining.indexOf(addresses[selected]));
      setSelected(next);
      pendingFocus.current = next;
      setEditing(null);
    } else setOpen(false);
    setDeleting(null);
  }
  function commit(address: Address, index: number) {
    onSave([address, ...addresses.filter((_, i) => i !== index)]);
    setOpen(false);
  }
  function changeField(key: keyof Address, value: string) {
    setDraft({ ...draft, [key]: value });
    const next = { ...errors, [key]: undefined };
    if ((key === "city" || key === "state") && errors.zip === addressWarning(draft, locale)) delete next.zip;
    setErrors(next);
  }
  function pastePhone(event: ClipboardEvent<HTMLInputElement>) {
    // Read the full paste before maxlength truncates it, including partial replacements.
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const next = value.slice(0, selectionStart ?? 0) + event.clipboardData.getData("text/plain") + value.slice(selectionEnd ?? value.length);
    if (next.length <= phoneLimit) return;
    event.preventDefault();
    changeField("phone", phoneInput(next));
  }

  return <section className={styles.card} id="shipping-address" aria-labelledby="shipping-heading">
    <div className={styles.row}>
      <h2 id="shipping-heading">1. {zh ? "配送信息" : "Shipping address"}</h2>
      <Button ref={entry} autoFocus={focusOnMount} className={styles.link} size="sm" variant="tertiary" aria-haspopup="dialog" onClick={() => {
        if (!current) return startEdit(0);
        setSelected(0);
        setExpanded(false);
        setEditing(null);
        setOpen(true);
      }}>{current ? choose : add}</Button>
    </div>
    {current && <div className={styles.address}>
      <AddressText address={current} locale={locale} />
      <Button id="edit-shipping-address" ref={editEntry} className={styles.link} variant="tertiary" size="sm" aria-label={edit} aria-haspopup="dialog" onClick={() => startEdit(0)}>{zh ? "编辑" : "Edit"}</Button>
    </div>}
    {issue && (!current || !savedAddressError(current, locale)) && <Alert variant="destructive">{issue}</Alert>}
    {current && <DeliveryNotes key={notes.location} locale={locale} notes={notes} />}
    <Drawer lang={locale} open={open} title={title} closeLabel={zh ? "关闭" : "Close"} onClose={() => requestExit("close")}
      finalFocus={() => !current || choosing || fromList ? entry.current : editEntry.current ?? entry.current}
      back={!choosing && fromList ? { label: zh ? "返回地址列表" : "Back to addresses", onClick: () => requestExit("back") } : undefined}
      footer={<div className={`${styles.footerActions} ${original ? styles.editAddressActions : ""}`}>
        {original && <Button ref={removeButton} variant="tertiary" size="sm" className={styles.link} aria-haspopup="dialog"
          onClick={() => setDeleting(original)}>{zh ? "删除地址" : "Delete address"}</Button>}
        <Button variant="secondary" form="full" onClick={cancel}>{zh ? "取消" : "Cancel"}</Button>
        <Button form="full" htmlType={choosing ? "button" : "submit"} htmlForm={choosing ? undefined : formId}
          onClick={choosing ? () => commit(addresses[selected], selected) : undefined}>{zh ? "保存并继续" : "Save and continue"}</Button>
      </div>}>
      {choosing ? <div className={styles.stack}>
        <RadioGroup id={listId} aria-label={choose} value={String(selected)} onValueChange={value => setSelected(Number(value))}>
          {addresses.map((address, index) => {
            // Keep the pending selection visible when the list is folded again.
            if (!expanded && index !== selected && index >= (selected >= collapsedCount ? collapsedCount - 1 : collapsedCount)) return null;
            return <div key={index} className={styles.address}>
              <label className={styles.choice}>
                <RadioGroupItem value={String(index)} />
                <span><AddressText address={address} locale={locale} />{address === preferred && <small>{zh ? "默认地址" : "Default address"}</small>}</span>
              </label>
              <Button variant="tertiary" size="sm" className={styles.link} aria-label={`${edit} ${address.name}`} ref={button => { listButtons.current[index] = button; }} onClick={event => startEdit(index, event)}>{zh ? "编辑" : "Edit"}</Button>
            </div>;
          })}
        </RadioGroup>
        {addresses.length > collapsedCount && <Button variant="tertiary" size="sm" className={styles.link}
          aria-controls={listId} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? (zh ? "收起" : "Show fewer") : (zh ? "全部地址" : "Show all addresses")}
        </Button>}
        <Button variant="secondary" form="full" ref={button => { listButtons.current[addresses.length] = button; }} onClick={event => startEdit(addresses.length, event)}>{add}</Button>
      </div> : <form id={formId} noValidate className={styles.stack} autoComplete="off" onSubmit={event => {
        event.preventDefault();
        const phone = draft.phone === original?.phone ? draft.phone : localPhone(draft.phone) ?? draft.phone.trim();
        const address = { ...draft, ...normalizeAddress(draft), name: draft.name.trim(), phone };
        const issues = addressErrors(address, locale);
        setErrors(issues);
        const first = Object.keys(issues)[0];
        if (first) {
          focusField(event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`));
          return;
        }
        if (makeDefault || lockedDefault) setPreferred(address);
        commit(address, editing);
      }}>
        <Input ref={nameInput} fullWidth label={zh ? "姓名（名和姓）" : "Full name"} name="name" value={draft.name}
          autoComplete="off" required maxLength={addressTextLimit} error={errors.name} onChange={event => changeField("name", event.target.value)} />
        <CountrySelect locale={locale} country={draft.country} onChange={country => {
          setDraft({ ...draft, ...countryDrafts.switchTo(country), phoneRegion: country });
          setErrors({ name: errors.name, phone: errors.phone });
        }} />
        <div className={styles.phoneFields}>
          <Select items={phoneRegions} value={draft.phoneRegion} onValueChange={value => {
            if (value === "US" || value === "CA") changeField("phoneRegion", value);
          }}>
            <SelectTrigger density="default" label={zh ? "电话区号" : "Dial code"}><SelectValue /></SelectTrigger>
            <SelectContent>{phoneRegions.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
          <Input fullWidth type="tel" label={zh ? "电话号码" : "Phone number"} name="phone" value={draft.phone}
            autoComplete="off" required maxLength={phoneLimit} error={errors.phone} onPaste={pastePhone}
            onChange={event => changeField("phone", phoneInput(event.target.value))} />
        </div>
        <AddressSearch key={draft.country} locale={locale} country={draft.country} onChoose={item => {
          setDraft({ ...draft, ...item, unit: draft.street === item.street ? draft.unit : "" });
          setErrors({ name: errors.name, phone: errors.phone });
        }} />
        <StreetAddressFields locale={locale} draft={draft} errors={errors} onChange={changeField} />
        <label className={styles.choice}><Checkbox checked={makeDefault || lockedDefault} disabled={lockedDefault} onCheckedChange={setMakeDefault} />{zh ? "设为默认地址" : "Set as default address"}</label>
      </form>}
    </Drawer>
    <AlertDialog open={!!deleting} onOpenChange={open => { if (!open) setDeleting(null); }}>
      <AlertDialogContent lang={locale} finalFocus={() => removeButton.current ?? listButtons.current[selected] ?? entry.current}>
        <AlertDialogHeader>
          <AlertDialogTitle>{zh ? "确认删除地址？" : "Delete this address?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {deleting && removal && <DeletionDetails locale={locale} address={deleting} current={current} preferred={preferred} next={removal} />}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter aria-label={zh ? "删除地址操作" : "Address deletion"}>
          <AlertDialogCancel>{zh ? "取消" : "Cancel"}</AlertDialogCancel>
          <AlertDialogAction variant="emphasis" onClick={confirmDeletion}>{zh ? "确认删除" : "Delete"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <DiscardChanges locale={locale} open={!!leaving} onClose={() => setLeaving(null)}
      description={zh ? "离开后，这次填写的配送地址信息将丢失。" : "Your changes to the shipping address will be lost."}
      action={leaving === "back" ? (zh ? "放弃并返回" : "Discard and go back") : (zh ? "放弃并关闭" : "Discard and close")}
      onDiscard={() => leaving === "back" ? cancel() : setOpen(false)} />
  </section>;
}

function DeletionDetails({ locale, address, current, preferred, next }: {
  locale: Locale; address: Address; current: Address; preferred?: Address; next: ReturnType<typeof removeAddress>;
}) {
  const zh = locale === "zh";
  const destination = next.addresses[0];
  const label = [address.name, address.street, address.unit, address.city].filter(Boolean).join(", ");
  const consequence = !destination
    ? (zh ? "这是最后一个地址，删除后需添加新地址才能下单。" : "This is your last address. Add another before placing your order.")
    : address === current && address === preferred
      ? (zh ? `本单将改送至 ${destination.street}，并将其设为默认地址。` : `${destination.street} will become your shipping and default address.`)
      : address === current
        ? (zh ? `本单将改送至默认地址 ${destination.street}。` : `This order will ship to your default address at ${destination.street}.`)
        : address === preferred
          ? (zh ? "本单配送地址将成为默认地址。" : "Your shipping address will become the default.")
          : (zh ? "本单配送地址保持不变。" : "Your shipping address will stay the same.");
  return <>{label}<br />{consequence}</>;
}
