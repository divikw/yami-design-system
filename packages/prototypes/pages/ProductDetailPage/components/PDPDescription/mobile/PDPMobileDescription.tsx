import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@yami/design-system";
import { ProductDetailSheet } from "../../../ProductDetailSheet";
import { PDPFactsPanel } from "../shared";
import { PDPBulletList, PDPTextBlock } from "./atoms";
import { PDPIconText, PDPKeyNumbers, PDPKeyValueTable, PDPKeyValueText, PDPSectionTitle, PDPStepByStep, PDPTags } from "./modules";
import type { PDPMobileDescriptionData } from "./PDPMobileDescription.types";
import styles from "./PDPMobileDescription.module.css";

/** Expanded content taller than this is clipped and opened in a sheet via View More. */
const MAX_CONTENT_HEIGHT = 400;
const VISIBLE_TAGS = 5;

function cx(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

function Section({ id, title, defaultExpanded = false, isStatic = false, viewMoreLabel, closeLabel, children }: {
  id: string;
  title: string;
  defaultExpanded?: boolean;
  isStatic?: boolean;
  viewMoreLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded || isStatic);
  const [clamped, setClamped] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentId = useId();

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
            <div className={cx(styles.clip, clamped && styles.clamped)}>
              <div ref={contentRef} className={styles.content}>{children}</div>
            </div>
            {clamped ? (
              <Button className={styles.viewMore} variant="secondary" form="full" size="md" tabIndex={expanded ? undefined : -1} onClick={() => setSheetOpen(true)}>
                {viewMoreLabel}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      {sheetOpen ? (
        <ProductDetailSheet id={`mobile-${id}`} title={title} closeLabel={closeLabel} onClose={() => setSheetOpen(false)}>
          <div className={styles.content}>{children}</div>
        </ProductDetailSheet>
      ) : null}
    </section>
  );
}

function Collections({ data }: { data: NonNullable<PDPMobileDescriptionData["collections"]> }) {
  const [showAll, setShowAll] = useState(false);
  const listId = useId();
  const tags = showAll ? data.tags : data.tags.slice(0, VISIBLE_TAGS);
  return (
    <div className={styles.collections}>
      <PDPTags id={listId} tags={tags.map((tag) => <a key={tag.href} className={styles.tagLink} href={tag.href}>{tag.label}</a>)} />
      {data.tags.length > VISIBLE_TAGS ? (
        <Button className={styles.showMore} variant="tertiary" form="inline" size="sm" aria-expanded={showAll} aria-controls={listId} onClick={() => setShowAll((value) => !value)}>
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
  const sectionProps = (title: string) => ({ title, viewMoreLabel: data.viewMoreLabel, closeLabel: data.closeLabel(title) });
  const nutrition = labelInfo?.nutrition;
  const openLegal = legal.find((item) => item.id === legalOpen);

  return (
    <div className={cx(styles.root, className)} data-slot="pdp-mobile-description">
      <h2 className={styles.title}>{data.title}</h2>

      <Section id="key-info" isStatic {...sectionProps(keyInfo.title)}>
        <PDPIconText items={keyInfo.items} />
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
            <div className={styles.group}>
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
      {openLegal ? (
        <ProductDetailSheet id={`mobile-legal-${openLegal.id}`} title={openLegal.label} closeLabel={data.closeLabel(openLegal.label)} onClose={() => setLegalOpen(undefined)}>
          <PDPTextBlock body={openLegal.body} />
        </ProductDetailSheet>
      ) : null}
    </div>
  );
}
