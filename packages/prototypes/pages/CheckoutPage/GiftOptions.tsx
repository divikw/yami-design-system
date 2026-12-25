"use client";

import { useId, useRef, useState } from "react";
import { Button, ButtonGroup, Checkbox, Input } from "@yami/design-system";
import type { Locale } from "./checkout";
import { MessageField } from "./MessageField";
import { DiscardChanges, editorTarget, fieldsChanged } from "./FormDraft";
import { demoSender, giftErrors, initialGift, type Gift } from "./messages";
import { useInlineEditor } from "./useInlineEditor";
import styles from "./CheckoutPage.module.css";

const giftIcon = new URL("../../../design-system/assets/icons/base/gifting.png", import.meta.url).href;
const giftArt = new URL("./assets/gift-email.png", import.meta.url).href;

function GiftPreview({ locale, gift }: { locale: Locale; gift: Gift }) {
  const heading = useId();
  const zh = locale === "zh";
  const sender = gift.sender.trim() || (zh ? "你的名字" : "Your name");
  return <section className={styles.note} aria-labelledby={heading}>
    <strong id={heading}>{zh ? "预览送礼邮件" : "Gift email preview"}</strong>
    <div className={styles.giftMail}>
      <strong className={styles.giftSubject}>{zh ? `礼物送到啦！来自 ${sender} 的惊喜等你开箱～`
        : `Your gift from ${sender} has arrived!`}</strong>
      <img src={giftArt} width={500} height={500} alt="" />
      <div className={styles.giftLetter}>
        <p className={styles.giftText}>{gift.message.trim() || (zh ? "你的赠言" : "Your gift message")}</p>
        <p className={styles.signature}>{zh ? `来自 ${sender}` : `From ${sender}`}</p>
      </div>
    </div>
    <p className={styles.hint}>{zh ? "仅供预览，不会发送邮件。" : "Preview only. No email will be sent."}</p>
  </section>;
}

export function GiftOptions({ locale, number, initiallyEditing, onEditingChange }: {
  locale: Locale; number: number; initiallyEditing?: boolean; onEditingChange?: (editing: boolean) => void;
}) {
  const zh = locale === "zh";
  const toggle = useRef<HTMLButtonElement>(null);
  const lastField = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const editor = useInlineEditor();
  const [saved, setSaved] = useState<Gift | null>(null);
  const initial = saved ? (saved.notify ? saved : { ...saved, sender: demoSender }) : initialGift(locale);
  const [draft, setDraft] = useState<Gift | null>(() => initiallyEditing ? initialGift(locale) : null);
  const [removing, setRemoving] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof giftErrors>>({});

  function changeDraft(next: Gift | null) {
    setDraft(next);
    setErrors({});
    onEditingChange?.(!!next);
  }
  function finish(next: Gift | null) {
    setSaved(next);
    changeDraft(null);
    if (editor.isOpen) editor.close();
    else toggle.current?.focus();
  }

  return <>
    <label className={styles.choice}>
      <Checkbox ref={toggle} checked={!!(saved || draft)}
        onKeyDown={event => { if (draft && event.key === "Escape" && !event.nativeEvent.isComposing) finish(saved); }}
        onCheckedChange={(value, details) => {
          if (value) changeDraft(initial);
          else if (draft && fieldsChanged(draft, initial)) {
            details.cancel();
            setRemoving(true);
          } else finish(null);
        }} />
      <span className={styles.giftLabel}>{zh ? "设为礼物" : "This is a gift"}
        <img src={giftIcon} alt="" width={24} height={24} />
      </span>
    </label>
    {draft ? <form {...editor.formProps} id={`gift-${number}`} className={`${styles.stack} ${styles.giftForm}`} noValidate autoComplete="off"
      aria-label={zh ? `包裹 ${number} 送礼信息` : `Gift details for package ${number}`}
      onFocusCapture={event => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) lastField.current = event.target;
      }}
      onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing) finish(saved); }}
      onSubmit={event => {
        event.preventDefault();
        const issues = giftErrors(draft, locale);
        setErrors(issues);
        const first = Object.keys(issues)[0];
        if (first) {
          event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
          return;
        }
        finish({ message: draft.message.trim(), notify: draft.notify,
          email: draft.notify ? draft.email.trim() : "", sender: draft.notify ? draft.sender.trim() : "" });
      }}>
      <div className={styles.note}>
        <strong>{zh ? "添加祝福留言" : "Add a gift message"}</strong>
        <p className={styles.hint}>{zh ? "赠言将免费印在包裹明细单上。" : "Your message will be printed on the packing slip for free."}</p>
      </div>
      <MessageField locale={locale} label={zh ? "赠言" : "Gift message"} autoFocus={editor.autoFocus}
        value={draft.message} error={errors.message} onChange={message => {
          setDraft({ ...draft, message });
          setErrors({ ...errors, message: undefined });
        }} />
      <div>
        <label className={styles.choice}>
          <Checkbox checked={draft.notify} onCheckedChange={notify => {
            setDraft({ ...draft, notify });
            setErrors({ message: errors.message });
          }} />
          {zh ? "发送邮件给收礼人（免费）" : "Email the recipient for free"}
        </label>
        {draft.notify && <p className={styles.hint}>
          {zh ? "收礼人可通过邮件追踪包裹，并在送达后收到你的赠言。" : "The recipient can track the package by email and will get your message after delivery."}
        </p>}
      </div>
      {draft.notify && <div className={styles.note}>
        <strong>{zh ? "收礼人信息" : "Recipient details"}</strong>
        <div className={styles.fields}>
          <Input fullWidth type="email" name="email" label={zh ? "收礼人邮箱" : "Recipient email"} required
            value={draft.email} error={errors.email} onChange={event => {
              setDraft({ ...draft, email: event.target.value });
              setErrors({ ...errors, email: undefined });
            }} />
          <Input fullWidth name="sender" label={zh ? "你的名字" : "Your name"} required
            value={draft.sender} error={errors.sender} onChange={event => {
              setDraft({ ...draft, sender: event.target.value });
              setErrors({ ...errors, sender: undefined });
            }} />
        </div>
        <GiftPreview locale={locale} gift={draft} />
      </div>}
      <ButtonGroup className={styles.formActions} aria-label={zh ? "送礼操作" : "Gift actions"}>
        <Button variant="secondary" onClick={() => finish(saved)}>{zh ? "取消" : "Cancel"}</Button>
        <Button htmlType="submit">{zh ? "保存" : "Save"}</Button>
      </ButtonGroup>
    </form> : saved && <div className={styles.giftSummary}>
      <div className={styles.row}>
        <strong>{zh ? "赠言" : "Gift message"}</strong>
        <Button variant="tertiary" size="sm" className={styles.link} ref={editor.triggerProps.ref}
          onClick={event => {
            changeDraft(initial);
            editor.triggerProps.onClick(event);
          }}>
          {zh ? "编辑送礼信息" : "Edit gift details"}
        </Button>
      </div>
      <p className={styles.giftText}>{saved.message}</p>
      {saved.notify && <p className={styles.hint}>{zh ? `送礼人 ${saved.sender} · 收礼人邮箱 ${saved.email}`
        : `From ${saved.sender} · Recipient email ${saved.email}`}</p>}
    </div>}
    <DiscardChanges locale={locale} open={removing} onClose={() => setRemoving(false)}
      description={zh ? `取消送礼会清除包裹 ${number} 的赠言和收礼人信息。`
        : `Removing the gift will clear the message and recipient details for package ${number}.`}
      action={zh ? "取消送礼" : "Remove gift"} onDiscard={() => finish(null)}
      finalFocus={() => {
        const field = lastField.current;
        return field?.isConnected && field.form ? editorTarget(field.form, field) : toggle.current;
      }} />
  </>;
}
