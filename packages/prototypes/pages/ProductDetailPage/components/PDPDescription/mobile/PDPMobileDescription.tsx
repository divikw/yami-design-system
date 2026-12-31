import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { Button, ButtonLink, Drawer } from "@yami/design-system";
import { PDPFactsPanel } from "../shared";
import { PDPBulletList, PDPTextBlock } from "./atoms";
import { PDPIconText, PDPKeyNumbers, PDPKeyValueTable, PDPKeyValueText, PDPSectionTitle, PDPStepByStep } from "./modules";
import type { PDPMobileDescriptionData } from "./PDPMobileDescription.types";
import styles from "./PDPMobileDescription.module.css";

/** Expanded content taller than this is clipped; View More expands it in place. Keep in sync with `.clamped`. */
const MAX_CONTENT_HEIGHT = 640;
/** Collections show at most this many rows of tags before View More. */
const MAX_TAG_ROWS = 2;

/** California Prop 65 warning symbol: yellow triangle, black outline and exclamation mark. */
function WarningTriangleIcon() {
  return (
    <svg className={styles.warningIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.8 22.2 20.5H1.8L12 2.8Z" fill="var(--color-yellow-300)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 9v5.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="17.2" r="1.1" fill="currentColor" />
    </svg>
  );
}
function cx(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

function Section({ id, title, defaultExpanded = false, isStatic = false, viewMoreLabel, viewLessLabel, children }: {
  id: string;
  title: string;
  defaultExpanded?: boolean;
  isStatic?: boolean;
  viewMoreLabel: string;
  viewLessLabel: string;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded || isStatic);
  const [clamped, setClamped] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentId = useId();
  const clipId = useId();

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => setClamped(content.scrollHeight > MAX_CONTENT_HEIGHT);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={styles.section} data-pdp-mobile-section={id}>
      <PDPSectionTitle
        title={title}
        expanded={expanded}
        static={isStatic}
        aria-controls={contentId}
        onToggle={() => setExpanded((value) => !value)}
      />
      <div className={styles.body} id={contentId} data-expanded={expanded} aria-hidden={!expanded}>
        <div className={styles.bodyInner}>
          <div className={styles.bodyPad}>
            <div id={clipId} className={cx(styles.clip, clamped && !showAll && styles.clamped)}>
              <div ref={contentRef} className={styles.content}>{children}</div>
            </div>
            {clamped ? (
              <Button
                className={cx(styles.showMore, styles.viewMore)}
                variant="tertiary"
                form="inline"
                size="md"
                tabIndex={expanded ? undefined : -1}
                aria-expanded={showAll}
                aria-controls={clipId}
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? viewLessLabel : viewMoreLabel}
                <span className={cx(styles.showMoreArrow, showAll && styles.showMoreArrowUp)} aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function Collections({ data }: { data: NonNullable<PDPMobileDescriptionData["collections"]> }) {
  const [showAll, setShowAll] = useState(false);
  /** Index of the first tag that wraps to a 3rd row; null when everything fits in 2 rows. */
  const [overflowFrom, setOverflowFrom] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const rowTops: number[] = [];
      let first: number | null = null;
      Array.from(list.children).forEach((child, index) => {
        const top = (child as HTMLElement).offsetTop;
        if (!rowTops.includes(top)) rowTops.push(top);
        if (first === null && rowTops.indexOf(top) >= MAX_TAG_ROWS) first = index;
      });
      setOverflowFrom(first);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [data.tags]);
  const collapsed = overflowFrom !== null && !showAll;
  return (
    <div className={styles.collections}>
      {/* All tags stay rendered so wrapping can be measured; rows after the 2nd are hidden while collapsed. */}
      <div ref={listRef} id={listId} className={cx(styles.collectionTags, collapsed && styles.collectionTagsClamped)}>
        {data.tags.map((tag, index) => (
          <ButtonLink
            key={tag.href}
            className={cx(styles.collectionTag, collapsed && index >= overflowFrom! && styles.collectionTagHidden)}
            href={tag.href}
            variant="tertiary"
            form="inline"
            size="sm"
            rightIcon={<span className={styles.collectionTagArrow} aria-hidden="true" />}
          >
            {tag.label}
          </ButtonLink>
        ))}
      </div>
      {overflowFrom !== null ? (
        <Button className={styles.showMore} variant="tertiary" form="inline" size="md" aria-expanded={showAll} aria-controls={listId} onClick={() => setShowAll((value) => !value)}>
          {showAll ? data.showLessLabel : data.showMoreLabel}
          <span className={cx(styles.showMoreArrow, showAll && styles.showMoreArrowUp)} aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

/** Mobile PDP "About This Item": Key Info, Highlights, Label Info, Specifications, Usage & Care, Collections, legal links. */
export function PDPMobileDescription({ data, className, onOpenImage }: {
  data: PDPMobileDescriptionData;
  className?: string;
  /** Opens the product image preview; used by View Original Label. */
  onOpenImage?: (imageId: string) => void;
}) {
  const [legalOpen, setLegalOpen] = useState<string>();
  const { keyInfo, highlights, labelInfo, specifications, usageCare, collections, legal = [] } = data;
  const sectionProps = (title: string) => ({ title, viewMoreLabel: data.viewMoreLabel, viewLessLabel: data.viewLessLabel });
  const nutrition = labelInfo?.nutrition;
  const openLegal = legal.find((item) => item.id === legalOpen);

  return (
    <div className={cx(styles.root, className)} data-slot="pdp-mobile-description">
      <h2 className={styles.title}>{data.title}</h2>

      <Section id="key-info" isStatic {...sectionProps(keyInfo.title)}>
        <PDPIconText className={styles.keyInfoGrid} items={keyInfo.items} />
        {keyInfo.attributes?.map((item) => <PDPKeyValueText key={item.label} label={item.label} value={item.value} />)}
      </Section>

      {highlights?.items.length ? (
        <Section id="highlights" defaultExpanded {...sectionProps(highlights.title)}>
          <PDPBulletList items={highlights.items} />
        </Section>
      ) : null}

      {labelInfo && (labelInfo.allergens || nutrition || labelInfo.ingredients) ? (
        <Section id="label-info" defaultExpanded {...sectionProps(labelInfo.title)}>
          {labelInfo.allergens ? <PDPTextBlock title={labelInfo.allergens.title} body={labelInfo.allergens.body} /> : null}
          {nutrition ? (
            <div className={cx(styles.group, styles.nutritionGroup)}>
              <PDPTextBlock title={nutrition.title} body={nutrition.basis} />
              {nutrition.summary.length >= 3 ? <PDPKeyNumbers items={nutrition.summary.slice(0, 5)} /> : null}
              <PDPFactsPanel {...nutrition.facts} />
              {nutrition.note || (nutrition.originalLabel && onOpenImage) ? (
                <div className={styles.labelNote}>
                  {nutrition.note ? <p className={styles.noteText}>{nutrition.note}</p> : null}
                  {nutrition.originalLabel && onOpenImage ? (
                    <button type="button" className={styles.textLink} aria-haspopup="dialog" onClick={() => onOpenImage(nutrition.originalLabel!.imageId)}>
                      {nutrition.originalLabel.label}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {labelInfo.ingredients ? <PDPTextBlock title={labelInfo.ingredients.title} body={labelInfo.ingredients.body} /> : null}
        </Section>
      ) : null}

      {specifications?.rows.length ? (
        <Section id="specifications" {...sectionProps(specifications.title)}>
          <PDPKeyValueTable rows={specifications.rows} />
        </Section>
      ) : null}

      {usageCare && (usageCare.directions || usageCare.storage || usageCare.notices) ? (
        <Section id="usage-care" {...sectionProps(usageCare.title)}>
          {usageCare.directions ? (
            <div className={styles.group}>
              <PDPStepByStep title={usageCare.directions.title} steps={usageCare.directions.steps} />
              {usageCare.directions.tip ? <PDPTextBlock title={usageCare.directions.tip.title} body={usageCare.directions.tip.body} /> : null}
            </div>
          ) : null}
          {usageCare.storage ? <PDPTextBlock title={usageCare.storage.title} body={usageCare.storage.body} /> : null}
          {usageCare.notices ? (
            <div className={styles.subGroup}>
              <PDPTextBlock title={usageCare.notices.title} />
              <PDPBulletList items={usageCare.notices.items} />
            </div>
          ) : null}
        </Section>
      ) : null}

      {collections?.tags.length ? (
        <Section id="collections" defaultExpanded {...sectionProps(collections.title)}>
          <Collections data={collections} />
        </Section>
      ) : null}

      {legal.length ? (
        <div className={styles.legal}>
          {legal.map((item) => (
            <button key={item.id} type="button" className={styles.legalLink} aria-haspopup="dialog" onClick={() => setLegalOpen(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {/* PC 从右侧滑出，Mobile 从底部弹出（Drawer 默认方向） */}
      <Drawer
        open={Boolean(openLegal)}
        id={openLegal ? `pdp-legal-${openLegal.id}` : undefined}
        title={openLegal?.title ?? openLegal?.label ?? ""}
        titleContent={openLegal?.tone === "warning" ? (
          <span className={styles.warningTitle}>
            <WarningTriangleIcon />
            {openLegal.title ?? openLegal.label}
          </span>
        ) : undefined}
        closeLabel={openLegal ? data.closeLabel(openLegal.title ?? openLegal.label) : ""}
        onClose={() => setLegalOpen(undefined)}
        data-slot="pdp-legal-drawer"
      >
        {openLegal ? <div className={styles.legalBody}>{openLegal.body}</div> : null}
      </Drawer>
    </div>
  );
}
