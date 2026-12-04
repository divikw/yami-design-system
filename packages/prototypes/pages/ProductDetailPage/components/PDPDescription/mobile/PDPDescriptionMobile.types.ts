import type { HTMLAttributes, ReactNode } from "react";

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "title">;

/** Icon source: an SVG URL string or any ReactNode. */
export type PDPDescriptionIcon = string | ReactNode;

/* ---------- Atoms ---------- */

export interface PDPAttributeRowProps extends DivProps {
  label: ReactNode;
  value: ReactNode;
}

export interface PDPTextBlockProps extends DivProps {
  title?: ReactNode;
  body?: ReactNode;
}

export interface PDPBulletListProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
  items: readonly ReactNode[];
}

export interface PDPIconHighlightProps extends DivProps {
  icon: PDPDescriptionIcon;
  /** Small secondary label shown above the value. */
  caption?: ReactNode;
  value: ReactNode;
  /** Shows a trailing chevron. Pass onClick to render as a button. */
  showArrow?: boolean;
  onClick?: () => void;
}

export interface PDPMetricCardProps extends DivProps {
  value: ReactNode;
  label: ReactNode;
  /** `card` has its own background; `plain` is used inside Key Numbers. */
  variant?: "card" | "plain";
}

export interface PDPStepProps extends Omit<HTMLAttributes<HTMLLIElement>, "title"> {
  /** Omitted when Step-by-Step has a single step. */
  index?: number;
  title?: ReactNode;
  description: ReactNode;
}

/* ---------- Modules ---------- */

export interface PDPSectionTitleProps extends Omit<HTMLAttributes<HTMLButtonElement>, "title"> {
  title: ReactNode;
  expanded: boolean;
  onToggle?: () => void;
  /** Non-collapsible title (no arrow), e.g. Key Info. */
  static?: boolean;
}

export interface PDPKeyValueTableProps extends DivProps {
  rows: readonly { label: ReactNode; value: ReactNode }[];
}

export interface PDPKeyValueTextProps extends DivProps {
  label: ReactNode;
  value: ReactNode;
}

export interface PDPIconTextProps extends DivProps {
  items: readonly Omit<PDPIconHighlightProps, keyof DivProps>[];
}

export interface PDPKeyNumbersProps extends DivProps {
  items: readonly { value: ReactNode; label: ReactNode }[];
}

export interface PDPRichMediaProps extends DivProps {
  image: string;
  alt?: string;
  title?: ReactNode;
  body?: ReactNode;
}

export interface PDPStepByStepProps extends DivProps {
  title?: ReactNode;
  steps: readonly Omit<PDPStepProps, "index">[];
}

export type PDPSafetyNoticeVariant = "neutral" | "caution" | "warning";

export interface PDPSafetyNoticeProps extends DivProps {
  variant?: PDPSafetyNoticeVariant;
  items: readonly { title?: ReactNode; body?: ReactNode }[];
}

export interface PDPTagsProps extends DivProps {
  tags: readonly ReactNode[];
}
