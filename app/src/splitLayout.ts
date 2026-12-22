// Binary split tree for mixed-direction editor layouts.
//
// The flat `panes` array keeps owning tab/file state; this tree only decides
// how panes are nested on screen. Each split node carries its own direction,
// so one split can go right while another goes down.
export type SplitDir = "vertical" | "horizontal";
/** User-facing side for "open in split" actions. */
export type SplitSide = "left" | "right" | "bottom";

/** Map a side to the tree insert spec (direction + whether it lands before). */
export function splitSpecForSide(side: SplitSide): { dir: SplitDir; before: boolean } {
  if (side === "left") return { dir: "vertical", before: true };
  if (side === "right") return { dir: "vertical", before: false };
  return { dir: "horizontal", before: false };
}

export type SplitNode =
  | { kind: "split"; dir: SplitDir; first: SplitNode; second: SplitNode }
  | { kind: "pane"; pane: string };

export function leaf(pane: string): SplitNode {
  return { kind: "pane", pane };
}

/** Pane ids in left-to-right / top-to-bottom order. */
export function collectPanes(n: SplitNode | null): string[] {
  if (!n) return [];
  if (n.kind === "pane") return [n.pane];
  return [...collectPanes(n.first), ...collectPanes(n.second)];
}

export function containsPane(n: SplitNode | null, id: string): boolean {
  if (!n) return false;
  if (n.kind === "pane") return n.pane === id;
  return containsPane(n.first, id) || containsPane(n.second, id);
}

/**
 * Insert `newPane` next to `anchor` in direction `dir`.
 * The anchor keeps its position (left/top) and the new pane lands
 * right/bottom — unless `before` is set, which lands the new pane
 * left/top of the anchor (used by "Split left").
 */
export function insertSplit(
  tree: SplitNode | null,
  anchor: string,
  newPane: string,
  dir: SplitDir,
  before = false,
): SplitNode {
  if (newPane === anchor) return tree ?? leaf(anchor);
  if (!tree) return before
    ? { kind: "split", dir, first: leaf(newPane), second: leaf(anchor) }
    : { kind: "split", dir, first: leaf(anchor), second: leaf(newPane) };
  if (tree.kind === "pane") {
    if (tree.pane === anchor) {
      return before
        ? { kind: "split", dir, first: leaf(newPane), second: leaf(anchor) }
        : { kind: "split", dir, first: leaf(anchor), second: leaf(newPane) };
    }
    return tree;
  }
  const first = insertSplit(tree.first, anchor, newPane, dir, before);
  if (first !== tree.first) return { ...tree, first };
  const second = insertSplit(tree.second, anchor, newPane, dir, before);
  if (second !== tree.second) return { ...tree, second };
  return tree;
}

/**
 * Remove `id` from the tree, collapsing splits that end up with one child.
 * Returns null when the last pane is removed.
 */
export function removeSplit(tree: SplitNode | null, id: string): SplitNode | null {
  if (!tree) return null;
  if (tree.kind === "pane") return tree.pane === id ? null : tree;
  const first = removeSplit(tree.first, id);
  const second = removeSplit(tree.second, id);
  if (!first) return second;
  if (!second) return first;
  if (first === tree.first && second === tree.second) return tree;
  return { ...tree, first, second };
}

/**
 * Reconcile a persisted tree with the panes that actually exist:
 * drop leaves for unknown panes, then attach missing panes to the right
 * of the last visible leaf (reusing the root direction) so no open tab
 * is ever stranded off-screen.
 */
export function normalizeTree(tree: SplitNode | null, paneIds: string[]): SplitNode | null {
  const known = new Set(paneIds);
  let out = tree;
  for (const ghost of collectPanes(tree).filter((id) => !known.has(id))) {
    out = removeSplit(out, ghost);
  }
  const shown = new Set(collectPanes(out));
  const missing = paneIds.filter((id) => !shown.has(id));
  if (!missing.length) return out;
  if (!out) {
    // Rebuild a flat strip; direction decided by the caller via rootDir.
    let acc: SplitNode = leaf(missing[0]);
    for (const id of missing.slice(1)) {
      acc = { kind: "split", dir: "vertical", first: acc, second: leaf(id) };
    }
    return acc;
  }
  const rootDir = out.kind === "split" ? out.dir : "vertical";
  const leaves = collectPanes(out);
  // Append each missing pane next to the previously placed one so multi-pane
  // restores keep their order (anchoring every insert at the same leaf would
  // nest them inside-out and reverse the tail).
  let anchor = leaves[leaves.length - 1];
  for (const id of missing) {
    out = insertSplit(out, anchor === id ? leaves[0] : anchor, id, rootDir);
    anchor = id;
  }
  return out;
}

/** Flat legacy layout (single global direction) → equivalent tree. */
export function treeFromFlat(paneIds: string[], dir: SplitDir): SplitNode | null {
  if (!paneIds.length) return null;
  let acc: SplitNode = leaf(paneIds[0]);
  for (const id of paneIds.slice(1)) {
    acc = { kind: "split", dir, first: acc, second: leaf(id) };
  }
  return acc;
}

/** Validate an unknown persisted value; returns a clean tree or null. */
export function sanitizeTree(v: unknown, paneIds: string[]): SplitNode | null {
  const known = new Set(paneIds);
  const clean = (n: unknown, depth: number): SplitNode | null => {
    if (!n || typeof n !== "object" || depth > 24) return null;
    const o = n as Record<string, unknown>;
    if ((o as { kind?: unknown }).kind === "pane") {
      return typeof o.pane === "string" && o.pane && known.has(o.pane) ? leaf(o.pane) : null;
    }
    if ((o as { kind?: unknown }).kind === "split") {
      const dir = (o as { dir?: unknown }).dir;
      if (dir !== "vertical" && dir !== "horizontal") return null;
      const first = clean((o as { first?: unknown }).first, depth + 1);
      const second = clean((o as { second?: unknown }).second, depth + 1);
      if (!first) return second;
      if (!second) return first;
      return { kind: "split", dir, first, second };
    }
    return null;
  };
  return normalizeTree(clean(v, 0), paneIds);
}
