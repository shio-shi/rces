import rawbuxLogo from "@/assets/rawbux-logo.png.asset.json";

/**
 * The Rawribux currency mark. The uploaded artwork is a white-on-transparent
 * PNG, so it is painted through a CSS mask with `currentColor`. That keeps the
 * icon readable on both themes and inside any coloured text, exactly like the
 * previous inline SVG did.
 */
export function RawbuxIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 align-[-0.15em] ${className}`}
      style={{
        backgroundColor: "currentColor",
        WebkitMaskImage: `url(${rawbuxLogo.url})`,
        maskImage: `url(${rawbuxLogo.url})`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}

export function Price({ amount, className = "" }: { amount: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${className}`}>
      <RawbuxIcon />
      {amount.toLocaleString("en-US")}
    </span>
  );
}
