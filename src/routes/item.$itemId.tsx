import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { ItemThumb } from "@/components/ItemCard";
import { RawbuxIcon } from "@/components/RawbuxIcon";
import { useAuth } from "@/lib/auth";
import { CLASS_LABEL, formatCountdown, isLimitedNow, isOffsaleNow, kindLabel, num, type Item } from "@/lib/format";
import { isUuid, itemSlug } from "@/lib/slug";

export const Route = createFileRoute("/item/$itemId")({
  head: () => ({
    meta: [
      { title: "Item — Rawrion Economy Simulator" },
      { name: "description", content: "View this RECS item, its owners, resellers and value." },
      { property: "og:title", content: "Item — Rawrion Economy Simulator" },
      {
        property: "og:description",
        content: "View this RECS item, its owners, resellers and value.",
      },
    ],
  }),
  component: ItemPage,
});

type Owner = {
  id: string;
  user_id: string;
  serial: number | null;
  sale_price: number | null;
  username: string;
};

function ItemPage() {
  // The link part after /item/: either the item's name (Eerie-Pumpkin-Head) or, for older links, its id
  const { itemId } = Route.useParams();
  const { profile, refresh } = useAuth();
  const qc = useQueryClient();
  const [, tick] = useState(0);
  const [resalePrice, setResalePrice] = useState("");
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["item", itemId],
    queryFn: async () => {
      let item: Item | null = null;
      if (isUuid(itemId)) {
        // Old-style link with the item's id
        const { data: row } = await supabase.from("items").select("*").eq("id", itemId).maybeSingle();
        item = (row as Item | null) ?? null;
      } else {
        // Name link: find items whose name has the same words in the same order, then keep the
        // one whose readable link matches exactly (oldest first if two items share a name)
        const parts = itemId
          .split("-")
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => p.replace(/[\\%_]/g, "\\$&"));
        if (parts.length > 0) {
          const { data: rows } = await supabase
            .from("items")
            .select("*")
            .ilike("name", `%${parts.join("%")}%`)
            .order("created_at", { ascending: true })
            .limit(50);
          const wanted = itemId.toLowerCase();
          item = ((rows ?? []) as Item[]).find((r) => itemSlug(r.name).toLowerCase() === wanted) ?? null;
        }
      }
      if (!item) return null;
      const realId = item.id;
      const { data: owned } = await supabase
        .from("user_items")
        .select("id, user_id, serial, sale_price")
        .eq("item_id", realId)
        .order("serial", { ascending: true });
      const ids = [...new Set((owned ?? []).map((o) => o.user_id))];
      const { data: profs } = ids.length
        ? await supabase.from("profiles").select("id, username").in("id", ids)
        : { data: [] };
      const nameOf = new Map((profs ?? []).map((p) => [p.id, p.username]));
      const owners: Owner[] = (owned ?? []).map((o) => ({
        ...o,
        username: nameOf.get(o.user_id) ?? "Unknown",
      }));
      let creator: string | null = null;
      if (item.creator_id) {
        const { data: c } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", item.creator_id)
          .maybeSingle();
        creator = c?.username ?? "Unknown";
      }
      return { item, owners, creator };
    },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="rb-card p-8 text-center text-sm text-muted-foreground">Loading...</div>
      </AppLayout>
    );
  }
  if (!data) {
    return (
      <AppLayout>
        <div className="rb-card p-8 text-center text-sm">
          Page cannot be found or no longer exists
        </div>
      </AppLayout>
    );
  }

  const { item, owners, creator } = data;
  const limited = isLimitedNow(item);
  const offsale = isOffsaleNow(item);
  const resellers = owners
    .filter((o) => o.sale_price !== null)
    .sort((a, b) => (a.sale_price ?? 0) - (b.sale_price ?? 0));
  const cheapest = resellers[0]?.sale_price ?? null;
  const mine = owners.filter((o) => o.user_id === profile?.id);

  async function buy() {
    if (buying) return;
    setBuying(true);
    try {
      const { data: res, error } = await supabase.rpc("buy_item", { _item_id: item.id });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (res === "ok") toast.success(`You bought ${item.name}!`);
      else toast.error(String(res));
      await refresh();
      await qc.invalidateQueries({ queryKey: ["item", itemId] });
    } finally {
      setBuying(false);
    }
  }

  async function list(userItemId: string, price: number | null) {
    const { data: res, error } = await supabase.rpc(
      "set_resale",
      { _user_item_id: userItemId, _price: price } as unknown as {
        _user_item_id: string;
        _price: number;
      },
    );
    if (error) {
      toast.error(error.message);
      return;
    }
    if (res === "ok") toast.success(price === null ? "Removed from sale." : "Item listed for sale.");
    else toast.error(String(res));
    setResalePrice("");
    await qc.invalidateQueries({ queryKey: ["item", itemId] });
  }

  const collectible = item.class !== "normal";
  const created = new Date(item.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const buyBtn = (
    <button
      onClick={buy}
      disabled={buying}
      className="h-14 w-full rounded-lg bg-buy text-xl font-bold text-buy-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-56"
    >
      {buying ? "Buying..." : "Buy"}
    </button>
  );
  const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-2 text-base sm:grid-cols-[150px_minmax(0,1fr)]">
      <div className="text-muted-foreground">{label}</div>
      <div className="min-w-0 font-semibold">{children}</div>
    </div>
  );

  return (
    <AppLayout>
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="relative w-full shrink-0 md:w-[420px]">
          <ItemThumb item={item} className="aspect-square w-full rounded-xl bg-secondary" />
          {collectible && (
            <span
              className={`absolute bottom-3 left-3 rounded px-2 py-0.5 text-xs font-bold text-primary-foreground ${
                item.class === "limitedu" ? "bg-limitedu" : "bg-limited"
              }`}
            >
              {CLASS_LABEL[item.class]}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold sm:text-4xl">{item.name}</h1>
          <div className="mt-1 text-base text-muted-foreground">
            By{" "}
            {creator ? (
              <Link
                to="/users/$username"
                params={{ username: creator }}
                className="font-semibold text-foreground hover:underline"
              >
                {creator}
              </Link>
            ) : (
              <span className="font-semibold text-foreground">RECS</span>
            )}
          </div>
          <div className="my-4 border-t border-border" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 text-base sm:grid-cols-[150px_minmax(0,1fr)]">
              <div className="text-muted-foreground">{limited ? "Best Price" : "Price"}</div>
              {offsale ? <div className="font-semibold">This item is offsale.</div> : !limited || cheapest !== null ? (
                <div className="flex items-center gap-1.5 text-2xl font-bold">
                  <RawbuxIcon className="h-5 w-5" />
                  {num(limited ? (cheapest ?? 0) : item.price)}
                </div>
              ) : (
                <div className="font-semibold">No one is currently selling this item.</div>
              )}
            </div>
            {!offsale && (!limited || cheapest !== null) && buyBtn}
          </div>

          {!limited && !offsale && (collectible || item.sale_behavior === "offsale") && (item.sale_ends_at || item.stock !== null) && (
            <div className="mt-2 flex flex-wrap gap-3 text-sm font-semibold">
              {item.sale_ends_at && (
                <span className="text-destructive">
                  {item.sale_behavior === "offsale" ? "Goes offsale in" : "Goes limited in"} {formatCountdown(item.sale_ends_at)}
                </span>
              )}
              {item.stock !== null && (
                <span className="text-muted-foreground">Stock: {num(item.stock)} remaining</span>
              )}
            </div>
          )}

          <div className="mt-3">
            <Row label="Type">
              <span className="font-normal text-muted-foreground">{kindLabel(item.kind)}</span>
            </Row>
            {collectible && (
              <>
                <Row label="Copies Sold">{num(item.copies_sold)}</Row>
                <Row label="Recent Avg Price">
                  <span className="inline-flex items-center gap-1">
                    <RawbuxIcon />
                    {num(item.rap)}
                  </span>
                </Row>
                <Row label="Value">
                  <span className="inline-flex items-center gap-1">
                    <RawbuxIcon />
                    {num(item.value)}
                  </span>
                </Row>
                <Row label="Owners">{num(owners.length)}</Row>
              </>
            )}
            <Row label="Created">{created}</Row>
            <Row label="Description">
              <span className="whitespace-pre-wrap font-normal text-muted-foreground">
                {item.description || "No description."}
              </span>
            </Row>
          </div>

            {limited && mine.length > 0 && (
              <div className="mt-4 rb-card p-4">
                <h2 className="mb-2 font-semibold">Your copies</h2>
                <div className="space-y-2">
                  {mine.map((o) => (
                    <div key={o.id} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">
                        {o.serial ? `Serial #${o.serial}` : "Copy"}
                      </span>
                      {o.sale_price !== null ? (
                        <>
                          <span className="text-muted-foreground">
                            listed for {num(o.sale_price)}
                          </span>
                          <button
                            onClick={() => list(o.id, null)}
                            className="rounded border border-border px-2 py-1 text-xs font-semibold hover:bg-accent"
                          >
                            Take off sale
                          </button>
                        </>
                      ) : (
                        <>
                          <input
                            value={resalePrice}
                            onChange={(e) => setResalePrice(e.target.value)}
                            placeholder="Price"
                            className="h-8 w-24 rounded border border-input px-2 text-sm"
                          />
                          <button
                            onClick={() => list(o.id, Number(resalePrice) || 0)}
                            className="rounded bg-buy px-3 py-1.5 text-xs font-bold text-buy-foreground"
                          >
                            Sell
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>

      {collectible && (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section>
            <h2 className="rb-heading">Resellers</h2>
            {resellers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No one is currently selling this item.
              </p>
            ) : (
              <ul className="space-y-1">
                {resellers.map((o) => (
                  <li key={o.id} className="flex items-center justify-between text-sm">
                    <Link
                      to="/users/$username"
                      params={{ username: o.username }}
                      className="font-semibold text-primary hover:underline"
                    >
                      {o.username}
                    </Link>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <RawbuxIcon />
                      {num(o.sale_price ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="rb-heading">Owners</h2>
            {owners.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nobody owns this item yet.</p>
            ) : (
              <ul className="space-y-1">
                {owners.map((o) => (
                  <li key={o.id} className="flex items-center justify-between text-sm">
                    <Link
                      to="/users/$username"
                      params={{ username: o.username }}
                      className="font-semibold text-primary hover:underline"
                    >
                      {o.username}
                    </Link>
                    {o.serial && <span className="text-muted-foreground">#{o.serial}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
