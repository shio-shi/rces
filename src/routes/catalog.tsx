import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Minus, Plus, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { ItemCard } from "@/components/ItemCard";
import { BODY_PART_KINDS, ITEM_KINDS, kindLabel, type Item } from "@/lib/format";
import { CLOTHING_KINDS } from "@/lib/clothing";
import { Button } from "@/components/ui/button";
import { visibleCatalogItems } from "@/lib/catalog-visibility";

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "Catalog — Rawrion Economy Simulator" },
      {
        name: "description",
        content: "Browse every hat, hair, face and gear item on RECS, including limiteds.",
      },
      { property: "og:title", content: "Catalog — Rawrion Economy Simulator" },
      {
        property: "og:description",
        content: "Browse every hat, hair, face and gear item on RECS, including limiteds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CatalogPage,
});

const FILTERS = [
  { key: "all", label: "Featured" },
  { key: "normal", label: "On Sale" },
  { key: "limited", label: "Limited" },
  { key: "limitedu", label: "Limited U" },
  { key: "clothing", label: "Clothing" },
] as const;

function CatalogPage() {
  const [cls, setCls] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState(""); // the search text actually used for the query
  const [expanded, setExpanded] = useState<string[]>(["Featured"]);
  const selectCategory = (category: string, itemKind = "all") => {
    setCls(category);
    setKind(itemKind);
  };
  const groups = [
    { label: "Featured", options: [{ label: "All Featured Items", cls: "all", kind: "all" }, { label: "On Sale", cls: "normal", kind: "all" }] },
    { label: "Collectibles", options: [{ label: "Limited", cls: "limited", kind: "all" }, { label: "Limited U", cls: "limitedu", kind: "all" }] },
    { label: "Clothing", options: CLOTHING_KINDS.map((k) => ({ label: kindLabel(k), cls: "clothing", kind: k })) },
    { label: "Body Parts", options: BODY_PART_KINDS.map((k) => ({ label: k, cls: "all", kind: k })) },
    { label: "Accessories", options: ITEM_KINDS.filter((k) => !BODY_PART_KINDS.some((body) => body === k) && k !== "gear").map((k) => ({ label: k, cls: "all", kind: k })) },
  ];
  const heading = kind !== "all" ? kindLabel(kind) : cls === "all" ? "Featured Items on RECS" : FILTERS.find((f) => f.key === cls)?.label ?? "Items";

  // Wait a moment after typing stops before searching, so we don't query on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data: items, isLoading } = useQuery({
    queryKey: ["catalog", cls, kind, term],
    staleTime: 60 * 1000,
    queryFn: async () => {
      let q = visibleCatalogItems(supabase.from("items").select("*")).order("created_at", { ascending: false });
      if (cls === "clothing") q = q.in("kind", [...CLOTHING_KINDS]);
      else {
        q = q.not("kind", "in", `(${CLOTHING_KINDS.join(",")})`);
        if (cls !== "all") q = q.eq("class", cls as "normal");
      }
      if (kind !== "all") q = q.eq("kind", kind as "hat");
      // Search by name (case-insensitive); escape the characters that have a special meaning in patterns
      if (term) q = q.ilike("name", `%${term.replace(/[\\%_]/g, "\\$&")}%`);
      const { data } = await q;
      const list = (data ?? []) as Item[];
      const ids = [...new Set(list.map((i) => i.creator_id).filter(Boolean))] as string[];
      const { data: profs } = ids.length
        ? await supabase.from("profiles").select("id, username").in("id", ids)
        : { data: [] };
      const names = new Map((profs ?? []).map((p) => [p.id, p.username]));
      return list.map((i) => ({ item: i, creator: i.creator_id ? names.get(i.creator_id) ?? "Unknown" : null }));
    },
  });

  return (
    <AppLayout wide>
      <section>
        <div className="mb-6 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,480px)] lg:items-center">
          <h1 className="text-3xl font-bold sm:text-4xl">Avatar Shop</h1>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            aria-label="Search items"
            maxLength={50}
            className="h-11 w-full rounded-l-lg border border-input bg-card pl-9 pr-9 text-base outline-none focus:border-primary"
          />
          {search && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          </div>
          <select
            value={cls}
            aria-label="Catalog category"
            onChange={(e) => selectCategory(e.target.value)}
            className="h-11 max-w-40 rounded-r-lg border border-l-0 border-input bg-background px-3 text-sm font-semibold outline-none sm:w-40"
          >
            {FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
          </div>
        </div>
        <div className="grid items-start gap-5 sm:grid-cols-[170px_minmax(0,1fr)] lg:grid-cols-[185px_minmax(0,1fr)]">
          <nav aria-label="Catalog categories" className="min-w-0 border-b border-border pb-4 sm:border-b-0 sm:border-r sm:pr-4">
            <h2 className="mb-3 text-xl font-bold">Category</h2>
            <Button variant="ghost" onClick={() => selectCategory("all")} className="mb-1 h-auto w-full justify-start px-0 py-2 text-muted-foreground">View All Items</Button>
            {groups.map((group) => {
              const open = expanded.includes(group.label);
              return <div key={group.label}>
                <Button variant="ghost" aria-expanded={open} aria-controls={`category-${group.label.replaceAll(" ", "-")}`} onClick={() => setExpanded((current) => open ? current.filter((g) => g !== group.label) : [...current, group.label])} className={`h-auto w-full justify-between px-0 py-2 ${open ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                  {group.label}{open ? <Minus /> : <Plus />}
                </Button>
                {open && <div id={`category-${group.label.replaceAll(" ", "-")}`} className="mb-1 pl-3">
                  {group.options.map((option) => <Button key={option.label} variant="ghost" aria-pressed={cls === option.cls && kind === option.kind} onClick={() => selectCategory(option.cls, option.kind)} className={`h-auto w-full justify-start whitespace-normal px-0 py-2 text-left capitalize leading-snug ${cls === option.cls && kind === option.kind ? "font-bold text-foreground" : "text-muted-foreground"}`}>{option.label}</Button>)}
                </div>}
              </div>;
            })}
            <Button variant="ghost" onClick={() => selectCategory("all", "gear")} aria-pressed={kind === "gear"} className="h-auto w-full justify-start px-0 py-2 text-muted-foreground">Gear</Button>
          </nav>
          <div className="min-w-0">
          <h2 className="mb-5 pt-1 text-lg font-semibold capitalize">{term ? `Results for “${term}”` : heading}</h2>
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
        ) : items && items.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
            {items.map(({ item: i, creator }) => (
              <ItemCard key={i.id} item={i} creator={creator} variant="catalog" />
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {term ? `No items found for "${term}".` : "No items found."}
          </p>
        )}
          </div>
        </div>
      </section>
    </AppLayout>
  );
}
