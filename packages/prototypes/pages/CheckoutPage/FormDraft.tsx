"use client";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@yami/design-system";
import type { Locale } from "./checkout";

export function fieldsChanged<T extends object>(draft: T, initial: T) {
  return (Object.keys(initial) as (keyof T)[]).some(key => draft[key] !== initial[key]);
}

// Floating labels and validation feedback change the field bounds after focus.
export function focusField(control: HTMLElement | null) {
  if (!control) return;
  control.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (control.ownerDocument.activeElement !== control) return;
    const field = control.closest('[data-slot="input"], [data-region-field]') ?? control;
    field.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
}

// Only mounted, editable fields participate. Ignore the hidden inputs used by custom controls.
export function editorTarget(form: HTMLFormElement, previous?: HTMLElement | null) {
  const fields = Array.from(form.querySelectorAll<HTMLElement>('textarea:enabled, input:enabled:not([type="hidden"]), button[aria-invalid="true"]'))
    .filter(field => !field.closest("[hidden]"));
  return fields.find(field => field.getAttribute("aria-invalid") === "true")
    ?? (previous && form.contains(previous) ? previous : fields[0]);
}

export function DiscardChanges({ locale, open, description, action, onClose, onDiscard, finalFocus }: {
  locale: Locale;
  open: boolean;
  description: string;
  action: string;
  onClose: () => void;
  onDiscard: () => void;
  finalFocus?: () => HTMLElement | null;
}) {
  const zh = locale === "zh";
  return <AlertDialog open={open} onOpenChange={next => { if (!next) onClose(); }}>
    <AlertDialogContent lang={locale} finalFocus={finalFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>{zh ? "要放弃未保存的修改吗？" : "Discard unsaved changes?"}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter aria-label={zh ? "处理未保存的修改" : "Unsaved changes"}>
        <AlertDialogCancel>{zh ? "继续编辑" : "Keep editing"}</AlertDialogCancel>
        <AlertDialogAction variant="emphasis" onClick={onDiscard}>{action}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
