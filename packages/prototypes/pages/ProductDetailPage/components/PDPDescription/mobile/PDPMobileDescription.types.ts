import type { ReactNode } from "react";
import type { PDPFactsPanelData } from "../shared/PDPFactsPanel.types";
import type { PDPDescriptionIcon } from "./PDPDescriptionMobile.types";

export interface PDPMobileDescriptionTextBlock {
  title: string;
  body: ReactNode;
}

/** Mobile "About This Item" module. Sections without content are hidden. */
export interface PDPMobileDescriptionData {
  title: string;
  /** Always visible, not collapsible. */
  keyInfo: {
    title: string;
    items: readonly { icon: PDPDescriptionIcon; caption?: string; value: string; showArrow?: boolean }[];
    /** Other Key Info attributes, shown as Key-Value Text below the icons. */
    attributes?: readonly { label: string; value: string }[];
  };
  /** Expanded by default. */
  highlights?: { title: string; items: readonly string[] };
  /** Expanded by default. */
  labelInfo?: {
    title: string;
    allergens?: PDPMobileDescriptionTextBlock;
    nutrition?: {
      title: string;
      /** Serving basis for the summary, e.g. "Per serving (40g)". */
      basis: string;
      /** Up to 5 items; hidden when fewer than 3. */
      summary: readonly { value: string; label: string }[];
      facts: PDPFactsPanelData;
      /** Small print under the facts panel. */
      note?: string;
      /** Opens the gallery preview at the original label image. */
      originalLabel?: { label: string; imageId: string };
    };
    ingredients?: PDPMobileDescriptionTextBlock;
  };
  /** Collapsed by default. */
  specifications?: { title: string; rows: readonly { label: string; value: string }[] };
  /** Collapsed by default. Notices follow How to Store. */
  usageCare?: {
    title: string;
    directions?: { title: string; steps: readonly { title?: string; description: string }[]; tip?: PDPMobileDescriptionTextBlock };
    storage?: PDPMobileDescriptionTextBlock;
    notices?: { title: string; items: readonly string[] };
  };
  /** Expanded by default. Shows 5 tags, then a "Show more" link expands the rest. */
  collections?: {
    title: string;
    tags: readonly { label: string; href: string }[];
    showMoreLabel: string;
    showLessLabel: string;
  };
  /** Low-key links at the end; each opens its full text in a sheet. */
  legal?: readonly {
    id: string;
    /** Link text in the legal row. */
    label: string;
    /** Drawer heading; defaults to `label`. */
    title?: string;
    /** "warning" shows the Prop 65 warning triangle and a large heading. */
    tone?: "warning";
    body: ReactNode;
  }[];
  /** 模块内容超过最大高度时，展开全文的按钮文案。 */
  viewMoreLabel: string;
  /** 展开全文后收起的按钮文案。 */
  viewLessLabel: string;
  closeLabel: (title: string) => string;
}
