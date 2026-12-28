import { createRoot } from "react-dom/client";
import { prototypeProjects, designIssues } from "./design/projects";

if (designIssues.length || prototypeProjects.length !== 1) {
  throw new Error(designIssues.join("\n") || "Expected one Canvas project with visible variants");
}
const [project] = prototypeProjects;
document.title = project.name;
const host = document.querySelector("#preview");
const root = createRoot(host);
// Verification must cover every page even when no switcher is rendered.
host.dataset.targets = JSON.stringify(project.variants.flatMap(v => project.pages.map(page => ({
  query: new URLSearchParams({
    variant: v.id, path: page.value, locale: v.fixedLocale ?? "en", theme: "light", project: project.id,
  }).toString(),
  mobile: Boolean(v.fixedPreviewMode || v.maxPreviewWidth <= 1023),
}))));

function navigate(hash) {
  if (window.self === window.top) location.hash = hash;
  else render(hash);
}

function render(hash = location.hash) {
  const params = new URLSearchParams(hash.slice(1));
  const current = project.variants.find(v => v.id === params.get("variant")) ?? project.variants[0];
  const locale = current.fixedLocale ?? (params.get("locale") === "zh" ? "zh" : "en");
  const theme = params.get("theme") === "dark" ? "dark" : "light";
  const path = params.get("path") ?? project.pages[0].value;
  const link = (variant, path, language = locale) => "#" + new URLSearchParams({ variant, path, locale: language, theme });
  const hrefFor = path => link(current.id, path);
  const { Preview } = current;
  document.documentElement.lang = locale === "zh" ? "zh-CN" : locale;
  document.documentElement.classList.toggle("dark", theme === "dark");
  // Reset the scroll container on navigation without remounting the story and losing its cart.
  const screen = host.querySelector("#screen");
  if (screen && screen.dataset.path !== path) screen.scrollTop = 0;
  root.render(<>
    <div id="preview-frame" key={current.id} style={{ maxWidth: current.maxPreviewWidth }}>
      <div id="screen" data-path={path}>
        <Preview path={path} locale={locale} theme={theme} hrefFor={hrefFor} />
      </div>
    </div>
    {project.variants.length > 1 && <>
      <button id="preview-switch" type="button" popoverTarget="yami-preview-variants"
        aria-label="切换设计方案" title="切换设计方案">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
          <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>
        </svg>
      </button>
      <nav id="yami-preview-variants" popover="auto" aria-label="设计方案">
        <strong>{project.name}</strong>
        {project.variants.map(v => <a key={v.id} href={link(v.id, path, v.fixedLocale)}
          onClick={e => e.currentTarget.parentElement.hidePopover()}
          aria-current={current.id === v.id ? "page" : undefined}>{v.name}</a>)}
        {project.pages.length > 1 && <select aria-label="页面" value={path}
          onChange={e => {
            e.currentTarget.parentElement.hidePopover();
            navigate(hrefFor(e.target.value));
          }}>
          {project.pages.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>}
      </nav>
    </>}
  </>);
}
window.addEventListener("hashchange", () => render());
render();

// Embedded viewers may disable native form navigation. Simulate only the local
// event that React handles. Never send the prototype's form data anywhere.
if (window.self !== window.top) {
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#variant="]');
    if (link && !event.defaultPrevented) {
      event.preventDefault();
      navigate(link.getAttribute("href"));
      return;
    }
    const button = event.target.closest("button, input");
    const form = button?.form;
    if (event.defaultPrevented || !form || button.type !== "submit") return;
    event.preventDefault();
    if (form.noValidate || button.formNoValidate || form.reportValidity()) {
      form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true, submitter: button }));
    }
  });
}
