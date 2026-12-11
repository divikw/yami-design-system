# Casing, Punctuation, Numerals

Mechanical rules for the surface layer of copy.

## English casing

- **Title Case** for:
  - Section headings ("Shop by Category")
  - Button labels ("Add to Cart", not "Add to cart")
  - Navigation items ("My Orders")
  - Badge labels ("Best Seller", "Limited Time")
- **Sentence case** for:
  - Body paragraphs
  - Errors and empty states, including status headings such as “Your cart is empty”
  - Helper text / captions
- **ALL CAPS** reserved for:
  - Very short badges (`NEW`, `SALE`)
  - The product badge that signals a purchase is blocked uses `OUT OF STOCK`. Use the shared `Out of Stock` label for a regular inventory status.
  - Hero banner emphasis word (rare, use sparingly)

Capitalize the first and last words and the principal words. In the middle of a title, lowercase articles, coordinating conjunctions and prepositions of four letters or fewer. Capitalize a particle in a phrasal verb. The button reads “Sign In to YAMI”. In prose, write “Sign in to YAMI to view your orders.” When quoting the button, preserve the label in full.

Use US English and official spellings such as “Apple Pay” and “FedEx”. In US address labels and sentences, write “ZIP Code” with one space, uppercase ZIP and a capital C, as in “Enter a valid ZIP Code.” See [the product copy draft](./product-copy.md) for examples.

Use “Best Seller” on a single product badge and “Best Sellers” as the module heading. In running text, use the lowercase noun phrase, e.g. “This item is a best seller.”

## Punctuation and spacing

Use the punctuation of the sentence language. Buttons, headings, navigation and field labels usually omit the final period. Complete instructions take sentence punctuation. Keep question marks on questions, including dialog titles such as “从购物车移除此商品？” and “Remove this item from your cart?”

By default use one half-width space between Chinese text and an English word, abbreviation or brand, e.g. “使用 Apple Pay 付款”. Place Chinese punctuation immediately after the word, as in “请输入 ZIP Code。” See [paired layouts](./bilingual.md) when displaying two localized labels together.

In English copy, use typographic quotation marks and apostrophes, and set em dashes without surrounding spaces. Use sentence punctuation on complete list items. Reserve exclamation marks for a celebratory context. Keep implementation identifiers such as camelCase keys out of customer-visible labels.

## Numerals

**All digits in GT Walsheim, always, everywhere**. Even inside Chinese text:

- ✅ `有 3 件商品` (3 in GT Walsheim, rest in PingFang)
- ❌ `有3件商品` (3 in PingFang — wrong unless you want arabic numerals to match CJK weight)

Implementation note: CSS uses the `--font-family-ios` stack so numerals resolve first to GT Walsheim, then the registered CJK fallback resolves remaining glyphs.

## Prices

Use `$12.99` when the currency is clear and `USD 12.99` when it needs to be explicit. Preserve transaction precision and the charging unit, e.g. `$2.00 per item`. Use the configured currency across translations.

Strike-through original follows:
- Inline: `$12.99  $19.99` (current red, strike grey, two spaces between)
- Stacked: `$12.99` above, `$19.99 (strike)` below, for dense lists

Use `--text-emphasis` color on the current price.

## Dates and times

- **English**: `Apr 20, 2026` or `April 20, 2026` (never `4/20/2026` — ambiguous for non-US users)
- **Chinese**: `2026年4月20日`
- **Times**: 12-hour format with `a.m.` / `p.m.` for en, 24-hour for zh-CN context. Give the date, time and time zone for an offer deadline, e.g. “Ends at 9:00 p.m. PT on April 20, 2026.”

## Phone numbers

- US: `(555) 123-4567` or `555-123-4567` (no space after area code parentheses either way, be consistent per surface)
- CN: `138-1234-5678` or `+86 138 1234 5678` if international

## Addresses, names

Follow the user's own formatting (as entered). Do NOT auto-correct customer-provided data in UI display.
