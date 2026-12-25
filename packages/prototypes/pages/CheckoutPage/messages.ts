import type { Locale } from "./checkout";

export function messageLimits(value: string) {
  const text = value.replace(/\r\n?/g, "\n");
  const characters = 200 - Array.from(text).length;
  const lines = 8 - (text ? text.split("\n").length : 0);
  return { characters, lines, exceeded: characters < 0 || lines < 0 };
}

export type Gift = { message: string; notify: boolean; email: string; sender: string };

// The sender belongs to the demo account, independent of the shipping contact.
export const demoSender = "Alex";

export function initialGift(locale: Locale): Gift {
  return {
    message: locale === "zh" ? "开箱快乐～小小心意送给你，祝你天天好心情！" : "A little something to brighten your day. Enjoy!",
    notify: true, email: "", sender: demoSender,
  };
}

function validRecipient(value: string) {
  const email = value.trim();
  const [mailbox, domain, extra] = email.split("@");
  if (!mailbox || !domain || extra !== undefined || email.length > 254 || mailbox.length > 64) return false;
  if (!mailbox.split(".").every(part => /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/i.test(part))) return false;
  const labels = domain.split(".");
  return labels.length > 1 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export function giftErrors(gift: Gift, locale: Locale) {
  const zh = locale === "zh";
  const errors: Partial<Record<"message" | "email" | "sender", string>> = {};
  if (messageLimits(gift.message).exceeded) errors.message = zh ? "请缩短赠言" : "Shorten the gift message.";
  else if (!gift.message.trim()) errors.message = zh ? "请输入赠言" : "Enter a gift message.";
  if (gift.notify) {
    if (!validRecipient(gift.email)) {
      errors.email = zh ? "请输入有效的收礼人邮箱" : "Enter a valid recipient email address.";
    }
    if (!gift.sender.trim()) errors.sender = zh ? "请输入你的名字" : "Enter your name.";
  }
  return errors;
}
