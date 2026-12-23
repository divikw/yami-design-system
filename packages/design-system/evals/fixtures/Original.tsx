import { useState } from "react";
import { ProductList, type ProductListItem } from "@yami/design-system/components/ProductList";

export const products: ProductListItem[] = ["Tea", "Coffee", "Rice", "Cookies", "Mochi", "Milk"].map((title, index) => ({
  title, id: String(index), priceCurrent: "$5.00", href: "#product-" + index, addButtonAriaLabel: "Add " + title,
}));

export default function Original() {
  const [count, setCount] = useState(0);
  return <>
    <ProductList title="Recommended for you" layout="rail" products={products}
      onAddToCart={() => setCount(value => value + 1)} />
    <output>Cart ({count})</output>
    <a href="#help">Help</a>
  </>;
}
