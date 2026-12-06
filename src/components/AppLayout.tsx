import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Home,
  User,
  Users,
  Package,
  Repeat,
  Gift,
  Trophy,
  Gem,
  Shirt,
  PersonStanding,
  Settings,
  Search,
  Loader2,
  Menu,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { RawbuxIcon } from "@/components/RawbuxIcon";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/avatar", label: "Avatar", icon: PersonStanding },
  { to: "/friends", label: "Friends", icon: Users },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/trade", label: "Trade", icon: Repeat },
  { to: "/promocodes", label: "Promocodes", icon: Gift },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/values", label: "Values", icon: Gem },
  { to: "/create", label: "Create", icon: Shirt },
] as const;

function BanScreen({ reason, until }: { reason: string | null; until: string | null }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="rb-card w-full max-w-lg p-8 text-center shadow-2xl">
        <h1 className="text-2xl font-bold text-destructive">Your account has been banned</h1>
        <p className="mt-4 text-sm text-muted-foreground">Reason</p>
        <p className="mt-1 text-base font-medium">{reason || "No reason provided."}</p>
        <p className="mt-4 text-sm text-muted-foreground">Duration</p>
        <p className="mt-1 text-base font-medium">
          {until ? `Your ban ends on ${new Date(until).toLocaleString()}` : "This ban is permanent."}
        </p>
        <button
          className="mt-6 h-10 rounded-lg border border-input px-4 text-sm font-medium hover:border-foreground hover:bg-accent"
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/auth";
          }}
        >
          Log out
        </button>
      </div>
    </div>
  );
}

function SearchBar() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: string; username: string }[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 1) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, username")
        .ilike("username", `%${q.trim()}%`)
        .eq("is_banned", false)
        .limit(8);
      setResults(data ?? []);
      setOpen(true);
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={box} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search users"
        aria-label="Search users"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none transition-colors focus:border-foreground"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-2xl">
          {results.map((r) => (
            <Link
              key={r.id}
              to="/users/$username"
              params={{ username: r.username }}
              onClick={() => {
                setOpen(false);
                setQ("");
              }}
              className="block rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
            >
              {r.username}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <>
      {NAV.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
            }`}
          >
            <Icon className={`h-4 w-4 ${active ? "text-foreground" : "text-muted-foreground"}`} />
            {label}
          </Link>
        );
      })}
    </>
  );
}

function MobileNav({ pathname, onToggleDesktop }: { pathname: string; onToggleDesktop: () => void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => {
          if (window.matchMedia("(min-width: 768px)").matches) onToggleDesktop();
          else setOpen(true);
        }}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-nav-foreground hover:bg-accent"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 animate-in fade-in bg-overlay"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 z-50 w-[280px] animate-in slide-in-from-left border-r border-border bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <img src="/logo.png" alt="RECS" className="h-8 w-auto" />
              <button
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 p-3" aria-label="Mobile navigation">
              <NavItems pathname={pathname} onNavigate={() => setOpen(false)} />
            </nav>
          </div>
        </>
      )}
    </>
  );
}

export function AppLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { session, profile, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("rb-sidebar") === "closed") setSidebarOpen(false);
    } catch {}
  }, []);
  const toggleSidebar = () =>
    setSidebarOpen((o) => {
      try {
        localStorage.setItem("rb-sidebar", o ? "closed" : "open");
      } catch {}
      return !o;
    });

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/auth", replace: true });
  }, [loading, session, navigate]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (profile?.is_banned && (!profile.ban_until || new Date(profile.ban_until) > new Date())) {
    return <BanScreen reason={profile.ban_reason} until={profile.ban_until} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-nav/95 text-nav-foreground backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 md:gap-5">
          <MobileNav pathname={pathname} onToggleDesktop={toggleSidebar} />
          <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="RECS home">
            <img src="/logo.png" alt="RECS" className="h-9 w-auto" />
            <span className="hidden text-[10px] font-bold uppercase leading-tight tracking-[0.18em] text-muted-foreground xl:block">
              Rawrion<br />Economy Simulator
            </span>
          </Link>
          <Link
            to="/catalog"
            className={`hidden rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground sm:block ${
              pathname.startsWith("/catalog") ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
          >
            Catalog
          </Link>
          <div className="flex min-w-0 flex-1 justify-center">
            <SearchBar />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/profile"
              className="hidden max-w-32 truncate text-sm font-medium text-muted-foreground hover:text-foreground lg:block"
            >
              {profile?.username}
            </Link>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 text-sm font-semibold">
              <RawbuxIcon className="h-4 w-4" />
              {(profile?.rawbux ?? 0).toLocaleString("en-US")}
            </span>
            <Link
              to="/settings"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </header>

      <div className="flex">
        {sidebarOpen && (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 overflow-y-auto border-r border-border bg-card md:block">
            <p className="truncate border-b border-border px-5 py-4 text-lg font-bold">{profile?.username}</p>
            <nav className="flex flex-col gap-1 p-2" aria-label="Main navigation">
              <NavItems pathname={pathname} />
            </nav>
          </aside>
        )}
        <main className={`mx-auto min-w-0 flex-1 px-4 py-6 md:px-8 ${wide ? "max-w-[1800px]" : "max-w-[1180px]"}`}>
          {children}
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 px-1 py-4 text-[11px] leading-relaxed text-muted-foreground">
            <span>© 2026 RECS</span>
            <span>Not affiliated with Roblox Corporation.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
