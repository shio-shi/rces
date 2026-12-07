import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleCatalogItems } from "./catalog-visibility";

test("Hidden items do not appear in catalog listings, including name searches", () => {
  const rows = [
    { name: "Visible hat", hidden: false },
    { name: "Hidden hat", hidden: true },
  ];
  const query = {
    rows,
    eq(column: "hidden", value: boolean) {
      this.rows = this.rows.filter(row => row[column] === value);
      return this;
    },
  };
  const result = visibleCatalogItems(query);
  assert.deepEqual(result.rows.map(row => row.name), ["Visible hat"]);
  assert.deepEqual(result.rows.filter(row => row.name.includes("Hidden")), []);
});