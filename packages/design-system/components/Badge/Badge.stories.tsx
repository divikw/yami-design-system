import type { Meta, StoryObj } from "@storybook/react-vite"

import { Badge, type BadgeType } from "./Badge"

const meta = {
  id: "yami-components-data-display-badge",
  title: "YAMI/Components/Badge",
  component: Badge,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "YAMI Badge — mirrors Figma `Badge / Mobile` + `Badge / PC` (file 6oOAy72DBff4P6NzJYc2hi). Abstract color × emphasis, four background-polarity tones, plus a `type` shortcut that maps to Figma's named Type variants (sale / new / hot / discount / etc.).",
      },
    },
  },
  argTypes: {
    color: {
      control: "select",
      options: [undefined, "red", "blue", "green", "purple", "yellow", "neutral"],
    },
    emphasis: { control: "select", options: [undefined, "primary", "secondary"], if: { arg: "color", neq: "yellow" } },
    size: { control: "select", options: ["sm", "md"] },
    tone: {
      control: "select",
      options: [undefined, "dark", "light", "dark-outline", "light-outline"],
    },
    type: {
      control: "select",
      options: [
        undefined,
        "price",
        "sale",
        "low-price",
        "discount",
        "new",
        "hot",
        "exclusive",
        "choice",
        "best-sellers",
      ],
    },
  },
  args: {
    children: "New",
    size: "sm",
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

const COLORS = ["red", "blue", "green", "purple", "yellow", "neutral"] as const
const toTitleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
const TYPES: { type: BadgeType; label: string }[] = [
  { type: "sale", label: "Sale" },
  { type: "low-price", label: "Low Price" },
  { type: "discount", label: "-30%" },
  { type: "new", label: "New" },
  { type: "hot", label: "Hot" },
  { type: "exclusive", label: "Exclusive" },
  { type: "choice", label: "Choice" },
  { type: "best-sellers", label: "Best Seller" },
  { type: "price", label: "$9.99" },
]

const stackStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-400)",
  maxWidth: 480,
  width: "100%",
  fontFamily: "var(--font-family-ios)",
}

const rowStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-150)",
  alignItems: "center",
}

const rowLabelStyle: React.CSSProperties = {
  fontSize: "var(--font-size-caption-sm)",
  color: "var(--text-secondary)",
  marginBottom: "var(--space-100)",
}

const toneGridStyle: React.CSSProperties = {
  display: "grid",
  gap: "var(--space-100)",
  width: "100%",
}

const tonePanelStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  minHeight: 56,
  padding: "var(--space-200)",
  borderRadius: "var(--radius-surface-default)",
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={rowLabelStyle}>{label}</div>
      <div style={rowStyle}>{children}</div>
    </div>
  )
}

// ───────────────────────────── Stories ─────────────────────────────

export const Showcase: Story = {
  parameters: { layout: "padded" },
  render: () => (
    <div style={stackStyle}>
      <Row label="Size">
        <Badge size="sm">Small · 20 / 12</Badge>
        <Badge size="md">Medium · 24 / 14</Badge>
      </Row>

      <Row label="Color (emphasis=primary)">
        {COLORS.filter((c) => c !== "yellow").map((c) => (
          <Badge key={c} color={c}>
            {toTitleCase(c)}
          </Badge>
        ))}
      </Row>

      <Row label="Color (emphasis=secondary)">
        {COLORS.map((c) => (
          <Badge key={c} color={c} emphasis="secondary">
            {toTitleCase(c)}
          </Badge>
        ))}
      </Row>

      <Row label="Type (Figma semantic shortcuts)">
        {TYPES.map(({ type, label }) => (
          <Badge key={type} type={type}>
            {label}
          </Badge>
        ))}
      </Row>

      <Row label="Tone (translucent fills and 1px outlines)">
        <div style={toneGridStyle}>
          <div
            style={{
              ...tonePanelStyle,
              background: "var(--color-white-1000)",
            }}
          >
            <Badge tone="dark">Dark translucent</Badge>
          </div>
          <div
            style={{
              ...tonePanelStyle,
              background: "var(--color-black-900)",
            }}
          >
            <Badge tone="light">Light translucent</Badge>
          </div>
          <div
            style={{
              ...tonePanelStyle,
              background: "var(--color-white-1000)",
            }}
          >
            <Badge tone="dark-outline">Dark outline</Badge>
          </div>
          <div
            style={{
              ...tonePanelStyle,
              background: "var(--color-black-900)",
            }}
          >
            <Badge tone="light-outline">Light outline</Badge>
          </div>
        </div>
      </Row>

      <Row label="Flag prefix (exclusive / choice — auto-rendered, bilingual)">
        <Badge type="exclusive">Exclusive</Badge>
        <Badge type="choice">Choice</Badge>
        <Badge type="exclusive">独家</Badge>
        <Badge type="choice">精选</Badge>
      </Row>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const badges = canvasElement.querySelectorAll<HTMLElement>('[data-slot="badge"]')
    if (badges.length === 0) throw new Error("Badge Showcase did not render")
    const expectedSizes = {
      sm: { height: "20px", fontSize: "12px", lineHeight: "16px" },
      md: { height: "24px", fontSize: "14px", lineHeight: "20px" },
    } as const
    const renderedSizes = new Set(
      Array.from(badges, (badge) => badge.dataset.size),
    )
    if (
      renderedSizes.size !== 2 ||
      Array.from(badges).some((badge) => {
        const style = getComputedStyle(badge)
        const expected =
          expectedSizes[badge.dataset.size as keyof typeof expectedSizes]
        return (
          !expected ||
          style.height !== expected.height ||
          style.borderRadius !== "4px" ||
          style.fontSize !== expected.fontSize ||
          style.lineHeight !== expected.lineHeight
        )
      })
    ) {
      throw new Error(
        "Badge Showcase must retain sm 20/12 and md 24/14 size contracts",
      )
    }

    const toneBadges = Array.from(
      canvasElement.querySelectorAll<HTMLElement>('[data-slot="badge"][data-tone]'),
    )
    if (toneBadges.length !== 4) {
      throw new Error("Badge Showcase must render all four tones")
    }
    if (
      toneBadges.some((badge) => {
        const style = getComputedStyle(badge)
        return style.paddingLeft !== "4px" || style.paddingRight !== "4px"
      })
    ) {
      throw new Error("Tone Badge variants must retain 4px inline padding")
    }

    const darkTone = toneBadges.find((badge) => badge.dataset.tone === "dark")
    const lightTone = toneBadges.find((badge) => badge.dataset.tone === "light")
    if (
      !darkTone ||
      !lightTone ||
      getComputedStyle(darkTone).backgroundColor !== "rgba(0, 0, 0, 0.68)" ||
      getComputedStyle(lightTone).backgroundColor !==
        "rgba(255, 255, 255, 0.68)"
    ) {
      throw new Error("Filled Badge tones must retain token-backed transparency")
    }

    for (const tone of ["dark-outline", "light-outline"]) {
      const badge = toneBadges.find((candidate) => candidate.dataset.tone === tone)
      const style = badge ? getComputedStyle(badge) : null
      if (
        !style ||
        style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
        !style.boxShadow.includes("inset") ||
        !style.boxShadow.includes("1px")
      ) {
        throw new Error(
          "Outline Badge tones must use a transparent surface and 1px inset stroke",
        )
      }
    }
  },
}

/** Interactive playground — drive every prop via the Controls panel. */
export const Playground: Story = {}

/** Sale — most common promotion badge (red tinted). */
export const Sale: Story = {
  args: { type: "sale", children: "Sale" },
}

/** New — purple-tinted "just launched" badge. */
export const New: Story = {
  args: { type: "new", children: "New" },
}

/** Hot — purple-tinted trending badge. */
export const Hot: Story = {
  args: { type: "hot", children: "Hot" },
}

/** Discount — red-tinted percentage discount badge. */
export const Discount: Story = {
  args: { type: "discount", children: "-30% OFF" },
}

/** Best Seller — yellow-tinted top-product badge. */
export const BestSellers: Story = {
  name: "Best Seller",
  args: { type: "best-sellers", children: "Best Seller" },
}

/** Solid primary — full-bleed background for max attention. */
export const SolidPrimary: Story = {
  args: { color: "red", emphasis: "primary", children: "Urgent" },
}

/** Override — explicit color/emphasis wins over the type preset. */
export const TypeWithOverride: Story = {
  args: { type: "sale", color: "green", children: "Sold (overridden)" },
}

export const PCPreview: Story = {
  ...Showcase,
  name: "PC",
  tags: ["component-device", "dev", "autodocs", "!test"],
  globals: { viewport: { value: "yamiDesktop", isRotated: false } },
  play: undefined,
};

export const MobilePreview: Story = {
  ...Showcase,
  name: "Mobile",
  tags: ["component-device", "dev", "autodocs", "!test"],
  globals: { viewport: { value: "yamiMobile", isRotated: false } },
  play: undefined,
};
