import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { Button, Checkbox, Drawer, type ProductListItem } from "@yami/design-system";
import styles from "./FrequentlyBoughtTogether.module.css";

export function FrequentlyBoughtTogether({ products, zh = false, onAddToCart }: {
  products: ProductListItem[];
  zh?: boolean;
  onAddToCart?: (ids: string[]) => void;
}) {
  const items = products.slice(0, 4);
  const sectionRef = useRef<HTMLElement>(null);
  const [layout, setLayout] = useState({ stacked: false, compact: false });
  const [pricesWrapped, setPricesWrapped] = useState(false);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const prices = [...section.querySelectorAll<HTMLElement>(`article > .${styles.price}`)];
    const measure = () => setPricesWrapped(prices.some((price) => {
      const current = price.querySelector("strong");
      const original = price.querySelector("del");
      return Boolean(current && original?.textContent && current.getBoundingClientRect().width + original.getBoundingClientRect().width + 6 > price.clientWidth - 4);
    }));
    const observer = new ResizeObserver(measure);
    prices.forEach((price) => observer.observe(price));
    measure();
    return () => observer.disconnect();
  }, [layout.compact, items.length]);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (!width) return;
      const gap = 24;
      const stacked = width < items.length * 148 + (items.length - 1) * gap + 20 + 245;
      const stripWidth = width - (stacked ? 0 : 265);
      const compact = (stripWidth - (items.length - 1) * gap) / items.length < 148;
      setLayout((previous) => previous.stacked === stacked && previous.compact === compact ? previous : { stacked, compact });
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [items.length]);
  const [unchecked, setUnchecked] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  function toggleItem(id: string) {
    setUnchecked((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
    setAdded(false);
  }
  const selected = items.filter((item) => !unchecked.includes(item.id));
  const total = selected.reduce((sum, item) => sum + Number(String(item.priceCurrent).replace(/[^\d.]/g, "")), 0);
  const cartLabel = selected.length === 0 ? (zh ? "选择要购买的商品" : "Choose Items to Buy") : added ? (zh ? "已加入购物车" : "Added to Cart") : selected.length === 1 ? (zh ? "加入购物车" : "Add to Cart") : (zh ? `将 ${selected.length} 件商品加入购物车` : `Add ${selected.length} Items to Cart`);
  function addItems() {
    onAddToCart?.(selected.map((item) => item.id));
    setAdded(true);
  }
  const purchaseContent = <>
    <p style={{ visibility: selected.length > 0 ? "visible" : "hidden" }} aria-hidden={selected.length === 0}><span>{zh ? "总价" : "Total Price"}</span><strong>${total.toFixed(2)}</strong></p>
    <Button className={styles.cartButton} variant="emphasis" form="full" size="md" disabled={selected.length === 0} onClick={addItems}>{cartLabel}</Button>
    <span className={styles.status} role="status">{added ? (zh ? "商品已加入购物车" : "Items added to cart") : ""}</span>
  </>;
  if (items.length < 2) return null;
  return (
    <section ref={sectionRef} className={styles.section} data-stacked={layout.stacked} data-compact={layout.compact} data-prices-wrapped={pricesWrapped} style={{ "--fbt-count": items.length } as CSSProperties} data-pdp-module="frequently-bought-together">
      <div className={styles.heading}>
        <h3>{zh ? "经常一起购买" : "Frequently Bought Together"}</h3>
        {layout.compact && <button type="button" className={styles.detailsLink} onClick={() => setDetailsOpen(true)}>{zh ? "查看详情" : "View Details"}</button>}
      </div>
      <div className={styles.layout}>
        <div className={styles.products}>
          {items.map((item, index) => (
            <article className={styles.card} key={item.id}>
              {index > 0 && <span className={styles.plus} aria-hidden="true">+</span>}
              <div className={styles.picture}>
                <a href={item.href} aria-label={item.imageAlt}>
                  <img src={typeof item.image === "string" ? item.image : item.image?.src} alt={item.imageAlt ?? ""} />
                </a>
                <span className={styles.checkContainer}><Checkbox className={styles.checkbox} aria-label={`${zh ? "选择" : "Select"} ${item.imageAlt ?? item.id}`} checked={!unchecked.includes(item.id)} onCheckedChange={() => toggleItem(item.id)} /></span>
                {index === 0 && <span className={styles.thisItem}>{zh ? "当前商品" : "This Item"}</span>}
              </div>
              <div className={styles.details}>
                <a className={styles.brand} href={item.href}>{item.brand} <span aria-hidden="true">›</span></a>
                <a className={styles.name} href={item.href}>{item.title}</a>
              </div>
              <div className={styles.price}><strong>{item.priceCurrent}</strong> <del>{item.priceOriginal}</del></div>
            </article>
          ))}
        </div>
        <div className={styles.purchase}>
          {purchaseContent}
        </div>
      </div>
      <Drawer className={styles.drawer} open={detailsOpen} onClose={() => setDetailsOpen(false)} title={zh ? "搭配购买商品详情" : "Frequently Bought Together"} closeLabel={zh ? "关闭" : "Close"} swipeDirection="right" contentPadding="none" footer={<div className={`${styles.purchase} ${styles.drawerPurchase}`}>{purchaseContent}</div>}>
        <div className={styles.drawerProducts}>
          {items.map((item) => (
            <article className={styles.drawerProduct} key={item.id}>
              <Checkbox className={styles.checkbox} aria-label={`${zh ? "选择" : "Select"} ${item.imageAlt ?? item.id}`} checked={!unchecked.includes(item.id)} onCheckedChange={() => toggleItem(item.id)} />
              <a className={styles.drawerImage} href={item.href}><img src={typeof item.image === "string" ? item.image : item.image?.src} alt={item.imageAlt ?? ""} /></a>
              <div className={styles.drawerInfo}>
                <a className={styles.brand} href={item.href}>{item.brand}</a>
                <a className={styles.drawerName} href={item.href}>{item.title}</a>
                <div className={styles.price}><strong>{item.priceCurrent}</strong><del>{item.priceOriginal}</del></div>
              </div>
            </article>
          ))}
        </div>
      </Drawer>
    </section>
  );
}
