import { isValidElement } from "react";
import type {
  PDPAttributeRowProps,
  PDPBulletListProps,
  PDPDescriptionIcon,
  PDPIconHighlightProps,
  PDPMetricCardProps,
  PDPStepProps,
  PDPTextBlockProps,
} from "./PDPDescriptionMobile.types";
import styles from "./PDPDescriptionMobile.module.css";

export function cx(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

function Icon({ icon }: { icon: PDPDescriptionIcon }) {
  if (typeof icon === "string") return <img className={styles.highlightIcon} src={icon} alt="" aria-hidden="true" />;
  if (isValidElement(icon) || icon) return <span className={styles.highlightIcon} aria-hidden="true">{icon}</span>;
  return null;
}

/** A / Attribute row — label and value wrap independently. */
export function PDPAttributeRow({ label, value, className, ...rest }: PDPAttributeRowProps) {
  return (
    <div className={cx(styles.attributeRow, className)} {...rest}>
      <span className={styles.attributeLabel}>{label}</span>
      <span className={styles.attributeValue}>{value}</span>
    </div>
  );
}

/** B / Text Block — title + body paragraph. */
export function PDPTextBlock({ title, body, className, ...rest }: PDPTextBlockProps) {
  return (
    <div className={cx(styles.textBlock, className)} {...rest}>
      {title ? <div className={styles.textBlockTitle}>{title}</div> : null}
      {body ? <div className={styles.bodyText}>{body}</div> : null}
    </div>
  );
}

/** C / Bullet List. */
export function PDPBulletList({ items, className, ...rest }: PDPBulletListProps) {
  return (
    <ul className={cx(styles.bulletList, className)} {...rest}>
      {items.map((item, i) => <li key={i} className={styles.bodyText}>{item}</li>)}
    </ul>
  );
}

/** D / Icon Highlight — icon + optional caption + value + optional chevron. */
export function PDPIconHighlight({ icon, caption, value, showArrow, onClick, className, ...rest }: PDPIconHighlightProps) {
  const content = (
    <>
      <Icon icon={icon} />
      <span className={styles.highlightCopy}>
        {caption ? <span className={styles.highlightCaption}>{caption}</span> : null}
        <span className={cx(styles.highlightValue, caption ? styles.highlightValueEmphasis : undefined)}>
          {value}
          {showArrow ? <span className={styles.chevronRight} aria-hidden="true" /> : null}
        </span>
      </span>
    </>
  );
  return onClick ? (
    <button type="button" className={cx(styles.iconHighlight, styles.reset, className)} onClick={onClick}>{content}</button>
  ) : (
    <div className={cx(styles.iconHighlight, className)} {...rest}>{content}</div>
  );
}

/** E / Metric Card — value and unit never split; label grows vertically. */
export function PDPMetricCard({ value, label, variant = "card", className, ...rest }: PDPMetricCardProps) {
  return (
    <div className={cx(styles.metric, variant === "card" && styles.metricCard, className)} {...rest}>
      <span className={styles.metricValue}>{value}</span>
      <span className={styles.metricLabel}>{label}</span>
    </div>
  );
}

/** F / Step — index, optional title and description. Renders an <li>. */
export function PDPStep({ index, title, description, className, ...rest }: PDPStepProps) {
  return (
    <li className={cx(styles.step, className)} {...rest}>
      {index !== undefined ? <span className={styles.stepIndex} aria-hidden="true">{index}</span> : null}
      <span className={styles.stepCopy}>
        {title ? <span className={styles.textBlockTitle}>{title}</span> : null}
        <span className={styles.bodyText}>{description}</span>
      </span>
    </li>
  );
}
