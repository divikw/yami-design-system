# CheckoutPage

Open [Checkout PC](http://localhost:6006/?path=/story/yami-pages-checkout--pc) in the local Storybook. The page follows the US Chinese desktop checkout observed on 2026-12-24 and the maintained Cart page. It supports Chinese and English in light mode.

## Cart and checkout in one preview

- Start from [Cart PC with selected items](http://localhost:6006/?path=/story/yami-pages-cart--pc&args=scenario:selected). Use `DEMO10` to see $239.79 in merchandise plus $53.88 shipping less $10, or $283.67. Checkout shows four packages with six units and adds $3 demo tax for a total of $286.67. Switch to `DEMO5`, return to the cart and check that the total is $288.67.
- Starting from Checkout PC opens the 11-unit example with `DEMO20` applied. Back to cart shows the same five products and a $192.69 total before tax. Change a quantity and check that the percentage discount updates in both views. This example also accepts `DEMO10`. Both offers in this example count only items sold by Yami. Adding a third-party product from Recently viewed leaves the qualifying subtotal unchanged.
- Only selected, available products enter checkout. The cart estimates shipping per merchant before coupons. Checkout applies the destination, selected shipping methods, tax, points and gift credit. Changing the cart rechecks coupon eligibility and recalculates deductions.
- Use Checkout, Back to cart or browser history within the same preview. The cart keeps unselected and saved items. Checkout keeps address, payment and credit choices, plus gift drafts for packages that remain in the order. History stores only navigation markers. Reloading, opening a separate story or changing the fixture starts a fresh preview.
- With no products selected, returning through browser history shows an empty checkout with a link back to the cart. Re-select products to resume the order with updated totals. The order destination stays separate from the default address. Delivery instructions, card and billing drafts, and unfinished gift card redemption remain in the preview.
- A package keeps its shipping choice and gift details when the same merchant and shipment retain at least one product. Replacing every product or removing a package from the next non-empty order resets both. Visiting empty checkout resets shipping choices and keeps gift drafts for matching packages.
- In `multi-package`, upgrade package 2 for $5.99. Return to the cart and deselect the Balance Master tin. The two mask packs keep the upgrade ($190.25 total). Swap the masks for the tin and check out again. The new package uses free standard shipping ($176.26). Choosing express again brings the total to $182.25.
- To check duplicate redemption, redeem `GIFT25` with `123` in the default checkout. Return to the cart, deselect all, go back to empty checkout, then go forward to the cart. Select all 11 units and check out again. Reusing the code should show “This gift card was already redeemed.” The total stays at $170.69.

## Review the page

Use the `scenario` and `initialPayment` controls. The nine stories under Checkout / Components render the same sections as the page.

| Scenario | What to check |
| --- | --- |
| `default` | One package, 11 units, free Local Express, Alipay and a 20% coupon. The total is $195.69. |
| `multi-package` | Change the second package to Local Express. Shipping increases by $5.99. The first package keeps its selection. |
| [`gift`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=scenario:gift) | The first package opens with an unsaved gift. Change the sender and message to update the illustrated email in place. |
| [`payment-error`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=scenario:payment-error;initialPayment:paypal) | The first PayPal setup fails. Retry or choose another method. No order has been submitted. |
| [`payment-unavailable`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=scenario:payment-unavailable) | PayPal is disabled, including for keyboard navigation. An initial PayPal choice falls back to Alipay. |
| `canada` | Starts with the Vancouver sample. Standard shipping is $5.99 per Yami package and takes 7–11 calendar days. |
| `no-address`, `undeliverable`, `long-address` | Add an address, switch from the unavailable sample ZIP 00000, or check wrapping. |
| [`single-address`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=scenario:single-address) | Edit and delete the only address. Shipping stays pending and submission is blocked until you save a new address. |
| `credits` | Apply $25 of gift credit and 600 points. The total drops to $164.69. Switch to the $10 coupon for $202.86. |
| `high-balance` | A $200 gift balance covers the order. Turn on points or switch coupons to check the caps. Remove the gift credit to restore the previous payment method. |
| [`mixed-merchants`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=scenario:mixed-merchants) | Four merchants, a Brea address and the cart’s $10 order coupon. Apply 18,908 points to go from $286.67 to $97.59. Apply $25 of gift credit to reach $72.59. |
| `no-coupons` | Start with no saved coupons. Try an invalid promo code, then redeem a sample code to add a coupon. |
| `price-change` | Both mask packs increase from $12.14 to $14.14 each. Review the $244.86 item amount and $198.89 total before continuing. |
| `submit-error` | The first simulated submission fails. Retry with the same choices or return to make changes and submit again. |
| `loading`, `empty`, `error` | Check the skeleton, cart link and retry action. |

## Packages and delivery

- Select the thumbnails or quantity to inspect one package. The drawer lists brand, variant, quantity, unit price, available list prices and line totals. The footer shows the package merchandise subtotal before order-level credits. In the two-package example the eight units in the first package cost $202.29 and the other three cost $38.57.
- Local Express is available for Yami packages in the California samples for Irvine (92618), Pasadena (91101) and Brea (92821), including ZIP+4. Search for `92821` to try it. In the split example, the first package ships free and the second has a $5.99 express upgrade. Other sellers offer standard shipping at their cart rates. The $3 tax remains fixed.
- The demo uses the browser’s local calendar. Express arrives the next day. Standard delivery takes 3–6 days in the local area, 4–7 elsewhere in the US and 7–11 in Canada. Dates roll at midnight. The submission dialog keeps the dates shown when the order was submitted. No carrier availability, cutoffs or holidays are modeled.
- Only saving a destination refreshes the methods. Supported choices remain selected. If Local Express is unavailable the affected package returns to Standard Shipping. A missing or unsupported address leaves delivery pending and blocks submission.
- In `high-balance`, edit the US ZIP to `00000`. Even if the estimate is $0.00, the gift card deduction and remaining balance are provisional. Payment methods stay visible and PayPal installments wait for a quote. Select Vancouver to see $1.68 due after the $200 gift card, or Pasadena for full coverage.

## Demo submission

- Use the link above a blocked checkout action to reach the missing address, changed price or open editor. The link focuses the first remaining error in that form, or its first text field if no errors are shown. With multiple editors open, finish the indicated step to reveal the next one.
- In `error`, Retry restores checkout and focuses Change address. In `submit-error`, the submission dialog keeps the selected payment method, total, item count, delivery windows and shipping charges. While pending, repeat submission and dismissal are disabled. Failure focuses Back to checkout. Tab to Retry to repeat the same action. Success focuses Done. Closing the result returns focus to the original checkout action.
- No live order is created. The page remains interactive after the preview closes.

## Coupons and credits

- Use `DEMO20` or `DEMO10` in the promo code field. Sidebar redemption applies immediately. The drawer previews one coupon at a time. Select it again to remove it. Save commits the selection and any newly redeemed coupons. Cancel, Escape or dismissal discards the draft. Dates are fixed examples for the December 2026 order.
- Select only the three Aoarashi tins ($98.97) and try `DEMO10`. Adding another seller's product does not qualify. Return with all 11 original units selected. The sidebar keeps the entered code and clears the eligibility error. The 20% coupon stays applied ($195.69) until you explicitly redeem the $10 coupon ($233.86).
- Redeem the fictional gift card `GIFT25` with CVC `123` once per preview. This adds $25 to the available balance and applies it. Unchecking the balance removes the deduction and keeps the credit available. Use only sample information.
- A balance of at least 200 points unlocks redemption. Each point covers one cent of discounted merchandise shipped by Yami. Gift credit can cover the rest, including other sellers, shipping and tax. Open the points drawer for the current limit. Checking out with only other sellers clears the points selection. Adding Yami items back requires opting in again.
- The demo applies Yami coupons entirely to Yami items. It prorates cart-wide coupons by merchandise value, rounding the Yami share once to the nearest cent. In the mixed example, $8.23 of the $10 discount applies to $197.31 shipped by Yami, leaving $189.08 eligible. This allocation is illustrative. Individual membership tiers are not modeled.
- All calculations use integer cents. The summary, coupon preview, PayPal installments and simulated order share the same pricing rule. A fully covered order uses Place order without an external payment step. Unfinished gift card redemption, like other unsaved forms, must be completed or canceled first.

## Addresses, delivery instructions and gifts

- Change address shows four entries. Expand the list to see all six, including Canada. Choose Taylor Wu to reproduce a saved address with a region conflict. The order cannot proceed, delivery quotes pause and gift card totals remain provisional. Use the summary link to reach Edit address, then change WA to OR. Standard shipping and the final total return.
- New shipping addresses start with the current country and its postal code when the destination is valid. State or province stays empty until explicitly selected or filled by a search result. Separate billing starts with the shipping country only. Names, street, unit and city allow 60 characters each. US ZIP+4 and Canadian postal codes are supported.
- US and Canadian phones require ten local digits. The field removes separators as it reaches 14 characters and checks the entire pasted number. Try `+1 714 555 0146` or `+1 (604) 555-0189`. The selected dial code supplies +1, so new numbers save as ten digits. An incomplete number such as `+1 714 555 014` must be corrected.
- Saving requires a region in the selected country. Known sample postal codes, including 10001 (New York, NY) and 98102 (Seattle, WA), must match the city and region. Other postal codes are checked for format only. At 1280 × 720, leave the postal code blank and save. Both the first invalid field and its feedback should scroll into view above the drawer footer.
- Within each address editor, switching countries keeps separate drafts for street, unit, city, region and postal code. Switching back restores those fields. Saving commits only the active country. Reopening the editor starts from the saved address.
- The order destination and address book default are separate. Choosing an address changes only this order. The first saved address is always the default. To move the default, select the checkbox when adding or editing a different address. The current default has a checked, disabled checkbox.
- Delete address is available when editing an existing address. Cancel or Escape in the confirmation keeps the draft. Confirmation removes the saved entry immediately, even if you later cancel the address picker. The demo keeps the current destination if possible, otherwise uses the default or the first remaining entry. If the default is deleted, the resulting destination becomes the default. Instructions and drafts are cleared when the last entry for that location is removed.
- Add or edit a shipping address. Pick United States or Canada to update the dialing region, state or province choices and postal format. Search for `98101`, `Spring Lane` or, with Canada selected, `M5V2T6`. Choose a suggestion to fill the street, city, region and postal code, or enter them by hand. Search uses local examples only.
- With unsaved address changes, closing the drawer, clicking outside it, going back or pressing Escape asks before discarding. Keep editing or Escape in the confirmation preserves the draft. Cancel in the form explicitly discards it. Searching without selecting a result leaves the address unchanged.
- Delivery instructions and gift messages allow 200 Unicode characters and eight explicit lines. A newline counts as one character. Longer pasted text stays editable and cannot be saved until corrected.
- Saved instructions and unfinished drafts stay with each destination in this preview. Switch from Irvine to another address and back to restore them. A different apartment counts as a new destination. Contact edits preserve instructions. Only a draft at the current destination blocks checkout.
- In `multi-package`, select “This is a gift” independently for each package. The sender defaults to the example account name Alex, independent of the shipping contact. The subject, message and signature update inline around the [original Yami gift illustration](https://cdn.yamibuy.net/mkt/c2a4b1b1530ca91604fe3c9b71bdee74_0x0.png), stored unchanged in `assets/gift-email.png`. Use fictional names and an address such as `gift@example.com`. No message is sent.
- Turn off email to hide the recipient fields and email preview. Turning it back on before saving restores the draft. Saving with email off keeps only the printed message. The saved email summary shows the sender and recipient.
- With email enabled, try `friend@example..com`. Save focuses the email field and keeps the message editable. Use `friend+gift@example.com` to correct it. The demo checks address syntax only.
- Save applies the draft. Cancel or Escape in an inline editor restores the previous selection and text. Clearing the gift checkbox removes the gift for that package. If the gift draft has changes, confirm removal or keep editing. The summary links to unfinished instructions or gift details before checkout can continue.

## Payment methods

- Set [`initialPayment` to `card`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=initialPayment:card). Choose another saved card. Save and continue confirms it. Cancel or Escape keeps the previously confirmed card and collapses the list. Edit reopens the list. An unconfirmed change blocks submission and switching methods asks whether to discard it.
- Add a demo card with unused last four digits (for example, 1111) and a fictional name. Choose the expiration month and year separately. The expiration check uses the sample order month, December 2026. This form never asks for a complete card number or a security code.
- An edit can change the name, expiration or billing address. Use the current shipping address or enter a separate address. Save selects the card. Cancel or Escape in the inline form discards the draft. Place order is disabled while the editor is open, even if gift credit covers the order. In that case closing the editor returns focus to the balance.
- Switch payment methods with a new or edited card. If the draft differs from its initial values, Keep editing or Escape in the confirmation keeps the card selected and preserves the inputs. This includes separate billing drafts hidden by switching countries or rechecking Use shipping address for billing. Discard and switch starts the new payment method without saving the draft. Untouched and reverted forms skip the confirmation. Card drafts never leave the preview.
- A card using the shipping address cannot be saved with a missing or invalid address. Correct the shipping address without closing the card form, or enter a separate billing address. Separate billing requires its own first and last name and stays with the card without affecting delivery rates. Try Toronto, ON, `m5v2t6`. Saving formats it as `M5V 2T6`.
- Each change simulates 450 ms of setup. The latest choice wins when switching quickly. The payment action stays disabled until setup finishes. A fully covered order can continue without a wallet. The two failure scenarios above are illustrative.
- PayPal defaults to a single button. Enable [`payLaterAvailable`](http://localhost:6006/?path=/story/yami-pages-checkout--pc&args=initialPayment:paypal;payLaterAvailable:true) to preview eligible orders. Learn more shows four installments reconciled to the current total. Buy now and Pay Later have distinct simulated results. Google Pay has its own branded action.
- Test each method with `price-change`, `no-address` and `submit-error`. The choices live in memory only. No payment provider SDK is loaded.

## Scope and checks

Addresses, item quantities, prices, delivery windows, tax, gift cards, point conversion and coupon rules are examples. Item images and payment marks load from the Yami CDN. The address form uses a desktop Drawer. Delivery instructions and gift card redemption remain inline. The page has no account, order or payment service integration.

Run these checks from the repository root.

```sh
pnpm check:page-validation
pnpm --filter @yami/prototypes typecheck
pnpm --filter @yami/prototypes exec vitest run pages/CheckoutPage/checkout.test.ts
pnpm --filter @yami/storybook exec vitest run --project=storybook CheckoutPage
pnpm --filter @yami/storybook exec vitest run --project=browser CheckoutPage
pnpm --filter @yami/storybook exec vitest run --project=browser CartCheckout
```
