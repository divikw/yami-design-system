import { createRoot } from "react-dom/client";
import { prototypeProjects, designIssues } from "./design/projects";

if (designIssues.length || prototypeProjects.length !== 1) {
  throw new Error(designIssues.join("\n") || "Expected one Canvas project with visible variants");
}
const [project] = prototypeProjects;
document.title = project.name;
const root = createRoot(document.querySelector("#preview"));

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
  root.render(<>
    <nav id="variants" aria-label="设计方案" data-project={project.id}>
      <strong>{project.name}</strong>
      {project.variants.map(v => <a key={v.id} href={link(v.id, project.pages[0].value, v.fixedLocale)}
        data-mobile={Boolean(v.fixedPreviewMode || v.maxPreviewWidth <= 1023)}
        aria-current={current.id === v.id ? "page" : undefined}>{v.name}</a>)}
      {project.pages.length > 1 && <select aria-label="页面" value={path}
        onChange={e => { navigate(hrefFor(e.target.value)); }}>
        {project.pages.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select>}
    </nav>
    <div id="screen" key={current.id} style={{ maxWidth: current.maxPreviewWidth }}>
      <Preview path={path} locale={locale} theme={theme} hrefFor={hrefFor} />
    </div>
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
