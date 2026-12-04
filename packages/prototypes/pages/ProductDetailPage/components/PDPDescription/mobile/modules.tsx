import { PDPAttributeRow, PDPIconHighlight, PDPMetricCard, PDPStep, PDPTextBlock, cx } from "./atoms";
import type {
  PDPIconTextProps,
  PDPKeyNumbersProps,
  PDPKeyValueTableProps,
  PDPKeyValueTextProps,
  PDPRichMediaProps,
  PDPSafetyNoticeProps,
  PDPSectionTitleProps,
  PDPStepByStepProps,
  PDPTagsProps,
} from "./PDPDescriptionMobile.types";
import styles from "./PDPDescriptionMobile.module.css";

/** Shared title — expanded / collapsed. */
export function PDPSectionTitle({ title, expanded, onToggle, static: isStatic, className, ...rest }: PDPSectionTitleProps) {
  if (isStatic) {
    return (
      <div className={cx(styles.sectionTitle, className)}>
        <span className={styles.sectionTitleText}>{title}</span>
      </div>
    );
  }
  return (
    <button
      type="button"
      className={cx(styles.reset, styles.sectionTitle, className)}
      aria-expanded={expanded}
      onClick={onToggle}
      {...rest}
    >
      <span className={styles.sectionTitleText}>{title}</span>
      <span className={cx(styles.chevron, expanded && styles.chevronUp)} aria-hidden="true" />
    </button>
  );
}

/** 01 / Key-Value Table — built from Attribute rows. */
export function PDPKeyValueTable({ rows, className, ...rest }: PDPKeyValueTableProps) {
  return (
    <div className={cx(styles.keyValueTable, className)} {...rest}>
      {rows.map((row, i) => <PDPAttributeRow key={i} label={row.label} value={row.value} />)}
    </div>
  );
}

/** 02 / Key-Value Text. */
export function PDPKeyValueText({ label, value, className, ...rest }: PDPKeyValueTextProps) {
  return (
    <div className={cx(styles.keyValueText, className)} {...rest}>
      <strong className={styles.keyValueTextLabel}>{label}:</strong> {value}
    </div>
  );
}

/** 03 / Icon + Text — two-column grid of Icon Highlights. */
export function PDPIconText({ items, className, ...rest }: PDPIconTextProps) {
  return (
    <div className={cx(styles.iconText, className)} {...rest}>
      {items.map((item, i) => <PDPIconHighlight key={i} {...item} />)}
    </div>
  );
}

/** 04 / Key Numbers — row of plain Metric Cards. */
export function PDPKeyNumbers({ items, className, ...rest }: PDPKeyNumbersProps) {
  return (
    <div className={cx(styles.keyNumbers, className)} {...rest}>
      {items.map((item, i) => <PDPMetricCard key={i} variant="plain" value={item.value} label={item.label} />)}
    </div>
  );
}

/** 05 / Rich Media — image + Text Block. */
export function PDPRichMedia({ image, alt = "", title, body, className, ...rest }: PDPRichMediaProps) {
  return (
    <div className={cx(styles.richMedia, className)} {...rest}>
      <img className={styles.richMediaImage} src={image} alt={alt} loading="lazy" />
      {title || body ? <PDPTextBlock title={title} body={body} /> : null}
    </div>
  );
}

/** 06 / Step-by-Step — title + Step list. */
export function PDPStepByStep({ title, steps, className, ...rest }: PDPStepByStepProps) {
  return (
    <div className={cx(styles.stepByStep, className)} {...rest}>
      {title ? <div className={styles.textBlockTitle}>{title}</div> : null}
      <ol className={styles.stepList}>
        {steps.map((step, i) => <PDPStep key={i} index={steps.length > 1 ? i + 1 : undefined} {...step} />)}
      </ol>
    </div>
  );
}

/** 07 / Safety Notice — neutral / caution / warning; always expanded. */
export function PDPSafetyNotice({ variant = "neutral", items, className, ...rest }: PDPSafetyNoticeProps) {
  return (
    <div
      className={cx(styles.safetyNotice, styles[`safety-${variant}`], className)}
      role={variant === "warning" ? "alert" : "note"}
      {...rest}
    >
      {items.map((item, i) => <PDPTextBlock key={i} className={styles.safetyBlock} title={item.title} body={item.body} />)}
    </div>
  );
}

/** 08 / Tags. */
export function PDPTags({ tags, className, ...rest }: PDPTagsProps) {
  return (
    <div className={cx(styles.tags, className)} {...rest}>
      {tags.map((tag, i) => <span key={i} className={styles.tag}>{tag}</span>)}
    </div>
  );
}
