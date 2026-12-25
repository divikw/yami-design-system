# Icons

Source: `design-guidelines/icons/*.svg` — legacy line-style, 24pt canvas, 1.5px stroke, round joins, `currentColor` fill. Figma brand assets may retain their official colors.

## Available (copied locally, 22 icons)
arrow-down, arrow-left, arrow-right, arrow-up, asterisk, book, cancel, file, folder, grid-view, menu, mobile, moon, paint-board, panel-left, pc, search, sun, tablet, test-tube, web-design, logo-full

The country flags share the `area/<country>-flag.svg` naming convention: `canada-flag`, `korea-flag`, and `united-states-flag`.

## Figma imports

- arrow-down → `action/arrow-down.svg` (`action / arrow-down`, node `7815:28956`)
- social → `social/*.svg` (`Social` component set, node `7534:62742`): apple, facebook, google, google-play, instagram, moments, pinterest, redbook, wechat, weibo, youtube
- social-monochrome → `social-monochrome/*.svg` (`Social` component set, node `4600:73430`): email, facebook, instagram, reddit, twitter, wechat, weibo, youtube. Email is a user-supplied asset normalized to the shared 24px `currentColor` contract.
- camera → `action/camera.svg` (`action / camera`, node `6579:12967`) — the mobile header's visual-search entry. Distinct from `action/scan.svg`, which is the barcode glyph.
- layout-grid → `action/layout-grid.svg` (`action / layout-grid`, node `6616:4644`)
- layout-list → `action/layout-list.svg` (`action / layout-list`, node `6616:4643`)
- filter → `action/filter.svg` (`action / fifter`, node `6616:4642`) — filename corrects the source layer's `fifter` typo.
- sort → `action/sort.svg` (`action / sort`, node `6616:4641`)
- account → `base/account.svg` (`tabbar / account`, node `1624:151016`)
- cart → `base/cart.svg` (`tabbar / cart-line`, node `1624:151015`)
- same-day → `base/same-day.svg` (`base / same-day`, node `7785:7598`)
- communications → `communications/*.svg` (`Communications` component set, node `7788:8314`): comment, like, liked, more, translate. The inactive glyphs follow the shared `currentColor` contract; `liked` retains Figma's `Text/$text-brand` color (`#ED0000`).

- korea-flag → `area/korea-flag.svg` ([Figma](https://www.figma.com/design/6oOAy72DBff4P6NzJYc2hi/YAMI-UI-UX-Guidelines?node-id=7931-586), node `7931:586`, `Country=Country3`). Preserves the source colors and 24×18 flag at y=3 on a 24×24 canvas. Separate from the Korean landmark illustration in `area/korea.svg`.

## Missing — substitute from Lucide
Required for UI kits but not in source set. Use Lucide CDN as temporary fallback (1.5–2px stroke, close visual match). **Flagged — replace with Figma-exported SVGs when available.**

- heart → `heart`
- bell → `bell`
- star → `star`
- chevron-down → `chevron-down`
- plus / minus → `plus`, `minus`
- location → `map-pin`
- share → `share-2`
- coupon → `ticket`
- home → `home`
- check → `check`
- eye → `eye`

Usage in HTML: `<img src="https://unpkg.com/lucide-static@latest/icons/shopping-cart.svg" width="24" height="24" style="color:var(--text-primary)">`

## Web-source icons

`base/gifting.png` preserves the [original checkout gift box](https://cdn.yamibuy.net/statics/prd-k8s/ec-website-nb/trade/nb/images/gifting.png) inspected on 2026-12-24. Checkout displays the 48×48px PNG at 24×24px with a 4px gap after “This is a gift”. Use an image with empty alt text beside the label to keep the original colors. The monochrome `base/gift.svg` and `discount/gift.svg` remain available.

`system/delivery-line.png` preserves the exact inline PNG from the live cart (`.shipping-progress-bar__text__img`, inspected 2026-10-14). Its native 32×33px alpha image is rendered at the source size of 16×16px, also recorded in metadata. It is a distinct outlined asset from `base/delivery-fill.svg`; the source pixels are retained without tracing. The Icons Storybook supports both SVG and source PNG assets, and CartPage references this library asset directly.

`system/shipping-qualified.png` is the exact celebration PNG from the cart's qualified free-shipping state (inspected 2026-10-14). Native size is 28×29px; CartPage preserves its aspect ratio at 14×14.5px as in the source. The icon-library preview uses the standard 16px canvas. It replaces the outlined delivery truck only after the merchant qualifies for free shipping.


## App tab bar

`tabbar/` contains five exact 24×24px Figma exports from [Cart Tabbar](https://www.figma.com/design/tFadbV4NMeeyN0JEExVncc/Cart--add-Reorder-tab-feature?node-id=2002-30763), imported 2026-10-14. These preserve the source geometry and colors; existing `base/account.svg` and `base/cart.svg` remain separate variants.

- `yami.svg`: `I2002:30763;5668:39206;5168:23366`
- `shop.svg`: `I2002:30763;5668:38788;5168:23366`
- `community.svg`: `I2002:30763;5668:38789;5168:23366`
- `account.svg`: `I2002:30763;5668:38791;5168:23366`
- `cart-active.svg`: `I2002:30763;5668:38790;5168:23355;5211:56`, the red cart glyph only. Compose the quantity dynamically as a 14px Badge at x=14px/y=-4px within its 24px wrapper; do not bake the design's example quantity into the asset.

All five entries are registered in `icons.meta.json` and appear in the Icons Storybook. CartPage references the shared library directly.
