import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { ItemCard } from "@/components/ItemCard";
import { AvatarViewer } from "@/components/AvatarViewer";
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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(12);
      return (data ?? []) as Item[];
    },
  });

  return (
    <AppLayout>
      <section className="mb-8 flex items-center gap-5 sm:gap-7">
        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full border border-border bg-muted sm:h-36 sm:w-36">
          {profile && (
            <AvatarViewer
              headshot
              colors={(profile as unknown as { avatar_colors?: Record<string, string> | null }).avatar_colors ?? null}
              equipped={(profile as unknown as { equipped_items?: string[] | null }).equipped_items ?? null}
            />
          )}
        </div>
        <h1 className="min-w-0 truncate text-3xl font-bold tracking-tight sm:text-4xl">{profile?.username}</h1>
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
