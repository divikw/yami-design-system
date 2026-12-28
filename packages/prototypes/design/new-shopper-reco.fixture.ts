import type { ProductListItem } from "@yami/design-system";

// V3 frames 5057:48015 and 5348:38141 supply the first three products in each rail.
// Replace the repeated fourth-card placeholder with a pick from the same theme.
function product(
  id: string, image: URL, brand: string, title: string, priceCurrent: string, priceOriginal?: string,
): ProductListItem {
  return {
    id,
    href: `#product-${id}`,
    image: image.href,
    imageAlt: title,
    brand,
    brandHref: `#brand-${encodeURIComponent(brand)}`,
    title,
    priceCurrent,
    priceOriginal,
    addButtonAriaLabel: `Add ${title} to cart`,
  };
}

const fino = product(
  "fino", new URL("./assets/new-shopper-reco/fino.jpg", import.meta.url),
  "FineToday", "Fino Premium Touch Hair Mask, 230g (8.1 oz)", "$8.99", "$14.99",
);
const paldo = product(
  "paldo", new URL("./assets/new-shopper-reco/paldo.png", import.meta.url),
  "PALDO", "Jjajangmen Black Bean Noodles, 4 Pack", "$6.79", "$8.29",
);
const whiteRabbit = product(
  "white-rabbit", new URL("./assets/new-shopper-reco/white-rabbit.png", import.meta.url),
  "WHITE RABBIT", "Original Creamy Milk Candy, 5 Packs of 0.9 oz", "$3.09", "$6.45",
);
const samyang = product(
  "samyang", new URL("./assets/new-shopper-reco/samyang.jpg", import.meta.url),
  "SAMYANG", "Buldak Carbonara Hot Chicken Ramen, 5 Pack", "$8.79", "$8.99",
);
const binggrae = product(
  "binggrae", new URL("./assets/new-shopper-reco/binggrae.png", import.meta.url),
  "BINGGRAE", "Banana Flavored Milk Drink, 6 Pack (200ml Each)", "$5.29", "$8.89",
);
const ositree = product(
  "ositree", new URL("./assets/new-shopper-reco/ositree.jpg", import.meta.url),
  "OSiTREE", "Dark Tea Watery Cleansing Oil, 235ml (7.9 fl oz)", "$14.99", "$18.69",
);
const bourbon = product(
  "bourbon", new URL("./assets/new-shopper-reco/bourbon.png", import.meta.url),
  "BOURBON", "Waffle Cookie Gift Box", "$11.49", "$12.99",
);
const rockingzoo = product(
  "rockingzoo", new URL("./assets/new-shopper-reco/rockingzoo.jpg", import.meta.url),
  "ROCKINGZOO", "Hand Cream Gift Set, 4 × 30ml", "$12.90", "$18.99",
);
const isabelle = product(
  "isabelle", new URL("./assets/new-shopper-reco/isabelle.png", import.meta.url),
  "ISABELLE", "Taiwanese Pineapple Cakes, 480g", "$14.99", "$18.99",
);
const meiji = product(
  "meiji", new URL("./assets/new-shopper-reco/meiji.png", import.meta.url),
  "MEIJI", "Hello Panda Chocolate Cookies, 57g", "$1.69", "$2.99",
);
const orihiro = product(
  "orihiro", new URL("./assets/new-shopper-reco/orihiro.png", import.meta.url),
  "ORIHIRO", "Grape & Mango Konjac Jelly, 24 Pieces", "$5.99", "$8.99",
);
const kubota = product(
  "kubota", new URL("./assets/new-shopper-reco/kubota.jpg", import.meta.url),
  "KUBOTA", "Strawberry Daifuku Mochi Rice Cakes, 200g", "$4.99",
);
const anuaAzelaic = product(
  "anua-azelaic", new URL("./assets/new-shopper-reco/anua-azelaic.jpg", import.meta.url),
  "ANUA", "Azelaic Acid + Hyaluron Soothing Serum, 30ml", "$20.99", "$32.00",
);
const anuaFoam = product(
  "anua-foam", new URL("./assets/new-shopper-reco/anua-foam.png", import.meta.url),
  "ANUA", "Heartleaf Quercetinol Cleansing Foam", "$10.29", "$14.99",
);
const anuaTxa = product(
  "anua-txa", new URL("./assets/new-shopper-reco/anua-txa.jpg", import.meta.url),
  "ANUA", "Niacinamide 10% + TXA 4% Dark Spot Serum", "$19.99", "$24.99",
);
const aoArashi = product(
  "ao-arashi", new URL("./assets/new-shopper-reco/ao-arashi.jpg", import.meta.url),
  "Marukyu Koyamaen", "Ao Arashi Stone Ground Matcha Tea, 1.4 oz", "$32.99", "$39.99",
);
const nestle = product(
  "nestle", new URL("./assets/new-shopper-reco/nestle.jpg", import.meta.url),
  "NESTLE", "Uji Matcha Latte Concentrate, 7 Liquid Pods", "$5.99", "$6.99",
);
const aozen = product(
  "aozen", new URL("./assets/new-shopper-reco/aozen.jpg", import.meta.url),
  "AOZEN", "Bamboo Whisk & Matcha Green Tea Powder Set", "$27.98",
);
const jagaPokkuru = product(
  "jaga-pokkuru", new URL("./assets/new-shopper-reco/jaga-pokkuru.jpg", import.meta.url),
  "CALBEE", "Hokkaido Jaga Pokkuru Potato Sticks, 10 Packs", "$15.29", "$29.99",
);
const takoyaki = product(
  "takoyaki", new URL("./assets/new-shopper-reco/takoyaki.jpg", import.meta.url),
  "CALBEE", "Takoyaki Flavored Snack Balls, 90g (3.17 oz)", "$2.99", "$3.09",
);
const pizzaPotato = product(
  "pizza-potato", new URL("./assets/new-shopper-reco/pizza-potato.png", import.meta.url),
  "CALBEE", "Pizza Potato Cheese Flavor Potato Chips, 72g", "$2.99", "$3.69",
);
const freshippo = product(
  "freshippo", new URL("./assets/new-shopper-reco/freshippo.png", import.meta.url),
  "FRESHIPPO", "Matcha Dark Chocolate Oat Crisps, 6.88 oz", "$7.99", "$9.99",
);
const profLing = product(
  "prof-ling", new URL("./assets/new-shopper-reco/prof-ling.jpg", import.meta.url),
  "PROF. LING", "Hyaluronic Acid Essence, 30 Single-Use Vials", "$22.49", "$89.99",
);
const riska = product(
  "riska", new URL("./assets/new-shopper-reco/riska.png", import.meta.url),
  "RISKA", "Chocolate Coated Corn Snacks, 80g (2.82 oz)", "$2.29", "$2.79",
);
const giontsujiri = product(
  "giontsujiri", new URL("./assets/new-shopper-reco/giontsujiri.jpg", import.meta.url),
  "GIONTSUJIRI", "Matcha Roll Cookies, 15 Pieces", "$17.99", "$18.99",
);
const sulwhasoo = product(
  "sulwhasoo", new URL("./assets/new-shopper-reco/sulwhasoo.jpg", import.meta.url),
  "SULWHASOO", "Bloomstay Reviving Duo Gift Set", "$59.59", "$75.59",
);
const kanglepin = product(
  "kanglepin", new URL("./assets/new-shopper-reco/kanglepin.jpg", import.meta.url),
  "KANGLEPIN", "Sakura Matcha Bowl & Whisk Set, 4 Pieces", "$27.99", "$34.99",
);
const nittoh = product(
  "nittoh", new URL("./assets/new-shopper-reco/nittoh.png", import.meta.url),
  "NITTOH TEA", "Matcha Latte Green Tea Drink, 10.82 fl oz", "$2.79", "$3.19",
);
const strainer = product(
  "strainer", new URL("./assets/new-shopper-reco/strainer.png", import.meta.url),
  "JAPAN OTHERS", "Stainless Steel Fine Mesh Tea Strainer", "$3.69",
);
const anuaToner = product(
  "anua-toner", new URL("./assets/new-shopper-reco/anua-toner.jpg", import.meta.url),
  "ANUA", "Heartleaf 77% Soothing Toner, 8.45 fl oz", "$17.99", "$20.99",
);
const kitkat = product(
  "kitkat", new URL("./assets/new-shopper-reco/kitkat.png", import.meta.url),
  "NESTLE", "KitKat Matcha Chocolate Wafers, 10 Pieces", "$6.59", "$7.99",
);
const pocky = product(
  "pocky", new URL("./assets/new-shopper-reco/pocky.png", import.meta.url),
  "GLICO", "Pocky Matcha Chocolate Biscuit Sticks, 70g", "$2.49", "$2.89",
);
const mochi = product(
  "mochi", new URL("./assets/new-shopper-reco/mochi.png", import.meta.url),
  "FORMOSA YAY", "Soft Rice Cake Mochi with Matcha Filling, 180g", "$2.69",
);
const shrimpChips = product(
  "shrimp-chips", new URL("./assets/new-shopper-reco/shrimp-chips.jpg", import.meta.url),
  "CALBEE", "Shrimp Chips Original", "$5.09", "$5.59",
);
const kanro = product(
  "kanro", new URL("./assets/new-shopper-reco/kanro.png", import.meta.url),
  "KANRO", "Matcha Latte Milk Candy", "$4.50", "$5.99",
);
const anuaOil = product(
  "anua-oil", new URL("./assets/new-shopper-reco/anua-oil.jpg", import.meta.url),
  "ANUA", "Heartleaf Pore Control Cleansing Oil, 6.76 fl oz", "$18.99", "$19.99",
);

export const defaultPicks = [
  { title: "Starter Picks", products: [fino, paldo, whiteRabbit, nittoh] },
  { title: "TikTok Hits", products: [samyang, binggrae, ositree, riska] },
  { title: "Gift Ideas", products: [bourbon, rockingzoo, isabelle, sulwhasoo] },
  { title: "Japanese Snack Favorites", products: [meiji, orihiro, kubota, pocky] },
  { title: "Anua Best Sellers", products: [anuaAzelaic, anuaFoam, anuaTxa, anuaToner] },
  { title: "Matcha at Home", products: [aoArashi, nestle, aozen, kanglepin] },
  { title: "Calbee Snack Picks", products: [jagaPokkuru, takoyaki, pizzaPotato, shrimpChips] },
];

export const historyPicks = [
  { title: "Starter Picks", products: [freshippo, anuaAzelaic, jagaPokkuru, paldo] },
  { title: "TikTok Hits", products: [nestle, profLing, riska, samyang] },
  { title: "Gift Ideas", products: [giontsujiri, bourbon, sulwhasoo, isabelle] },
  { title: "Matcha at Home", products: [kanglepin, nittoh, strainer, aoArashi] },
  { title: "Japanese Snack Favorites", products: [pizzaPotato, kubota, meiji, orihiro] },
  { title: "Anua Best Sellers", products: [anuaTxa, anuaToner, anuaFoam, anuaOil] },
  { title: "Matcha Snacks & Sweets", products: [kitkat, pocky, mochi, kanro] },
];
