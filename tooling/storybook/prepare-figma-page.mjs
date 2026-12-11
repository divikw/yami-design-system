// Runs inside use_figma, scoped to the newly captured page.
export async function prepareFigmaPage(figma, frameId, source) {
  const root = await figma.getNodeByIdAsync(frameId);
  if (root?.type !== "FRAME") throw new Error("Expected the new page frame.");
  const nodes = root.findAllWithCriteria({ types: ["FRAME", "TEXT"] });
  const texts = nodes.filter((node) => node.type === "TEXT" && node.characters.length);
  const touched = new Set();
  const collections = new Map();
  async function discover(ids) {
    for (const id of ids) {
      if (collections.has(id)) continue;
      const collection = await figma.variables.getVariableCollectionByIdAsync(id);
      const mode = collection?.modes.find((m) => m.name.toLowerCase() === source.variableMode);
      if (mode && /^(typography|layout)$/i.test(collection.name)) collections.set(id, { collection, mode });
    }
  }
  await discover(new Set([root, ...nodes].flatMap((n) => Object.keys(n.explicitVariableModes))));
  // Some fresh captures contain only literal CSS values. Resolve the device
  // collections used in this destination without introducing new variables.
  if (!collections.size) {
    const local = await figma.variables.getLocalVariableCollectionsAsync();
    await discover(local.map((c) => c.id));
    const references = root.parent.children.filter((n) => n.id !== root.id && n.type === "FRAME" && /\bH5\b/i.test(n.name));
    for (const ref of references.reverse()) {
      await discover(Object.keys(ref.resolvedVariableModes));
      if (collections.size) break;
    }
  }
  const fonts = new Map();
  for (const text of texts) {
    for (const font of text.getRangeAllFontNames(0, text.characters.length)) fonts.set(JSON.stringify(font), font);
  }
  await Promise.all([...fonts.values()].map((font) => figma.loadFontAsync(font)));
  const metrics = texts.map((text) => text.getStyledTextSegments(["fontName", "fontSize", "lineHeight", "letterSpacing"]));
  let overridesCleared = 0;
  for (const [id, binding] of collections) {
    root.setExplicitVariableModeForCollection(binding.collection, binding.mode.modeId);
    touched.add(root.id);
    for (const node of nodes) {
      if (!node.explicitVariableModes[id]) continue;
      node.clearExplicitVariableModeForCollection(binding.collection);
      touched.add(node.id);
      overridesCleared++;
    }
  }
  // A capture may report the correct font yet retain fallback glyph metrics.
  // Use a reversible text edit to force shaping without replacing styled ranges.
  for (const [index, text] of texts.entries()) {
    for (const run of metrics[index]) {
      const { start, end } = run;
      if (text.getRangeFontSize(start, end) !== run.fontSize) {
        text.setRangeBoundVariable(start, end, "fontSize", null);
        text.setRangeFontSize(start, end, run.fontSize);
      }
      if (JSON.stringify(text.getRangeLineHeight(start, end)) !== JSON.stringify(run.lineHeight)) {
        text.setRangeBoundVariable(start, end, "lineHeight", null);
        text.setRangeLineHeight(start, end, run.lineHeight);
      }
      if (JSON.stringify(text.getRangeLetterSpacing(start, end)) !== JSON.stringify(run.letterSpacing)) {
        text.setRangeBoundVariable(start, end, "letterSpacing", null);
        text.setRangeLetterSpacing(start, end, run.letterSpacing);
      }
      if (JSON.stringify(text.getRangeFontName(start, end)) !== JSON.stringify(run.fontName)) {
        text.setRangeFontName(start, end, run.fontName);
      }
    }
    const end = text.characters.length;
    text.insertCharacters(end, " ", "BEFORE");
    text.deleteCharacters(end, end + 1);
    touched.add(text.id);
  }

  const cartGroups = new Map(source.cartGroups);
  const shortcuts = new Set(source.shortcuts);
  const intrinsic = new Map(source.intrinsic);
  const titles = new Map(source.titles);
  const headings = new Set(source.headings);
  function fill(node) {
    if (node.layoutSizingHorizontal === "FILL") return;
    node.layoutSizingHorizontal = "FILL";
    touched.add(node.id);
  }
  // Restore stretched ancestors only where the captured bounds actually fill
  // the parent. Horizontal rails and intentional fixed-width cards stop here.
  function fillChain(start) {
    for (let node = start; node && node !== root; node = node.parent) {
      const p = node.parent;
      if (p.type !== "FRAME") break;
      const singleColumn = p.layoutMode === "GRID" && p.gridColumnCount === 1;
      if ((!singleColumn && !["VERTICAL", "HORIZONTAL"].includes(p.layoutMode)) ||
          node.layoutPositioning === "ABSOLUTE" || p.layoutSizingHorizontal === "HUG" ||
          Math.abs(node.width - (p.width - p.paddingLeft - p.paddingRight)) > 1) break;
      if (singleColumn && p.gridColumnSizes[0].type === "FIXED") {
        if (Math.abs(p.gridColumnSizes[0].value - node.width) > 1) break;
        p.gridColumnSizes = [{ type: "FLEX", value: 1 }];
        touched.add(p.id);
      }
      fill(node);
    }
  }
  // The mobile cart uses a subgrid to share thumbnail, description and
  // quantity columns. Capture flattens the middle group into a plain frame.
  for (const text of texts) {
    const gap = cartGroups.get(text.characters);
    if (source.variableMode !== "mobile" || !Number.isFinite(gap)) continue;
    let item = text.parent;
    while (item !== root && item.name !== "List Item") item = item.parent;
    if (item.layoutMode !== "GRID" || item.gridColumnCount !== 4) continue;
    const group = item.children.find((n) => n.type === "FRAME" && n.children.length === 2 &&
      n.children[1].type === "FRAME" && n.children[1].layoutMode === "GRID" && n.children[1].gridColumnCount === 2);
    if (!group) continue;
    const [image, details] = group.children;
    item.gridColumnSizes = item.gridColumnSizes.map((s, i) => i === 2 ? { type: "FLEX", value: 1 } : s);
    details.gridColumnSizes = [{ type: "FLEX", value: 1 }, details.gridColumnSizes[1]];
    group.layoutMode = "HORIZONTAL";
    group.itemSpacing = gap;
    group.primaryAxisAlignItems = group.counterAxisAlignItems = "MIN";
    group.layoutSizingVertical = details.layoutSizingVertical = "HUG";
    image.layoutSizingHorizontal = "FIXED";
    fill(group);
    fill(details);
    fillChain(item);
    touched.add(item.id);
    touched.add(group.id);
    touched.add(details.id);
  }
  for (const text of texts) {
    const box = text.parent;
    if (box.type !== "FRAME") continue;
    if (titles.has(text.characters) && box.children.length === 1 && box.layoutMode === "VERTICAL") {
      text.textAutoResize = "HEIGHT";
      fill(text);
      const lines = titles.get(text.characters);
      if (lines > 0) {
        text.textTruncation = "ENDING";
        text.maxLines = lines;
      }
      fillChain(box);
      continue;
    }
    if (headings.has(text.characters) && box.name.startsWith("Heading")) {
      fillChain(box.parent.layoutMode === "HORIZONTAL" ? box.parent : box);
    }
    const link = box.parent;
    if (shortcuts.has(text.characters) && box.children.length === 1 && link?.name === "Link") {
      const maxWidth = link.width - link.paddingLeft - link.paddingRight;
      text.textAutoResize = "WIDTH_AND_HEIGHT";
      text.maxWidth = maxWidth;
      text.textTruncation = "ENDING";
      text.maxLines = 2;
      box.layoutSizingHorizontal = "HUG";
      box.maxWidth = maxWidth;
      box.layoutSizingVertical = "HUG";
      box.counterAxisAlignItems = "CENTER";
      touched.add(box.id);
      continue;
    }
    if (box.children.length === 1 && box.layoutMode === "VERTICAL" &&
        text.textAutoResize === "WIDTH_AND_HEIGHT" &&
        intrinsic.get(text.characters)?.some((w) => Math.abs(w - box.width) <= 1)) {
      box.layoutSizingHorizontal = "HUG";
      touched.add(box.id);
    }
    if (text.characters === source.loadMore && link?.name === "Button") {
      box.layoutSizingHorizontal = "HUG";
      touched.add(box.id);
      fillChain(link);
      link.maxWidth = source.loadMoreMaxWidth;
    }
  }
  for (const node of nodes) {
    if (node.type === "FRAME" && (node.name === "Section" || node.name.startsWith("Navigation - "))) fillChain(node);
  }
  // The product waterfall uses equal fractional columns in the web source.
  for (const grid of nodes.filter((n) => n.type === "FRAME" && n.layoutMode === "GRID")) {
    const isProductGrid = grid.gridColumnCount === source.productColumns && grid.children.some((n) => n.name === "Article");
    const isTabBar = grid.name.startsWith("Navigation - ") && grid.gridColumnCount === grid.children.length &&
      grid.children.every((n) => n.name.startsWith("Link"));
    if (!isProductGrid && !isTabBar) continue;
    grid.gridColumnSizes = grid.gridColumnSizes.map(() => ({ type: "FLEX", value: 1 }));
    fillChain(grid);
    touched.add(grid.id);
  }
  const appliedCollections = [...collections.values()].map(({ collection }) => collection.name);
  return { variableMode: source.variableMode, appliedCollections, mobileCollections: source.variableMode === "mobile" ? appliedCollections : [], overridesCleared, reflowed: texts.length, mutatedNodeIds: [...touched] };
}
