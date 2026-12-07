/** Apply before sorting or limiting any public catalog discovery query. */
export function visibleCatalogItems<T extends { eq: (column: "hidden", value: boolean) => T }>(query: T): T {
  return query.eq("hidden", false);
}