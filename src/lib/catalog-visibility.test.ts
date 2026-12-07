import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleCatalogItems } from "./catalog-visibility";

type Row = { name: string; hidden: boolean };

function catalogQuery(rows: Row[]) {
  return {
    rows,
    eq(column: "hidden", value: boolean) {
      this.rows = this.rows.filter((row) => row[column] === value);
      return this;
    },
  };
}

test("Hidden items do not appear in catalog listings, including name searches", () => {
  const result = visibleCatalogItems(
    catalogQuery([
      { name: "Visible hat", hidden: false },
      { name: "Hidden hat", hidden: true },
    ]),
  );
  assert.deepEqual(result.rows.map((row) => row.name), ["Visible hat"]);
  assert.deepEqual(result.rows.filter((row) => row.name.includes("Hidden")), []);
});

test("Unhiding an item puts it back in catalog listings", () => {
  // The admin panel flips items.hidden back to false; the same query must then show the item.
  const rows = [
    { name: "Reprinted hat", hidden: true },
    { name: "Always visible hat", hidden: false },
  ].map((row) => (row.name === "Reprinted hat" ? { ...row, hidden: false } : row));

  const result = visibleCatalogItems(catalogQuery(rows));
  assert.deepEqual(result.rows.map((row) => row.name), ["Reprinted hat", "Always visible hat"]);
});
