# Product copy by language and audience

YAMI UX Writing supports five copy locales. Follow the requested locales, or the languages of an existing page. For a new page with no language brief, draft Simplified Chinese and English. Keep each version separate so the page can present the right language or language pair.

| Copy locale | Audience and writing conventions |
| --- | --- |
| Simplified Chinese (`zh-CN`) | Write for Chinese American shoppers who read Simplified Chinese. Use familiar shopping terms such as “购物车” and “优惠券”. Describe the actual offer when a promotion has conditions. |
| Traditional Chinese (`zh-Hant`) | Write for Chinese American shoppers who read Traditional Chinese. Use natural terminology such as “結帳”, “新增地址” and “郵遞區號”. Review vocabulary and phrasing as well as characters. |
| English (`en`) | Write for consumers outside the Chinese American audience. Use everyday US shopping language. Explain a cultural or retail term when it affects the decision. For example, a confirmed “滿 $50 減 $5” offer can read “Spend $50 and save $5”. |
| Japanese (`ja`) | Write for Japanese American shoppers by default. Use short action labels such as “購入手続きへ” and polite explanatory sentences. Use the counter that fits the object, such as 点 for items. |
| Korean (`ko`) | Write for Korean American shoppers by default. Use familiar action labels such as “장바구니에 담기” and polite, direct messages. Read placeholders with their units and particles after substitution. |

Use the same action, eligibility, amounts, currency, timing and order state across the requested languages. Keep the storefront market fixed when changing languages. For a US checkout, the shipping address still takes a US ZIP Code and totals remain in US dollars. Keep string keys, placeholder names, brand names and order IDs intact. A reader’s language choice alone does not establish where they live or what they know about a product.

## Chinese–English paired layouts

**When the page presents Chinese and English together, both versions carry the same information with equal prominence.**

Wrong:
- 大号 English heading with tiny 中文 subtitle
- A paired product page whose purchase details are available only in English
- A paired form whose errors appear only in Chinese

Right:
- "Coupon · 优惠券" — inline pairing with middle dot
- "立即购买 · Buy Now" — both languages same type weight
- Separate but equal lines at the top of hero banners: "Lunar New Year Sale / 新春优惠"

## Pairing patterns

### Inline with middle dot (·)

Short labels, typically bilingual buttons and tabs:
- `Coupon · 优惠券`
- `Shop · 购物`
- `My Account · 我的账户`

### Stacked pairs (small labels)

Navigation and tab bars where horizontal space is tight:
- Line 1: "Home"
- Line 2: "首页"

Or compact inline: `Home / 首页`

### Side-by-side (hero banners)

Promo copy where both languages can breathe:
- "Lunar New Year Sale"
- "新春优惠"
- (same font size, one immediately below the other)

### Descriptions and long content

Short CN + short EN sections alternating, or dual columns. Never translate one into the other as a footnote.

## Numerals and punctuation

- **Numerals**: always GT Walsheim (never switch to PingFang for digits inside CN copy)
- **CN punctuation**: full-width (`，。！？`) in Chinese context
- **EN punctuation**: half-width in English context
- **Mixed strings**: follow the sentence language for punctuation. Separate Chinese text from adjacent English words, abbreviations and brands with a half-width space.

## What NOT to do

- **Never machine-translate** one to the other and ship without human review
- **Never use Google-translate-ese**: "点击此处以继续" is not how we write, even though it's grammatically correct CN
- **Never drop one language** because the target audience is assumed bilingual — users pick the language that's easier in the moment

## Exceptions

- Technical terms that have no accepted CN: keep EN ("SKU", "API", brand names like "GT Walsheim")
- Machine-generated metadata (tracking numbers, timestamps): language-neutral
- Third-party service labels we can't control (payment provider names, shipping carriers): keep vendor's original

## Reference

Examples of in-brand bilingual copy:
- `copy-patterns.md` — signature UI copy patterns

Examples of actual i18n keys:
- [UI copy library](../copy/ui/)
