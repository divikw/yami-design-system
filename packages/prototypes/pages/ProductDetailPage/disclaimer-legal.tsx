import type { PDPMobileDescriptionData } from "./components/PDPDescription/mobile/PDPMobileDescription.types";
import type { ProductDetailPageLocale } from "./fixtures";

/**
 * Disclaimer legal link for "About This Item"; opens a drawer.
 * Wording follows the yami.com PDP Disclaimer
 * (https://www.yami.com/us/en/p/soluble-and-unsweetened-matcha-40g/1020065241).
 */
export function createDisclaimerLegal(
  locale: ProductDetailPageLocale,
  title: string,
): NonNullable<PDPMobileDescriptionData["legal"]>[number] {
  const zh = locale === "zh";
  return {
    id: "disclaimer",
    label: title,
    body: (
      <>
        <p>
          {zh
            ? "商品包装、规格和价格如有变动，恕不另行通知。本网站上的所有商品信息仅供参考。使用前请务必阅读商品附带的标签、警告和使用说明。"
            : "Product packaging, specifications and price are subject to change without notice. All information about the products on our website is provided for information purposes only. Please always read labels, warnings and directions provided with the product before use."}
        </p>
        {/* TODO: replace with the real Terms of Use URL. */}
        <p><a href="#">{zh ? "查看完整使用条款" : "View Full Terms of Use"}</a></p>
      </>
    ),
  };
}
