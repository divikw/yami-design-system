"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Payment, Scenario } from "./checkout";
import { savedCards, type DemoCard } from "./payments";

export function usePayment(initial: Payment, scenario: Scenario) {
  const unavailable = scenario === "payment-unavailable" ? "paypal" : null;
  const [method, setMethod] = useState<Payment>(initial === unavailable ? "alipay" : initial);
  const failPayPal = useRef(scenario === "payment-error");
  const [status, setStatus] = useState<"ready" | "switching" | "failed">(
    scenario === "payment-error" && initial === "paypal" ? "switching" : "ready"
  );
  const [cards, setCards] = useState(savedCards);
  const [selected, setSelected] = useState(0);
  const [candidate, selectCard] = useState<number | null>(initial === "card" ? 0 : null);
  const cardRadio = useRef<HTMLButtonElement>(null);
  const [editing, editCard] = useState<number | null>(null);
  const changedCard = candidate !== null && candidate !== selected;

  // Only the latest choice can finish. Hiding checkout in the cart also stops its timer.
  useLayoutEffect(() => {
    if (status !== "switching") return;
    const timer = window.setTimeout(() => {
      if (method === "paypal" && failPayPal.current) {
        failPayPal.current = false;
        setStatus("failed");
      } else setStatus("ready");
    }, 450);
    return () => window.clearTimeout(timer);
  }, [method, status]);

  function retry() {
    if (status === "failed") setStatus("switching");
  }
  function chooseMethod(next: Payment) {
    if (next !== method && next !== unavailable) {
      setStatus("switching");
      editCard(null);
      selectCard(next === "card" ? selected : null);
      setMethod(next);
    }
  }
  function confirmCard(index: number) {
    setSelected(index);
    selectCard(null);
    editCard(null);
  }
  function saveCard(card: DemoCard) {
    if (editing === null) return;
    const updated = [...cards];
    updated[editing] = card;
    setCards(updated);
    confirmCard(editing);
  }
  return { method, chooseMethod, status, retry, unavailable, cards, selected, candidate, cardRadio, selectCard, changedCard, confirmCard, editing, editCard, saveCard };
}
export type PaymentState = ReturnType<typeof usePayment>;
