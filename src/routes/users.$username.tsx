import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { AvatarViewer } from "@/components/AvatarViewer";
import { ItemCard, ItemThumb } from "@/components/ItemCard";
import { Button } from "@/components/ui/button";
import { RawbuxIcon } from "@/components/RawbuxIcon";
import { useAuth } from "@/lib/auth";
import { rpcMessage } from "@/lib/social";
import type { Item } from "@/lib/format";
import type { AvatarColors } from "@/components/Avatar3D";
import { totalInventoryRap, visibleWornItems } from "@/lib/profile-collection";
import { itemSlug } from "@/lib/slug";

export const Route = createFileRoute("/users/$username")({
  head: () => ({
    meta: [
      { title: "User Profile — Rawrion Economy Simulator" },
      { name: "description", content: "View a RECS player's profile and their collection." },
      { property: "og:title", content: "User Profile — Rawrion Economy Simulator" },
      {
        property: "og:description",
        content: "View a RECS player's profile and their collection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UserPage,
});

function UserPage() {
  const { username } = Route.useParams();
  const { profile: me } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["user", username, me?.id],
    queryFn: async () => {
      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", username)
        .maybeSingle();
      if (!p) return null;
      const banned = p.is_banned && (!p.ban_until || new Date(p.ban_until) > new Date());
      if (banned) return null;
      const owned: { item_id: string }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data: rows, error } = await supabase.from("user_items").select("item_id").eq("user_id", p.id).order("id").range(from, from + 999);
        if (error) throw error;
        owned.push(...(rows ?? []));
        if (!rows || rows.length < 1000) break;
      }
      const ownedIds = [...new Set(owned.map(o => o.item_id))];
      const hidden = p.inventory_private && me?.id !== p.id;
      const ids = [...new Set([...ownedIds, ...(hidden ? p.equipped_items : [])])];
      const { data: its } = ids.length
        ? await supabase.from("items").select("*").in("id", ids)
        : { data: [] };
      const catalogItems = (its ?? []) as Item[];
      const items = catalogItems.filter(item => ownedIds.includes(item.id));
      const [friends, followers, following] = await Promise.all([
        supabase.from("friendships").select("id", { count: "exact", head: true }).or(`user_a.eq.${p.id},user_b.eq.${p.id}`),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", p.id),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", p.id),
      ]);
      return { profile: p, items, catalogItems, rap: hidden ? null : totalInventoryRap(owned, items), friends: friends.count, followers: followers.count, following: following.count };
    },
  });

  const other = data?.profile.id;
  const qc = useQueryClient();
  const { data: rel } = useQuery({
    enabled: !!other && !!me && other !== me.id,
    queryKey: ["relationship", me?.id, other],
    queryFn: async () => {
      if (!me || !other) return { friends: false, requested: false, following: false };
      const [fs, req, fol] = await Promise.all([
        supabase
          .from("friendships")
          .select("id")
          .eq("user_a", me.id < other ? me.id : other)
          .eq("user_b", me.id < other ? other : me.id)
          .maybeSingle(),
        supabase
          .from("friend_requests")
          .select("id")
          .eq("sender_id", me.id)
          .eq("receiver_id", other)
          .eq("status", "pending")
          .maybeSingle(),
        supabase
          .from("follows")
          .select("id")
          .eq("follower_id", me.id)
          .eq("following_id", other)
          .maybeSingle(),
      ]);
      return { friends: !!fs.data, requested: !!req.data, following: !!fol.data };
    },
  });

  const refreshRel = () => {
    void qc.invalidateQueries({ queryKey: ["relationship"] });
    void qc.invalidateQueries({ queryKey: ["user", username] });
  };

  // Avatar data for the viewer: saved colours, equipped items, and which items the player still owns
  const avatarData = useMemo(() => {
    const p = data?.profile as unknown as
      | {
          avatar_colors?: Partial<AvatarColors> | null;
          equipped_items?: string[] | null;
          inventory_private?: boolean;
        }
      | undefined;
    // For someone else's private inventory we can't see what they own (the list comes back
    // empty), so skip the ownership filter and show what they have equipped.
    const ownedHidden = !!p?.inventory_private && me?.id !== data?.profile.id;
    return {
      colors: p?.avatar_colors ?? null,
      equipped: p?.equipped_items ?? [],
      ownedIds: ownedHidden ? undefined : (data?.items ?? []).map((i) => i.id),
    };
  }, [data, me?.id]);

  async function addFriend() {
    if (!other) return;
    const msg = await rpcMessage(await supabase.rpc("send_friend_request", { _target: other }));
    if (msg !== "ok") toast.error(msg);
    else toast.success("Friend request sent.");
    refreshRel();
  }

  async function removeFriend() {
    if (!other) return;
    const msg = await rpcMessage(await supabase.rpc("remove_friend", { _other: other }));
    if (msg !== "ok") toast.error(msg);
    else toast.success("Friend removed.");
    refreshRel();
  }

  async function toggleFollow() {
    if (!other) return;
    const msg = await rpcMessage(
      await supabase.rpc("set_follow", { _target: other, _follow: !rel?.following }),
    );
    if (msg !== "ok") toast.error(msg);
    refreshRel();
  }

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
        <div className="rb-card p-10 text-center">
          <h1 className="text-lg font-semibold">Page cannot be found or no longer exists</h1>
        </div>
      </AppLayout>
    );
  }

  const isMe = me?.id === data.profile.id;
  const wornItems = visibleWornItems(data.catalogItems, avatarData.equipped, avatarData.ownedIds);

  return (
    <AppLayout>
      <header className="bg-card px-5 py-5">
        <div className="flex flex-wrap items-start gap-5">
          <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full bg-surface sm:h-32 sm:w-32">
            <AvatarViewer
              headshot
              colors={avatarData.colors}
              equipped={avatarData.equipped}
              ownedIds={avatarData.ownedIds}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-3xl font-medium">{data.profile.username}</h1>
            <p className="mt-1 break-words text-sm text-muted-foreground">@{data.profile.username}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 sm:gap-x-8">
              {([
                ["Friends", data.friends], ["Followers", data.followers], ["Following", data.following], ["RAP", data.rap],
              ] as const).map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-1 flex items-center gap-1 text-base font-medium tabular-nums">
                    {label === "RAP" && value !== null && <RawbuxIcon />}
                    {value === null ? label === "RAP" ? "Private" : "—" : value.toLocaleString("en-US")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {!isMe && (
            <div className="flex flex-wrap gap-2">
              {rel?.friends ? (
                <Button variant="outline"
                  onClick={removeFriend}
                  className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
                >
                  Unfriend
                </Button>
              ) : (
                <Button
                  onClick={addFriend}
                  disabled={rel?.requested}
                  className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                >
                  {rel?.requested ? "Request Sent" : "Add Friend"}
                </Button>
              )}
              <Button variant="outline"
                onClick={toggleFollow}
                className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
              >
                {rel?.following ? "Unfollow" : "Follow"}
              </Button>
              <Button asChild variant="outline"><Link
                to="/trade/new/$username"
                params={{ username: data.profile.username }}
                className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
              >
                Trade Items
              </Link></Button>
            </div>
          )}
        </div>
      </header>

      <section aria-labelledby="profile-about" className="mt-5">
          <h2 id="profile-about" className="mb-2 text-lg font-medium">About</h2>
          <div className="bg-card p-5">
          <p className="min-h-16 whitespace-pre-wrap break-words text-sm leading-7">
            {data.profile.description || "This user hasn't written a description."}
          </p>
          <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">Joined {new Date(data.profile.created_at).toLocaleDateString()}</p>
        </div>
      </section>

      <section aria-labelledby="profile-wearing" className="mt-5">
        <h2 id="profile-wearing" className="mb-2 text-lg font-medium">Currently Wearing</h2>
        <div className="grid md:grid-cols-2">
          <div className="h-[360px] overflow-hidden bg-card sm:h-[400px]">
            <AvatarViewer colors={avatarData.colors} equipped={wornItems.map(item => item.id)} ownedIds={avatarData.ownedIds} />
          </div>
          <div className="min-w-0 bg-surface p-5">
            {wornItems.length ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {wornItems.map(item => (
                  <Link key={item.id} to="/item/$itemId" params={{ itemId: itemSlug(item.name) || item.id }} title={item.name} className="min-w-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                    <ItemThumb item={item} className="aspect-square overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-foreground" />
                    <p className="mt-1.5 break-words text-xs leading-4">{item.name}</p>
                  </Link>
                ))}
              </div>
            ) : <p className="py-8 text-center text-sm text-muted-foreground">This user isn't wearing any items.</p>}
          </div>
        </div>
      </section>

      <section aria-labelledby="profile-inventory" className="mt-5">
        <h2 id="profile-inventory" className="mb-2 text-lg font-medium">Inventory</h2>
        <div className="bg-card p-5">
        {!isMe && (data.profile as { inventory_private?: boolean }).inventory_private ? (
          <p className="text-sm text-muted-foreground">This user's inventory is private.</p>
        ) : data.items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {data.items.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">This user doesn't own any items.</p>
        )}

        </div>
      </section>
    </AppLayout>
  );
}
