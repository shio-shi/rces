import { z } from "zod";
export const saleSettingsSchema = z.object({
  itemId: z.string().uuid(),
  mode: z.enum(["normal", "limited", "limitedu", "offsale"]),
  price: z.number().int().min(0).max(2147483647),
  stock: z.number().int().min(0).max(2147483647).nullable(),
  seconds: z.number().int().min(0).max(31536000),
});
export function saleSettings(data: z.infer<typeof saleSettingsSchema>, now = Date.now()) {
  const collectible = data.mode === "limited" || data.mode === "limitedu";
  return {
    class: collectible ? data.mode as "limited" | "limitedu" : "normal" as const,
    sale_behavior: data.mode === "offsale" ? "offsale" as const : "standard" as const,
    price: data.price,
    stock: data.mode === "normal" ? null : collectible && !data.seconds && data.stock === null ? 0 : data.stock,
    sale_ends_at: data.mode !== "normal" && data.seconds > 0 ? new Date(now + data.seconds * 1000).toISOString() : null,
  };
}
