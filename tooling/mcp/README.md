# YAMI design references for Multica

Use the two read-only servers for different decisions.

| Server | Scope | Check before implementation |
| --- | --- | --- |
| `yami-design-source` | Committed repository Catalog, component metadata, usage, examples, tokens and product copy | Compare `sourceCommit` with the task checkout. Check maturity and public exports. |
| `yami-design-system` | Frozen knowledge paired with an installed candidate package | Compare the package version and use only the imports listed by `list_components`. |

The source server uses Node 24, Git, and the workspace dependencies. From the repository root run
`node tooling/mcp/source.mjs /absolute/path/to/yami-design-system refs/heads/main`
as a stdio server. In Multica, set the absolute Node executable as the command. Pass the absolute script path, checkout path and Git ref as separate arguments. Assign the entry to Product Designer. A runtime using a copy of the script needs the same MCP server and Zod dependencies as the workspace.

Each new process pins one local commit. It never fetches, follows later branch changes during the session or reads uncommitted design documents. Update the local branch and start a new session to refresh content. Redeploy the script itself only when its implementation changes. Removing the source assignment leaves candidate access intact.

1. Call `list_source_components`. The `packageEntry` flag reflects the distribution policy at that commit. Confirm the actual installed version separately.
2. Use `read_source_component` with `component` and `part` (`contract`, `usage`, `examples`). Examples use repository-relative imports.
3. Use `read_source_guide` with `guide` (`skill`, `design`, `compact`, `tokens`, `product-copy`). The server returns its current delivery guidance in `serverTypography` alongside the original document text from `sourceCommit`. For either reader pass `nextLine` back as `startLine` until it is null.

## Prototype verification

Run `pnpm check:prototype-design` from the task checkout. The command scans TypeScript, TSX and CSS under `packages/prototypes/design/`, including nested folders. For named object stories it checks each variant together with shared code. Errors fail the command. Review warnings and check dynamic props, conditional states and components across files in the rendered page. Run `pnpm check:button-usage` for the wider repository and `pnpm validate` for full verification.

For checkouts predating the command, run `node /absolute/path/to/tooling/prototypes/check-design.mjs` from the task root using a trusted installation with dependencies. This uses the installation’s validators and tokens. Verify that they match the task revision. Test every requested variant in Canvas at the target widths. Check Figma results separately for actual instance links, variable bindings, editable text and reflow.

### Product Designer handoff

Use Node 24 and the pinned pnpm version from package.json. Run `pnpm setup:prototype` once from a trusted checkout. This reuses the pnpm store, installs the headless Chromium shell and runs the environment checks. Later runs can use `pnpm doctor:prototype`. Linux hosts need the Playwright system libraries. The check queries the local read-only source MCP pinned to the current commit and writes component maturity, usages, page fixtures and asset paths to `dist/preview/index.json`. A local catalog fallback reports its reason. Confirm actual host exports when consuming an installed package.

Query Modern Web Guidance for the UI pattern before implementation, in a temporary directory to keep pnpx changes out of the task checkout. For example, run `pnpx modern-web-guidance@1.0.5 search "load responsive images" --skill-version 2026_12_03-43a3eefc` and `pnpx modern-web-guidance@1.0.5 retrieve optimize-image-priority`. Prefer GT Walsheim for Latin and numerals. Use the existing native Chinese stack. Keep ProductCard brand and brandHref paired. Use a literal `new URL("./assets/item.webp", import.meta.url).href` for assets shared by Canvas and the offline bundle.

For an interactive `example.stories.tsx`, add a reviewed Playwright module at `example.qa.mjs` in the same folder. The module runs as Node code with local privileges. Only run trusted tests. The function runs once per host, registered page, variant and width. The selectors below illustrate a filter. Replace them and the expected state with the actual user flow.

```js
export const outcomes = ["filter", "add"];
export default async function exercise({ root, expect, outcome, checkContent }) {
  const tab = root.getByRole("tab", { name: "Snacks" });
  const items = root.getByRole("tabpanel").getByRole("article");
  await outcome("filter", () => tab.click(), items, "toHaveCount", 3);
  await expect(root.getByRole("tabpanel")).toContainText("Cookies");
  await checkContent();
  const add = items.first().getByRole("button", { name: "Add" });
  await outcome("add", () => add.click(), root.locator("#cart-count"), "toHaveText", "1");
}
```

Declare a unique outcome for each business transition in the brief. Execute each once for every target. A named outcome requires a trusted action in the prototype or its accessible portal and an observable result that was absent before the action. Use `toHaveCount` with a nonnegative integer or `toHaveText`, `toContainText`, or `toHaveValue` with a nonempty string. Use additional `expect` assertions for unchanged states such as disabled buttons. Keep QA self-contained or use static local JS or JSON imports in the design folder. Only run reviewed QA code.

Use the supplied `page` for dialogs or other portal content. Scope ordinary controls to `root`. Assert actual values after keyboard actions, limits, resets, undo and error recovery. Call `checkContent()` after dynamic changes. Never trigger real orders. The module is included in the ZIP. Keep secrets out of tests.

Replace the example Story and ID with the actual design-relative path and task. Run each command separately. Stop on a nonzero exit. Never pipe the command through tail.

```sh
pnpm preview:prototype example.stories.tsx UX-26
pnpm preview:prototype example.stories.tsx UX-26 --verify
pnpm preview:prototype example.stories.tsx UX-26 --verify --local
```

The first command stages a candidate using the task checkout and needs the Next dev lock. It checks Canvas type coverage, ESLint and YAMI rules. It tests each target in isolated Canvas and offline Chromium contexts at 390/360 for fixed mobile modes or widths capped at 1023, and 1440×900, 1280×900, 1366×768 and 1024×768 otherwise. The default locale and light theme are used. Check any other requested sizes, themes or languages separately. Compare sampled heading, body and product price fonts. Review the rendered page below the fold as well.

Inspect `dist/preview/<issue>/report.json`. Confirm the current run ID, commit, component statuses, warnings, interaction module, checks and screenshots referenced in the report. Other files may come from older runs. Fix defects and rerun the first command. Schema 4 requires both hosts at every planned width, matching named results and fonts, and one screenshot per host and width. Rebuild older reports with a migrated QA module. Keep `report.sha256` alongside the report for accidental edit detection. This checksum does not authenticate the author. The verify command resolves the build graph again without running the QA module. It checks the HTML, ZIP, screenshots, workspace modules, shared assets, config, lockfile and validation tools. The source ZIP still requires the matching checkout. Compare the declared outcomes against the original brief to identify missing scenarios. A failed run invalidates previous delivery even if files remain. Verify immediately before an authorized attachment upload. The optional --post and --deploy flags require separate authorization and an existing verified run. The topic-page page-review skill requires its own bound topic QA artifacts.

The local flag publishes verified files to the current user's loopback service. The Mac uses a launchd job for the current login session. Other hosts should run `pnpm serve:prototypes` in a separate long-lived session first. The stable path is `http://127.0.0.1:4818/UX-26/`. The command prints the immutable run path. Append source.zip to either for the corresponding sources. This address works only on the host. For a Mac service update or shutdown, stop the job with `launchctl remove net.yami.prototype-preview` when no reviews need it. The next local publication restarts it. The archive lives under `~/.local/share/multica/yami-previews` and persists until explicitly removed.

### Visual and accessibility review

The offline bundle encodes SVG imports used by JavaScript as base64 so quotes in the SVG cannot invalidate inline CSS masks. If fewer inline image masks render offline than in Canvas during initial capture, verification fails even for a single small icon. Inspect icons that appear only after an interaction separately.

The HTML opens directly on the prototype. A single variant has no review controls. For multiple variants, the lower-left button above the bottom action area opens a floating switcher. Escape dismisses it. Use product links for navigation between pages. Verification reads all variant and page combinations from the preview metadata and checks that the offline screen fills the viewport height with the switcher closed.

For each target, compare the common visible area of the two screenshots excluding the Canvas toolbar. The visual summary counts pixels with an RGB channel difference above 32. Review drift above 2% or any width mismatch. These are review heuristics. Inspect below the fold and check transient states separately. Verify the actual rendered Latin fonts in the heading, body and price samples.

The prototype container gets an axe scan before and after the interaction sequence. Serious and critical violations block delivery. Inspect each host’s accessibility warnings and manual checks. Record untested assistive technologies. Verify keyboard use, focus and temporary dialogs separately.

### Team attachment readback

After an authorized Multica issue reply, use the exact comment UUID. Include the QA run UUID in the comment and preserve the generated HTML and source ZIP filenames.

```sh
MULTICA_WORKSPACE_ID="$WORKSPACE_UUID" pnpm preview:prototype example.stories.tsx UX-26 --verify --team "$COMMENT_UUID"
```

This read-only operation verifies the local run, matches the workspace, issue and comment, and downloads both files to compare SHA-256 digests before returning authenticated Multica links. The optional authorized `--post` includes readback. If it fails after posting, retry the read-only check on the existing comment. Recipients need workspace access and can open the downloaded HTML offline. Test other accounts separately.

### Product selection and page composition

For a shopping task, agree on the intended decision, catalog source and first-screen promise before choosing a layout. Mark fixture prices and availability as simulated. Confirm that each image matches its product and keep the same items and prices when comparing directions. Put `data-pick-id` and `data-pick-category` on the existing wrapper of each ProductCard using catalog fields. Do not change the shared component. Avoid identity based on position or variant.

For each host and width, `shopping` describes rendered ProductCards before interaction. Hidden panels are excluded. Product identity falls back to the linked title or image alt text when the ID is absent. Missing category data is left unknown. The first row includes cards starting within two CSS pixels of the top card. Check the category mix, repeated items, competing headings, and price alignment. Price top edges more than 8px apart prompt review. `ready` counts cards with both the price and enabled add button fully inside the viewport and hit-testable at their centers. Use `data-pick-add` on a separate add button inside the same `data-pick-id` wrapper. Label matching is a fallback for standard cart and tray actions. Mark each whole-set button with `data-bundle-add`. For existing sets, the checker also recognizes Add set, Add all and Add quantity labels inside a `data-set-id` or `bundle-*` test ID container. The `bundles` counts describe enabled set actions separately. A null ready value means no single-item add action was recognized. A null bundles value means no enabled set action was recognized. Zero means none were usable above the fold. A null summary means neither visible ProductCards nor enabled bundle actions were identified.

For a general occasion check whether one flavor, brand or preparation method dominates even across different categories. Match roles, pack counts and preparation to the stated group size. Verify a complete affordable selection and a meaningful alternative against the local images. Disclose missing coverage. For each direction, describe the first decision, the resulting basket and how the user changes it. Compare those paths manually. For custom layouts inside a YAMI Card, apply grid and gap to a wrapper around your content. The Card root has a single content child. Check the rendered spacing and action alignment with the longest set.

For persistent budget and undo controls, exercise the longest affordable list of different items in the companion QA. Scroll the actual product area to the end before using `await expect(control).toBeInViewport({ ratio: 1 })` for each control. Check the center for overlays before clicking, since clicks can scroll hidden controls into view. Assert the exact balance and restored items after Undo. Repeat with a partly filled set and an over-budget attempt when applicable.

`directions` compares initial item and displayed price lists at matching widths and query parameters except variant, retaining duplicate counts. An unknown identity or price leaves the affected comparison null. Similarity is a review prompt based on first-row size, main section heading count and tab count. Verify the actual shopper task and differences in interactions manually. Check other filters, sold-out states, keyboard paths and any cart changes independently. Resolve unintended inconsistencies before sharing. Intentionally focused assortments need a rationale, not forced category diversity.
