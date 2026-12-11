// Serialized by export:figma and executed inside the official Figma plugin API.
export async function fitProductPrices(figma, frameId, priceRows) {
  const frame = await figma.getNodeByIdAsync(frameId);
  if (frame?.type !== "FRAME") throw new Error("Pass the newly captured homepage frame ID.");
  const signatures = new Set(priceRows.map((prices) => JSON.stringify(prices)));
  const matched = new Set();
  const wrappers = [];
  for (const row of frame.findAllWithCriteria({ types: ["FRAME"] })) {
    if (row.layoutMode !== "HORIZONTAL" || !row.children.length) continue;
    const amounts = [];
    const rowWrappers = [];
    for (const child of row.children) {
      const wrapped = child.type === "FRAME" && child.layoutMode !== "NONE" && child.children.length === 1;
      const text = wrapped ? child.children[0] : child;
      if (text.type !== "TEXT" || text.textAutoResize !== "WIDTH_AND_HEIGHT") break;
      amounts.push(text.characters);
      if (wrapped) rowWrappers.push(child);
    }
    const signature = JSON.stringify(amounts);
    if (amounts.length !== row.children.length || !signatures.has(signature)) continue;
    matched.add(signature);
    wrappers.push(...rowWrappers);
  }
  if (!signatures.size || matched.size !== signatures.size) {
    throw new Error("Imported price rows differ from the preview. Inspect the capture before editing.");
  }
  const mutatedNodeIds = [];
  for (const wrapper of wrappers) {
    if (wrapper.layoutSizingHorizontal === "HUG") continue;
    wrapper.layoutSizingHorizontal = "HUG";
    mutatedNodeIds.push(wrapper.id);
  }
  return { matchedPricePairs: matched.size, wrapperCount: wrappers.length, mutatedNodeIds };
}
