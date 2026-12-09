import type {
  PDPCANutritionEntry,
  PDPCANutritionPanel,
  PDPNutritionFallbackPanel,
  PDPCNNutritionPanel,
  PDPEUNutritionPanel,
  PDPFactsPanelProps,
  PDPUSDrugPanel,
  PDPUSNutritionPanel,
  PDPUSSupplementPanel,
} from "./PDPFactsPanel.types";
import styles from "./PDPFactsPanel.module.css";

function cx(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

function Rule({ weight }: { weight: "thin" | "medium" | "thick" | "heavy" }) {
  return <div className={cx(styles.rule, styles[`rule-${weight}`])} aria-hidden="true" />;
}

function USNutrition(p: PDPUSNutritionPanel) {
  return (
    <>
      <h3 className={styles.title}>{p.title ?? "Nutrition Facts"}</h3>
      <Rule weight="thin" />
      <div className={styles.servings}>{p.servingsPerContainer}</div>
      <div className={cx(styles.row, styles.servingSize)}>
        <span>{p.servingSize.label ?? "Serving size"}</span>
        <span>{p.servingSize.value}</span>
      </div>
      <Rule weight="heavy" />
      <div className={styles.amountPerServing}>{p.amountPerServingLabel ?? "Amount per serving"}</div>
      <div className={cx(styles.row, styles.calories)}>
        <span>{p.calories.label ?? "Calories"}</span>
        <span>{p.calories.value}</span>
      </div>
      <Rule weight="thick" />
      <table className={styles.table}>
        <thead>
          <tr><th colSpan={2} className={styles.dvHeader}>{p.dailyValueLabel ?? "% Daily Value*"}</th></tr>
        </thead>
        <tbody>
          {p.nutrients.map((row, i) => (
            <tr key={i}>
              <th scope="row" className={styles[`indent-${row.indent ?? 0}`]}>
                {row.emphasize ? <strong>{row.label}</strong> : row.label}{row.amount ? <> {row.amount}</> : null}
              </th>
              <td className={styles.strong}>{row.dailyValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Rule weight="heavy" />
      <table className={styles.table}>
        <tbody>
          {p.micronutrients.map((row, i) => (
            <tr key={i}>
              <th scope="row">{row.label}{row.amount ? <> {row.amount}</> : null}</th>
              <td>{row.dailyValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {p.footnote ? <><Rule weight="thick" /><p className={styles.footnote}>{p.footnote}</p></> : null}
    </>
  );
}

function CNNutrition(p: PDPCNNutritionPanel) {
  const [item, amount, nrv] = p.columns ?? ["项目", "每100克（g）", "NRV%"];
  return (
    <>
      <h3 className={styles.title}>{p.title ?? "营养成分表"}</h3>
      {p.subtitle ? <div className={styles.subtitle}>{p.subtitle}</div> : null}
      <Rule weight="medium" />
      <table className={cx(styles.table, styles.threeColumns)}>
        <thead>
          <tr><th scope="col">{item}</th><th scope="col">{amount}</th><th scope="col">{nrv}</th></tr>
        </thead>
        <tbody>
          {p.rows.map((row, i) => (
            <tr key={i}><th scope="row">{row.label}</th><td>{row.amount}</td><td>{row.nrv}</td></tr>
          ))}
        </tbody>
      </table>
      {p.footnote ? <p className={cx(styles.footnote, styles.footnoteRuled)}>{p.footnote}</p> : null}
    </>
  );
}

function EUNutrition(p: PDPEUNutritionPanel) {
  return (
    <>
      <h3 className={styles.title}>{p.title ?? "Nutrition declaration"}</h3>
      {p.subtitle ? <div className={styles.subtitle}>{p.subtitle}</div> : null}
      <Rule weight="medium" />
      <table className={cx(styles.table, styles.noHeadRule)}>
        <thead>
          <tr><td aria-hidden="true" /><th scope="col" className={styles.strong}>{p.column ?? "Per 100g"}</th></tr>
        </thead>
        <tbody>
          {p.rows.map((row, i) => (
            <tr key={i}><th scope="row">{row.label}</th><td>{row.value}</td></tr>
          ))}
        </tbody>
      </table>
      {p.footnote ? <p className={styles.footnote}>{p.footnote}</p> : null}
    </>
  );
}

function USSupplement(p: PDPUSSupplementPanel) {
  const [amount, dv] = p.columns ?? ["Amount Per Serving", "% DV"];
  return (
    <>
      <h3 className={styles.title}>{p.title ?? "Supplement Facts"}</h3>
      <div className={styles.subtitle}>{p.servingSize}</div>
      <div className={styles.subtitle}>{p.servingsPerContainer}</div>
      <Rule weight="heavy" />
      <table className={cx(styles.table, styles.threeColumns)}>
        <thead>
          <tr><td aria-hidden="true" /><th scope="col" className={styles.strong}>{amount}</th><th scope="col" className={styles.strong}>{dv}</th></tr>
        </thead>
        <tbody>
          {p.rows.map((row, i) => (
            <tr key={i}><th scope="row">{row.label}</th><td>{row.amount}</td><td>{row.dailyValue}</td></tr>
          ))}
        </tbody>
      </table>
      <Rule weight="heavy" />
      {p.footnote ? <p className={styles.footnote}>{p.footnote}</p> : null}
    </>
  );
}

function USDrug(p: PDPUSDrugPanel) {
  return (
    <>
      <h3 className={styles.title}>{p.title ?? "Drug Facts"}</h3>
      <Rule weight="thin" />
      {p.sections.map((section, i) => (
        <div key={i}>
          <section className={styles.drugSection}>
            <h4 className={styles.drugTitle}>{section.title}</h4>
            {section.body.map((paragraph, j) => <p key={j} className={styles.drugBody}>{paragraph}</p>)}
          </section>
          {i < p.sections.length - 1 ? <Rule weight={section.thickRuleAfter ? "thick" : "thin"} /> : null}
        </div>
      ))}
    </>
  );
}

function CAEntry({ entry }: { entry: PDPCANutritionEntry }) {
  return (
    <div className={cx(styles.caEntry, entry.indent && styles.caIndent)}>
      <div className={styles.caLines}>
        {entry.lines.map((line, i) => (
          <div key={i}>
            {line.emphasize ? <strong>{line.label}</strong> : line.label}
            {line.amount ? <> {line.amount}</> : null}
          </div>
        ))}
      </div>
      {entry.dailyValue ? <strong className={styles.caValue}>{entry.dailyValue}</strong> : null}
    </div>
  );
}

function CANutrition(p: PDPCANutritionPanel) {
  const [en, fr] = p.title ?? ["Nutrition Facts", "Valeur nutritive"];
  const [dvEn, dvFr] = p.dailyValueLabel ?? ["% Daily Value*", "% valeur quotidienne*"];
  return (
    <>
      <h3 className={styles.caTitle}>{en}<br />{fr}</h3>
      <div className={styles.caServing}>{p.serving.map((line, i) => <div key={i}>{line}</div>)}</div>
      <Rule weight="medium" />
      <div className={styles.caCaloriesRow}>
        <div className={styles.caCalories}>
          <span><strong>{p.calories.label ?? "Calories"}</strong> {p.calories.value}</span>
          <div className={styles.caCaloriesRule} aria-hidden="true" />
        </div>
        <div className={styles.caDv}>{dvEn}<br />{dvFr}</div>
      </div>
      {p.nutrients.map((group, i) => (
        <div key={i} className={styles.caGroup}>
          {group.map((entry, j) => <CAEntry key={j} entry={entry} />)}
        </div>
      ))}
      <Rule weight="thick" />
      {p.micronutrients.map((entry, i) => (
        <div key={i} className={styles.caGroup}><CAEntry entry={entry} /></div>
      ))}
      <Rule weight="thick" />
      {p.footnote ? <div className={styles.caFootnote}>{p.footnote.map((line, i) => <div key={i}>{line}</div>)}</div> : null}
    </>
  );
}

function NutritionFallback(p: PDPNutritionFallbackPanel) {
  const [nutrient, amount, reference] = p.columns ?? ["Nutrient", "Amount", "Reference %"];
  return (
    <table className={styles.fallback}>
      <caption className={styles.fallbackCaption}>{p.serving}</caption>
      <thead>
        <tr><th scope="col">{nutrient}</th><th scope="col">{amount}</th><th scope="col">{reference}</th></tr>
      </thead>
      <tbody>
        {p.rows.map((row, i) => (
          <tr key={i}><th scope="row">{row.label}</th><td>{row.amount}</td><td>{row.reference}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

/** PDP standardized facts panel, shared by PC and Mobile. */
export function PDPFactsPanel(props: PDPFactsPanelProps) {
  const { className, ...rest } = props;
  const { variant } = props;
  // Strip data fields from the DOM props.
  const dom: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (/^(aria-|data-)/.test(key) || key === "id" || key === "style" || key === "role") dom[key] = value;
  }
  return (
    <section className={cx(styles.panel, variant === "nutrition-fallback" && styles.panelFlush, className)} data-facts-variant={variant} {...dom}>
      {variant === "us-nutrition" ? <USNutrition {...props} />
        : variant === "cn-nutrition" ? <CNNutrition {...props} />
          : variant === "eu-nutrition" ? <EUNutrition {...props} />
            : variant === "us-supplement" ? <USSupplement {...props} />
              : variant === "us-drug" ? <USDrug {...props} />
                : variant === "ca-nutrition" ? <CANutrition {...props} />
                  : <NutritionFallback {...props} />}
    </section>
  );
}
