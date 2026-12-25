import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CheckoutHeader } from "./CheckoutPage";
import { DeliveryNotes, useDeliveryNotes } from "./MessageField";
import { ShippingAddress } from "./ShippingAddress";
import { PackageDetails, ShippingMethod } from "./PackageDetails";
import { PaymentMethod, GiftCardAndPoints } from "./PaymentMethod";
import { usePayment } from "./usePayment";
import { OrderSummary } from "./OrderSummary";
import { addressBook, createPackages, paymentMethods, scenarios, type Locale, type Parcel, type Payment, type Scenario } from "./checkout";
import { useOrderPricing } from "./useOrderPricing";
import styles from "./CheckoutPage.module.css";

type Module = "header" | "address" | "drawer" | "notes" | "package" | "shipping" | "payment" | "credits" | "summary";
type PreviewState = Scenario | Payment | "saved" | "items";
type PreviewProps = { part: Module; state: PreviewState };

function Preview({ part, state, locale }: PreviewProps & { locale: Locale }) {
  const scenario = scenarios.find(value => value === state) ?? "default";
  const [addresses, setAddresses] = useState(() => addressBook(scenario));
  const notes = useDeliveryNotes(addresses[0], state === "saved" ? (locale === "zh" ? "请放在前台" : "Leave at the front desk.") : "");
  const parcels = createPackages(scenario);
  const pricing = useOrderPricing(locale, scenario, parcels);
  const payment = usePayment(paymentMethods.find(method => method === state) ?? (state === "payment-error" ? "paypal" : "alipay"), scenario);
  const [parcel, setParcel] = useState<Parcel>(() => parcels.at(-1)!);
  const shippingProps = { locale, orderDate: pricing.orderDate, parcel, number: scenario === "multi-package" ? 2 : 1,
    onChange: (shipping: Parcel["shipping"]) => setParcel({ ...parcel, shipping }) };

  if (part === "header") return <div className={styles.page} lang={locale}>
    <CheckoutHeader locale={locale} cartHref={`./?path=/story/yami-pages-cart--pc&globals=locale:${locale}`} />
  </div>;
  return <div className={`${styles.page} ${styles.preview}`} lang={locale}>
    <div className={["notes", "package", "shipping", "payment", "credits"].includes(part) ? styles.previewBody : undefined}>
      {(part === "address" || part === "drawer") && <ShippingAddress locale={locale} addresses={addresses} notes={notes} onSave={setAddresses} initialOpen={part === "drawer"} />}
      {part === "notes" && <DeliveryNotes locale={locale} notes={notes} />}
      {part === "package" && <PackageDetails {...shippingProps} count={shippingProps.number} initialOpen={state === "items"} initiallyEditingGift={state === "gift"} />}
      {part === "shipping" && <ShippingMethod {...shippingProps} />}
      {part === "payment" && <PaymentMethod locale={locale} payment={payment} shipping={addresses[0]} />}
      {part === "credits" && <GiftCardAndPoints locale={locale} pricing={pricing} />}
      {part === "summary" && <OrderSummary locale={locale} scenario={scenario} pricing={pricing} payment={payment} />}
    </div>
  </div>;
}
const meta = {
  title: "YAMI/Pages/Checkout/Components",
  tags: ["!autodocs", "draft"],
  globals: { theme: "light", viewport: { value: "yamiDesktopLg", isRotated: false } },
  parameters: { layout: "fullscreen", controls: { include: ["state"] } },
  render: ({ part, state }, { globals }) => <Preview key={`${globals.locale}-${part}-${state}`} part={part} state={state} locale={globals.locale === "en" ? "en" : "zh"} />,
} satisfies Meta<PreviewProps>;
export default meta;
type Story = StoryObj<PreviewProps>;

function preview(part: Module, options: PreviewState[]): Story {
  return { args: { part, state: options[0] }, argTypes: { state: { control: options.length > 1 ? "select" : false, options } } };
}
export const CheckoutHeaderPreview: Story = { ...preview("header", ["default"]), name: "Checkout Header" };
export const ShippingAddressPreview: Story = { ...preview("address", ["default", "no-address", "long-address", "canada", "undeliverable"]), name: "Shipping Address" };
export const AddressDrawer: Story = preview("drawer", ["default", "no-address", "single-address"]);
export const DeliveryNotesPreview: Story = { ...preview("notes", ["default", "saved"]), name: "Delivery Notes" };
export const PackageDetailsPreview: Story = { ...preview("package", ["default", "items", "gift", "multi-package", "price-change", "canada", "undeliverable"]), name: "Package Details" };
export const ShippingMethodPreview: Story = { ...preview("shipping", ["default", "multi-package", "canada", "no-address", "undeliverable"]), name: "Shipping Method" };
export const PaymentMethodPreview: Story = { ...preview("payment", [...paymentMethods, "payment-error", "payment-unavailable"]), name: "Payment Method" };
export const GiftCardAndPointsPreview: Story = { ...preview("credits", ["default", "credits", "high-balance"]), name: "Gift Card & Points" };
export const OrderSummaryPreview: Story = { ...preview("summary", ["default", ...paymentMethods, "multi-package", "canada", "no-coupons", "high-balance", "submit-error"]), name: "Order Summary" };
