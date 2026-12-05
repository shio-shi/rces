import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACCESSORY_CATEGORIES, BODY_CATEGORIES, CLOTHES_CATEGORIES } from "@/lib/avatar-recents";

export type AvatarCategory = "Recent" | "Clothing" | "Body";
const KIND_LABELS: Record<string, string> = { all: "All", shirt: "Shirts", pants: "Pants", tshirt: "T-Shirts", arm: "Arms", leg: "Legs", shoulder: "Shoulder", skin: "Skin Tone" };
export const avatarKindLabel = (kind: string) => KIND_LABELS[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1);

export function AvatarCategoryMenu({ category, kind, onSelect }: {
  category: AvatarCategory;
  kind: string;
  onSelect: (category: AvatarCategory, kind: string) => void;
}) {
  const [open, setOpen] = useState<AvatarCategory | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const pick = (group: AvatarCategory, value: string) => {
    onSelect(group, value);
    setOpen(null);
  };
  const option = (group: AvatarCategory, value: string) => (
    <Button key={value} role="menuitem" variant="ghost" className={`h-9 justify-start px-2 text-sm ${category === group && kind === value ? "bg-accent" : ""}`} onClick={() => pick(group, value)}>
      {avatarKindLabel(value)}
    </Button>
  );
  return (
    <div ref={menu} className="relative z-20" onMouseLeave={() => setOpen(null)} onKeyDown={event => { if (event.key === "Escape") setOpen(null); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null); }}>
      <nav aria-label="Avatar categories" className="grid grid-cols-3 border-b border-border bg-card">
        {(["Recent", "Clothing", "Body"] as const).map(group => (
          <Button key={group} variant="ghost" aria-haspopup="menu" aria-expanded={open === group} onMouseEnter={() => setOpen(group)} onClick={() => setOpen(group)} className={`h-12 rounded-none border-b-[3px] text-base ${category === group ? "border-foreground" : "border-transparent text-muted-foreground"}`}>
            {group}<ChevronDown className="size-3" />
          </Button>
        ))}
      </nav>
      {open && (
        <div role="menu" aria-label={`${open} categories`} className="absolute inset-x-0 top-full border-b border-border bg-popover px-4 py-5 text-popover-foreground shadow-lg">
          {open === "Clothing" ? (
            <div className="space-y-3">
              <div className="avatar-menu-row"><p className="text-muted-foreground">Accessories</p><div className="flex flex-wrap gap-x-2">{ACCESSORY_CATEGORIES.map(value => option("Clothing", value))}</div></div>
              <div className="avatar-menu-row"><p className="text-muted-foreground">Clothes</p><div className="flex flex-wrap gap-x-2">{CLOTHES_CATEGORIES.map(value => option("Clothing", value))}</div></div>
            </div>
          ) : open === "Body" ? (
            <div className="avatar-menu-row"><p className="text-muted-foreground">Body</p><div className="flex flex-wrap gap-x-2">{BODY_CATEGORIES.map(value => option("Body", value))}{option("Body", "skin")}</div></div>
          ) : <div className="flex flex-wrap gap-2">{option("Recent", "all")}</div>}
        </div>
      )}
    </div>
  );
}