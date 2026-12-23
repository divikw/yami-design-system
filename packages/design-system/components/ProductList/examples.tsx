"use client";

import { useState } from "react";
import { ProductList, type ProductListItem } from "@yami/design-system/components/ProductList";

const products: ProductListItem[] = [
  { id: "cream", href: "#cream", title: "Soothing Cream", priceCurrent: "$17.59", addButtonAriaLabel: "Add Soothing Cream" },
  { id: "mask", href: "#mask", title: "Hydrating Mask", priceCurrent: "$19.99", addButtonAriaLabel: "Add Hydrating Mask" },
];

function Recommendations({ layout }: { layout: "rail" | "waterfall" }) {
  const [category, setCategory] = useState("all");
  const [cart, setCart] = useState<string[]>([]);
  return (
    <>
      <ProductList
        title="Recommended"
        layout={layout}
        products={category === "all" ? products : products.filter(item => item.id === category)}
        tabs={[{ value: "all", label: "All" }, { value: "mask", label: "Masks" }]}
        value={category}
        onValueChange={setCategory}
        onAddToCart={id => setCart(previous => [...previous, id])}
      />
      <output>Cart ({cart.length}) {products.find(item => item.id === cart.at(-1))?.title}</output>
    </>
  );
}

export const ProductRailExample = () => <Recommendations layout="rail" />;
export const ProductWaterfallExample = () => <Recommendations layout="waterfall" />;
export const LoadingProductListExample = () => (
  <ProductList title="Recommended" products={[]} layout="rail" loading loadingLabel="Loading products" />
);
