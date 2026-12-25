"use client";

import { useRef, useState, type MouseEvent } from "react";

// Keep Escape and the next Tab inside the newly opened form without starting text entry.
function focusForm(form: HTMLFormElement | null) {
  form?.focus({ preventScroll: true });
}

export function useInlineEditor() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [openedBy, setOpenedBy] = useState<"pointer" | "keyboard" | null>(null);

  function open(event: MouseEvent<HTMLButtonElement>) {
    setOpenedBy(event.detail === 0 ? "keyboard" : "pointer");
  }

  function close() {
    setOpenedBy(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return {
    isOpen: openedBy !== null,
    triggerProps: { ref: trigger, onClick: open },
    formProps: openedBy === "pointer" ? { tabIndex: -1, ref: focusForm } : {},
    autoFocus: openedBy === "keyboard",
    close,
  };
}
