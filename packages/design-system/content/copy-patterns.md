# Signature UI Copy Patterns

Reusable copy templates across the YAMI product. Each pattern has rationale + canonical examples. When adding new UI, match the closest pattern.

## Navigation labels

**Pattern**: short nouns or noun phrases. Pair languages when the page calls for both.

| Context | EN | CN | Combined form |
|---|---|---|---|
| Bottom tab (mobile) | Home | 首页 | Two-line stacked: `Home` / `首页` |
| Bottom tab | Category | 分类 | `Category` / `分类` |
| Bottom tab | Cart | 购物车 | `Cart` / `购物车` |
| Bottom tab | Me | 我的 | `Me` / `我的` |
| Top nav (web) | Deals | 优惠 | Inline: `Deals · 优惠` |
| Breadcrumb | Home > Grocery > Rice | 首页 > 食品 > 大米 | Separate localized breadcrumbs |

Keep labels in the same group parallel and easy to scan in each requested language.

## Section titles

Use a noun or noun phrase for a content heading, e.g. “Shipping and Returns”. Task headings may start with a verb. Use sentence case for headings that describe a current state.

| Wrong | Right |
|---|---|
| "Products You Might Like" | "Just for You · 为你推荐" |
| "Category Browsing" | "Shop by Category · 按分类购物" |
| "Current Promotions" | "Today's Deals · 今日特惠" |

## Collection FAQ descriptions

Place one sentence below the FAQ heading. Use the brand and product category or the collection’s
shopping topic for `{subject}`. Keep the canonical brand name and casing in each requested locale, and
localize the category or shopping topic. Match the subject to the questions in the section.
In Chinese, insert a space before a subject that starts with a Latin letter or digit.

| Locale | Template | ANUA example |
|---|---|---|
| EN | We answer everything you want to know about shopping for {subject} online. | We answer everything you want to know about shopping for ANUA skincare online. |
| 简体中文 | 关于在线选购{subject}，你想知道的，我们都为你解答。 | 关于在线选购 ANUA 护肤品，你想知道的，我们都为你解答。 |
| 繁體中文 | 線上選購{subject}的常見問題，我們在這裡為你解答。 | 線上選購 ANUA 保養品的常見問題，我們在這裡為你解答。 |
| 日本語 | {subject}をオンラインで購入する際のよくある質問にお答えします。 | ANUAのスキンケア商品をオンラインで購入する際のよくある質問にお答えします。 |
| 한국어 | {subject} 온라인 구매에 관해 자주 묻는 질문에 답해 드립니다. | ANUA 스킨케어 제품 온라인 구매에 관해 자주 묻는 질문에 답해 드립니다. |

## Error states

**Pattern**: "what happened" + "what to do", in one or two short sentences.

```
商品已下架 · Item no longer available
Try one of these similar items:
尝试以下类似商品：
```

**Never**: "Oops!", "Something went wrong!", "We're sorry..." (see `writing-standards.md` anti-patterns).

## Empty states

State what is missing. Add an action when a relevant destination or recovery step exists.

```
暂无订单 · No orders yet
After you place an order, you’ll see it here.
下单后，你可以在这里查看订单。
```

```
购物车是空的 · Your cart is empty
[浏览商品 · Start Shopping]  ← primary button
```

```
未找到结果 · No results found
Try a different keyword or browse categories.
尝试其他关键词或浏览分类。
[返回首页 · Back to Home]
```

## Confirmation / success

**Pattern**: result first, next steps (optional).

```
订单已提交 · Order placed
Order #Y20260420-1234
Estimated delivery: Apr 22-24
```

## Badges (1 word or short phrase)

| Badge | When to use |
|---|---|
| `NEW` | The product meets the current new-arrival rule |
| `SALE` | Any discount applied |
| `限时 Limited` | Time-bound promotion, show countdown separately |
| `–30%` | Specific percent discount (with minus sign, GT Walsheim) |
| `Best Seller` | The sales data supports the claim. Check the approved badge key when implementing. |
| `OUT OF STOCK` | Inventory = 0 (ALL CAPS to signal blocking state) |

## Product card pattern

```
[product image]
[brand name] ›
[product title — up to 2 lines]
[$current]   [$original strike]
[★ 4.8]  [(1.2k)]
[+ Add]  ← pill button, black
```

- Brand name: GT Walsheim 500, 11px, `--text-primary`
- Title: PingFang 400, 13px/16px, max 2 lines with ellipsis
- Price: GT Walsheim 500, 16px, `--text-emphasis` (red)
- Strike: 11px, `--text-secondary`, `text-decoration: line-through`
- Rating: `--text-primary` for score, accent yellow for star
- Add button: 24px pill, black bg, GT Walsheim 500 white text

## Checkout flow copy

Choose the label that matches the next transaction step.

```
1. 购物车 · Cart
2. 配送地址 · Shipping
3. 付款方式 · Payment
4. 确认订单 · Review
[Place Order · 提交订单]
```

Never: "Let's get you checked out!", "Almost there!", progress bar with "You're making great time"

## Form field labels

**Pattern**: noun + (optional unit/format).

| Field | Label |
|---|---|
| Phone | `Phone · 电话` |
| ZIP Code | `ZIP Code · 邮编` |
| Delivery instructions | `Delivery Notes · 配送备注` |
| Promo code | `Promo Code · 优惠码` |

**Required marker**: `*` after label, red (`--text-emphasis`).
**Optional fields**: localize the suffix with the label, e.g. `Delivery Notes (Optional)` or `配送备注（选填）`. Keep the field label visible after entry. Explain the confirmed purpose beside a field that collects personal information.

## Copy library mapping

Check the [commerce glossary](../copy/glossary.md) for shipping, free-shipping and refund terminology. Find existing strings for each locale in the [UI copy library](../copy/ui/).

- `buttons.i18n.json` — all button labels
- `empty-states.i18n.json` — all empty states
- `errors.i18n.json` — all error messages
- `notifications.i18n.json` — toasts and system messages
- `labels.i18n.json` — form field labels and section titles

When writing new UI:
1. Check existing keys in copy-library before inventing new copy
2. Match the pattern in this file
3. When asked to implement a new string, add the key and requested translations to the consuming product’s localization files. For the YAMI design-system library, edit the matching UI JSON catalog and include all five locales. Use the copy bundled with an installed skill as a reference.
