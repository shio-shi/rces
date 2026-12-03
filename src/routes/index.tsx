import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PersonStanding } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { ItemCard } from "@/components/ItemCard";
import { RawbuxIcon } from "@/components/RawbuxIcon";
import { useAuth } from "@/lib/auth";
import type { Item } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rawrion Economy Simulator — Home" },
      {
        name: "description",
        content: "Your RECS home: newest catalog items, your Rawribux and your collection.",
      },
      { property: "og:title", content: "Rawrion Economy Simulator — Home" },
      {
        property: "og:description",
        content: "Your RECS home: newest catalog items, your Rawribux and your collection.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { profile } = useAuth();
  const { data: items } = useQuery({
    queryKey: ["home-items"],
    queryFn: async () => {
      const { data } = await supabase
        .from("items")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(12);
      return (data ?? []) as Item[];
    },
  });

  return (
    <AppLayout>
      <section className="rb-card mb-6 overflow-hidden">
        <div className="flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              Your collection awaits
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back{profile ? `, ${profile.username}` : ""}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Collect 100 free Rawribux every 24 hours, discover new items and grow your collection.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to="/catalog"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Browse catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/avatar"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-input px-4 text-sm font-medium transition-colors hover:border-foreground hover:bg-accent"
              >
                <PersonStanding className="h-4 w-4" />
                Edit avatar
              </Link>
            </div>
          </div>
          <div className="shrink-0 rounded-lg border border-border bg-background px-5 py-4 md:min-w-44">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Your balance
            </p>
            <p className="mt-2 inline-flex items-center gap-2 text-2xl font-bold">
              <RawbuxIcon className="h-6 w-6" />
              {(profile?.rawbux ?? 0).toLocaleString("en-US")}
            </p>
          </div>
        </div>
      </section>

      <section className="rb-card p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Recently uploaded</h2>
            <p className="mt-1 text-xs text-muted-foreground">Fresh finds from the RECS catalog</p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            See all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {items && items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {items.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No items have been uploaded yet.
          </p>
        )}
      </section>
    </AppLayout>
  );
}
