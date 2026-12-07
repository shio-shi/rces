import { lazy, Suspense, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { resolveLoginEmail } from "@/lib/login.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, usernameToEmail } from "@/lib/auth";
import type { AvatarColors } from "@/components/Avatar3D";

const Avatar3D = lazy(() => import("@/components/Avatar3D").then((m) => ({ default: m.Avatar3D })));

const AUTH_COLORS: AvatarColors = {
  head: "#F5CD30",
  torso: "#0D69AC",
  left_arm: "#F5CD30",
  right_arm: "#F5CD30",
  left_leg: "#A4BD47",
  right_leg: "#A4BD47",
};

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Log in or Sign up — Rawrion Economy Simulator" },
      {
        name: "description",
        content: "Create a free RECS account or log in to collect and trade limited items.",
      },
      { property: "og:title", content: "Log in or Sign up — Rawrion Economy Simulator" },
      {
        property: "og:description",
        content: "Create a free RECS account or log in to collect and trade limited items.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  const { data: sceneItems = [] } = useQuery({
    queryKey: ["auth-scene-items"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("items")
        .select("id, name, image_url")
        .eq("hidden", false)
        .not("image_url", "is", null)
        .order("created_at", { ascending: false })
        .limit(24);
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!loading && session) void navigate({ to: "/", replace: true });
  }, [loading, session, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = username.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) {
      toast.error("Username must be 3-20 letters, numbers or underscores.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: usernameToEmail(name),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: name },
          },
        });
        if (error) {
          toast.error(
            error.message.toLowerCase().includes("already")
              ? "That username is already taken."
              : error.message,
          );
          return;
        }
        toast.success("Welcome to RECS! You got 100 starter Rawribux.");
      } else {
        let { error } = await supabase.auth.signInWithPassword({
          email: usernameToEmail(name),
          password,
        });
        if (error) {
          try {
            const { email } = await resolveLoginEmail({ data: { username: name } });
            if (email && email !== usernameToEmail(name)) {
              ({ error } = await supabase.auth.signInWithPassword({ email, password }));
            }
          } catch {
            /* The original sign-in error is shown below. */
          }
        }
        if (error) {
          toast.error("Incorrect username or password.");
          return;
        }
      }
      await navigate({ to: "/", replace: true });
    } finally {
      setBusy(false);
    }
  }

  const firstRow = [...sceneItems, ...sceneItems];
  const secondRow = [...sceneItems].reverse().concat([...sceneItems].reverse());

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-label="Account access">
        <div className="flex items-center">
          <img src="/logo.png" alt="RECS" className="h-10 w-auto" />
        </div>

        <div className="auth-formwrap">
          <div className="auth-tabs" role="tablist" aria-label="Account action">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className="auth-tab"
              onClick={() => setMode("signup")}
            >
              Sign Up
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className="auth-tab"
              onClick={() => setMode("login")}
            >
              Log In
            </button>
          </div>

          <div>
            <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {mode === "login" ? "Good to see you again." : "Pick a name and start collecting."}
            </p>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-username" className="text-xs font-medium text-muted-foreground">
                Username
              </label>
              <input
                id="auth-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={20}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-foreground"
                placeholder="3 to 20 letters or numbers, one _ max"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-muted-foreground">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  maxLength={72}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 pr-11 text-sm outline-none focus:border-foreground"
                  placeholder="Not one you use elsewhere"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1 top-1 inline-flex h-8 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              disabled={busy}
              className="mt-2 h-10 w-full rounded-lg border border-primary bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}
            </button>
          </form>

          {mode === "signup" && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              By signing up, you agree to play fairly and respect other collectors.
            </p>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          © 2026 RECS. Not affiliated with Roblox Corporation.
        </p>
      </section>

      <section className="auth-scene" aria-label="RECS avatar and catalog preview">
        <div className="auth-avatar">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            }
          >
            <Avatar3D colors={AUTH_COLORS} accessories={[]} defaultView="3d" />
          </Suspense>
        </div>

        {sceneItems.length > 0 && (
          <div className="auth-rows" aria-hidden="true">
            {[firstRow, secondRow].map((row, index) => (
              <div className="auth-row" key={index}>
                <div className="auth-track">
                  {row.map((item, itemIndex) => (
                    <img
                      key={`${item.id}-${itemIndex}`}
                      src={item.image_url ?? ""}
                      alt=""
                      title={item.name}
                      className="auth-tile"
                      loading="lazy"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
