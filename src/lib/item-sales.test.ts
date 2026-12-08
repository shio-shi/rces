import { test } from "node:test";
import assert from "node:assert/strict";
import { isLimitedNow, isOffsaleNow } from "./format";
import { saleSettings } from "./item-sales";
import { robloxCatalogId } from "./roblox-import";
const now = 1700000000000;
const base = { itemId: "00000000-0000-0000-0000-000000000001", price: 100, stock: null, seconds: 0 };
test("Offsale mode stops when stock runs out and never becomes limited", () => {
 const row = saleSettings({ ...base, mode: "offsale", stock: 1 }, now);
 assert.equal(isOffsaleNow(row, now), false);
 assert.equal(isOffsaleNow({ ...row, stock: 0 }, now), true);
 assert.equal(isLimitedNow({ ...row, stock: 0 }), false);
});
test("Offsale mode stops at timer even with stock remaining", () => {
 const row = saleSettings({ ...base, mode: "offsale", stock: 5, seconds: 60 }, now);
 assert.equal(isOffsaleNow(row, now + 59999), false);
 assert.equal(isOffsaleNow(row, now + 60000), true);
});
test("Offsale with no stock or timer is immediately unavailable", () => {
 assert.equal(isOffsaleNow(saleSettings({ ...base, mode: "offsale" }, now), now), true);
});
test("Converting on-sale to Limited or Limited U without limits activates resale immediately", () => {
 for (const mode of ["limited", "limitedu"] as const) {
  const row = saleSettings({ ...base, mode }, now);
  assert.equal(row.class, mode);
  assert.equal(isLimitedNow(row), true);
  assert.equal(isOffsaleNow(row, now), false);
 }
});
test("Normal on-sale mode removes limits", () => {
 const row = saleSettings({ ...base, mode: "normal", stock: 0, seconds: 60 }, now);
 assert.equal(row.stock, null); assert.equal(row.sale_ends_at, null);
 assert.equal(isOffsaleNow(row, now), false);
});
test("Import accepts Roblox catalog links and rejects arbitrary sources", () => {
 assert.equal(robloxCatalogId("https://www.roblox.com/catalog/1029025/The-Classic-ROBLOX-Fedora"), "1029025");
 for (const link of ["https://evil.example/catalog/1029025", "https://www.roblox.com.evil.example/catalog/1029025", "http://www.roblox.com/catalog/1029025", "https://www.roblox.com/library/1029025"])
  assert.throws(() => robloxCatalogId(link));
});
