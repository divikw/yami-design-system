"use client";

import { useId, useState } from "react";
import { Button, ButtonGroup, Textarea } from "@yami/design-system";
import type { Address, Locale } from "./checkout";
import { deliveryLocationKey } from "./delivery";
import { messageLimits } from "./messages";
import { useInlineEditor } from "./useInlineEditor";
import styles from "./CheckoutPage.module.css";

export function MessageField({ locale, label, value, onChange, autoFocus, error }: {
  locale: Locale;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  error?: string;
}) {
  const id = useId();
  const zh = locale === "zh";
  const { characters, lines, exceeded } = messageLimits(value);
  const remaining = (number: number, unit: string) =>
    `${Math.abs(number)} ${unit}${Math.abs(number) === 1 ? "" : "s"} ${number < 0 ? "over" : "left"}`;
  const count = zh
    ? `${characters < 0 ? "超出" : "剩余"}${Math.abs(characters)}个字 · ${lines < 0 ? "超出" : characters < 0 ? "剩余" : ""}${Math.abs(lines)}行`
    : `${remaining(characters, "character")} · ${remaining(lines, "line")}`;
  return <div className={styles.messageField}>
    <label htmlFor={id}>{label}<span aria-hidden="true" className={styles.required}> *</span></label>
    <Textarea id={id} name="message" required value={value} rows={4} autoFocus={autoFocus} onChange={event => onChange(event.target.value)}
      aria-invalid={exceeded || !!error} aria-describedby={id + "-feedback"} />
    <div id={id + "-feedback"} className={styles.messageFeedback}>
      {error && <span role="alert" className={styles.required}>{error}</span>}
      <span className={exceeded ? styles.required : undefined}>{count}</span>
    </div>
  </div>;
}

type Note = { saved: string; draft?: string };

export function useDeliveryNotes(address?: Address, initialNote = "") {
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const location = address ? deliveryLocationKey(address) : "";
  const note = notes[location] ?? { saved: initialNote };
  function update(next: Note) {
    setNotes(current => ({ ...current, [location]: next }));
  }
  function forget(address: Address) {
    setNotes(current => {
      const next = { ...current };
      delete next[deliveryLocationKey(address)];
      return next;
    });
  }
  return { location, ...note, update, forget };
}

export type DeliveryNoteState = ReturnType<typeof useDeliveryNotes>;

export function DeliveryNotes({ locale, notes }: { locale: Locale; notes: DeliveryNoteState }) {
  const zh = locale === "zh";
  const { saved: note, draft } = notes;
  const [error, setError] = useState("");
  const editor = useInlineEditor();
  function finish(value: string) {
    notes.update({ saved: value });
    setError("");
    editor.close();
  }

  if (draft !== undefined) return <form id="delivery-note" {...editor.formProps} noValidate className={styles.stack} onSubmit={event => {
    event.preventDefault();
    if (messageLimits(draft).exceeded) setError(zh ? "请将备注缩短至 200 字、8 行以内" : "Use up to 200 characters and 8 lines.");
    else if (!draft.trim()) setError(zh ? "请输入送货备注" : "Enter delivery instructions.");
    else return finish(draft.trim());
    event.currentTarget.querySelector("textarea")?.focus();
  }} onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing) finish(note); }}>
    <MessageField locale={locale} label={zh ? "送货备注（如门禁或入户说明）" : "Delivery instructions, such as a gate code or building access"}
      autoFocus={editor.autoFocus} value={draft} error={error} onChange={value => { notes.update({ saved: note, draft: value }); setError(""); }} />
    <ButtonGroup className={styles.formActions} aria-label={zh ? "送货备注操作" : "Delivery instruction actions"}>
      <Button variant="secondary" onClick={() => finish(note)}>{zh ? "取消" : "Cancel"}</Button>
      <Button htmlType="submit">{zh ? "保存并继续" : "Save and continue"}</Button>
    </ButtonGroup>
  </form>;

  return <div className={styles.note}>
    {note && <p><strong>{zh ? "送货备注" : "Delivery instructions"}</strong><br />{note}</p>}
    <div className={styles.noteLinks}>
      <Button className={styles.link} variant="tertiary" size="sm" ref={editor.triggerProps.ref} onClick={event => {
        notes.update({ saved: note, draft: note });
        editor.triggerProps.onClick(event);
      }}>
        {note ? (zh ? "编辑备注" : "Edit instructions") : (zh ? "添加送货备注 +" : "Add delivery instructions +")}
      </Button>
      {note && <Button className={styles.link} variant="tertiary" size="sm" onClick={() => finish("")}>{zh ? "删除备注" : "Remove instructions"}</Button>}
    </div>
  </div>;
}
