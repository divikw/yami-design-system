import type { ProductListItem } from "@yami/design-system";

export const anuaSoldOutProductIds = new Set([
  "1022446461",
  "3022589911",
  "1022281871",
]);

export function withAnuaAvailability(product: ProductListItem): ProductListItem {
  return anuaSoldOutProductIds.has(product.id) ? { ...product, availability: "sold-out" } : product;
}

// Shared by the destination pages and their Related Collections previews.
export const keywordGroups = {
  "skin1004": [
    { value: "ampoules", label: { en: "Centella ampoules", zh: "积雪草安瓶" }, ids: ["1022190081", "1022190131", "1022503211"] },
    { value: "sun", label: { en: "Sun care", zh: "日常防晒" }, ids: ["1022431511", "1022738691", "1180045951", "1022503251"] },
    { value: "cleansers", label: { en: "Cleansing foam", zh: "洁面泡沫" }, ids: ["1022190061"] },
  ],
  "romand": [
    { value: "tints", label: { en: "Lip tints", zh: "唇釉" }, ids: ["1194269971", "1023242531", "1194269981", "1194270021", "1194270001", "1023657521"] },
    { value: "balms", label: { en: "Tinted balm", zh: "有色润唇膏" }, ids: ["1023244621"] },
    { value: "pencils", label: { en: "Lip & brow pencils", zh: "唇线笔与眉笔" }, ids: ["1194270051", "1194270391"] },
  ],
  "toners": [
    { value: "anua", label: { en: "ANUA", zh: "ANUA" }, ids: ["1022281871", "1022500901"] },
    { value: "round-lab", label: { en: "ROUND LAB", zh: "ROUND LAB" }, ids: ["1022138761"] },
    { value: "joseon", label: { en: "Beauty of Joseon", zh: "朝鲜美人" }, ids: ["1022215801"] },
    { value: "numbuzin", label: { en: "Numbuzin", zh: "Numbuzin" }, ids: ["1030425321"] },
  ],
  "sun-serums": [
    { value: "skin1004", label: { en: "SKIN1004", zh: "SKIN1004" }, ids: ["1022431511", "1022738691", "1180045951"] },
    { value: "torriden", label: { en: "Torriden", zh: "Torriden" }, ids: ["1022685961"] },
    { value: "numbuzin", label: { en: "Numbuzin", zh: "Numbuzin" }, ids: ["5196078061"] },
  ],
  "lip-tints": [
    { value: "glossy", label: { en: "Glossy tints", zh: "水光唇釉" }, ids: ["1194269971", "1194337511", "1194226491", "1194269981", "1023242531", "1194270021", "1194270001"] },
    { value: "matte", label: { en: "Matte tints", zh: "柔雾唇釉" }, ids: ["1023657521", "1023140441"] },
  ],
};
