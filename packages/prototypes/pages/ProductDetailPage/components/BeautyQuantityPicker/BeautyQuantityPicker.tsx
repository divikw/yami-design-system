import { useEffect, useState, type KeyboardEvent } from "react";
import { Button } from "@yami/design-system";
import styles from "./BeautyQuantityPicker.module.css";

const addIcon = new URL(
  "../../../../../design-system/assets/icons/system/add.svg",
  import.meta.url
).href;
const minusIcon = new URL(
  "../../../../../design-system/assets/icons/system/minus.svg",
  import.meta.url
).href;
const chevronDownIcon = new URL(
  "../../../../../design-system/assets/icons/system/arrow-down.svg",
  import.meta.url
).href;

const MAX_QUANTITY = 999;
const MOBILE_OPTION_COUNT = 10;

export interface BeautyQuantityPickerProps {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  quantityLabel: string;
  decreaseLabel: string;
  increaseLabel: string;
  stockNotice?: string;
}

/**
 * Beauty PDP quantity control.
 * PC: outlined stepper sharing the Add to Cart container; the number is editable (digits only).
 * Mobile: compact native select with an optional stock notice underneath.
 */
export function BeautyQuantityPicker({
  quantity,
  onQuantityChange,
  quantityLabel,
  decreaseLabel,
  increaseLabel,
  stockNotice,
}: BeautyQuantityPickerProps) {
  const [draft, setDraft] = useState(String(quantity));
  useEffect(() => setDraft(String(quantity)), [quantity]);

  const commit = () => {
    const next = Number.parseInt(draft, 10);
    if (Number.isNaN(next) || next < 1) {
      setDraft(String(quantity));
      return;
    }
    const clamped = Math.min(next, MAX_QUANTITY);
    setDraft(String(clamped));
    onQuantityChange(clamped);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") {
      setDraft(String(quantity));
      event.currentTarget.blur();
    }
  };

  const optionCount = Math.max(MOBILE_OPTION_COUNT, quantity);

  return (
    <div className={styles.root} data-slot="product-detail-quantity-row" data-quantity-picker="beauty">
      <div className={styles.stepper} data-slot="product-detail-beauty-stepper">
        <Button
          className={styles.stepButton}
          variant="tertiary"
          form="icon"
          size="sm"
          aria-label={decreaseLabel}
          disabled={quantity <= 1}
          onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
        >
          <span className={styles.icon} aria-hidden="true" style={{ ["--icon" as string]: `url("${minusIcon}")` }} />
        </Button>
        <input
          className={styles.input}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          aria-label={quantityLabel}
          value={draft}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
          onFocus={(event) => event.target.select()}
          onBlur={commit}
          onKeyDown={onKeyDown}
        />
        <Button
          className={styles.stepButton}
          variant="tertiary"
          form="icon"
          size="sm"
          aria-label={increaseLabel}
          disabled={quantity >= MAX_QUANTITY}
          onClick={() => onQuantityChange(Math.min(MAX_QUANTITY, quantity + 1))}
        >
          <span className={styles.icon} aria-hidden="true" style={{ ["--icon" as string]: `url("${addIcon}")` }} />
        </Button>
      </div>

      <div className={styles.mobile} data-slot="product-detail-beauty-select">
        <div className={styles.selectBox}>
          <select
            className={styles.select}
            aria-label={quantityLabel}
            value={quantity}
            onChange={(event) => onQuantityChange(Number(event.target.value))}
          >
            {Array.from({ length: optionCount }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span
            className={`${styles.icon} ${styles.chevron}`}
            aria-hidden="true"
            style={{ ["--icon" as string]: `url("${chevronDownIcon}")` }}
          />
        </div>
        {stockNotice ? <span className={styles.stockNotice}>{stockNotice}</span> : null}
      </div>
    </div>
  );
}
