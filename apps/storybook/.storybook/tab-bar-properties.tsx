import { useState } from "react";
import { TabBar } from "@yami/design-system/components/TabBar";
import { giftGuideImageSrc, selectableTabBarItems, tabBarExampleItems } from "../../../packages/design-system/components/TabBar/examples";
import type { DocsLocale } from "./component-docs-template";
import type { PropertiesDefinition } from "./component-properties";

type TabBarValues = {
  value: string;
  centerStyle: "icon" | "image";
  cartCount: "hidden" | "0" | "6" | "123";
};

type PreviewOptions = {
  platform?: "App" | "H5";
  center?: "community" | "gifts";
  onSelect?: (value: string) => void;
};

function TabBarPreview({ value, locale, label, center, centerImageSrc, badgeCount, onSelect }: PreviewOptions & {
  value: string;
  locale: DocsLocale;
  label: string;
  centerImageSrc?: string;
  badgeCount?: number;
}) {
  const [selection, setSelection] = useState(value);
  const items = selectableTabBarItems(locale, onSelect ?? setSelection, center).map(item =>
    item.value === "cart" ? { ...item, badgeCount } : item,
  );
  return <TabBar lang={locale} aria-label={label} value={onSelect ? value : selection} items={items} centerImageSrc={centerImageSrc}
    style={{ width: "100%", maxWidth: 375 }} />;
}

export function tabBarExample(locale: DocsLocale, values: TabBarValues, options: PreviewOptions = {}) {
  const { platform = "App", center, onSelect } = options;
  const label = locale === "zh" ? `${platform} 导航` : `${platform} navigation`;
  const badgeCount = values.cartCount === "hidden" ? undefined : Number(values.cartCount);
  const centerImageSrc = values.centerStyle === "image" ? giftGuideImageSrc : undefined;
  const items = tabBarExampleItems(locale, 6, center).map(item => {
    const badge = item.value === "cart" && badgeCount !== undefined ? `, badgeCount: ${badgeCount}` : "";
    return `    { value: "${item.value}", label: ${JSON.stringify(item.label)}, icon: icons.${item.value}${badge}, onClick: () => setValue("${item.value}") },`;
  });
  const code = `import { useState, type ReactNode } from "react";
import { TabBar } from "@yami/design-system";

export function StoreNavigation({ icons${centerImageSrc ? ", giftGuideImageSrc" : ""} }: { icons: Record<string, ReactNode>${centerImageSrc ? "; giftGuideImageSrc: string" : ""} }) {
  const [value, setValue] = useState("${values.value}");
  const items = [
${items.join("\n")}
  ];
  return <TabBar lang="${locale}" aria-label="${label}" value={value} items={items}${centerImageSrc ? " centerImageSrc={giftGuideImageSrc}" : ""} />;
}`;
  return { code, preview: <TabBarPreview locale={locale} label={label} value={values.value}
    center={center} centerImageSrc={centerImageSrc} badgeCount={badgeCount} onSelect={onSelect} /> };
}

export const tabBarProperties: PropertiesDefinition<TabBarValues> = {
  slug: "tabbar",
  fullWidth: true,
  initialValues: () => ({ value: "cart", cartCount: "6", centerStyle: "icon" }),
  fields(_values, locale) {
    const zh = locale === "zh";
    const items = tabBarExampleItems(locale, 6, "gifts");
    return [
      {
        key: "value", label: zh ? "当前目的地" : "Current destination", kind: "select", type: "string",
        options: items.map(item => item.value), optionLabels: Object.fromEntries(items.map(item => [item.value, item.label])),
        description: zh ? "设置预览中的当前导航项。" : "Set the current destination in the preview.",
        group: { key: "required", title: zh ? "必填属性" : "Required" },
      },
      {
        key: "centerStyle", name: "centerImageSrc", label: zh ? "中间项样式" : "Center item style", kind: "select", type: "string",
        options: ["icon", "image"],
        optionLabels: { icon: zh ? "图标和文字" : "Icon and label", image: zh ? "纯图片" : "Image only" },
        description: zh ? "传入图片地址后，只有正中一项显示纯图片。" : "Supply an image URL to replace the icon and label of the middle item only.",
      },
      {
        key: "cartCount", name: "items[].badgeCount", label: zh ? "购物车角标" : "Cart badge", kind: "select", type: "number",
        options: ["hidden", "0", "6", "123"], optionLabels: { hidden: zh ? "隐藏" : "Hidden", "0": "0", "6": "6", "123": "99+ (123)" },
        description: zh ? "设置购物车项目的数量。超过 99 时显示 99+。" : "Set the cart item count. Values above 99 display as 99+.",
      },
    ];
  },
  example(values, locale, device, update) {
    return tabBarExample(locale, values, {
      platform: device === "H5" ? "H5" : "App",
      center: "gifts",
      onSelect: update && (value => update({ value })),
    });
  },
};
