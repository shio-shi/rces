import { test } from "node:test";
import assert from "node:assert/strict";
import { totalInventoryRap, visibleWornItems } from "./profile-collection";
import type { Item } from "./format";

test("Total RAP includes every owned copy", () => {
  assert.equal(totalInventoryRap([{ item_id: "hat" }, { item_id: "hat" }, { item_id: "face" }], [{ id: "hat", rap: 150 }, { id: "face", rap: 25 }]), 325);
  assert.equal(totalInventoryRap([], []), 0);
});
test("Currently Wearing shows equipped items only and removes unowned items when ownership is visible", () => {
  const items = [{ id: "hat" }, { id: "face" }, { id: "shirt" }] as Item[];
  assert.deepEqual(visibleWornItems(items, ["hat", "hat", "face"], ["hat", "shirt"]).map(item => item.id), ["hat"]);
  assert.deepEqual(visibleWornItems(items, ["face"]).map(item => item.id), ["face"]);
});