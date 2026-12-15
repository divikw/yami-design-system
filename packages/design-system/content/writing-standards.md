# Writing Standards

Use these patterns to author guidance and help text. For customer-facing copy on YAMI App, H5 and PC, follow the [product copy draft](./product-copy.md) and the applicable approved rules.

## Three layers of writing

When writing a new rule, section, or help doc, follow this structure:

### 1. Summary — what it does

First sentence: the outcome in plain language. What does this thing accomplish for the user?

Wrong: "This section discusses the mechanism by which coupon codes are applied..."
Right: "Coupon codes reduce your subtotal at checkout."

### 2. Definition — what it covers / what it doesn't

Second paragraph: scope. What's included, what's excluded, what happens at the edges.

Wrong: "This may or may not work with certain items."
Right: "Coupons apply to food and beverage items. They do NOT stack with loyalty discounts, and they do NOT apply to shipping fees."

### 3. Rules — exactly how

Remaining content: specific rules, ordered. Use numbered lists.

Wrong: "Try to enter the code before submitting."
Right: "1. Enter the code in the Promo Code field. 2. Click Apply. 3. The discount appears as a separate line in your order summary."

## Hard rules

- **Never write "this section / this document"** — write the noun directly
  - Wrong: "This section defines coupon rules"
  - Right: "Coupon rules:"
- **Summary answers "what does it do"**
- **Definition answers "what it covers / what it doesn't"**
- **Rules answer "exactly how"**
- Use **须、必须、不得** for requirements, **应、优先、默认** for defaults that permit a justified exception, and **可、按需** for options.

## Reviewing product copy

Cite the relevant section and identify the impact on the shopper. Give a replacement for wording issues. For layout issues alone, keep the copy and describe which locale and screen state need a layout change. Classify findings as violations of an approved rule, optional improvements or items awaiting verification. Check critical amounts, eligibility, transaction state and action results before release. Record missing business evidence or untested behavior explicitly. Verify accessible names, field errors and dynamic feedback in the actual interface.

## Verb discipline

- **Present tense** for rules: "Apply within 30 days" not "Should be applied within 30 days"
- **Imperative** for CTAs: "Apply", "Submit", "Return"
- **Active voice**: "The system charges your card" not "Your card is charged"

## Fitting copy to the interface

Treat available space as a guide when drafting, rewriting, reviewing or localizing copy. Preserve meaning, eligibility, prices, units, timing and action outcomes. Keep approved terms, natural phrasing and the YAMI voice. A word or character count cannot establish fit across fonts and languages.

1. Inspect the relevant screen and state. In Figma, check the frame, text styles, resizing and line limits. On a running page, inspect the rendered layout at the target viewport. For a screenshot, use nearby text and visible breaks as a scale. State what you estimated and which dimensions, fonts or behaviors remain unknown.
2. Measure the text area after padding, borders, icons, gaps and adjacent controls. If you already have the text box, use it directly. Check fixed and flexible dimensions, line height, wrapping, clipping and ellipsis. A growing paragraph can use another line if the next control stays accessible.
3. Try each locale with representative values and longer valid substitutions at the narrowest supported width. Localize adjacent controls too, since their widths affect the space left for the text. Preserve inline styles and groups of words that must stay together. Wait for fonts to load. Check actual glyph widths, line breaks and visible height with the correct font family, size, weight and spacing. Compare the full text with the visible result, including any line clamp. Report the tested conditions separately from estimates. Treat a plain-text simulation that omits layout constraints as an estimate.
4. Recommend one clear version. Offer a shorter version only if it helps and preserves the decision. If shortening would hide a condition, make room for it. For example, when a gift wrap fee is charged per item, keep “$2.00 per item” visible beside the option or on a second line before selection. “$2.00” alone could imply a single charge for the order.

- **Buttons / labels**: name the action or object clearly, even when space is tight.
- **Empty states**: Explain why the state is empty. Include a next action when one is available and useful.
- **Error messages**: identify the issue and give a corrective action when available
- **Confirmations**: state the result and include next steps when useful.

Keep labels brief while preserving any information needed to make the decision. Use short sentences, concrete nouns and familiar verbs. Explain a necessary term when the audience may not know it.

## Anti-patterns

Don't write:
- "In order to..." → "To..."
- "Please note that..." → (delete, just state the note)
- "Thank you for your patience" → (delete, or fix the actual delay)
- "We're sorry, but..." → (delete, just say what happened)
- "Oops!" / "Uh-oh!" → (delete, just say what failed)

## Reference

- `voice.md` — voice/tone attributes
- `bilingual.md` — CN + EN parity
- `copy-patterns.md` — signature pattern library
- `casing-numerals.md` — mechanics
