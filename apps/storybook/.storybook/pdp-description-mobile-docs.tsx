import { useContext, useEffect, useRef, useState } from "react";
import { DocsContext } from "@storybook/addon-docs/blocks";
import {
  pdpDescriptionExamples,
  pdpDescriptionImports,
  type PDPDescriptionExample,
} from "../../../packages/prototypes/pages/ProductDetailPage/components/PDPDescription/mobile/PDPDescriptionMobile.examples";
import { ComponentDocsTemplate, DocsExampleCard, type DocsLocale } from "./component-docs-template";

export const noteStyle = {
  margin: "var(--space-150) 0 0",
  color: "var(--text-secondary)",
  fontSize: "var(--font-size-caption-sm)",
  lineHeight: "var(--line-height-caption-sm)",
} as const;

/**
 * Renders the real standalone story in a 375px iframe, so docs and the story canvas
 * look identical. Height follows the story content.
 */
export function StoryFrame({ storyId, locale, title, width = 375 }: { storyId: string; locale: DocsLocale; title: string; width?: number }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let observer: ResizeObserver | undefined;
    const attach = () => {
      const root = frame.contentDocument?.querySelector("#storybook-root");
      if (!root) return;
      observer?.disconnect();
      // Include the story layout padding (layout: "padded") below the root.
      const body = root.ownerDocument.body;
      const measure = () => setHeight(Math.ceil(root.getBoundingClientRect().bottom + parseFloat(getComputedStyle(body).paddingBottom || "0")));
      observer = new ResizeObserver(measure);
      observer.observe(root);
    };
    frame.addEventListener("load", attach);
    return () => {
      frame.removeEventListener("load", attach);
      observer?.disconnect();
    };
  }, [storyId, locale]);
  return (
    <div style={{ display: "flex", justifyContent: "center", background: "var(--surface-primary)", paddingBlock: "var(--space-300)" }}>
      <iframe
        ref={frameRef}
        title={title}
        data-pdp-docs-frame=""
        src={`iframe.html?id=${storyId}&viewMode=story&globals=locale:${locale}`}
        style={{ display: "block", width, maxWidth: "100%", height, border: 0 }}
      />
    </div>
  );
}

export function PDPDescriptionMobileDocsPage({ locale }: { locale: DocsLocale }) {
  const context = useContext(DocsContext);
  const stories = context.componentStories();
  const zh = locale === "zh";
  const name = zh ? "PDP 商品描述 · Mobile" : "PDP Description · Mobile";
  const intro = zh
    ? "轻量、可组合的商品信息模块。378px 基准宽度，适配 320–430px；正文完整换行，不以截断换取整齐。模块由基础元素组合而成。"
    : "Lightweight, composable product information modules. 378px base width, fits 320–430px. Text always wraps instead of truncating. Modules are composed from atoms.";
  const groups = [
    { kind: "module" as const, heading: zh ? "模块类型" : "Modules" },
    { kind: "atom" as const, heading: zh ? "基础元素" : "Atoms" },
  ];
  const storyIdFor = (example: PDPDescriptionExample) => {
    const suffix = `--${example.kind === "atom" ? "atom-" : ""}${example.id}`;
    return stories.find((story) => story.id.endsWith(suffix))?.id;
  };
  const codeFor = (example: PDPDescriptionExample) => [
    pdpDescriptionImports,
    ...example.variants.map((v) => (example.variants.length > 1 && v.state ? `// ${v.state[locale]}\n${v.code}` : v.code)),
  ].join("\n\n");
  return (
    <ComponentDocsTemplate name={name} slug="pdpdescriptionmobile" intro={intro} locale={locale}>
      {groups.map(({ kind, heading }) => (
        <section key={kind}>
          <h2 id={`pdp-description-${kind}s`}>{heading}</h2>
          {pdpDescriptionExamples.filter((e) => e.kind === kind).map((example) => {
            const storyId = storyIdFor(example);
            return (
              <section key={example.id}>
                <h3 id={`pdp-description-${example.id}`}>{example.title[locale]}</h3>
                <p>{example.description[locale]}</p>
                <DocsExampleCard name={example.id} locale={locale} code={codeFor(example)}>
                  {storyId ? <StoryFrame storyId={storyId} locale={locale} title={example.title[locale]} /> : null}
                </DocsExampleCard>
                <p style={noteStyle}>{example.note[locale]}</p>
              </section>
            );
          })}
        </section>
      ))}
    </ComponentDocsTemplate>
  );
}
