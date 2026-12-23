// Both snapshots supply their own inventory and vocabulary. Never fill a
// missing entry from a different checkout or a composition dependency.
const normalize = text => text.trim().toLowerCase().replace(/\s+/g, " ");
const words = name => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

function contains(text, term) {
  if (!/^[\x20-\x7e]+$/.test(term)) return text.includes(term);
  return new RegExp(`(?<![a-z0-9])${RegExp.escape(term)}(?![a-z0-9])`).test(text);
}

export function searchComponents(components, query, limit = 3) {
  const text = normalize(query);
  const hits = [];
  for (const { aliases = [], ...item } of components) {
    const terms = [item.name, words(item.name), ...aliases, ...(item.runtime ?? item.exports ?? [])];
    const matched = terms.map(normalize).filter(term => term && contains(text, term))
      .sort((a, b) => b.length - a.length)[0];
    if (matched) hits.push({ ...item, matched });
  }
  hits.sort((a, b) => Number(normalize(b.name) === text) - Number(normalize(a.name) === text)
    || b.matched.length - a.matched.length);
  return {
    component: hits.slice(0, limit),
    ...(hits.length ? {} : { suggestion: "按组件名、公开符号或更短的业务词查询，并核对目标版本。" }),
  };
}
