import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCESSORY_CATEGORIES, BODY_CATEGORIES, CLOTHES_CATEGORIES, readWearHistory, recordWear, sortByRecentWear } from "./avatar-recents";

test("Recent sorts from most recently worn to least recently worn, with unworn items last", () => {
  const items = [{ id: "old" }, { id: "unworn" }, { id: "new" }];
  assert.deepEqual(sortByRecentWear(items, { old: 100, new: 200 }).map(i => i.id), ["new", "old", "unworn"]);
  assert.deepEqual(items.map(i => i.id), ["old", "unworn", "new"]);
});
test("Wearing an item again moves it ahead of the previous most recent item", () => {
  const history = recordWear({ hat: 200, shirt: 300 }, "hat", 300);
  assert.deepEqual(sortByRecentWear([{ id: "shirt" }, { id: "hat" }], history).map(i => i.id), ["hat", "shirt"]);
});
test("Accessories contains the nine requested accessory types", () => {
  assert.deepEqual([...ACCESSORY_CATEGORIES], ["hat", "hair", "face", "neck", "shoulder", "front", "back", "waist", "gear"]);
});
test("Clothes contains shirt, pants and tshirt only", () => {
  assert.deepEqual([...CLOTHES_CATEGORIES], ["shirt", "pants", "tshirt"]);
});
test("Body contains head, torso, arm and leg", () => {
  assert.deepEqual([...BODY_CATEGORIES], ["head", "torso", "arm", "leg"]);
});
test("Wear history survives storage and rejects malformed entries", () => {
  assert.deepEqual(readWearHistory(JSON.stringify({ hat: 200, bad: "300", negative: -1 })), { hat: 200 });
  assert.deepEqual(readWearHistory("broken"), {});
});