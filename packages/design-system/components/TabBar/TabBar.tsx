"use client";

import { useState, type ComponentPropsWithRef, type MouseEventHandler, type ReactNode } from "react";
import { Badge } from "../Badge";
import styles from "./TabBar.module.css";

export type TabBarItem = {
  value: string;
  label: string;
  /** Decorative icon, normally 24 × 24px. */
  icon: ReactNode;
  /** Omit to hide; zero remains visible and counts above 99 display as 99+. */
  badgeCount?: number;
} & (
  | { href: string; onClick?: MouseEventHandler<HTMLAnchorElement> }
  | { href?: never; onClick?: MouseEventHandler<HTMLButtonElement> }
);

export type TabBarProps = Omit<ComponentPropsWithRef<"nav">, "children"> & {
  items: readonly TabBarItem[];
  /** Replaces only the unique middle item's visuals in an odd set of at least three destinations. */
  centerImageSrc?: string;
  /** Host-controlled current destination; activation does not change it automatically. */
  value: string;
  "aria-label": string;
};

function CenterImage({ src, children }: { src: string; children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  // Keep the original content until this source loads, including on failure.
  return <>
    <img className={styles.centerImage} src={src} alt="" hidden={!loaded} onLoad={() => setLoaded(true)} />
    {!loaded && children}
  </>;
}

/** App and H5 destination navigation. The host owns routes, positioning and breakpoints. */
export function TabBar({ items, value, centerImageSrc, className, ...rest }: TabBarProps) {
  if (items.length === 0) return null;
  const centerIndex = items.length >= 3 && items.length % 2 === 1 ? Math.floor(items.length / 2) : -1;
  return <nav data-slot="tab-bar" {...rest} className={[styles.root, className].filter(Boolean).join(" ")}>
    {items.map((item, index) => {
      const imageSrc = index === centerIndex ? centerImageSrc?.trim() : undefined;
      const content = <>
        <span className={styles.icon} aria-hidden="true">{item.icon}
          {item.badgeCount !== undefined && <Badge className={styles.count} color="red">{item.badgeCount > 99 ? "99+" : item.badgeCount}</Badge>}
        </span>
        <span className={styles.label}>{item.label}</span>
      </>;
      const props = {
        className: styles.item,
        "aria-current": item.value === value ? "page" as const : undefined,
        "aria-label": item.badgeCount !== undefined ? `${item.label} ${item.badgeCount}` : imageSrc ? item.label : undefined,
        children: imageSrc ? <CenterImage key={imageSrc} src={imageSrc}>{content}</CenterImage> : content,
      };
      return item.href !== undefined
        ? <a key={item.value} {...props} href={item.href} target={item.href.startsWith("#") ? "_self" : undefined} onClick={item.onClick} />
        : <button key={item.value} {...props} type="button" disabled={!item.onClick} onClick={item.onClick} />;
    })}
  </nav>;
}
