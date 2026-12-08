import { Link } from "@tanstack/react-router";
import { CLASS_LABEL, isLimitedNow, isOffsaleNow, kindLabel, type Item } from "@/lib/format";
import { RawbuxIcon } from "@/components/RawbuxIcon";
import { ItemBadge } from "@/components/ItemBadge";
import { itemSlug } from "@/lib/slug";

export function ItemThumb({ item, className = "" }: { item: Item; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center bg-surface ${className}`}>
      {item.image_url ? (
        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="text-xs text-muted-foreground">No image</span>
      )}
      <ItemBadge cls={item.class} />
    </div>
  );
}

export function ItemCard({
  item,
  priceLabel,
  showValue,
  creator,
  variant = "default",
}: {
  item: Item;
  priceLabel?: string;
  showValue?: boolean;
  creator?: string | null;
  variant?: "default" | "catalog";
}) {
  const limited = isLimitedNow(item);
  return (
    <Link
      to="/item/$itemId"
      // Readable link from the item's name; falls back to the id if the name has no letters or numbers
      params={{ itemId: itemSlug(item.name) || item.id }}
      className={variant === "catalog" ? "group block min-w-0" : "rb-card group overflow-hidden transition-colors hover:border-foreground/45"}
    >
      <ItemThumb item={item} className={variant === "catalog" ? "aspect-square overflow-hidden rounded-lg transition-colors group-hover:bg-accent" : "aspect-square"} />
      <div className={variant === "catalog" ? "pt-2.5" : "border-t border-border p-2"}>
        <div className={variant === "catalog" ? "line-clamp-2 text-base font-semibold leading-snug group-hover:underline" : "truncate text-sm font-semibold group-hover:text-primary"}>{item.name}</div>
        {creator && (
          <div className="truncate text-xs text-muted-foreground">
            By <span className="font-semibold text-primary">{creator}</span>
          </div>
        )}
        <div className="mt-0.5 flex items-center justify-between">
          <span className={variant === "catalog" ? "hidden" : "text-xs text-muted-foreground"}>
            {item.class === "normal" ? (
              <span className="capitalize">{kindLabel(item.kind)}</span>
            ) : (
              <span
                className={`font-bold ${item.class === "limitedu" ? "text-limitedu" : "text-limited"}`}
              >
                {CLASS_LABEL[item.class]}
              </span>
            )}
          </span>
          <span className={`inline-flex items-center gap-1 font-semibold ${variant === "catalog" ? "mt-1 text-base text-muted-foreground" : "text-sm"}`}>
            {isOffsaleNow(item) ? <span>Offsale</span> : priceLabel ? (
              <span className="text-xs text-muted-foreground">{priceLabel}</span>
            ) : (
              <>
                <RawbuxIcon />
                {showValue
                  ? item.value.toLocaleString("en-US")
                  : limited
                    ? item.rap.toLocaleString("en-US")
                    : item.price.toLocaleString("en-US")}
              </>
            )}
          </span>
        </div>
      </div>
    </Link>
  );
}
