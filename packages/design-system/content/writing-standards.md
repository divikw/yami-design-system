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

Cite the relevant section, identify the impact on the shopper and give a replacement. Classify findings as violations of an approved rule, optional improvements or items awaiting verification. Check critical amounts, eligibility, transaction state and action results before release. Record missing business evidence or untested behavior explicitly. Verify accessible names, field errors and dynamic feedback in the actual interface.

## Verb discipline

- **Present tense** for rules: "Apply within 30 days" not "Should be applied within 30 days"
- **Imperative** for CTAs: "Apply", "Submit", "Return"
- **Active voice**: "The system charges your card" not "Your card is charged"

## Length discipline

- **Buttons / labels**: 1-4 words
- **Empty states**: Explain why the state is empty. Include a next action when one is available and useful.
- **Error messages**: identify the issue and give a corrective action when available
- **Confirmations**: 1 sentence result + optional 1 sentence next steps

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
