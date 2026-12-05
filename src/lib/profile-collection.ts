import type { Item } from "./format";

export function totalInventoryRap(owned: readonly { item_id: string }[], items: readonly Pick<Item, "id" | "rap">[]) {
  const rapById = new Map(items.map(item => [item.id, item.rap]));
  return owned.reduce((sum, copy) => sum + (rapById.get(copy.item_id) ?? 0), 0);
}

export function visibleWornItems(items: readonly Item[], equipped: readonly string[], ownedIds?: readonly string[]) {
  const byId = new Map(items.map(item => [item.id, item]));
  const owned = ownedIds ? new Set(ownedIds) : null;
  return [...new Set(equipped)].flatMap(id => {
    const item = byId.get(id);
    return item && (!owned || owned.has(id)) ? [item] : [];
  });
}